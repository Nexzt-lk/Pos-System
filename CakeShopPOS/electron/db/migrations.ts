import type { Database } from 'sql.js'
import { LOCAL_SCHEMA_SQL } from './schema'
const money: Record<string,string[]> = {
  products:['price','cost_price'], orders:['subtotal','discount_amount','tax_amount','total_amount'],
  order_items:['unit_price','cost_price','discount','subtotal'],payments:['amount','cash_given','change_given'],
  expenses:['amount'],stock_movements:['cost_per_unit','total_cost'],cash_sessions:['opening_float']
}
const quote = (name: string) => '"' + name.replace(/"/g, '""') + '"'
function rebuildMoney(db: Database, table: string, columns: string[]): void {
  const original = String(db.exec("SELECT sql FROM sqlite_master WHERE type='table' AND name='"+table+"'")[0].values[0][0])
  let changed = original
  for (const column of columns) changed = changed.replace(new RegExp('\\b'+column+'\\s+REAL\\b','gi'),column+' TEXT')
  if(table==='products') changed=changed.replace(/,\s*UNIQUE\s*\(\s*(barcode|item_code)\s*\)/gi,'')
  if(table==='cash_sessions') changed=changed.replace(/UNIQUE\s*\(\s*session_date\s*,\s*terminal_id\s*\)/gi,'UNIQUE(shop_id,session_date,terminal_id)')
  if(changed===original) return
  const names=db.exec('PRAGMA table_info('+table+')')[0].values.map(row=>String(row[1]))
  const objects=db.exec("SELECT sql FROM sqlite_master WHERE tbl_name='"+table+"' AND type IN ('index','trigger') AND sql IS NOT NULL")[0]?.values ?? []
  const temp='migration_'+table
  db.run('CREATE TABLE '+temp+changed.slice(changed.indexOf('(')))
  db.run('INSERT INTO '+temp+' ('+names.map(quote)+') SELECT '+names.map(c=>columns.includes(c)?'CAST('+quote(c)+' AS TEXT)':quote(c))+' FROM '+table)
  db.run('DROP TABLE '+table+'; ALTER TABLE '+temp+' RENAME TO '+table+';')
  for(const row of objects) db.run(String(row[0]))
}
export function migrateDatabase(db: Database): void {
  db.run('PRAGMA foreign_keys=OFF; BEGIN IMMEDIATE;')
  try {
    const add=(table:string,definition:string)=>{
      const info=db.exec('PRAGMA table_info('+table+')')[0]
      if(!info)return
      const name=definition.split(' ')[0]
      if(!info.values.some(row=>row[1]===name))db.run('ALTER TABLE '+table+' ADD COLUMN '+definition)
    }
    const shopDefault="shop_id TEXT DEFAULT 'b0000000-0000-0000-0000-000000000001'"
    for(const table of ['products','inventory','orders','expenses','stock_movements','cash_sessions','suppliers'])add(table,shopDefault)
    add('categories','shop_id TEXT')
    add('orders',"terminal_id TEXT DEFAULT 'T1'");add('orders','cashier_name TEXT')
    for(const table of ['suppliers','cash_sessions'])add(table,"sync_status TEXT DEFAULT 'pending'")
    for(const table of ['expenses','stock_movements'])for(const column of ['supplier_id TEXT','supplier_name TEXT','invoice_no TEXT',"payment_method TEXT DEFAULT 'CASH'"])add(table,column)
    for(const column of ['total_cost TEXT','done_by TEXT'])add('stock_movements',column)
    db.run(LOCAL_SCHEMA_SQL)
    const usersSql=String(db.exec("SELECT sql FROM sqlite_master WHERE type='table' AND name='users'")[0].values[0][0])
    if(!usersSql.includes("'staff'")) {
      const updated=usersSql.replace("'owner', 'admin', 'manager', 'cashier'","'owner', 'admin', 'manager', 'cashier', 'staff'").replace(/CREATE TABLE (IF NOT EXISTS )?users/i,'CREATE TABLE users_role_migration')
      if(updated===usersSql)throw new Error('Unknown user role schema')
      const columns=db.exec('PRAGMA table_info(users)')[0].values.map(row=>quote(String(row[1]))).join(',')
      db.run(updated)
      db.run('INSERT INTO users_role_migration ('+columns+') SELECT '+columns+' FROM users')
      db.run('DROP TABLE users; ALTER TABLE users_role_migration RENAME TO users')
    }
    db.run('CREATE TABLE IF NOT EXISTS inventory_operations(shop_id TEXT NOT NULL, operation_id TEXT NOT NULL, request_hash TEXT NOT NULL, result_json TEXT NOT NULL, PRIMARY KEY(shop_id,operation_id));')
    db.run("CREATE TABLE IF NOT EXISTS cash_sessions(id TEXT PRIMARY KEY, session_date TEXT NOT NULL, terminal_id TEXT NOT NULL DEFAULT 'T1', shop_id TEXT, cashier_id TEXT, cashier_name TEXT, opening_float TEXT NOT NULL DEFAULT '0', notes TEXT, created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),sync_status TEXT DEFAULT 'pending',UNIQUE(shop_id,session_date,terminal_id));")
    for(const table of ['products','inventory','orders','expenses','stock_movements','cash_sessions','suppliers'])add(table,shopDefault)
    add('categories','shop_id TEXT')
    db.run("CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT NOT NULL,updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))); CREATE TABLE IF NOT EXISTS schema_migrations(version TEXT PRIMARY KEY,applied_at TEXT NOT NULL); CREATE TABLE IF NOT EXISTS order_counters(prefix TEXT PRIMARY KEY,last_seq INTEGER NOT NULL);")
    if(!db.exec("SELECT version FROM schema_migrations WHERE version='desktop-money-v1'").length){
      for(const [table,columns] of Object.entries(money))rebuildMoney(db,table,columns)
      db.run("INSERT INTO schema_migrations VALUES ('desktop-money-v1',strftime('%Y-%m-%dT%H:%M:%fZ','now'))")
    }
    if(!db.exec("SELECT version FROM schema_migrations WHERE version='desktop-reference-codes-v1'").length){
    for(const [table,column,prefix] of [['shops','shop_code','SHP'],['users','user_code','USR'],['products','product_code','PRD']] as const) {
      add(table,column+' TEXT')
      const rows=db.exec('SELECT id,'+column+' FROM '+table+' ORDER BY created_at,id')[0]?.values ?? []
      const used=new Set(rows.map(row=>String(row[1]??'')))
      let next=rows.reduce((max,row)=>{
        const code=String(row[1]??'')
        const suffix=code.startsWith(prefix+'-')?code.slice(prefix.length+1):''
        return /^[0-9]+$/.test(suffix)?Math.max(max,Number(suffix)):max
      },0)+1
      for(const [id,code] of rows) if(!code) {
        let value
        do {value=prefix+'-'+String(next++).padStart(3,'0')} while(used.has(value))
        db.run('UPDATE '+table+' SET '+column+'=? WHERE id=?',[value,id])
        used.add(value)
      }
      db.run('CREATE UNIQUE INDEX IF NOT EXISTS ux_'+table+'_'+column+' ON '+table+'('+column+') WHERE '+column+' IS NOT NULL')
    }
      db.run("INSERT INTO schema_migrations VALUES ('desktop-reference-codes-v1',strftime('%Y-%m-%dT%H:%M:%fZ','now'))")
    }
    if(db.exec('PRAGMA foreign_key_check').length)throw new Error('Database contains broken references. Migration rolled back; repair a verified copy before retrying.')
    db.run('COMMIT; PRAGMA foreign_keys=ON;')
  } catch(error) { db.run('ROLLBACK; PRAGMA foreign_keys=ON;');throw error }
}

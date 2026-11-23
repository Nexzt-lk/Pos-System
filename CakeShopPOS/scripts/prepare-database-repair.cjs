// Prepares a separate, reviewable repair candidate. Never replaces the source database.
const fs=require('node:fs');
const path=require('node:path');
const {createHash,randomUUID}=require('node:crypto');
const initSqlJs=require('sql.js');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const quote=name=>'"'+name.replace(/"/g,'""')+'"';
function rows(db,sql,params=[]) {
  const statement=db.prepare(sql);
  try {statement.bind(params);const result=[];while(statement.step())result.push(statement.getAsObject());return result;}
  finally {statement.free();}
}
function checkIntegrity(db) {
  if(rows(db,'PRAGMA integrity_check')[0]?.integrity_check!=='ok')throw new Error('Physical integrity check failed. Repair from a trusted backup.');
}
function repairReferences(db,sourceHash) {
  checkIntegrity(db);
  const issues=rows(db,'PRAGMA foreign_key_check');
  const supported=new Set(['inventory:products:product_id','stock_movements:products:product_id','order_items:products:product_id','order_items:orders:order_id','payments:orders:order_id','orders:users:cashier_id']);
  for(const issue of issues) {
    const link=rows(db,'PRAGMA foreign_key_list('+quote(issue.table)+')').find(link=>link.id===issue.fkid);
    if(!link || link.to!=='id' || link.seq!==0 || !supported.has(issue.table+':'+issue.parent+':'+link.from))
      throw new Error('Unsupported broken reference in '+issue.table+'. No automatic repair was prepared.');
  }
  const summary={sourceSha256:sourceHash,brokenReferencesBefore:issues.length,archivedProducts:0,orphanOrderItems:0,orphanPayments:0,orphanPaymentAmount:0,clearedMissingCashiers:0};
  const totals=()=>rows(db,"SELECT COUNT(*) AS orders,COALESCE(SUM(total_amount),0) AS total FROM orders WHERE status='completed'")[0];
  const count=table=>rows(db,'SELECT COUNT(*) AS n FROM '+quote(table))[0].n;
  const before={orders:count('orders'),inventory:count('inventory'),movements:count('stock_movements'),users:count('users'),completed:totals()};
  const originalUsers=JSON.stringify(rows(db,'SELECT * FROM users ORDER BY id'));
  const runId=randomUUID();
  db.run('PRAGMA foreign_keys=OFF; BEGIN IMMEDIATE;');
  try {
    db.run('CREATE TABLE IF NOT EXISTS database_repair_runs(id TEXT PRIMARY KEY,created_at TEXT NOT NULL,source_sha256 TEXT NOT NULL,summary_json TEXT NOT NULL);');
    db.run('CREATE TABLE IF NOT EXISTS database_repair_records(id TEXT PRIMARY KEY,run_id TEXT NOT NULL,table_name TEXT NOT NULL,record_id TEXT NOT NULL,action TEXT NOT NULL,reason TEXT NOT NULL,row_json TEXT NOT NULL);');
    const audit=(table,row,action,reason)=>db.run('INSERT INTO database_repair_records VALUES (?,?,?,?,?,?,?)',[randomUUID(),runId,table,row.id,action,reason,JSON.stringify(row)]);
    // Preserve orphan child rows verbatim. Their missing order headers are not fabricated.
    for(const [table,field] of [['order_items','orphanOrderItems'],['payments','orphanPayments']]) {
      const orphans=rows(db,'SELECT c.* FROM '+quote(table)+' c LEFT JOIN orders o ON o.id=c.order_id WHERE o.id IS NULL');
      for(const row of orphans) {
        audit(table,row,'quarantined','Original order header is missing; retained for owner reconciliation.');
        db.run('DELETE FROM '+quote(table)+' WHERE id=?',[row.id]);
        summary[field]++;
        if(table==='payments')summary.orphanPaymentAmount+=Number(row.amount);
      }
    }
    summary.orphanPaymentAmount=Math.round(summary.orphanPaymentAmount*100)/100;
    const missingProducts=rows(db,"SELECT product_id AS id FROM inventory WHERE product_id NOT IN (SELECT id FROM products) UNION SELECT product_id FROM stock_movements WHERE product_id NOT IN (SELECT id FROM products) UNION SELECT product_id FROM order_items WHERE product_id NOT IN (SELECT id FROM products)");
    const hasShop=table=>rows(db,'PRAGMA table_info('+quote(table)+')').some(c=>c.name==='shop_id');
    for(const {id} of missingProducts) {
      const names=rows(db,'SELECT DISTINCT product_name FROM order_items WHERE product_id=?',[id]).map(r=>r.product_name).filter(Boolean);
      const evidence=new Set();
      for(const table of ['inventory','stock_movements'])if(hasShop(table))for(const row of rows(db,'SELECT DISTINCT shop_id FROM '+quote(table)+' WHERE product_id=?',[id]))if(row.shop_id)evidence.add(row.shop_id);
      if(hasShop('orders'))for(const row of rows(db,'SELECT DISTINCT o.shop_id FROM order_items i JOIN orders o ON o.id=i.order_id WHERE i.product_id=?',[id]))if(row.shop_id)evidence.add(row.shop_id);
      const scope=evidence.size===1?[...evidence][0]:null;
      const shop=scope && rows(db,'SELECT id FROM shops WHERE id=?',[scope]).length?scope:null;
      const name=names.length===1?'[Archived missing product] '+names[0]:'[Archived missing product] '+id;
      const code='RECOVERED-'+randomUUID();
      const columns=['id','item_code','name','description','price','cost_price','unit','track_inventory','is_active'];
      const values=[id,code,name,'Repair placeholder: original product metadata unavailable. Kept inactive to preserve historical references. Price 0 is a placeholder, not a recovered selling price.','0.00',null,'pcs',0,0];
      if(hasShop('products')){columns.push('shop_id');values.push(shop);}
      db.run('INSERT INTO products ('+columns.map(quote).join(',')+') VALUES ('+columns.map(()=>'?').join(',')+')',values);
      audit('products',rows(db,'SELECT * FROM products WHERE id=?',[id])[0],'inactive_placeholder','Preserves original product ID; no saleable product or stock quantity was invented.');
      summary.archivedProducts++;
    }
    const missingCashiers=rows(db,'SELECT o.* FROM orders o LEFT JOIN users u ON u.id=o.cashier_id WHERE o.cashier_id IS NOT NULL AND u.id IS NULL');
    for(const row of missingCashiers) {
      audit('orders',row,'cleared_missing_cashier','Original cashier ID retained here; existing cashier name and financial fields kept in the order.');
      db.run('UPDATE orders SET cashier_id=NULL WHERE id=?',[row.id]);summary.clearedMissingCashiers++;
    }
    if(rows(db,'PRAGMA foreign_key_check').length)throw new Error('Unresolved references remain; repair rolled back.');
    const after={orders:count('orders'),inventory:count('inventory'),movements:count('stock_movements'),users:count('users'),completed:totals()};
    if(JSON.stringify(before)!==JSON.stringify(after) || originalUsers!==JSON.stringify(rows(db,'SELECT * FROM users ORDER BY id')))throw new Error('Repair changed protected financial or account records.');
    summary.preserved=after;summary.brokenReferencesAfter=0;
    db.run('INSERT INTO database_repair_runs VALUES (?,?,?,?)',[runId,new Date().toISOString(),sourceHash,JSON.stringify(summary)]);
    db.run('COMMIT; PRAGMA foreign_keys=ON;');
    return summary;
  } catch(error) {db.run('ROLLBACK; PRAGMA foreign_keys=ON;');throw error;}
}
function loadMigration() {
  if(!require.extensions['.ts']) {
    const ts=require('typescript');
    require.extensions['.ts']=(module,file)=>module._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,file);
  }
  return require('../electron/db/migrations.ts').migrateDatabase;
}
async function prepareRepair(source,target) {
  if(!path.isAbsolute(source)||!path.isAbsolute(target)||path.resolve(source)===path.resolve(target))throw new Error('Use different absolute source and candidate paths.');
  for(const suffix of ['-wal','-journal','.owner'])if(fs.existsSync(source+suffix))throw new Error('Close every database writer and resolve pending journals before preparing repair.');
  for(const file of [target,target+'.json',target+'.repair-report.json',target+'.source-preserved.db'])if(fs.existsSync(file))throw new Error('Candidate output already exists; choose a new filename.');
  const original=fs.readFileSync(source),sourceHash=hash(original),SQL=await initSqlJs();
  const db=new SQL.Database(Uint8Array.from(original));
  let candidate,summary;
  try {
    summary=repairReferences(db,sourceHash);
    loadMigration()(db);
    checkIntegrity(db);
    if(rows(db,'PRAGMA foreign_key_check').length)throw new Error('Migrated candidate failed reference checks.');
    candidate=Buffer.from(db.export());
  } finally {db.close();}
  if(hash(fs.readFileSync(source))!==sourceHash)throw new Error('Source changed during preparation; retry after stopping writers.');
  const verified=new SQL.Database(Uint8Array.from(candidate));
  try {checkIntegrity(verified);if(rows(verified,'PRAGMA foreign_key_check').length)throw new Error('Reopened candidate failed validation.');}
  finally {verified.close();}
  fs.mkdirSync(path.dirname(target),{recursive:true});
  const report={...summary,source,candidate:target,originalCopy:target+'.source-preserved.db',schemaMigrationPassed:true,requiresOwnerApproval:true,
    review:'Inactive placeholders are not restored product definitions. Orphan payments/items require reconciliation; no replacement order headers were invented. Credentials remain unchanged until normal startup migration/reset.'};
  const metadata={format:1,size:candidate.length,sha256:hash(candidate),createdAt:new Date().toISOString(),repairSourceSha256:sourceHash};
  fs.writeFileSync(report.originalCopy,original,{flag:'wx',mode:0o600});
  fs.writeFileSync(target,candidate,{flag:'wx',mode:0o600});
  fs.writeFileSync(target+'.json',JSON.stringify(metadata,null,2),{flag:'wx',mode:0o600});
  fs.writeFileSync(target+'.repair-report.json',JSON.stringify(report,null,2),{flag:'wx',mode:0o600});
  return report;
}
if(require.main===module) {
  const [source,target]=process.argv.slice(2);
  prepareRepair(source||'',target||'').then(report=>console.log(JSON.stringify(report,null,2))).catch(error=>{console.error(error.message);process.exitCode=1;});
}
module.exports={repairReferences,prepareRepair};

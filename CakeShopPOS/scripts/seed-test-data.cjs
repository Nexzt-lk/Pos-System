// Development data only. This tool cannot target the original business database.
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID, createHash } = require('node:crypto');
const ts = require('typescript');
const init = require('sql.js');
require.extensions['.ts'] = (m,f) => m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'), {
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}
}).outputText,f);
// Commands receive an explicit store; prevent Electron startup in this CLI.
const databaseModule = path.resolve(__dirname,'../electron/db/database.ts');
require.cache[databaseModule] = {id:databaseModule,filename:databaseModule,loaded:true,
  exports:{getDatabase:()=>{throw Error('Use the explicitly supplied test store');}}};
const {createStore} = require('../electron/db/store.ts');
const {createCatalogProduct} = require('../electron/db/repositories/catalogCommands.ts');
const {saveInventoryOperation} = require('../electron/db/repositories/inventoryOperations.ts');
const {createSale} = require('../electron/db/repositories/orderCommands.ts');
const {atomicWrite,acquireDatabaseLease} = require('../electron/db/atomicFile.ts');
const batchId = 'frontend-demo-v1';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
async function main() {
  if (process.argv.slice(2).some(arg=>arg!=='--dry-run')) throw Error('Only --dry-run is supported. Database path cannot be changed.');
  if (!process.env.LOCALAPPDATA) throw Error('LOCALAPPDATA is missing.');
  const file = path.resolve(process.env.LOCALAPPDATA,'Nexzt/Frontend-Test/cakeshop.db');
  if (!fs.existsSync(file)) throw Error('Start and close the test POS first.');
  if (fs.realpathSync(file).toLowerCase()!==file.toLowerCase() || fs.statSync(file).nlink!==1) throw Error('Linked database paths are not allowed.');
  for (const suffix of ['-wal','-journal']) if(fs.existsSync(file+suffix)) throw Error('Stop all database writers before seeding.');
  const release = acquireDatabaseLease(file);
  let store;
  try {
    const original = fs.readFileSync(file);
    const SQL = await init();
    store = createStore(SQL,new SQL.Database(Uint8Array.from(original)),file,()=>{});
    const owner = store.queryOne("SELECT id,shop_id FROM users WHERE email='owner@localhost' AND role='owner' AND is_active=1 AND credential_reset_required=0");
    if (!owner) throw Error('Expected an unlocked test owner account. No changes saved.');
    if (store.queryOne("SELECT name FROM sqlite_master WHERE name='demo_seed_batches'") && store.queryOne('SELECT id FROM demo_seed_batches WHERE id=?',[batchId])) {
      console.log('Demo data already exists; no duplicate records added.'); return;
    }
    const usersBefore = digest(JSON.stringify(store.query('SELECT * FROM users ORDER BY id')));
    const tables = ['categories','suppliers','products','inventory','orders','payments','expenses'];
    const counts = () => Object.fromEntries(tables.map(t=>[t,store.queryOne('SELECT COUNT(*) AS n FROM '+t).n]));
    const before = counts();
    const productIds=[];
    store.batch(()=>{
      const categoryIds = ['Cakes','Bakery','Snacks','Drinks'].map((name,i)=>{
        const id=randomUUID();
        store.run('INSERT INTO categories(id,name,code_prefix,shop_id,color,sort_order) VALUES (?,?,?,?,?,?)',
          [id,'Demo '+name,'DEMO'+i,owner.shop_id,['#ec4899','#f59e0b','#10b981','#3b82f6'][i],i+1]);
        return id;
      });
      const supplierIds = ['Demo Bakery Supplies','Demo Dairy Supplies','Demo Beverage Supplies'].map(name=>{
        const id=randomUUID();
        store.run('INSERT INTO suppliers(id,name,shop_id,notes) VALUES (?,?,?,?)',[id,name,owner.shop_id,'Fictional supplier for frontend testing']);
        return id;
      });
      const products = [
        ['Chocolate Cake Slice',0,350,200,'pcs',30],['Vanilla Cupcake',0,180,95,'pcs',40],
        ['Butter Cake',0,1800,1100,'pcs',12],['White Bread',1,220,140,'pcs',35],
        ['Fish Bun',1,150,85,'pcs',45],['Vegetable Bun',1,120,65,'pcs',40],
        ['Chicken Roll',2,200,110,'pcs',30],['Vegetable Samosa',2,100,50,'pcs',50],
        ['Orange Juice',3,280,150,'pcs',24],['Butter Cookies',1,1600,900,'kg',12],
        ['Strawberry Milk - Low Stock',3,250,140,'pcs',2],['Chocolate Muffin - Out of Stock',0,240,130,'pcs',0]
      ];
      products.forEach(([name,category,price,costPrice,unit,initialStock],i)=>{
        const product=createCatalogProduct(store,{operationId:randomUUID(),shopId:owner.shop_id,doneBy:owner.id,
          categoryId:categoryIds[category],name:'Demo '+name,description:'Sample data for frontend testing',
          price,costPrice,unit,initialStock,minStockAlert:5,trackInventory:true,barcode:'DEMO-'+String(i+1).padStart(3,'0')});
        productIds.push(product.id);
      });
      [0,3,8].forEach((index,i)=>saveInventoryOperation(store,{operationId:randomUUID(),shopId:owner.shop_id,doneBy:owner.id,
        productId:productIds[index],type:'IN',quantity:10,costPerUnit:products[index][3],supplierId:supplierIds[i],
        invoiceNo:'DEMO-PURCHASE-'+(i+1),paymentMethod:'CASH',recordExpense:true,note:'Demo stock purchase'}));
      const baskets = [[[0,2],[1,3]],[[3,2],[4,4]],[[6,2],[8,2]],[[9,0.25],[5,3]],
        [[2,1],[1,2]],[[7,5],[8,1]],[[4,3],[6,1]],[[9,0.5],[0,1]]];
      baskets.forEach((basket,i)=>{
        const method=['CASH','CARD','TRANSFER'][i%3];
        createSale(store,{local_id:randomUUID(),shop_id:owner.shop_id,cashier_id:owner.id,cashier_name:'Owner',terminal_id:'DEMO',
          note:'Demo sale '+(i+1),discount_amount:i===4?100:0,
          items:basket.map(([index,quantity])=>({product_id:productIds[index],quantity})),
          payments:[method==='CASH'?{method,cash_given:5000}:{method,reference_no:'DEMO-PAY-'+(i+1)}]});
      });
      store.exec('CREATE TABLE IF NOT EXISTS demo_seed_batches(id TEXT PRIMARY KEY,created_at TEXT NOT NULL)');
      store.run('INSERT INTO demo_seed_batches VALUES (?,?)',[batchId,new Date().toISOString()]);
    });
    const after=counts();
    const added=Object.fromEntries(tables.map(t=>[t,after[t]-before[t]]));
    const expected={categories:4,suppliers:3,products:12,inventory:12,orders:8,payments:8,expenses:3};
    for(const key of tables) if(added[key]!==expected[key]) throw Error('Unexpected '+key+' count; nothing saved.');
    if(usersBefore!==digest(JSON.stringify(store.query('SELECT * FROM users ORDER BY id')))) throw Error('User accounts changed; refusing save.');
    if(store.query('PRAGMA foreign_key_check').length) throw Error('Broken references; refusing save.');
    if(Object.values(store.queryOne('PRAGMA integrity_check'))[0]!=='ok') throw Error('Integrity check failed.');
    if(store.query('SELECT quantity FROM inventory WHERE quantity<0').length) throw Error('Negative inventory; refusing save.');
    const output=store.db.export();
    const reopened=new SQL.Database(Uint8Array.from(output));
    try { if(reopened.exec('PRAGMA foreign_key_check').length || reopened.exec('PRAGMA integrity_check')[0].values[0][0]!=='ok') throw Error('Snapshot validation failed.'); }
    finally { reopened.close(); }
    if(!fs.readFileSync(file).equals(original)) throw Error('Database changed externally; refusing save.');
    if(process.argv.includes('--dry-run')) { console.log('Dry run passed; database unchanged. '+JSON.stringify(added)); return; }
    const backup=file+'.before-demo-'+randomUUID()+'.bak';
    fs.writeFileSync(backup,original,{flag:'wx',mode:0o600});
    atomicWrite(file,output);
    console.log('Added test data: '+JSON.stringify(added));
    console.log('Backup: '+backup);
    console.log('Credentials preserved. Integrity and foreign-key checks passed.');
  } finally { if(store)store.db.close(); release(); }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const ts=require('typescript'),init=require('sql.js');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,f);
const {migrateDatabase}=require('../electron/db/migrations.ts');
const {repairReferences,prepareRepair}=require('../scripts/prepare-database-repair.cjs');
const {restoreBackup,verifyBackup}=require('../scripts/restore-backup.cjs');
const scalar=(db,sql)=>db.exec(sql)[0].values[0][0];
async function fixture(){
 const SQL=await init(),db=new SQL.Database();migrateDatabase(db);
 db.run("PRAGMA foreign_keys=OFF; INSERT INTO shops(id,name,branch_code) VALUES ('shop','Shop','S'); INSERT INTO orders(id,shop_id,order_no,subtotal,total_amount,cashier_id,local_id) VALUES ('order','shop','ONE','100','100','missing-cashier','one'); INSERT INTO order_items(id,order_id,product_id,product_name,unit_price,quantity,subtotal) VALUES ('item','order','missing-product','Historical cake','100',1,'100'),('orphan-item','missing-order','missing-product','Historical cake','42',1,'42'); INSERT INTO payments(id,order_id,method,amount) VALUES ('orphan-payment','missing-order','CASH','42'); INSERT INTO inventory(id,product_id,shop_id,quantity) VALUES ('stock','missing-product','shop',3); INSERT INTO stock_movements(id,product_id,shop_id,type,quantity,quantity_before,quantity_after) VALUES ('movement','missing-product','shop','IN',3,0,3);");
 return {SQL,db};
}
test('repair preserves valid sales and stock, quarantines orphans verbatim and keeps placeholders inactive',async()=>{
 const {db}=await fixture();try{
  const originalPayment=db.exec("SELECT * FROM payments WHERE id='orphan-payment'")[0];
  const summary=repairReferences(db,'fixture-sha');
  assert.equal(summary.archivedProducts,1);assert.equal(summary.orphanOrderItems,1);assert.equal(summary.orphanPayments,1);assert.equal(summary.orphanPaymentAmount,42);assert.equal(summary.clearedMissingCashiers,1);
  assert.equal(db.exec('PRAGMA foreign_key_check').length,0);
  assert.equal(scalar(db,'SELECT COUNT(*) FROM orders'),1);assert.equal(Number(scalar(db,'SELECT total_amount FROM orders')),100);
  assert.equal(scalar(db,'SELECT quantity FROM inventory'),3);assert.equal(scalar(db,'SELECT COUNT(*) FROM stock_movements'),1);
  assert.equal(scalar(db,"SELECT is_active FROM products WHERE id='missing-product'"),0);
  const archived=JSON.parse(scalar(db,"SELECT row_json FROM database_repair_records WHERE table_name='payments'"));
  assert.deepEqual(archived,Object.fromEntries(originalPayment.columns.map((key,i)=>[key,originalPayment.values[0][i]])));
  assert.equal(JSON.parse(scalar(db,"SELECT row_json FROM database_repair_records WHERE table_name='orders'")).cashier_id,'missing-cashier');
  assert.equal(scalar(db,'SELECT COUNT(*) FROM users'),0);migrateDatabase(db);assert.equal(db.exec('PRAGMA foreign_key_check').length,0);
 }finally{db.close()}
});
test('unsupported orphan relationships abort without producing a partial repair',async()=>{
 const {db}=await fixture();try{
  db.run("CREATE TABLE unknown_records(id TEXT PRIMARY KEY,shop_id TEXT REFERENCES shops(id)); INSERT INTO unknown_records VALUES ('unknown','missing-shop');");
  assert.throws(()=>repairReferences(db,'fixture-sha'),/Unsupported/);
  assert.equal(scalar(db,"SELECT COUNT(*) FROM sqlite_master WHERE name='database_repair_records'"),0);
  assert.equal(scalar(db,'SELECT COUNT(*) FROM payments'),1);
 }finally{db.close()}
});
test('candidate preparation leaves source unchanged and restore rejects a changed source until a new repair is reviewed',async()=>{
 const {db}=await fixture();const directory=fs.mkdtempSync(path.join(os.tmpdir(),'pos-repair-'));
 const original=path.join(directory,'original.db'),candidate=path.join(directory,'candidate.db');
 try{
  const bytes=Buffer.from(db.export());db.close();fs.writeFileSync(original,bytes);
  const report=await prepareRepair(original,candidate);
  assert.equal(report.requiresOwnerApproval,true);assert.ok(fs.readFileSync(original).equals(bytes),'Source bytes changed');
  assert.ok(fs.readFileSync(candidate+'.source-preserved.db').equals(bytes),'Preserved copy differs from source');await verifyBackup(candidate);
  await assert.rejects(prepareRepair(original,candidate),/already exists/);
  fs.writeFileSync(original,Buffer.from('newer data'));
  await assert.rejects(restoreBackup(candidate,original),/changed after repair preparation/);
  assert.equal(fs.readFileSync(original,'utf8'),'newer data');assert.equal(fs.existsSync(original+'.owner'),false);
  fs.writeFileSync(original,bytes);const restored=await restoreBackup(candidate,original);
  assert.ok(fs.readFileSync(restored.preserved).equals(bytes),'Restore failed to preserve original bytes');
 }finally{for(const name of fs.readdirSync(directory))fs.unlinkSync(path.join(directory,name));fs.rmdirSync(directory)}
});

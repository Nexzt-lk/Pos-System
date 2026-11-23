const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const ts=require('typescript'),init=require('sql.js');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,f);
const database=path.resolve(__dirname,'../electron/db/database.ts');
require.cache[database]={id:database,filename:database,loaded:true,exports:{getDatabase:async()=>{throw new Error('Tests must use an isolated database')}}};
const {migrateDatabase}=require('../electron/db/migrations.ts');
const {createStore}=require('../electron/db/store.ts');
const {saveInventoryOperation}=require('../electron/db/repositories/inventoryOperations.ts');
const {authorizeInput}=require('../electron/services/ipcAuthorization.ts');
async function fixture(){
 const SQL=await init(),raw=new SQL.Database();migrateDatabase(raw);
 raw.run("INSERT INTO shops(id,name,branch_code) VALUES ('shop','Shop','S'); INSERT INTO products(id,shop_id,item_code,name,price,cost_price) VALUES ('p','shop','P','Product','10.00','5.00'); INSERT INTO inventory(id,product_id,shop_id,quantity) VALUES ('i','p','shop',10);");
 let writes=0,fail=false;const db=createStore(SQL,raw,'isolated-test',()=>{if(fail)throw new Error('disk full');writes++});
 const request=()=>({operationId:crypto.randomUUID(),shopId:'shop',doneBy:'manager',productId:'p',type:'IN',quantity:2,price:12,costPrice:6,costPerUnit:6});
 return {db,SQL,request,writes:()=>writes,fail:()=>{fail=true}};
}
const count=(db,table)=>db.queryOne('SELECT COUNT(*) n FROM '+table).n;
test('opening stock is applied once, generated IDs are durable, and replay survives restart',async()=>{
 const f=await fixture();
 try{
  const r={...f.request(),productId:undefined,newProduct:{name:'New cake',price:12,costPrice:6,unit:'pcs'},quantity:10};
  const result=saveInventoryOperation(f.db,r);
  assert.equal(result.quantityBefore,0);assert.equal(result.quantityAfter,10);
  assert.equal(f.writes(),1);assert.equal(count(f.db,'stock_movements'),1);assert.equal(count(f.db,'expenses'),1);
  const bytes=f.db.db.export(),reopened=createStore(f.SQL,new f.SQL.Database(bytes),'reopened',()=>{});
  try{assert.deepEqual(saveInventoryOperation(reopened,r),result);assert.equal(count(reopened,'products'),2);assert.equal(count(reopened,'stock_movements'),1);assert.equal(count(reopened,'expenses'),1);}
  finally{reopened.db.close()}
  assert.equal(f.db.queryOne('SELECT quantity FROM inventory WHERE product_id=?',[result.productId]).quantity,10);
 }finally{f.db.db.close()}
});
test('price and stock commit together; replay cannot change details or add expense twice',async()=>{
 const f=await fixture();try{
  const r=f.request(),result=saveInventoryOperation(f.db,r);
  assert.equal(result.quantityAfter,12);assert.equal(f.db.queryOne("SELECT price FROM products WHERE id='p'").price,12);
  assert.deepEqual(saveInventoryOperation(f.db,r),result);
  assert.throws(()=>saveInventoryOperation(f.db,{...r,quantity:3}),/different details/);
  assert.equal(count(f.db,'expenses'),1);assert.equal(f.db.queryOne("SELECT quantity FROM inventory WHERE product_id='p'").quantity,12);
 }finally{f.db.db.close()}
});
test('failure at price, movement, expense or retry record rolls back the entire inventory operation',async()=>{
 for(const [table,event] of [['products','UPDATE'],['stock_movements','INSERT'],['expenses','INSERT'],['inventory_operations','INSERT']]){
  const f=await fixture();try{
   f.db.exec('CREATE TRIGGER fail_inventory BEFORE '+event+' ON '+table+" BEGIN SELECT RAISE(ABORT,'injected failure'); END;");
   const r=f.request();assert.throws(()=>saveInventoryOperation(f.db,r),/injected failure/);
   assert.equal(f.db.queryOne("SELECT price FROM products WHERE id='p'").price,10);
   assert.equal(f.db.queryOne("SELECT quantity FROM inventory WHERE product_id='p'").quantity,10);
   for(const t of ['expenses','stock_movements','inventory_operations','sync_queue'])assert.equal(count(f.db,t),0);
   f.db.exec('DROP TRIGGER fail_inventory');assert.equal(saveInventoryOperation(f.db,r).quantityAfter,12);
  }finally{f.db.db.close()}
 }
});
test('failed opening-stock expense removes the new product and allows the same operation to retry',async()=>{
 const f=await fixture();try{
  const r={...f.request(),productId:undefined,newProduct:{name:'New cake',price:12,costPrice:6,unit:'pcs'}};
  f.db.exec("CREATE TRIGGER fail_opening BEFORE INSERT ON expenses BEGIN SELECT RAISE(ABORT,'expense failed'); END;");
  assert.throws(()=>saveInventoryOperation(f.db,r),/expense failed/);assert.equal(count(f.db,'products'),1);assert.equal(count(f.db,'inventory'),1);
  f.db.exec('DROP TRIGGER fail_opening');assert.equal(saveInventoryOperation(f.db,r).quantityAfter,2);
 }finally{f.db.db.close()}
});
test('disk failure restores stock, prices and operation receipt',async()=>{
 const f=await fixture();try{f.fail();assert.throws(()=>saveInventoryOperation(f.db,f.request()),/disk full/);
 assert.equal(f.db.queryOne("SELECT quantity FROM inventory WHERE product_id='p'").quantity,10);
 assert.equal(f.db.queryOne("SELECT price FROM products WHERE id='p'").price,10);assert.equal(count(f.db,'inventory_operations'),0);
 }finally{f.db.db.close()}
});
test('inventory operation rejects invalid quantities, shop access, inactive suppliers and cashier permissions',async()=>{
 const f=await fixture();try{
  f.db.run("INSERT INTO suppliers(id,shop_id,name,is_active) VALUES ('inactive','shop','Inactive supplier',0)");
  for(const change of [{supplierId:'inactive'},{quantity:-1},{quantity:0},{quantity:0.0001},{price:-1},{shopId:'other'},{type:'SALE'},{supplierId:'foreign'}]) assert.throws(()=>saveInventoryOperation(f.db,{...f.request(),...change}));
  const user={id:'manager',role:'manager',shop_id:'shop'};
  assert.equal(authorizeInput(f.db,'db:save-inventory-operation',user,f.request()).doneBy,'manager');
  assert.throws(()=>authorizeInput(f.db,'db:save-inventory-operation',{...user,role:'cashier'},f.request()),/Permission denied/);
  assert.throws(()=>authorizeInput(f.db,'db:save-inventory-operation',user,{...f.request(),shopId:'other'}),/Cross-shop/);
  assert.equal(count(f.db,'stock_movements'),0);
 }finally{f.db.db.close()}
});
test('zero opening stock creates a product without movement or expense; zero cost stays zero',async()=>{
 const f=await fixture();try{
  const r={...f.request(),productId:undefined,newProduct:{name:'Empty cake',price:12,costPrice:0,unit:'pcs'},quantity:0};
  const result=saveInventoryOperation(f.db,r);assert.equal(result.quantityAfter,0);assert.equal(count(f.db,'stock_movements'),0);
  const free={...f.request(),costPrice:0,costPerUnit:0,totalCost:0};saveInventoryOperation(f.db,free);
  assert.equal(f.db.queryOne("SELECT cost_price FROM products WHERE id='p'").cost_price,0);assert.equal(count(f.db,'expenses'),0);
 }finally{f.db.db.close()}
});

test('form adapter converts display weights without creating stock or generating catalog codes',()=>{
 const {inventoryFormRequest}=require('../src/features/inventory/inventoryForm.ts');
 const context={operationId:crypto.randomUUID(),shopId:'shop',entryMode:'NEW',movementWeightMode:'kg',newProductWeightMode:'kg',movementEntryMode:'weight',priceBasis:'cost',products:[],categories:[],suppliers:[]};
 const request=inventoryFormRequest({type:'IN',new_name:'Cake',new_unit:'g',new_price:10,new_weight_kg:1,new_weight_g:250},context);
 assert.equal(request.quantity,1250);assert.equal(request.newProduct.barcode,undefined);assert.equal(request.newProduct.initialStock,undefined);
 const product={id:'p',name:'Cake',unit:'kg',track_inventory:true,price:10,cost_price:5};
 const existing=inventoryFormRequest({type:'IN',product_id:'p',weight_kg:1,weight_g:250,price:10,cost_price:5},{...context,entryMode:'EXISTING',products:[product]});
 assert.equal(existing.quantity,1.25);assert.equal(existing.price,undefined);assert.equal(existing.costPrice,undefined);
 const free=inventoryFormRequest({type:'IN',product_id:'p',quantity:1,price:0,cost_price:0},{...context,entryMode:'EXISTING',products:[product]});
 assert.equal(free.price,0);assert.equal(free.costPrice,0);
});

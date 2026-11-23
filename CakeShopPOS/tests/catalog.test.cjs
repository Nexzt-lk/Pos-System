const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const ts=require('typescript'),init=require('sql.js');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,f);
let activeDb;
const dbPath=path.resolve(__dirname,'../electron/db/database.ts');
require.cache[dbPath]={id:dbPath,filename:dbPath,loaded:true,exports:{getDatabase:async()=>activeDb}};
const httpCalls=[];
let respond=async()=>{throw new Error('HTTP should not be used')};
const http=Object.fromEntries(['get','post','put','delete'].map(method=>[method,async(...args)=>{httpCalls.push([method,...args]);return respond(method,...args)}]));
const client=path.resolve(__dirname,'../src/api/apiClient.ts');
require.cache[client]={id:client,filename:client,loaded:true,exports:{apiClient:http}};
const {productsApi}=require('../src/api/productsApi.ts');
const {shopsApi}=require('../src/api/shopsApi.ts');
const {loadProductCatalog}=require('../src/api/catalogApi.ts');
const {productFormRequest}=require('../src/features/products/productForm.ts');
const {upsertProduct,productRepo}=require('../electron/db/repositories/productRepo.ts');
const {categoryRepo}=require('../electron/db/repositories/categoryRepo.ts');
const {createCatalogProduct}=require('../electron/db/repositories/catalogCommands.ts');
const {getShop,updateShop}=require('../electron/db/repositories/shopRepo.ts');
const {authorizeInput}=require('../electron/services/ipcAuthorization.ts');
const {migrateDatabase}=require('../electron/db/migrations.ts');
const {createStore}=require('../electron/db/store.ts');
async function fixture(){const SQL=await init(),raw=new SQL.Database();migrateDatabase(raw);
 raw.run("INSERT INTO shops(id,name,branch_code) VALUES ('shop','First','S'),('other','Other','O');");
 const db=createStore(SQL,raw,'isolated-catalog-test',()=>{});activeDb=db;return db;
}
const draft={operationId:crypto.randomUUID(),name:'Cake',price:10,costPrice:0,unit:'pcs',trackInventory:true,initialStock:2,shopId:'shop'};
const shopDraft={name:'Updated shop',branchCode:'S',currency:'lkr',receiptFooter:'Thank you'};
test('browser product update and catalog reads reject backend errors instead of reporting success or empty lists',async()=>{
 delete global.window;httpCalls.length=0;respond=async()=>{throw new Error('HTTP rejected')};
 await assert.rejects(productsApi.update('p',{...draft,isActive:true}),/HTTP rejected/);
 await assert.rejects(productsApi.create(draft),/HTTP rejected/);
 await assert.rejects(productsApi.delete('p'),/HTTP rejected/);
 await assert.rejects(loadProductCatalog('shop'),/HTTP rejected/);
 assert.equal(httpCalls[0][0],'put');
});
test('desktop catalog uses only IPC, returns stored IDs and codes, and preserves zero costs',async()=>{
 const db=await fixture();const previous=global.window;httpCalls.length=0;
 try{
  let payload;
  global.window={electronAPI:{createProduct:async data=>{payload=data;return createCatalogProduct(db,{...data,shopId:'shop',doneBy:'manager'})},upsertProduct:async data=>upsertProduct(db,{...data,shop_id:'shop'})}};
  const saved=await productsApi.create(draft);
  assert.equal(payload.id,undefined);assert.equal(payload.item_code,undefined);
  assert.ok(saved.id);assert.equal(saved.itemCode,'GEN-0001');assert.equal(saved.costPrice,0);assert.equal(saved.currentStock,2);
  await productsApi.update(saved.id,{...draft,barcode:'new-barcode',isActive:true});
  assert.equal(db.queryOne('SELECT item_code FROM products WHERE id=?',[saved.id]).item_code,saved.itemCode);
  global.window.electronAPI.upsertProduct=async()=>{throw new Error('disk unavailable')};
  await assert.rejects(productsApi.update(saved.id,{...draft,isActive:true}),/disk unavailable/);
  assert.equal(httpCalls.length,0);
 }finally{global.window=previous;db.db.close()}
});
test('saved product and category names use consistent capitalization without changing codes',async()=>{
 const db=await fixture();
 try {
  await categoryRepo.upsert({id:'cake',shop_id:'shop',name:'  cHoCoLate   caKes  ',code_prefix:'CAKE'});
  assert.equal(db.queryOne('SELECT name FROM categories WHERE id=?',['cake']).name,'Chocolate Cakes');
  const saved=upsertProduct(db,{shop_id:'shop',category_id:'cake',name:'  darK   chocolate   sliCe  ',price:10,barcode:'abC-123',track_inventory:false});
  const row=db.queryOne('SELECT name,item_code,barcode FROM products WHERE id=?',[saved.id]);
  assert.equal(row.name,'Dark Chocolate Slice');
  assert.equal(row.item_code,'CAKE-0001');
  assert.equal(row.barcode,'abC-123');
 } finally {db.db.close()}
});
test('category SKUs increment per shop and leave saved codes unchanged',async()=>{
 const db=await fixture();
 try {
  db.run("INSERT INTO categories(id,name,code_prefix) VALUES ('cake','Cakes','CAKE')");
  const make=(shopId,name)=>upsertProduct(db,{shop_id:shopId,category_id:'cake',name,price:10,track_inventory:false});
  const first=make('shop','Slice');
  const second=make('shop','Muffin');
  const other=make('other','Tart');
  assert.equal(first.item_code,'CAKE-0001');
  assert.equal(second.item_code,'CAKE-0002');
  assert.equal(other.item_code,'CAKE-0001');
  upsertProduct(db,{id:first.id,shop_id:'shop',category_id:'cake',name:'Updated Slice',price:12,track_inventory:false});
  assert.equal(db.queryOne('SELECT item_code FROM products WHERE id=?',[first.id]).item_code,'CAKE-0001');
  upsertProduct(db,{id:second.id,shop_id:'shop',is_active:0});
  assert.equal(make('shop','Brownie').item_code,'CAKE-0003');
 } finally { db.db.close() }
});
test('product queries require shop scope and distinguish active from archived products',async()=>{
 const db=await fixture();try{
  const product=upsertProduct(db,{shop_id:'shop',name:'Cake',price:10,track_inventory:true,min_quantity:0,initialStock:1.25});
  assert.equal(db.queryOne('SELECT min_quantity FROM inventory').min_quantity,0);
  upsertProduct(db,{id:product.id,shop_id:'shop',is_active:0});
  assert.equal((await productRepo.getByShopId('shop')).length,0);
  assert.equal((await productRepo.getByShopId('shop',true)).length,1);
  assert.equal((await productRepo.getByShopId('other',true)).length,0);
  await assert.rejects(productRepo.getByShopId(),/Shop is required/);
  for(const quantity of [-1,0.0001,1000001]) assert.throws(()=>upsertProduct(db,{shop_id:'shop',name:'Invalid stock',price:1,initialStock:quantity}));
  const cashier={id:'c',role:'cashier',shop_id:'shop'};
  assert.throws(()=>authorizeInput(db,'db:get-products',cashier,{includeInactive:true}),/Permission denied/);
  assert.throws(()=>authorizeInput(db,'db:get-products',{...cashier,role:'manager'},{shopId:'other'}),/Cross-shop/);
 }finally{db.db.close()}
});
test('shop IPC enforces role and shop; local update is atomic with its audit queue record',async()=>{
 const db=await fixture();try{
  const manager={id:'m',role:'manager',shop_id:'shop'};
  const authorized=authorizeInput(db,'db:update-shop-current',manager,shopDraft);
  assert.equal(authorized.shopId,'shop');
  assert.throws(()=>authorizeInput(db,'db:update-shop-current',{...manager,role:'cashier'},shopDraft),/Permission denied/);
  assert.throws(()=>authorizeInput(db,'db:update-shop-current',manager,{...shopDraft,shopId:'other'}),/Cross-shop/);
  for(const input of [{name:''},{branchCode:'bad-code'},{currency:'rupee'},{receiptFooter:'x'.repeat(1001)}])assert.throws(()=>updateShop(db,'shop',{...shopDraft,...input}));
  assert.throws(()=>getShop(db,'missing'),/not configured/);assert.throws(()=>updateShop(db,'missing',shopDraft),/not configured/);
  db.exec("CREATE TRIGGER reject_shop_queue BEFORE INSERT ON sync_queue BEGIN SELECT RAISE(ABORT,'queue rejected'); END");
  assert.throws(()=>updateShop(db,'shop',shopDraft),/queue rejected/);assert.equal(getShop(db,'shop').name,'First');
  db.exec('DROP TRIGGER reject_shop_queue');
  assert.equal(updateShop(db,'shop',shopDraft).currency,'LKR');assert.equal(getShop(db,'other').name,'Other');
 }finally{db.db.close()}
});
test('shop adapter selects the desktop store offline and propagates failures without HTTP fallback',async()=>{
 const previous=global.window;httpCalls.length=0;
 try{
  global.window={electronAPI:{updateCurrentShop:async data=>({id:'shop',...data}),getCurrentShop:async()=>({id:'shop',...shopDraft})}};
  assert.equal((await shopsApi.updateCurrent(shopDraft)).id,'shop');assert.equal((await shopsApi.getCurrent()).id,'shop');
  global.window.electronAPI.updateCurrentShop=async()=>{throw new Error('write rejected')};
  await assert.rejects(shopsApi.updateCurrent(shopDraft),/write rejected/);assert.equal(httpCalls.length,0);
  delete global.window;respond=async()=>{throw new Error('server rejected')};
  await assert.rejects(shopsApi.updateCurrent(shopDraft),/server rejected/);assert.equal(httpCalls.length,1);
 }finally{global.window=previous}
});
test('product form maps display quantities and preserves the existing image without allocating catalog identifiers',()=>{
 const values={name:' Cake ',unit:'g',price:10,cost_price:0,track_inventory:true,initial_stock_kg:1,initial_stock_g:250};
 const input=productFormRequest(values,'shop','kg',[]);
 assert.equal(input.initialStock,1250);assert.equal(input.name,'Cake');assert.equal(input.itemCode,undefined);assert.equal(input.barcode,undefined);assert.equal(input.costPrice,0);
 assert.equal(productFormRequest({...values,track_inventory:false},'shop','kg',[]).initialStock,0);
 const updated=productFormRequest(values,'shop','kg',[],{image_path:'products/original.png'});
 assert.equal(updated.initialStock,0);assert.equal(updated.imagePath,'products/original.png');
});

test('catalog creation audits opening stock once, rolls back failures and preserves untracked products',async()=>{
 const db=await fixture();try{
  const request={...draft,operationId:crypto.randomUUID(),shopId:'shop',doneBy:'manager',minStockAlert:0};
  db.exec("CREATE TRIGGER reject_catalog_movement BEFORE INSERT ON stock_movements BEGIN SELECT RAISE(ABORT,'movement failed'); END");
  assert.throws(()=>createCatalogProduct(db,request),/movement failed/);
  assert.equal(db.queryOne('SELECT COUNT(*) n FROM products').n,0);
  assert.equal(db.queryOne('SELECT COUNT(*) n FROM inventory_operations').n,0);
  db.exec('DROP TRIGGER reject_catalog_movement');
  const saved=createCatalogProduct(db,request);
  assert.equal(createCatalogProduct(db,request).id,saved.id);
  assert.equal(db.queryOne('SELECT COUNT(*) n FROM stock_movements').n,1);
  assert.equal(db.queryOne('SELECT COUNT(*) n FROM expenses').n,0);
  assert.equal(db.queryOne('SELECT min_quantity FROM inventory WHERE product_id=?',[saved.id]).min_quantity,0);
  assert.throws(()=>createCatalogProduct(db,{...request,price:11}),/different details/);
  const untracked=createCatalogProduct(db,{...request,operationId:crypto.randomUUID(),trackInventory:false,initialStock:0});
  assert.equal(untracked.track_inventory,0);assert.equal(untracked.current_stock,0);
  assert.throws(()=>createCatalogProduct(db,{...request,operationId:crypto.randomUUID(),trackInventory:false}),/Untracked products/);
  const manager={id:'manager',role:'manager',shop_id:'shop'};
  assert.equal(authorizeInput(db,'db:create-product',manager,request).doneBy,'manager');
  assert.throws(()=>authorizeInput(db,'db:upsert-product',manager,{name:'Bypass',price:1}),/Record not found/);
  assert.throws(()=>authorizeInput(db,'db:upsert-product',manager,{name:'Bypass',price:1,data:{id:saved.id,name:'Bypass',price:1}}),/Record not found/);
  assert.throws(()=>upsertProduct(db,{id:saved.id,shop_id:'shop',name:'Bypass stock',price:10,track_inventory:true,initialStock:100}),/inventory operation/);
  assert.equal(db.queryOne('SELECT quantity FROM inventory WHERE product_id=?',[saved.id]).quantity,2);
  assert.throws(()=>authorizeInput(db,'db:create-product',{...manager,role:'cashier'},request),/Permission denied/);
 }finally{db.db.close()}
});

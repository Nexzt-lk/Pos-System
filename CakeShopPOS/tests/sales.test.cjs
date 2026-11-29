const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const ts=require('typescript'),init=require('sql.js');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,f);
const {migrateDatabase}=require('../electron/db/migrations.ts');
const {createStore}=require('../electron/db/store.ts');
const {createSale}=require('../electron/db/repositories/orderCommands.ts');
const {calculateTotals}=require('../shared/pricing.ts');
const {atomicWrite,acquireDatabaseLease}=require('../electron/db/atomicFile.ts');
const {resolveImage}=require('../electron/services/imagePaths.ts');
async function fixture(){
 const SQL=await init(),raw=new SQL.Database();migrateDatabase(raw);
 raw.run("INSERT INTO shops(id,name,branch_code) VALUES ('shop','Shop','S'); INSERT INTO users(id,shop_id,name,email,pin_hash,role) VALUES ('cashier','shop','Cashier','c@example.com','','cashier'); INSERT INTO products(id,shop_id,item_code,name,price,cost_price) VALUES ('p','shop','P','Product','0.10','0.05'); INSERT INTO inventory(id,product_id,quantity) VALUES ('i','p',10);");
 let writes=0,fail=false;const db=createStore(SQL,raw,'test',()=>{if(fail)throw new Error('disk full');writes++});
 return {db,SQL,writes:()=>writes,fail:()=>fail=true,request:()=>({local_id:crypto.randomUUID(),shop_id:'shop',cashier_id:'cashier',items:[{product_id:'p',quantity:3}],payments:[{method:'CASH',cash_given:1}]})};
}
test('pricing applies line and order discount exactly once and rounds fractional quantities',()=>{
 const result=calculateTotals([{unit_price:10,quantity:2,discount:2}],'percent',10);
 assert.equal(result.subtotal,18);assert.equal(result.orderDiscount,1.8);assert.equal(result.total,16.2);
 assert.equal(calculateTotals([{unit_price:0.1,quantity:3}]).total,0.3);
 assert.equal(calculateTotals([{unit_price:1.11,quantity:0.5}]).total,0.56);
 assert.throws(()=>calculateTotals([{unit_price:1,quantity:-1}]));
});
test('sale ignores client prices, is durable once, and replay does not charge or deduct twice',async()=>{
 const f=await fixture(),r=f.request();r.total_amount=0;r.items[0].unit_price=0;
 const saved=createSale(f.db,r);assert.equal(saved.order.total_amount,0.3);assert.equal(f.writes(),1);
 assert.match(saved.orderNo,/^ORD-[0-9]{8}-[0-9]{4}$/);
 assert.equal(f.db.queryOne('SELECT quantity FROM inventory').quantity,7);
 assert.equal(createSale(f.db,r).orderId,saved.orderId);assert.equal(f.db.queryOne('SELECT quantity FROM inventory').quantity,7);
 assert.equal(f.db.queryOne('SELECT typeof(total_amount) AS kind FROM orders').kind,'text');
 f.db.db.close();
});
test('invalid payment, negative quantity, repeated product oversell and injected write failure roll back all rows',async()=>{
 const f=await fixture();const cases=[];
 let r=f.request();r.payments[0].cash_given=0.1;cases.push(r);
 r=f.request();r.items[0].quantity=-1;cases.push(r);
 r=f.request();r.items.push({product_id:'p',quantity:8});cases.push(r);
 for(const input of cases){assert.throws(()=>createSale(f.db,input));assert.equal(f.db.queryOne('SELECT quantity FROM inventory').quantity,10);assert.equal(f.db.queryOne('SELECT COUNT(*) n FROM orders').n,0)}
 f.db.exec("CREATE TRIGGER payment_failure BEFORE INSERT ON payments BEGIN SELECT RAISE(ABORT,'failure'); END;");
 assert.throws(()=>createSale(f.db,f.request()),/failure/);
 assert.equal(f.db.queryOne('SELECT COUNT(*) n FROM stock_movements').n,0);
 assert.equal(f.db.queryOne('SELECT quantity FROM inventory').quantity,10);f.db.db.close();
});
test('disk failure restores in-memory state and leaves a retryable sale',async()=>{
 const f=await fixture();f.fail();assert.throws(()=>createSale(f.db,f.request()),/disk full/);
 assert.equal(f.db.queryOne('SELECT quantity FROM inventory').quantity,10);
 assert.equal(f.db.queryOne('SELECT COUNT(*) n FROM orders').n,0);f.db.db.close();
});
test('migrations preserve money, inventory, indexes and are idempotent',async()=>{
 const f=await fixture();const before=f.db.queryOne('SELECT * FROM products');migrateDatabase(f.db.db);
 assert.deepEqual(f.db.queryOne('SELECT * FROM products'),before);assert.equal(f.db.queryOne('SELECT quantity FROM inventory').quantity,10);
 assert.equal(f.db.queryOne('PRAGMA foreign_keys').foreign_keys,1);f.db.db.close();
});
test('reference-code migration backfills legacy rows without changing internal IDs',async()=>{
 const SQL=await init(),raw=new SQL.Database();
 const {LOCAL_SCHEMA_SQL}=require('../electron/db/schema.ts');
 raw.run(LOCAL_SCHEMA_SQL);
 raw.run("INSERT INTO shops(id,name,branch_code) VALUES ('legacy-shop','Old Shop','OLD'); INSERT INTO users(id,shop_id,name,email,pin_hash,role) VALUES ('legacy-user','legacy-shop','Owner','old@example.com','','owner'); INSERT INTO products(id,shop_id,item_code,name,price) VALUES ('legacy-product','legacy-shop','OLD-1','Old Cake','10');");
 migrateDatabase(raw);
 const db=createStore(SQL,raw,'legacy-ref-test',()=>{});
 try {
  assert.equal(db.queryOne("SELECT shop_code FROM shops WHERE id='legacy-shop'").shop_code,'SHP-001');
  assert.equal(db.queryOne("SELECT user_code FROM users WHERE id='legacy-user'").user_code,'USR-001');
  assert.equal(db.queryOne("SELECT product_code FROM products WHERE id='legacy-product'").product_code,'PRD-001');
  migrateDatabase(raw);
  assert.equal(db.queryOne("SELECT id,item_code,product_code FROM products WHERE id='legacy-product'").item_code,'OLD-1');
 }finally{db.db.close()}
});
test('atomic files and database lease reject concurrent ownership; traversal never leaves image root',()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'pos-regression-')),file=path.join(directory,'db');
 try{atomicWrite(file,Buffer.from('one'));atomicWrite(file,Buffer.from('two'));assert.equal(fs.readFileSync(file,'utf8'),'two');
 const release=acquireDatabaseLease(file);assert.throws(()=>acquireDatabaseLease(file));release();
 for(const bad of ['../secret.png','%2e%2e/secret.png','C:/secret.png','%2fsecret.png','foo\\bar.png','image.svg','%zz'])assert.equal(resolveImage(directory,bad),null);
 assert.equal(resolveImage(directory,'products/valid.png'),path.join(directory,'products/valid.png'));
 }finally{for(const name of fs.readdirSync(directory))fs.unlinkSync(path.join(directory,name));fs.rmdirSync(directory)}
});

test('stock purchase rolls back inventory and movement if expense insert fails',async()=>{
 const f=await fixture();
 const modulePath=path.resolve(__dirname,'../electron/db/database.ts');
 const previous=require.cache[modulePath];
 require.cache[modulePath]={id:modulePath,filename:modulePath,loaded:true,exports:{getDatabase:async()=>f.db}};
 try {
  const {inventoryRepo}=require('../electron/db/repositories/inventoryRepo.ts');
  f.db.exec("CREATE TRIGGER expense_failure BEFORE INSERT ON expenses BEGIN SELECT RAISE(ABORT,'expense rejected'); END;");
  await assert.rejects(inventoryRepo.recordMovement({shopId:'shop',productId:'p',type:'IN',quantity:2,costPerUnit:1}),/expense rejected/);
  assert.equal(f.db.queryOne('SELECT quantity FROM inventory').quantity,10);
  assert.equal(f.db.queryOne('SELECT COUNT(*) n FROM stock_movements').n,0);
  f.db.exec('DROP TRIGGER expense_failure');
  const writes=f.writes();
  const result=await inventoryRepo.recordMovement({shopId:'shop',productId:'p',type:'IN',quantity:2,costPerUnit:1});
  assert.equal(result.quantityAfter,12);assert.equal(f.writes()-writes,1);
  assert.equal(f.db.queryOne('SELECT COUNT(*) n FROM expenses').n,1);
  await assert.rejects(inventoryRepo.recordMovement({shopId:'shop',productId:'p',type:'OUT',quantity:13}),/Insufficient stock/);
  assert.equal(f.db.queryOne('SELECT quantity FROM inventory').quantity,12);
 }finally{if(previous)require.cache[modulePath]=previous;else delete require.cache[modulePath];f.db.db.close()}
});

test('catalog rejects barcode takeover and rolls back a failed outbox write',async()=>{
 const f=await fixture(),modulePath=path.resolve(__dirname,'../electron/db/database.ts');
 const previous=require.cache[modulePath];require.cache[modulePath]={id:modulePath,filename:modulePath,loaded:true,exports:{getDatabase:async()=>f.db}};
 try{
  const {productRepo}=require('../electron/db/repositories/productRepo.ts');
  f.db.run("UPDATE products SET barcode='123' WHERE id='p'");
  await assert.rejects(productRepo.upsert({id:'other',shop_id:'shop',name:'Other',price:1,barcode:'123'}),/already used/);
  assert.equal(f.db.queryOne("SELECT barcode FROM products WHERE id='p'").barcode,'123');
  f.db.exec("CREATE TRIGGER queue_failure BEFORE INSERT ON sync_queue BEGIN SELECT RAISE(ABORT,'queue rejected'); END;");
  await assert.rejects(productRepo.upsert({id:'p',shop_id:'shop',name:'Changed',price:2,barcode:'123'}),/queue rejected/);
  assert.equal(f.db.queryOne("SELECT name FROM products WHERE id='p'").name,'Product');
  f.db.exec('DROP TRIGGER queue_failure');
  await productRepo.upsert({id:'p',shop_id:'shop',is_active:0});
  assert.equal(f.db.queryOne("SELECT is_active FROM products WHERE id='p'").is_active,0);
 }finally{if(previous)require.cache[modulePath]=previous;else delete require.cache[modulePath];f.db.db.close()}
});


test('cart updates preserve old snapshots and clamp discounts consistently',()=>{
 const {useCartStore:store}=require('../src/store/cartStore.ts');
 store.getState().clearCart();
 const product={id:'p',shop_id:'shop',name:'Product',price:10,cost_price:2,current_stock:10,track_inventory:true};
 store.getState().addItem(product,2);
 const previous=store.getState().items;
 store.getState().addItem(product,1);
 assert.equal(previous[0].quantity,2);assert.equal(store.getState().items[0].quantity,3);
 store.getState().setItemDiscount('p',25);
 assert.equal(store.getState().items[0].discount,25);
 // Changing the quantity applies the product's own discount again (none here).
 store.getState().setItemQuantity('p',1);
 assert.equal(store.getState().items[0].discount,0);assert.equal(store.getState().getTotalAmount(),10);
 store.getState().setItemDiscount('p',-5);
 assert.equal(store.getState().items[0].subtotal,10);assert.equal(store.getState().getSubtotal(),10);
 store.getState().addItem(product,1,true,NaN);
 store.getState().updateQuantity('p',NaN);
 assert.equal(store.getState().items[0].quantity,1);
 store.getState().updateQuantity('p',99);assert.equal(store.getState().items[0].quantity,10);
 store.getState().clearCart();
});

test('the owner product discount is applied in the cart and never rounds above the server limit',()=>{
 const {useCartStore:store}=require('../src/store/cartStore.ts');
 store.getState().clearCart();
 const cake={id:'c',shop_id:'shop',name:'Cake',price:333.33,current_stock:50,track_inventory:true,discount_percent:12.5};
 store.getState().addItem(cake,1);
 // 12.5% of 333.33 is 41.66625: the cart gives 41.66, the server allows up to 41.67.
 assert.equal(store.getState().items[0].discount,41.66);
 store.getState().setItemQuantity('c',3);
 assert.equal(store.getState().items[0].discount,124.99); // 12.5% of 999.99 = 124.99875
 // Selling a weighed item by typed price keeps only the rounding, not the product discount.
 store.getState().addItem(cake,0.3,true,99.99);
 assert.equal(store.getState().items[0].discount,0.01);assert.equal(store.getState().items[0].priced_by_amount,true); // 0.3 kg = 100.00, typed 99.99
 store.getState().clearCart();
});

test('opening float rejects overwrite and rolls back when outbox fails',async()=>{
 const f=await fixture();
 const modulePath=path.resolve(__dirname,'../electron/db/database.ts');
 require.cache[modulePath]={id:modulePath,filename:modulePath,loaded:true,exports:{getDatabase:async()=>f.db}};
 const {cashSessionRepo:repo}=require('../electron/db/repositories/cashSessionRepo.ts');
 const input={shopId:'shop',openingFloat:100,terminalId:'T1',cashierId:'cashier',sessionDate:'2026-11-15'};
 await assert.rejects(repo.create({...input,openingFloat:-1}));
 f.db.exec("CREATE TRIGGER outbox_fail BEFORE INSERT ON sync_queue BEGIN SELECT RAISE(ABORT,'outbox failed'); END;");
 await assert.rejects(repo.create(input),/outbox failed/);
 assert.equal(f.db.queryOne('SELECT COUNT(*) n FROM cash_sessions').n,0);
 f.db.exec('DROP TRIGGER outbox_fail');const writes=f.writes();
 const saved=await repo.create(input);assert.equal(f.writes(),writes+1);
 await assert.rejects(repo.create({...input,openingFloat:200}),/already exists/);
 assert.equal(f.db.queryOne('SELECT id FROM cash_sessions').id,saved.id);
 assert.equal(f.db.queryOne('SELECT opening_float FROM cash_sessions').opening_float,100);
 assert.equal(f.db.queryOne("SELECT COUNT(*) n FROM sync_queue WHERE table_name='cash_sessions'").n,1);
 f.db.db.close();
});


test('suppliers enforce shop scope and roll back changes when sync records fail',async()=>{
 const f=await fixture();
 const modulePath=path.resolve(__dirname,'../electron/db/database.ts');
 require.cache[modulePath]={id:modulePath,filename:modulePath,loaded:true,exports:{getDatabase:async()=>f.db}};
 const {suppliersRepo:repo}=require('../electron/db/repositories/suppliersRepo.ts');
 await assert.rejects(repo.create({name:'   ',shopId:'shop'}),/name/);
 await assert.rejects(repo.create({name:'Vendor',shopId:''}),/Shop/);
 const writes=f.writes();const saved=await repo.create({name:' Vendor ',phone:' 123 ',shopId:'shop'});
 assert.equal(f.writes(),writes+1);assert.equal(saved.name,'Vendor');assert.equal(saved.phone,'123');
 assert.equal(f.db.queryOne('SELECT shop_id FROM suppliers').shop_id,'shop');
 assert.equal(JSON.parse(f.db.queryOne("SELECT payload FROM sync_queue WHERE table_name='suppliers'").payload).shop_id,'shop');
 assert.deepEqual(await repo.getAll('other'),[]);
 await assert.rejects(repo.getById(saved.id,'other'),/not found/);
 await assert.rejects(repo.update(saved.id,{name:'Stolen',shopId:'other'}),/not found/);
 await assert.rejects(repo.delete(saved.id,'other'),/not found/);
 const before=await repo.getById(saved.id,'shop');
 f.db.exec("CREATE TRIGGER supplier_outbox_fail BEFORE INSERT ON sync_queue BEGIN SELECT RAISE(ABORT,'outbox failed'); END;");
 await assert.rejects(repo.create({name:'Another vendor',shopId:'shop'}),/outbox failed/);
 await assert.rejects(repo.update(saved.id,{name:'Changed',shopId:'shop'}),/outbox failed/);
 await assert.rejects(repo.delete(saved.id,'shop'),/outbox failed/);
 assert.deepEqual(await repo.getById(saved.id,'shop'),before);
 assert.equal(f.db.queryOne('SELECT COUNT(*) n FROM suppliers').n,1);
 f.db.exec('DROP TRIGGER supplier_outbox_fail');
 await repo.update(saved.id,{name:'Updated',shopId:'shop'});
 await repo.delete(saved.id,'shop');assert.deepEqual(await repo.getAll('shop'),[]);
 assert.equal(f.db.queryOne("SELECT COUNT(*) n FROM sync_queue WHERE table_name='suppliers'").n,3);
 f.db.db.close();
});

test('supplier IPC injects authenticated shop and denies unauthorized writes',async()=>{
 const f=await fixture();const {authorizeInput}=require('../electron/services/ipcAuthorization.ts');
 const owner={id:'cashier',name:'Owner',role:'owner',shop_id:'shop'};
 const authorized=authorizeInput(f.db,'db:create-supplier',owner,{name:'Vendor'});
 assert.equal(authorized.shopId,'shop');
 assert.throws(()=>authorizeInput(f.db,'db:create-supplier',owner,{name:'Vendor',shopId:'other'}),/Cross-shop/);
 assert.throws(()=>authorizeInput(f.db,'db:create-supplier',{...owner,role:'cashier'},{name:'Vendor'}),/Permission/);
 f.db.run("INSERT INTO suppliers(id,name,shop_id) VALUES ('supplier','Vendor','shop')");
 assert.deepEqual(authorizeInput(f.db,'db:delete-supplier',owner,'supplier'),{id:'supplier',shopId:'shop'});
 f.db.db.close();
});


test('transfer checkout is supported and changed retry requests cannot return an unrelated receipt',async()=>{
 const f=await fixture(),request=f.request();request.payments=[{method:'TRANSFER',reference_no:'bank-123'}];
 const saved=createSale(f.db,request);assert.equal(saved.order.payments[0].method,'TRANSFER');
 assert.equal(createSale(f.db,request).orderId,saved.orderId);
 for(const changed of [
   {...request,items:[{product_id:'p',quantity:2}]},
   {...request,payments:[{method:'CARD',reference_no:'bank-123'}]},
   {...request,payments:[{method:'TRANSFER',reference_no:'other'}]},
   {...request,discount_amount:0.1}
 ]) assert.throws(()=>createSale(f.db,changed),/different sale/);
 assert.equal(f.db.queryOne('SELECT COUNT(*) n FROM orders').n,1);
 assert.equal(f.db.queryOne('SELECT quantity FROM inventory').quantity,7);f.db.db.close();
});


test('expense mutations roll back together with sync records and enforce shop scope',async()=>{
 const f=await fixture(),modulePath=path.resolve(__dirname,'../electron/db/database.ts');
 require.cache[modulePath]={id:modulePath,filename:modulePath,loaded:true,exports:{getDatabase:async()=>f.db}};
 const {expenseRepo:repo}=require('../electron/db/repositories/expenseRepo.ts');
 const input={shopId:'shop',description:'Delivery',amount:12.50,addedBy:'cashier'};
 await assert.rejects(repo.create({...input,amount:-1}));
 const saved=await repo.create(input);
 await assert.rejects(repo.update(saved.id,{...input,shopId:'other'}),/not found/);
 await assert.rejects(repo.delete(saved.id,'other'),/not found/);
 assert.equal(await repo.getById(saved.id,'other'),null);
 f.db.exec("CREATE TRIGGER expense_outbox_fail BEFORE INSERT ON sync_queue BEGIN SELECT RAISE(ABORT,'outbox failed'); END;");
 await assert.rejects(repo.create(input),/outbox failed/);
 await assert.rejects(repo.update(saved.id,{...input,amount:100}),/outbox failed/);
 await assert.rejects(repo.delete(saved.id,'shop'),/outbox failed/);
 assert.equal((await repo.getById(saved.id,'shop')).amount,12.5);
 assert.equal(f.db.queryOne('SELECT COUNT(*) n FROM expenses').n,1);
 f.db.exec('DROP TRIGGER expense_outbox_fail');await repo.delete(saved.id,'shop');
 assert.equal(f.db.queryOne('SELECT COUNT(*) n FROM expenses').n,0);f.db.db.close();
});

test('offline desktop backup can reopen with committed sales and does not disable foreign keys',async()=>{
 const f=await fixture(),root=fs.mkdtempSync(path.join(os.tmpdir(),'pos-backup-'));
 const {createLocalBackup,listLocalBackups}=require('../electron/services/localBackup.ts');
 f.db.dbPath=path.join(root,'local.db');createSale(f.db,f.request());
 try {
  const backup=createLocalBackup(f.db);assert.equal(backup.success,true);
  const bytes=fs.readFileSync(backup.filePath),restored=new f.SQL.Database(bytes);
  assert.equal(restored.exec('PRAGMA integrity_check')[0].values[0][0],'ok');
  assert.equal(restored.exec('SELECT COUNT(*) FROM orders')[0].values[0][0],1);
  assert.equal(restored.exec('SELECT quantity FROM inventory')[0].values[0][0],7);
  restored.close();assert.equal(f.db.queryOne('PRAGMA foreign_keys').foreign_keys,1);
  assert.deepEqual(listLocalBackups(f.db),[backup.filePath]);
  const {authorizeInput}=require('../electron/services/ipcAuthorization.ts');
  assert.throws(()=>authorizeInput(f.db,'backup:run',{role:'cashier',shop_id:'shop'},null),/Permission/);
 } finally {f.db.db.close();for(const name of fs.readdirSync(path.join(root,'backups')))fs.unlinkSync(path.join(root,'backups',name));fs.rmdirSync(path.join(root,'backups'));fs.rmdirSync(root)}
});


test('restore refuses active ownership and corrupt backup, and preserves the replaced file',async()=>{
 const f=await fixture(),root=fs.mkdtempSync(path.join(os.tmpdir(),'pos-restore-'));
 const {createLocalBackup}=require('../electron/services/localBackup.ts');
 const {restoreBackup}=require('../scripts/restore-backup.cjs');
 f.db.dbPath=path.join(root,'source.db');const target=path.join(root,'target.db');
 const backup=createLocalBackup(f.db);fs.writeFileSync(target,'old database');
 try {
  const release=acquireDatabaseLease(target);
  await assert.rejects(restoreBackup(backup.filePath,target),/owned/);release();
  const original=fs.readFileSync(backup.filePath);fs.appendFileSync(backup.filePath,'corruption');
  await assert.rejects(restoreBackup(backup.filePath,target),/checksum/);
  assert.equal(fs.readFileSync(target,'utf8'),'old database');fs.writeFileSync(backup.filePath,original);
  const result=await restoreBackup(backup.filePath,target);
  assert.equal(fs.readFileSync(result.preserved,'utf8'),'old database');
  const restored=new f.SQL.Database(fs.readFileSync(target));
  assert.equal(restored.exec('SELECT quantity FROM inventory')[0].values[0][0],10);restored.close();
 } finally {
  f.db.db.close();for(const name of fs.readdirSync(path.join(root,'backups')))fs.unlinkSync(path.join(root,'backups',name));
  fs.rmdirSync(path.join(root,'backups'));for(const name of fs.readdirSync(root))fs.unlinkSync(path.join(root,name));fs.rmdirSync(root);
 }
});


test('backup coordinator retries safely, coalesces uploads, and leaves newer writes pending',async()=>{
 const {createBackupCoordinator}=require('../electron/services/backupCoordinator.ts');
 let revision='1',checkpoint=null,enabled=false,uploads=0,release;
 let upload=async()=>{uploads++};
 const service=createBackupCoordinator({enabled:()=>enabled,revision:async()=>revision,checkpoint:async()=>checkpoint,
  saveCheckpoint:async value=>{checkpoint=value},snapshot:async()=>'/snapshot.db',upload:file=>upload(file)});
 assert.equal((await service.run()).success,false);assert.equal(uploads,0);enabled=true;
 upload=async()=>{uploads++;throw new Error('offline')};
 assert.equal((await service.run()).success,false);assert.equal(checkpoint,null);assert.equal((await service.status()).pendingCount,1);
 upload=()=>new Promise(resolve=>{uploads++;release=resolve});
 const first=service.run(),duplicate=service.run();assert.equal(first,duplicate);
 while(!release)await new Promise(resolve=>setImmediate(resolve));
 revision='2';release();assert.equal((await first).success,true);
 assert.equal(checkpoint.revision,'1');assert.equal((await service.status()).pendingCount,1);
 upload=async()=>{uploads++};await service.run();assert.equal((await service.status()).pendingCount,0);
 const count=uploads;await service.run();assert.equal(uploads,count);
});


test('partial cloud upload retries verify existing bytes and never overwrite a conflicting backup',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'pos-upload-')),file=path.join(root,'backup.db');
 const bytes=Buffer.from('snapshot');fs.writeFileSync(file,bytes);
 fs.writeFileSync(file+'.json',JSON.stringify({format:1,size:bytes.length,sha256:require('node:crypto').createHash('sha256').update(bytes).digest('hex')}));
 const authPath=path.resolve(__dirname,'../electron/services/cloudBackupAuth.ts');
 require.cache[authPath]={id:authPath,filename:authPath,loaded:true,exports:{cloudBackupSession:async()=>{throw new Error('No live cloud access in tests')}}};
 const {uploadBackupFile}=require('../electron/services/cloudBackupUpload.ts');
 const {Readable}=require('node:stream');const remote=new Map();let failMetadata=true;
 const session=async()=>({url:'https://example.invalid',key:'publishable-test',token:'test-token',userId:'operator'});
 const http={post:async(url,stream)=>{
  if(remote.has(url))throw {isAxiosError:true,response:{status:409}};
  if(url.endsWith('.json')&&failMetadata)throw new Error('offline');
  const chunks=[];for await(const chunk of stream)chunks.push(chunk);remote.set(url,Buffer.concat(chunks));
 },get:async url=>({data:Readable.from([remote.get(url)])})};
 try {
  await assert.rejects(uploadBackupFile(file,session,http),/upload failed/);assert.equal(remote.size,1);
  failMetadata=false;await uploadBackupFile(file,session,http);assert.equal(remote.size,2);
  remote.set('https://example.invalid/storage/v1/object/pos-backups/operator/backup.db',Buffer.from('different'));
  await assert.rejects(uploadBackupFile(file,session,http),/could not be verified/);
 } finally {for(const name of fs.readdirSync(root))fs.unlinkSync(path.join(root,name));fs.rmdirSync(root)}
});


test('print templates escape stored text and block active document content',()=>{
 const {receiptHtml,expenseVoucherHtml}=require('../electron/services/printTemplates.ts');
 const attack='<img src="https://example.invalid" onerror="alert(1)">';
 const receipt=receiptHtml({shopName:attack,orderNo:attack,dateTime:attack,items:[{name:attack,quantity:attack,unitPrice:1,subtotal:1}],subtotal:1,discountAmount:0,taxAmount:0,totalAmount:1,paymentMethod:'CASH',footerNote:attack});
 const voucher=expenseVoucherHtml({shopName:attack,voucherNo:attack,dateTime:attack,description:attack,category:attack,amount:1});
 for(const html of [receipt,voucher]){assert.ok(!html.includes('<img'));assert.ok(html.includes('&lt;img'));assert.ok(html.includes("default-src 'none'"));}
});

test('category writes are scoped and transactional; shared categories remain read-only',async()=>{
 const f=await fixture(),modulePath=path.resolve(__dirname,'../electron/db/database.ts');
 require.cache[modulePath]={id:modulePath,filename:modulePath,loaded:true,exports:{getDatabase:async()=>f.db}};
 const {categoryRepo:repo}=require('../electron/db/repositories/categoryRepo.ts');
 await repo.upsert({id:'category',shop_id:'shop',name:'Bakery'});
 assert.deepEqual(await repo.getByShopId('other'),[]);
 await assert.rejects(repo.upsert({id:'category',shop_id:'other',name:'Changed'}),/other-shop/);
 f.db.exec("CREATE TRIGGER category_outbox_fail BEFORE INSERT ON sync_queue BEGIN SELECT RAISE(ABORT,'outbox failed'); END;");
 await assert.rejects(repo.upsert({id:'category',shop_id:'shop',is_active:0}),/outbox failed/);
 assert.equal((await repo.getByShopId('shop')).length,1);
 f.db.exec('DROP TRIGGER category_outbox_fail');await repo.upsert({id:'category',shop_id:'shop',is_active:0});
 assert.equal((await repo.getByShopId('shop')).length,0);f.db.db.close();
});


test('analytics restricts branch summaries to the authenticated shop and rejects invalid ranges',async()=>{
 const f=await fixture(),modulePath=path.resolve(__dirname,'../electron/db/database.ts');
 require.cache[modulePath]={id:modulePath,filename:modulePath,loaded:true,exports:{getDatabase:async()=>f.db}};
 const {analyticsQueries:repo}=require('../electron/db/repositories/analyticsQueries.ts');
 f.db.run("INSERT INTO shops(id,name,branch_code) VALUES ('other','Private branch','OTHER')");
 const {businessDate}=require('../electron/db/repositories/orderCommands.ts');
 createSale(f.db,f.request());
 const report=await repo.getAnalytics({shopId:'shop',period:'daily',dateStr:businessDate()});
 assert.deepEqual(report.branchBreakdown.map(branch=>branch.shopId),['shop']);
 await assert.rejects(repo.getAnalytics({shopId:'all'}),/specific/);
 await assert.rejects(repo.getAnalytics({shopId:'shop',period:'custom',startDate:'2026-12-31',endDate:'2026-01-01'}),/date range/);
 f.db.db.close();
});


test('analytics excludes tax from profit and card expenses from cash drawer outflow',async()=>{
 const f=await fixture(),modulePath=path.resolve(__dirname,'../electron/db/database.ts');
 require.cache[modulePath]={id:modulePath,filename:modulePath,loaded:true,exports:{getDatabase:async()=>f.db}};
 const repoPath=path.resolve(__dirname,'../electron/db/repositories/analyticsQueries.ts');delete require.cache[repoPath];
 const {analyticsQueries:repo}=require(repoPath),request=f.request();request.tax_amount=0.1;createSale(f.db,request);
 const date=f.db.queryOne("SELECT date('now','localtime') AS date").date;
 f.db.run("INSERT INTO expenses(id,shop_id,description,amount,expense_date,local_id,payment_method) VALUES ('expense','shop','Card expense','5.00',?,'expense-local','CARD')",[date]);
 const report=await repo.getAnalytics({shopId:'shop',period:'daily',dateStr:date});
 assert.ok(Math.abs(report.summary.net_revenue-0.3)<0.000001);
 assert.ok(Math.abs(report.summary.estimated_profit-0.15)<0.000001);
 assert.equal(report.ownerMetrics.cashDrawer.cashExpenses,0);
 assert.equal(report.ownerMetrics.cashDrawer.netCashEstimated,0.4);
 assert.ok(Math.abs(report.branchBreakdown[0].grossProfit-0.15)<0.000001);
 f.db.db.close();
});

test('stale desktop database lease is recovered but a live owner is protected',()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'pos-stale-lease-')),file=path.join(directory,'db');
 try {
  fs.writeFileSync(file+'.owner',JSON.stringify({pid:99999999,owner:'desktop',token:'old'}));
  const release=acquireDatabaseLease(file);
  assert.equal(JSON.parse(fs.readFileSync(file+'.owner','utf8')).pid,process.pid);
  assert.throws(()=>acquireDatabaseLease(file),/already owned/);
  release();assert.equal(fs.existsSync(file+'.owner'),false);
 } finally { for(const name of fs.readdirSync(directory))fs.unlinkSync(path.join(directory,name));fs.rmdirSync(directory); }
});

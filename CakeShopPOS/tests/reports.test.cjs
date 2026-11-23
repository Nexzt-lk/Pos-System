
const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ts=require('typescript'),init=require('sql.js');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,f);
let database;
const modulePath=path.resolve(__dirname,'../electron/db/database.ts');
require.cache[modulePath]={id:modulePath,filename:modulePath,loaded:true,exports:{getDatabase:async()=>database}};
const {migrateDatabase}=require('../electron/db/migrations.ts');
const {createStore}=require('../electron/db/store.ts');
const {createSale}=require('../electron/db/repositories/orderCommands.ts');
const {analyticsQueries}=require('../electron/db/repositories/analyticsQueries.ts');
const {authorizeInput}=require('../electron/services/ipcAuthorization.ts');
const {validateReportDates}=require('../shared/reportDates.ts');
test('report dates reject normalized invalid dates and unbounded or reversed ranges',()=>{
 for(const data of [{dateStr:'2026-02-30'},{dateStr:'2026-1-01'},{period:'yearly'},{period:'custom'},{period:'custom',startDate:'2026-11-02',endDate:'2026-11-01'},{period:'custom',startDate:'2024-01-01',endDate:'2026-01-01'}])assert.throws(()=>validateReportDates(data));
 validateReportDates({period:'custom',startDate:'2024-02-29',endDate:'2024-03-01'});
});
test('staff cannot request inactive products and cashiers cannot query analytics',()=>{
 const user={id:'u',name:'Staff',role:'staff',shop_id:'shop'};
 assert.throws(()=>authorizeInput({},'db:get-products',user,{includeInactive:true}),/Permission/);
 assert.throws(()=>authorizeInput({},'db:get-analytics',{...user,role:'cashier'},{period:'daily'}),/Permission/);
 assert.throws(()=>authorizeInput({},'db:get-analytics',{...user,role:'owner'},{period:'monthly',dateStr:'2026-02-30'}),/date/);
});
test('desktop reports group UTC boundary sales in shop time and preserve cents',async()=>{
 const SQL=await init(),raw=new SQL.Database();migrateDatabase(raw);
 raw.run("INSERT INTO shops(id,name,branch_code) VALUES ('shop','Shop','S'); INSERT INTO users(id,shop_id,name,email,pin_hash,role) VALUES ('cashier','shop','Cashier','c@example.com','','cashier'); INSERT INTO products(id,shop_id,item_code,name,price,cost_price) VALUES ('p','shop','P','Product','0.10','0.05'); INSERT INTO inventory(id,product_id,quantity) VALUES ('i','p',10);");
 database=createStore(SQL,raw,'memory',()=>{});
 try {
   for(const quantity of [1,2]) createSale(database,{local_id:crypto.randomUUID(),shop_id:'shop',cashier_id:'cashier',items:[{product_id:'p',quantity}],payments:[{method:'CASH',cash_given:1}]});
   database.run("UPDATE orders SET created_at='2026-11-20T18:45:00Z'");
   const report=await analyticsQueries.getAnalytics({shopId:'shop',period:'daily',dateStr:'2026-11-21'});
   assert.equal(report.summary.total_orders,2);assert.equal(report.summary.total_revenue,0.3);assert.equal(report.summary.total_items_sold,3);
   const before=await analyticsQueries.getAnalytics({shopId:'shop',period:'daily',dateStr:'2026-11-20'});
   assert.equal(before.summary.total_orders,0);
   const weekly=await analyticsQueries.getAnalytics({shopId:'shop',period:'weekly',dateStr:'2026-11-21'});
   assert.equal(weekly.startDate,'2026-11-15');assert.equal(weekly.endDate,'2026-11-21');
 } finally { database.db.close(); }
});

const httpPath=path.resolve(__dirname,'../src/api/apiClient.ts');
let response,request,fail=false;
require.cache[httpPath]={id:httpPath,filename:httpPath,loaded:true,exports:{apiClient:{get:async(url,options)=>{request={url,options};if(fail)throw Error('API failed');return response;}}}};
const {loadAnalyticsReport}=require('../src/features/reports/analyticsApi.ts');
test('browser custom reports preserve business dates, all-item totals and tax-exclusive profit',async()=>{
 global.window={};
 response={startDate:'2026-11-01',endDate:'2026-11-21',fromDate:'2026-10-31T18:30:00Z',toDate:'2026-11-21T18:30:00Z',totalSales:110,totalTax:10,totalDiscount:5,totalSubtotal:105,totalItemsSold:30,costOfGoodsSold:40,orderCount:2,previousSales:50,previousOrderCount:1,topProducts:[{productName:'Top',quantitySold:10,revenue:60}],timeline:[],dailyBreakdown:[],itemBreakdown:[{productId:'p',productName:'Top',itemCode:'CAKE-0001',categoryName:'Cake',averageUnitPrice:6,averageCostPrice:4,quantity:10,discount:0,revenue:60,cost:40}]};
 try {
  const result=await loadAnalyticsReport({shopId:'shop',period:'custom',selectedDate:'2026-11-21',customStartDate:'2026-11-01',customEndDate:'2026-11-21'});
  assert.deepEqual(request.options.params,{period:'custom',date:'2026-11-21',startDate:'2026-11-01',endDate:'2026-11-21'});
  assert.equal(result.endDate,'2026-11-21');assert.equal(result.summary.total_items_sold,30);
  assert.equal(result.summary.total_subtotal,105);assert.equal(result.summary.estimated_profit,60);assert.equal(result.summary.profit_margin_pct,60);
  assert.equal(result.summary.revenue_growth_pct,120);assert.equal(result.itemBreakdown[0].gross_profit,20);
  fail=true;
  await assert.rejects(()=>loadAnalyticsReport({shopId:'shop',period:'daily',selectedDate:'2026-11-21',customStartDate:'',customEndDate:''}),/API failed/);
 } finally {delete global.window;fail=false;}
});
test('IPC rejects malformed request shapes and invalid bounded filters',()=>{
 const {validateIpcPayload}=require('../electron/services/ipcValidation.ts');
 for(const [channel,payload] of [['db:get-orders',{limit:Infinity}],['db:get-orders',{limit:1.5}],['db:get-expenses',{from:'2026-02-30'}],['db:get-today-cash-session',{}],['printer:print-receipt',{data:{dateTime:'today',orderNo:'ORD-1',shopName:'Shop',subtotal:0,discountAmount:0,taxAmount:0,totalAmount:0,items:[]}}]])
  assert.throws(()=>validateIpcPayload(channel,payload));
 validateIpcPayload('db:get-orders',{limit:25});
});

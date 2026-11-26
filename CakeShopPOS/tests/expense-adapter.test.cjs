
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,f);
const client=path.resolve(__dirname,'../src/api/apiClient.ts');
let httpCalls=0;
const client_api=Object.fromEntries(['get','post','put','delete'].map(method=>[method,async()=>{httpCalls++;throw Error('HTTP rejected');}]));
require.cache[client]={id:client,filename:client,loaded:true,exports:{apiClient:client_api}};
const {expensesApi,normalizeExpense}=require('../src/api/expensesApi.ts');
const row={id:'expense',shop_id:'shop',description:'Ingredients',amount:'1.25',expense_date:'2026-11-21'};
test('expense operations always use the API, even when a desktop bridge exists',async()=>{
 const calls=[],original={...client_api};
 for(const method of ['get','post','put','delete'])client_api[method]=async(url,...rest)=>{calls.push([method,url]);return method==='delete'?undefined:method==='get'&&url==='/expenses'?[row]:row};
 global.window={electronAPI:new Proxy({},{get:()=>{throw new Error('the desktop bridge must not be used for data')}})};
 try {
  assert.equal((await expensesApi.getAll())[0].amount,1.25);
  assert.equal((await expensesApi.create({description:'Ingredients',amount:1.25})).id,'expense');
  assert.equal((await expensesApi.update('expense',{description:'Ingredients',amount:1.25,expenseDate:'2026-11-21'})).id,'expense');
  await expensesApi.delete('expense');
  assert.deepEqual(calls,[['get','/expenses'],['post','/expenses'],['put','/expenses/expense'],['delete','/expenses/expense']]);
 } finally {delete global.window;Object.assign(client_api,original);}
});
test('browser expense errors propagate and malformed data cannot invent IDs or zero amounts',async()=>{
 global.window={};
 try {
  await assert.rejects(()=>expensesApi.getAll(),/HTTP rejected/);
  await assert.rejects(()=>expensesApi.create({description:'Ingredients',amount:1.25}),/HTTP rejected/);
  for(const invalid of [{...row,id:undefined},{...row,amount:undefined},{...row,amount:'invalid'},{...row,expense_date:'2026-02-30'},null])assert.throws(()=>normalizeExpense(invalid));
  assert.equal(normalizeExpense({...row,amount:0}).amount,0);
 } finally {delete global.window;}
});

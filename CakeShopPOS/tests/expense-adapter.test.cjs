
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,f);
const client=path.resolve(__dirname,'../src/api/apiClient.ts');
let httpCalls=0;
require.cache[client]={id:client,filename:client,loaded:true,exports:{apiClient:Object.fromEntries(['get','post','put','delete'].map(method=>[method,async()=>{httpCalls++;throw Error('HTTP rejected');}]))}};
const {expensesApi,normalizeExpense}=require('../src/api/expensesApi.ts');
const row={id:'expense',shop_id:'shop',description:'Ingredients',amount:'1.25',expense_date:'2026-11-21'};
test('desktop expense operations select IPC first and never retry on HTTP',async()=>{
 httpCalls=0;let writes=0;
 global.window={electronAPI:{getExpenses:async()=>[row],createExpense:async()=>{writes++;throw Error('Local write rejected');},updateExpense:async()=>row,deleteExpense:async()=>({success:true})}};
 try {
  assert.equal((await expensesApi.getAll())[0].amount,1.25);
  await assert.rejects(()=>expensesApi.create({description:'Ingredients',amount:1.25}),/Local write rejected/);
  assert.equal((await expensesApi.update('expense',{description:'Ingredients',amount:1.25,expenseDate:'2026-11-21'})).id,'expense');
  await expensesApi.delete('expense');
  assert.equal(httpCalls,0);assert.equal(writes,1);
 } finally {delete global.window;}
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

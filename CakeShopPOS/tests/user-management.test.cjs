const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),init=require('sql.js');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,f);
const {migrateDatabase}=require('../electron/db/migrations.ts');
const {migrateCredentials}=require('../electron/services/authMigration.ts');
const {createStore}=require('../electron/db/store.ts');
const {authorizeInput}=require('../electron/services/ipcAuthorization.ts');
const {createUser,deleteUser,listUsers}=require('../electron/services/userManagement.ts');
const {verifyCredential}=require('../electron/services/credentialHash.ts');
test('user management requires owner scope, stores only hashes and audits creation',async()=>{
 const SQL=await init(),raw=new SQL.Database();migrateDatabase(raw);migrateCredentials(raw);
 raw.run("INSERT INTO shops(id,name,branch_code) VALUES ('shop','Test','T'),('other','Other','O')");
 const db=createStore(SQL,raw,'isolated-user-test',()=>{});
 try{
  const owner={id:'owner',name:'Owner',role:'owner',shop_id:'shop'},manager={...owner,role:'manager'};
  const input={username:'testcashier',role:'cashier',password:'secret6'};
  assert.throws(()=>authorizeInput(db,'db:create-user',manager,input),/Permission denied/);
  assert.throws(()=>authorizeInput(db,'db:create-user',owner,{...input,shopId:'other'}),/Cross-shop/);
  const saved=createUser(db,authorizeInput(db,'db:create-user',owner,input));
  assert.equal(saved.shopId,'shop');assert.equal(saved.password_hash,undefined);
  const record=db.queryOne('SELECT * FROM users WHERE id=?',[saved.id]);
  assert.ok(verifyCredential(input.password,record.password_hash));assert.equal(verifyCredential('123456',record.pin_hash),false);
  assert.equal(record.credential_reset_required,0);
  assert.equal(listUsers(db,'other').length,0);
  assert.equal(listUsers(db,'shop').length,1);
  assert.equal(db.queryOne("SELECT COUNT(*) AS n FROM auth_audit WHERE event='account_created'").n,1);
  assert.throws(()=>createUser(db,{...input,shopId:'shop',actorId:'owner'}),/already in use/);
  assert.throws(()=>deleteUser(db,saved.id,'other','owner'),/not found/);
  assert.throws(()=>deleteUser(db,saved.id,'shop',saved.id),/own account/);
  deleteUser(db,saved.id,'shop','owner');assert.equal(db.queryOne('SELECT is_active FROM users WHERE id=?',[saved.id]).is_active,0);
  assert.equal(db.queryOne("SELECT COUNT(*) AS n FROM auth_audit WHERE event='account_deleted'").n,1);
 }finally{db.db.close()}
});

test('existing users schema is upgraded for staff without changing accounts',async()=>{
 const SQL=await init(),raw=new SQL.Database();
 const {LOCAL_SCHEMA_SQL}=require('../electron/db/schema.ts');
 raw.run(LOCAL_SCHEMA_SQL.replace("'owner', 'admin', 'manager', 'cashier', 'staff'","'owner', 'admin', 'manager', 'cashier'"));
 raw.run("INSERT INTO shops(id,name,branch_code) VALUES ('shop','Test','T'); INSERT INTO users(id,shop_id,name,email,pin_hash,role) VALUES ('owner','shop','Owner','owner@localhost','hash','owner')");
 migrateDatabase(raw);migrateCredentials(raw);
 const db=createStore(SQL,raw,'migration-test',()=>{});
 try {
  assert.equal(db.queryOne("SELECT name FROM users WHERE id='owner'").name,'Owner');
  const user=createUser(db,{username:'stockstaff',role:'staff',password:'secret6',shopId:'shop',actorId:'owner'});
  assert.equal(user.role,'staff');assert.equal(db.query('PRAGMA foreign_key_check').length,0);
 }finally{db.db.close()}
});

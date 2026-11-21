const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const initSqlJs = require('sql.js');
// Load production TypeScript without emitting build files or importing Electron.
require.extensions['.ts'] = (mod, file) => mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText, file);
let database;
const dbModule = path.resolve(__dirname, '../electron/db/database.ts');
require.cache[dbModule] = { id: dbModule, filename: dbModule, loaded: true, exports: { getDatabase: async () => database } };
const { hashCredential, verifyCredential, isCredentialHash } = require('../electron/services/credentialHash.ts');
const { migrateCredentials } = require('../electron/services/authMigration.ts');
const { authenticate } = require('../electron/services/authService.ts');
const { reset } = require('../scripts/reset-credentials.cjs');
const password = ' Correct Horse Battery! ';
const pin = '597281';
let SQL;
async function fixture() {
  SQL ||= await initSqlJs();
  const raw = new SQL.Database();
  raw.run('CREATE TABLE users(id TEXT PRIMARY KEY,name TEXT,email TEXT,role TEXT,shop_id TEXT,pin_hash TEXT,password_hash TEXT,is_active INTEGER,last_login TEXT); CREATE TABLE shops(id TEXT PRIMARY KEY);');
  raw.run("INSERT INTO users VALUES ('owner-id','Owner','owner@example.com','owner','shop','843522','owner123',1,NULL)");
  function query(sql, params = []) { const stmt = raw.prepare(sql); try { stmt.bind(params); const rows=[]; while(stmt.step()) rows.push(stmt.getAsObject()); return rows; } finally { stmt.free(); } }
  database = { db: raw, queryOne: (sql,p) => query(sql,p)[0], run: (sql,p=[]) => raw.run(sql,p), batch: fn => { raw.run('BEGIN'); try { fn((s,p=[])=>raw.run(s,p)); raw.run('COMMIT'); } catch(e) { raw.run('ROLLBACK'); throw e; } } };
  migrateCredentials(raw);
  return raw;
}
function clear() { database.run('DELETE FROM auth_limits'); }
async function ready() { const db = await fixture(); reset(db,'owner-id',password,pin); return db; }

test('adaptive hashes have unique salts and exact, case-sensitive library verification', () => {
  const first = hashCredential(password), second = hashCredential(password);
  assert.notEqual(first,second); assert.ok(isCredentialHash(first));
  assert.ok(verifyCredential(password,first));
  for (const input of [password.toLowerCase(),password.trim(),'owner123','']) assert.equal(verifyCredential(input,first),false);
  for (const stored of ['plaintext','pbkdf2-sha256$999999999$bad$bad',null]) assert.equal(verifyCredential(password,stored),false);
});
test('migration hashes plaintext, enforces reset, preserves identities and is idempotent', async () => {
  const db = await fixture();
  const before = database.queryOne('SELECT * FROM users');
  assert.equal(before.credential_reset_required,1); assert.ok(isCredentialHash(before.pin_hash)); assert.ok(isCredentialHash(before.password_hash));
  assert.ok(verifyCredential('owner123',before.password_hash));
  assert.equal((await authenticate({email:'owner@example.com',password:'owner123'},false)).success,false);
  migrateCredentials(db);
  assert.equal(database.queryOne('SELECT * FROM users').password_hash,before.password_hash);
  assert.equal(database.queryOne("SELECT count(*) AS n FROM auth_audit WHERE event='migration_reset_required'").n,1);
  reset(db,'owner-id',password,pin); migrateCredentials(db);
  assert.equal(database.queryOne('SELECT * FROM users').credential_reset_required,0);
  assert.equal((await authenticate({email:'owner@example.com',password},false)).success,true);
  db.close();
});
test('all old bypass values, aliases and cross-credential logins fail', async () => {
  const db=await ready();
  for (const bypass of ['123456','843522','886655','112233','owner123','manager123','cashier123','JanakaW@2024!','WB_Cash1#2024','WB_Cash2#2024']) {
    clear(); assert.equal((await authenticate({email:'owner@example.com',password:bypass},false)).success,false);
    clear(); assert.equal((await authenticate({email:'owner@example.com',pin:bypass},true)).success,false);
  }
  for (const email of ['owner','o','owner@','branch2','poojapitiya','']) { clear(); assert.equal((await authenticate({email,password},false)).success,false); }
  clear(); assert.equal((await authenticate({operatorId:'missing',pin},true)).success,false);
  clear(); assert.equal((await authenticate({pin},true)).success,false);
  clear(); assert.equal((await authenticate({email:'owner@example.com',password:pin},false)).success,false);
  clear(); assert.equal((await authenticate({email:'OWNER@example.com',password},false)).success,true);
  clear(); const result=await authenticate({email:'owner@example.com',password}); assert.equal(result.success,true); assert.equal(result.user.pin_hash,undefined); assert.equal(result.user.password_hash,undefined);
  db.close();
});
test('account throttle survives reopening, expires, and logs contain no credentials', async () => {
  const db=await ready();
  for(let i=0;i<5;i++) assert.equal((await authenticate({email:'owner@example.com',password:'wrong'},false)).success,false);
  assert.match((await authenticate({email:'owner@example.com',password},false)).message,/Too many/);
  const snapshot=db.export(); const reopened=new SQL.Database(snapshot);
  assert.equal(reopened.exec("SELECT attempts FROM auth_limits WHERE key='user:owner-id'")[0].values[0][0],6); reopened.close();
  database.run('UPDATE auth_limits SET started=?',[Date.now()-900001]);
  assert.equal((await authenticate({email:'owner@example.com',password},false)).success,true);
  const audit=JSON.stringify(db.exec('SELECT * FROM auth_audit'));
  assert.ok(audit.includes('throttled')); assert.ok(audit.includes('login_success')); assert.ok(audit.includes('credentials_reset'));
  for(const secret of [password,pin,'wrong','owner123','843522','pbkdf2-sha256']) assert.equal(audit.includes(secret),false);
  db.close();
});
test('global throttle cannot be evaded by switching accounts', async () => {
  const db=await ready();
  database.run("INSERT INTO auth_limits VALUES ('global',?,30)",[Date.now()]);
  assert.match((await authenticate({email:'owner@example.com',password},false)).message,/Too many/);
  db.close();
});
test('reset rejects reuse and weak credentials without altering account', async () => {
  const db=await fixture(); const before=database.queryOne('SELECT * FROM users');
  for(const pass of ['short','','owner123']) assert.throws(()=>reset(db,'owner-id',pass));
  assert.deepEqual(database.queryOne('SELECT * FROM users'),before);
  db.close();
});
test('bcrypt migration preserves old hash until password reset',async()=>{
  const db=await fixture(); const old=require('bcryptjs').hashSync('492781',10);
  database.run('UPDATE users SET pin_hash=?',[old]); migrateCredentials(db);
  assert.equal(database.queryOne('SELECT * FROM users').pin_hash,old);
  reset(db,'owner-id',password);
  assert.notEqual(database.queryOne('SELECT * FROM users').pin_hash,old);
  db.close();
});

test('migration rolls back all credential changes if an audit write fails',async()=>{
  const db=await fixture();
  database.run("UPDATE users SET pin_hash='492781',password_hash='legacy-password',credential_reset_required=0");
  const before=database.queryOne('SELECT * FROM users');
  database.run("CREATE TRIGGER reject_auth_audit BEFORE INSERT ON auth_audit BEGIN SELECT RAISE(ABORT, 'simulated audit failure'); END;");
  assert.throws(()=>migrateCredentials(db),/simulated audit failure/);
  assert.deepEqual(database.queryOne('SELECT * FROM users'),before);
  db.close();
});

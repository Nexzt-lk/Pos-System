// Local administrator utility. Stop every POS/API writer before running.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const readline = require('node:readline/promises');
const { Writable } = require('node:stream');
const initSqlJs = require('sql.js');
const bcrypt = require('bcryptjs');
function hash(value) {
  const salt = crypto.randomBytes(16);
  return ['pbkdf2-sha256', 600000, salt.toString('hex'), crypto.pbkdf2Sync(value, salt, 600000, 32, 'sha256').toString('hex')].join('$');
}
function matches(value, stored) {
  if (!stored) return false;
  if (stored.startsWith('$2')) return bcrypt.compareSync(value, stored);
  const parts = stored.split('$');
  if (parts.length === 4 && parts[0] === 'pbkdf2-sha256' && /^\d{6,7}$/.test(parts[1]) && Number(parts[1]) <= 1000000 && /^[0-9a-f]{32}$/.test(parts[2]) && /^[0-9a-f]{64}$/.test(parts[3]))
    return crypto.timingSafeEqual(crypto.pbkdf2Sync(value, Buffer.from(parts[2], 'hex'), Number(parts[1]), 32, 'sha256'), Buffer.from(parts[3], 'hex'));
  return crypto.timingSafeEqual(crypto.createHash('sha256').update(value).digest(), crypto.createHash('sha256').update(stored).digest());
}
function reset(db, userId, password) {
  if (typeof password !== 'string' || password.length < 6 || password.length > 1024) throw Error('Password must have 6?1024 characters.');
  const stmt = db.prepare('SELECT pin_hash,password_hash,is_active FROM users WHERE id=?');
  let row;
  try { stmt.bind([userId]); if (stmt.step()) row = stmt.getAsObject(); } finally { stmt.free(); }
  if (!row || !row.is_active) throw Error('Active account not found.');
  if (matches(password, row.password_hash)) throw Error('Password must differ from the previous password.');
  db.run('BEGIN IMMEDIATE');
  try {
    if (!db.exec('PRAGMA table_info(users)')[0].values.some(r => r[1] === 'credential_reset_required')) db.run('ALTER TABLE users ADD COLUMN credential_reset_required INTEGER NOT NULL DEFAULT 1');
    db.run('CREATE TABLE IF NOT EXISTS auth_limits (key TEXT PRIMARY KEY, started INTEGER NOT NULL, attempts INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS auth_audit (id TEXT PRIMARY KEY, occurred_at TEXT NOT NULL, user_id TEXT, event TEXT NOT NULL, source TEXT NOT NULL);');
    db.run('UPDATE users SET pin_hash=?,password_hash=?,credential_reset_required=0 WHERE id=?', [hash(crypto.randomUUID()), hash(password), userId]);
    db.run('DELETE FROM auth_limits WHERE key=?', ['user:' + userId]);
    db.run("INSERT INTO auth_audit VALUES (?, ?, ?, 'credentials_reset', 'local-administrator')", [crypto.randomUUID(), new Date().toISOString(), userId]);
    db.run('COMMIT');
  } catch (error) { db.run('ROLLBACK'); throw error; }
}
async function main() {
  const [dbPath, userId, ...options] = process.argv.slice(2);
  if (options.some(option => option !== '--show-input')) throw Error('Unknown option. Use --show-input only if you want credentials displayed.');
  const showInput = options.includes('--show-input');
  if (!dbPath || !path.isAbsolute(dbPath) || !userId || !fs.existsSync(dbPath)) throw Error('Usage: node scripts/reset-credentials.cjs <absolute-database-path> <exact-user-id> [--show-input]');
  if (!process.stdin.isTTY) throw Error('Run in an interactive terminal.');
  let hidden = false;
  const output = new Writable({ write(chunk, encoding, callback) { if (!hidden) process.stdout.write(chunk, encoding); callback(); } });
  const rl = readline.createInterface({ input: process.stdin, output, terminal: true, historySize: 0 });
  try {
    if (showInput) console.log('Visible input enabled: your password will appear on screen. Keep this terminal private.');
    if (await rl.question('Stop the POS and API. Type STOPPED to continue: ') !== 'STOPPED') throw Error('Cancelled.');
    const original = fs.readFileSync(dbPath);
    // Keep the comparison snapshot independent of SQLite's mutable input buffer.
    const SQL = await initSqlJs(); const db = new SQL.Database(Uint8Array.from(original));
    async function secret(prompt) { if (showInput) return await rl.question(prompt); process.stdout.write(prompt); hidden = true; try { return await rl.question(''); } finally { hidden = false; process.stdout.write('\n'); } }
    const password = await secret('New password: ');
    if (password !== await secret('Confirm password: ')) throw Error('Passwords do not match.');
    reset(db, userId, password);
    if (!original.equals(fs.readFileSync(dbPath))) throw Error('Database changed while resetting. Stop all writers and try again.');
    const temporary = dbPath + '.credential-reset-' + crypto.randomUUID();
    try { fs.writeFileSync(temporary, Buffer.from(db.export()), { flag: 'wx', mode: 0o600 }); fs.renameSync(temporary, dbPath); }
    finally { if (fs.existsSync(temporary)) fs.unlinkSync(temporary); db.close(); }
    console.log('Credentials reset. Restart the POS/API.');
  } finally { rl.close(); }
}
module.exports = { reset, matches };
if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });

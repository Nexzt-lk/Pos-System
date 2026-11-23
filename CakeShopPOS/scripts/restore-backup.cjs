// Offline administrator restore utility. Both POS and API must be stopped.
const fs = require('node:fs');
const path = require('node:path');
const {createHash, randomUUID} = require('node:crypto');
const initSqlJs = require('sql.js');
function atomicWrite(file, bytes) {
  const temporary = file + '.' + randomUUID() + '.tmp';
  try {
    const fd = fs.openSync(temporary, 'wx', 0o600);
    try { fs.writeFileSync(fd, bytes); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    fs.renameSync(temporary, file);
  } finally { if (fs.existsSync(temporary)) fs.unlinkSync(temporary); }
}
async function verifyBackup(source) {
  const bytes = fs.readFileSync(source);
  const metadata = JSON.parse(fs.readFileSync(source + '.json', 'utf8'));
  if (metadata.format !== 1 || metadata.size !== bytes.length || metadata.sha256 !== createHash('sha256').update(bytes).digest('hex')) {
    throw new Error('Backup checksum does not match. Original database was not changed.');
  }
  const SQL = await initSqlJs(), db = new SQL.Database(bytes);
  try {
    if (db.exec('PRAGMA integrity_check')[0]?.values[0]?.[0] !== 'ok' || db.exec('PRAGMA foreign_key_check').length) throw new Error('Backup database failed integrity checks');
    for (const table of ['shops','users','products','inventory','orders','order_items','payments','schema_migrations']) {
      const stmt = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?");
      try { stmt.bind([table]); if (!stmt.step()) throw new Error('Backup is missing required table: ' + table); } finally { stmt.free(); }
    }
  } finally { db.close(); }
  return bytes;
}
async function restoreBackup(source, target) {
  if (!path.isAbsolute(source) || !path.isAbsolute(target) || path.resolve(source) === path.resolve(target)) throw new Error('Provide different absolute source and target paths');
  const metadata = JSON.parse(fs.readFileSync(source + '.json', 'utf8'));
  const bytes = await verifyBackup(source);
  if (!fs.existsSync(path.dirname(target))) throw new Error('Target directory must already exist');
  const ownerFile = target + '.owner', token = JSON.stringify({pid:process.pid,owner:'restore',token:randomUUID()});
  try { fs.writeFileSync(ownerFile, token, {flag:'wx',mode:0o600}); }
  catch { throw new Error('Database is owned by another process. Close POS and API first.'); }
  let preserved;
  try {
    if (fs.existsSync(target + '-wal') || fs.existsSync(target + '-journal')) throw new Error('Pending SQLite journal exists. Resolve it before restoring.');
    if (metadata.repairSourceSha256 && (!fs.existsSync(target) || createHash('sha256').update(fs.readFileSync(target)).digest('hex') !== metadata.repairSourceSha256)) throw new Error('The database changed after repair preparation. Prepare a new candidate before applying it.');
    if (fs.existsSync(target)) {
      preserved = target + '.before-restore-' + randomUUID() + '.bak';
      atomicWrite(preserved, fs.readFileSync(target));
    }
    atomicWrite(target, bytes);
    return {target,preserved};
  } finally {
    if (fs.existsSync(ownerFile) && fs.readFileSync(ownerFile,'utf8') === token) fs.unlinkSync(ownerFile);
  }
}
if (require.main === module) {
  const [source,target,confirmation] = process.argv.slice(2);
  if (!source || !target || confirmation !== '--confirm') {
    console.error('Usage: node scripts/restore-backup.cjs <absolute-backup.db> <absolute-target.db> --confirm');
    process.exitCode = 1;
  } else restoreBackup(source,target).then(result => console.log(JSON.stringify(result))).catch(error => {console.error(error.message);process.exitCode=1;});
}
module.exports = {verifyBackup,restoreBackup};

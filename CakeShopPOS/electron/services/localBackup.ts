import fs from 'fs'
import path from 'path'
import { randomUUID, createHash } from 'crypto'
import type { POSDatabase } from '../db/store'
import { atomicWrite } from '../db/atomicFile'
import type { BackupResult } from '../../shared/backup'
const directory = (db: POSDatabase) => path.join(path.dirname(db.dbPath), 'backups')
export function createLocalBackup(db: POSDatabase): BackupResult {
  if (db.db.exec('PRAGMA integrity_check')[0]?.values[0]?.[0] !== 'ok' || db.db.exec('PRAGMA foreign_key_check').length) {
    throw new Error('Database integrity check failed; backup was not created')
  }
  const timestamp = new Date().toISOString()
  let bytes: Uint8Array
  try { bytes = db.db.export() } finally { db.db.run('PRAGMA foreign_keys=ON') }
  const filePath = path.join(directory(db), 'pos-' + timestamp.replace(/[:.]/g, '-') + '-' + randomUUID() + '.db')
  const digest = (data: Uint8Array) => createHash('sha256').update(data).digest('hex')
  atomicWrite(filePath, bytes)
  if (digest(fs.readFileSync(filePath)) !== digest(bytes)) throw new Error('Backup verification failed')
  atomicWrite(filePath + '.json', Buffer.from(JSON.stringify({format:1,timestamp,sha256:digest(bytes),size:bytes.length})))
  return {success:true,filePath,fileSizeBytes:bytes.length,timestamp}
}
export function listLocalBackups(db: POSDatabase): string[] {
  const root = directory(db)
  if (!fs.existsSync(root)) return []
  return fs.readdirSync(root).filter(name => /^pos-[0-9TZa-f-]+\.db$/.test(name) && fs.existsSync(path.join(root,name+'.json')))
    .sort().reverse().map(name => path.join(root,name))
}

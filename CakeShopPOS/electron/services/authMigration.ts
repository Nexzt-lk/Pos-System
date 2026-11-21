import { randomUUID } from 'node:crypto'
import { hashCredential, isCredentialHash } from './credentialHash'

export const AUTH_SCHEMA = `CREATE TABLE IF NOT EXISTS auth_limits (key TEXT PRIMARY KEY, started INTEGER NOT NULL, attempts INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS auth_audit (id TEXT PRIMARY KEY, occurred_at TEXT NOT NULL, user_id TEXT, event TEXT NOT NULL, source TEXT NOT NULL);`

// Called before the database is exposed; errors abort startup.
export function migrateCredentials(db: any): void {
  db.run('BEGIN IMMEDIATE')
  try {
    const columns = db.exec('PRAGMA table_info(users)')[0].values.map((r: any[]) => r[1])
    if (!columns.includes('credential_reset_required')) db.run('ALTER TABLE users ADD COLUMN credential_reset_required INTEGER NOT NULL DEFAULT 1')
    db.run(AUTH_SCHEMA)
    const result = db.exec('SELECT id, pin_hash, password_hash FROM users')
    const adaptive = (v: unknown) => isCredentialHash(v) || (typeof v === 'string' && /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(v))
    for (const [id, pin, password] of result[0]?.values || []) {
      if (adaptive(pin) && (password === null || adaptive(password))) continue
      // Preserve existing adaptive hashes; all pre-upgrade accounts remain reset-only.
      const convert = (v: unknown) => adaptive(v) ? v as string : hashCredential(typeof v === 'string' ? v : '')
      db.run('UPDATE users SET pin_hash=?, password_hash=?, credential_reset_required=1 WHERE id=?', [convert(pin), password === null ? null : convert(password), id])
      db.run("INSERT INTO auth_audit VALUES (?, ?, ?, 'migration_reset_required', 'desktop')", [randomUUID(), new Date().toISOString(), id])
    }
    db.run('COMMIT')
  } catch (error) { db.run('ROLLBACK'); throw error }
}


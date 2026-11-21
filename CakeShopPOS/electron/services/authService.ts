import { randomUUID } from 'node:crypto'
import { getDatabase } from '../db/database'
import { verifyCredential } from './credentialHash'

interface LoginInput { email?: string; password?: string }
export async function authenticate(input: LoginInput) {
  const db = await getDatabase()
  const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : ''
  const secret = input?.password
  const user = db.queryOne<any>('SELECT * FROM users WHERE LOWER(email)=? AND is_active=1', [email])
  const key = user ? 'user:' + user.id : 'unknown'
  const now = Date.now()
  let allowed = true
  db.batch(run => {
    for (const [limitKey, max, window] of [['global', 30, 60000], [key, 5, 900000]] as const) {
      run('INSERT INTO auth_limits VALUES (?, ?, 1) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN ?-started>=? THEN 1 ELSE attempts+1 END, started=CASE WHEN ?-started>=? THEN ? ELSE started END', [limitKey, now, now, window, now, window, now])
      const stmt = db.db.prepare('SELECT attempts FROM auth_limits WHERE key=?')
      try { stmt.bind([limitKey]); if (stmt.step() && Number(stmt.getAsObject().attempts) > max) allowed = false }
      finally { stmt.free() }
    }
  })
  const audit = (event: string) => db.run('INSERT INTO auth_audit VALUES (?, ?, ?, ?, ?)', [randomUUID(), new Date().toISOString(), user?.id || null, event, 'desktop'])
  if (!allowed) { audit('throttled'); return { success: false, message: 'Too many attempts. Try again later.' } }
  const validInput = typeof secret === 'string' && secret.length > 0 && secret.length <= 1024 && secret.length >= 6 && !!email
  const matches = verifyCredential(validInput ? secret as string : '', user?.password_hash)
  if (!validInput || !matches || !user || user.credential_reset_required !== 0) {
    audit(user?.credential_reset_required ? 'reset_required' : 'login_failed')
    return { success: false, message: 'Login failed. Check your credentials or ask the administrator to reset them.' }
  }
  db.batch(run => {
    run('UPDATE users SET last_login=? WHERE id=?', [new Date().toISOString(), user.id])
    run('DELETE FROM auth_limits WHERE key=?', [key])
    run('INSERT INTO auth_audit VALUES (?, ?, ?, ?, ?)', [randomUUID(), new Date().toISOString(), user.id, 'login_success', 'desktop'])
  })
  const { pin_hash, password_hash, credential_reset_required, ...safeUser } = user
  return { success: true, user: safeUser, shop: db.queryOne('SELECT * FROM shops WHERE id=?', [user.shop_id]) }
}

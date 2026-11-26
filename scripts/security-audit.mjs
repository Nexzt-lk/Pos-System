import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const args = new Set(process.argv.slice(2))
const findings = []

function inspect(label, buffer, desktopArtifact = false) {
  if (buffer.length > 100 * 1024 * 1024) return
  const text = buffer.toString('utf8')
  const report = reason => findings.push({ label, reason })
  if (/sb_secret_[A-Za-z0-9_-]{20,}/.test(text)) report('Supabase secret key')
  if (/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(text)) report('private key')
  if (/(?:Host|Server)=[^;\r\n]{1,200};(?:[^;\r\n]{0,100};){0,6}Password=(?!\s*(?:REDACTED|<|\$|$))[^;\r\n]{8,}/i.test(text)) report('connection-string password')
  if (/Supabase__(?:ServiceRoleKey|SecretKey)\s*=\s*\S{12,}/i.test(text)) report('server Supabase key')
  if (/VITE_[A-Z0-9_]*(?:SERVICE_ROLE|SECRET)_KEY/i.test(text)) report('server key exposed through Vite')
  if (/NEXZT_SUPABASE_(?:SERVICE_ROLE|SECRET)_KEY/i.test(text)) report('server key exposed to desktop')
  for (const token of text.match(/[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g) || []) {
    try {
      const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'))
      if (payload.role === 'service_role') report('legacy service-role JWT')
    } catch {}
  }
  if (desktopArtifact && /service_role/.test(text)) report('service-role marker in desktop artifact')
}

function walk(directory, desktopArtifact = false) {
  if (!existsSync(directory)) return
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const full = resolve(directory, entry.name)
    if (entry.isDirectory()) walk(full, desktopArtifact)
    else if (entry.isFile()) inspect(full.slice(root.length + 1), readFileSync(full), desktopArtifact)
  }
}

if (!args.has('--history')) {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root }).toString().split('\0').filter(Boolean)
  for (const file of tracked) {
    const full = resolve(root, file)
    if (existsSync(full) && statSync(full).isFile()) inspect(file, readFileSync(full))
  }
}

if (args.has('--artifacts')) {
  for (const directory of ['CakeShopPOS/out', 'CakeShopPOS/dist', 'CakeShopPOS/build-api']) walk(resolve(root, directory), true)
  for (const directory of [
    'CakeShopAPI/CakeShop.API/bin',
    'CakeShopAPI/CakeShop.Application/bin',
    'CakeShopAPI/CakeShop.Domain/bin',
    'CakeShopAPI/CakeShop.Infrastructure/bin'
  ]) walk(resolve(root, directory))
}

if (args.has('--history')) {
  const history = execFileSync(
    'git',
    ['log', '--all', '-p', '--full-history', '--no-ext-diff', '--text'],
    { cwd: root, maxBuffer: 512 * 1024 * 1024 }
  )
  inspect('Git patch history', history)
}

const unique = [...new Map(findings.map(item => [`${item.label}:${item.reason}`, item])).values()]
if (unique.length) {
  console.error('Secret audit failed. Matched values are intentionally not printed.')
  for (const item of unique) console.error(`- ${item.label}: ${item.reason}`)
  process.exitCode = 1
} else {
  console.log('Secret audit passed.')
}

import { app } from 'electron'
import { spawn, spawnSync, ChildProcess } from 'child_process'
import { randomBytes } from 'crypto'
import fs from 'fs'
import http from 'http'
import path from 'path'

// The .NET API is the only program that opens the database. The desktop shell starts it, waits until it
// answers, shows the screens it serves, and asks it to stop (so its shutdown backup and WAL checkpoint run).
export const API_ORIGIN = process.env.NEXZT_API_ORIGIN || 'http://127.0.0.1:5292'

let child: ChildProcess | undefined
let startedByShell = false
let shutdownToken = ''
const recentOutput: string[] = []

function request(method: 'GET' | 'POST', route: string, headers: Record<string, string> = {}): Promise<number> {
  return new Promise(resolve => {
    const req = http.request(API_ORIGIN + route, { method, headers, timeout: 1500 }, res => { res.resume(); resolve(res.statusCode ?? 0) })
    req.on('error', () => resolve(0))
    req.on('timeout', () => { req.destroy(); resolve(0) })
    req.end()
  })
}
const isUp = async () => (await request('GET', '/api/health')) === 200

function databasePath(): string {
  if (process.env.NEXZT_DATABASE_PATH) return path.resolve(process.env.NEXZT_DATABASE_PATH)
  return app.isPackaged
    ? path.join(app.getPath('userData'), 'database', 'cakeshop_local.db')
    : path.resolve(app.getAppPath(), '../database/cakeshop_local.db')
}

function command(): { file: string; args: string[]; cwd: string } {
  if (app.isPackaged) {
    const dir = path.join(process.resourcesPath, 'api')
    return { file: path.join(dir, 'CakeShop.API.exe'), args: [], cwd: dir }
  }
  const project = path.resolve(app.getAppPath(), '../CakeShopAPI/CakeShop.API/CakeShop.API.csproj')
  const installed = 'C:\\Program Files\\dotnet\\dotnet.exe'
  const dotnet = process.env.NEXZT_DOTNET || (fs.existsSync(installed) ? installed : 'dotnet')
  return { file: dotnet, args: ['run', '--project', project, '--no-launch-profile'], cwd: path.dirname(project) }
}

export async function startApi(): Promise<void> {
  if (await isUp()) { console.log('[API] Using the API that is already running at ' + API_ORIGIN); return }
  const dbPath = databasePath()
  fs.mkdirSync(path.dirname(dbPath), { recursive: true })
  // Nothing answered on the port, so an ownership marker left by a crashed run is stale.
  fs.rmSync(dbPath + '.owner', { force: true })
  const logDir = path.join(app.getPath('userData'), 'logs')
  fs.mkdirSync(logDir, { recursive: true })
  const log = fs.createWriteStream(path.join(logDir, 'api.log'), { flags: 'a' })
  shutdownToken = randomBytes(24).toString('hex')
  const { file, args, cwd } = command()
  child = spawn(file, args, {
    cwd, windowsHide: true,
    env: {
      ...process.env,
      ASPNETCORE_ENVIRONMENT: app.isPackaged ? 'Production' : 'Development',
      Api__Url: API_ORIGIN,
      Api__ShutdownToken: shutdownToken,
      Database__SqlitePath: dbPath,
      Backup__LocalBackupFolder: path.join(app.getPath('userData'), 'backups'),
      ...(app.isPackaged ? { Frontend__Path: path.join(process.resourcesPath, 'web') } : {})
    }
  })
  startedByShell = true
  let exited: number | null | undefined
  child.on('exit', code => { exited = code ?? -1 })
  child.on('error', error => { exited = -1; recentOutput.push(String(error)) })
  for (const stream of [child.stdout, child.stderr]) stream?.on('data', (chunk: Buffer) => {
    log.write(chunk)
    recentOutput.push(...chunk.toString().split(/\r?\n/).filter(Boolean))
    if (recentOutput.length > 25) recentOutput.splice(0, recentOutput.length - 25)
  })
  // A first development run compiles the API, so allow plenty of time.
  const deadline = Date.now() + (app.isPackaged ? 45_000 : 180_000)
  while (Date.now() < deadline) {
    if (exited !== undefined) throw new Error('The POS service stopped while starting.\n\n' + recentOutput.slice(-8).join('\n'))
    if (await isUp()) return
    await new Promise(resolve => setTimeout(resolve, 300))
  }
  throw new Error('The POS service did not become ready in time.\n\n' + recentOutput.slice(-8).join('\n'))
}

export async function stopApi(): Promise<void> {
  if (!child || !startedByShell) return
  const running = child
  child = undefined
  const gone = new Promise<void>(resolve => running.once('exit', () => resolve()))
  // Graceful first: the API runs its shutdown backup, releases the database and checkpoints it.
  await request('POST', '/api/shutdown', { 'X-Shutdown-Token': shutdownToken })
  const stopped = await Promise.race([gone.then(() => true), new Promise<boolean>(resolve => setTimeout(() => resolve(false), 10_000))])
  if (!stopped && running.pid) {
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(running.pid), '/T', '/F'], { windowsHide: true })
    else running.kill('SIGKILL')
  }
}

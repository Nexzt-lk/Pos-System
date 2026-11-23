import fs from 'fs'
import path from 'path'
import { randomUUID } from 'crypto'

export function atomicWrite(file: string, data: Uint8Array): void {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const temporary = file + '.' + randomUUID() + '.tmp'
  try {
    const fd = fs.openSync(temporary, 'wx', 0o600)
    try { fs.writeFileSync(fd, data); fs.fsyncSync(fd) } finally { fs.closeSync(fd) }
    fs.renameSync(temporary, file)
  } finally { if (fs.existsSync(temporary)) fs.unlinkSync(temporary) }
}
export function acquireDatabaseLease(file: string): () => void {
  const lock = file + '.owner'
  const token = JSON.stringify({ pid: process.pid, owner: 'desktop', token: randomUUID() })
  try { fs.writeFileSync(lock, token, { flag: 'wx', mode: 0o600 }) }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
    const previous = fs.readFileSync(lock, 'utf8')
    let owner: {pid?:number;owner?:string;token?:string}
    try { owner = JSON.parse(previous) } catch { owner = {} }
    if (owner.owner !== 'desktop' || !Number.isSafeInteger(owner.pid) || !owner.token || owner.pid! <= 0)
      throw new Error('Database ownership is unclear. Close the POS and inspect its .owner file.')
    try { process.kill(owner.pid!, 0) }
    catch (checkError) {
      if ((checkError as NodeJS.ErrnoException).code !== 'ESRCH')
        throw new Error('Cannot verify the database owner. Close the POS before retrying.')
      if (fs.readFileSync(lock, 'utf8') !== previous) throw new Error('Database owner changed. Retry after closing the other POS.')
      fs.unlinkSync(lock)
      try { fs.writeFileSync(lock, token, { flag: 'wx', mode: 0o600 }) }
      catch { throw new Error('Another POS acquired the database. Close it first.') }
      return () => { if (fs.existsSync(lock) && fs.readFileSync(lock, 'utf8') === token) fs.unlinkSync(lock) }
    }
    throw new Error('Database already owned by another process. Close it first.')
  }
  return () => { if (fs.existsSync(lock) && fs.readFileSync(lock, 'utf8') === token) fs.unlinkSync(lock) }
}

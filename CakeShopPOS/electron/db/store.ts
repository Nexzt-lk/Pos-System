import type { Database, SqlJsStatic, SqlValue } from 'sql.js'
export type SqlParameters = SqlValue[]
export interface POSDatabase {
  readonly db: Database
  dbPath: string
  save: () => void
  run: (sql: string, params?: SqlParameters) => void
  exec: (sql: string) => void
  query: <T = any>(sql: string, params?: SqlParameters) => T[]
  queryOne: <T = any>(sql: string, params?: SqlParameters) => T | undefined
  batch: (fn: (exec: (sql: string, params?: SqlParameters) => void) => void) => void
}
const moneyColumns = new Set(['price','cost_price','unit_price','cost_per_unit','amount','subtotal','discount','discount_amount','tax_amount','total_amount','total_cost','cash_given','change_given','opening_float'])
export function createStore(SQL: SqlJsStatic, initial: Database, dbPath: string, persist: (bytes: Uint8Array) => void): POSDatabase {
  let raw = initial
  let durable = raw.export()
  let depth = 0
  raw.run('PRAGMA foreign_keys=ON')
  const save = () => {
    if (depth) return
    try {
      const next = raw.export()
      raw.run('PRAGMA foreign_keys=ON')
      persist(next)
      durable = next
    } catch (error) {
      raw.close(); raw = new SQL.Database(durable); raw.run('PRAGMA foreign_keys=ON')
      throw error
    }
  }
  const batch: POSDatabase['batch'] = fn => {
    if (depth) { fn((sql, params=[]) => { raw.run(sql,params) }); return }
    raw.run('BEGIN IMMEDIATE')
    depth++
    try {
      const result: unknown = fn((sql, params=[]) => { raw.run(sql,params) })
      if (result && typeof (result as PromiseLike<unknown>).then === 'function') throw new Error('Database transactions must be synchronous')
      raw.run('COMMIT')
    } catch (error) { raw.run('ROLLBACK'); throw error }
    finally { depth-- }
    save()
  }
  const query = <T = any>(sql: string, params: SqlParameters = []): T[] => {
    const stmt = raw.prepare(sql)
    try {
      stmt.bind(params)
      const rows: T[] = []
      while (stmt.step()) {
        const row = stmt.getAsObject()
        for (const key of Object.keys(row)) if (moneyColumns.has(key) && row[key] != null) row[key] = Number(row[key])
        rows.push(row as T)
      }
      return rows
    } finally { stmt.free() }
  }
  return { get db() { return raw }, dbPath, save, batch,
    run: (sql,params=[]) => { if(depth) raw.run(sql,params); else batch(run=>run(sql,params)) },
    exec: sql => { if(depth) raw.exec(sql); else batch(()=>{raw.exec(sql)}) },
    query, queryOne: (sql,params=[]) => query(sql,params)[0] }
}

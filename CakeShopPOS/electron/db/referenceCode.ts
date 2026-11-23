import type { POSDatabase } from './store'

const specs = {
  shop: { table: 'shops', column: 'shop_code', prefix: 'SHP' },
  user: { table: 'users', column: 'user_code', prefix: 'USR' },
  product: { table: 'products', column: 'product_code', prefix: 'PRD' }
} as const

export function nextReferenceCode(db: POSDatabase, kind: keyof typeof specs): string {
  const { table, column, prefix } = specs[kind]
  const codes = db.query<{code: string}>(`SELECT ${column} AS code FROM ${table} WHERE ${column} IS NOT NULL`)
  const next = codes.reduce((max, row) => {
    const value = row.code || ''
    const suffix = value.startsWith(prefix + '-') ? value.slice(prefix.length + 1) : ''
    return /^[0-9]+$/.test(suffix) ? Math.max(max, Number(suffix)) : max
  }, 0) + 1
  return prefix + '-' + String(next).padStart(3, '0')
}

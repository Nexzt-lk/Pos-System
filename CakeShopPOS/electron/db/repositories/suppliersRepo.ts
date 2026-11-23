import { getDatabase } from '../database'
import type { POSDatabase } from '../store'
import { v4 as uuidv4 } from 'uuid'
import type { SupplierInput, SupplierDto } from '../../../shared/suppliers'
export type { SupplierInput } from '../../../shared/suppliers'
interface DBSupplier {
  id: string; shop_id: string; name: string; phone: string | null
  contact_person: string | null; email: string | null; address: string | null
  notes: string | null; is_active: number; created_at: string; sync_status: string
}
const toDto = (row: DBSupplier): SupplierDto => ({
  id: row.id, name: row.name, phone: row.phone ?? '', contactPerson: row.contact_person ?? '',
  email: row.email ?? '', address: row.address ?? '', notes: row.notes ?? '',
  createdAt: row.created_at, syncStatus: row.sync_status
})
function requireShop(shopId: string): void {
  if (typeof shopId !== 'string' || !shopId.trim()) throw new Error('Shop is required')
}
function normalized(data: SupplierInput) {
  const text = (value: unknown, field: string, max: number): string => {
    if (value == null) return ''
    if (typeof value !== 'string' || value.trim().length > max) throw new Error('Invalid supplier ' + field)
    return value.trim()
  }
  const name = text(data.name, 'name', 200)
  if (name.length < 2) throw new Error('Supplier name must have at least two characters')
  return {name, phone: text(data.phone, 'phone', 50), contact_person: text(data.contactPerson, 'contact', 200),
    email: text(data.email, 'email', 254), address: text(data.address, 'address', 1000), notes: text(data.notes, 'notes', 4000)}
}
function requireRow(db: POSDatabase, id: string, shopId: string): DBSupplier {
  requireShop(shopId)
  const row = db.queryOne<DBSupplier>('SELECT * FROM suppliers WHERE id=? AND shop_id=? AND is_active=1', [id, shopId])
  if (!row) throw new Error('Supplier not found in this shop')
  return row
}
function enqueue(db: POSDatabase, operation: string, row: DBSupplier): void {
  db.run("INSERT INTO sync_queue (table_name,operation,record_id,payload,status,created_at) VALUES ('suppliers',?,?,?,'pending',datetime('now'))",
    [operation, row.id, JSON.stringify(row)])
}
export const suppliersRepo = {
  getAll: async (shopId: string): Promise<SupplierDto[]> => {
    requireShop(shopId)
    const db = await getDatabase()
    return db.query<DBSupplier>('SELECT * FROM suppliers WHERE shop_id=? AND is_active=1 ORDER BY name', [shopId]).map(toDto)
  },
  getById: async (id: string, shopId: string): Promise<SupplierDto> => toDto(requireRow(await getDatabase(), id, shopId)),
  create: async (data: SupplierInput & {shopId: string}): Promise<SupplierDto> => {
    requireShop(data.shopId)
    const values = normalized(data), db = await getDatabase(), id = uuidv4()
    let saved!: DBSupplier
    db.batch(() => {
      db.run("INSERT INTO suppliers (id,shop_id,name,phone,contact_person,email,address,notes,is_active,created_at,sync_status) VALUES (?,?,?,?,?,?,?,?,1,datetime('now'),'pending')",
        [id,data.shopId,values.name,values.phone,values.contact_person,values.email,values.address,values.notes])
      saved = requireRow(db,id,data.shopId)
      enqueue(db,'INSERT',saved)
    })
    return toDto(saved)
  },
  update: async (id: string, data: SupplierInput & {shopId: string}): Promise<SupplierDto> => {
    const values = normalized(data), db = await getDatabase()
    let saved!: DBSupplier
    db.batch(() => {
      requireRow(db,id,data.shopId)
      db.run("UPDATE suppliers SET name=?,phone=?,contact_person=?,email=?,address=?,notes=?,sync_status='pending' WHERE id=? AND shop_id=?",
        [values.name,values.phone,values.contact_person,values.email,values.address,values.notes,id,data.shopId])
      saved = requireRow(db,id,data.shopId)
      enqueue(db,'UPDATE',saved)
    })
    return toDto(saved)
  },
  delete: async (id: string, shopId: string): Promise<boolean> => {
    const db = await getDatabase()
    db.batch(() => {
      const row = requireRow(db,id,shopId)
      db.run("UPDATE suppliers SET is_active=0,sync_status='pending' WHERE id=? AND shop_id=?", [id,shopId])
      enqueue(db,'DELETE',{...row,is_active:0,sync_status:'pending'})
    })
    return true
  }
}

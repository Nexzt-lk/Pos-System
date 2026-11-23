export interface SupplierInput {
  name: string
  phone?: string
  contactPerson?: string
  email?: string
  address?: string
  notes?: string
}
export interface SupplierDto extends SupplierInput {
  id: string
  createdAt?: string
  syncStatus?: string
}

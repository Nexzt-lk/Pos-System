/** One durable inventory operation. The backend assigns product and movement identifiers. */
export interface InventoryProductDraft {
  categoryId?: string
  name: string
  description?: string
  price: number
  costPrice?: number
  barcode?: string
  unit: string
  trackInventory?: boolean
  minStockAlert?: number
  imagePath?: string
}
export interface InventoryOperationRequest {
  operationId: string
  shopId: string
  productId?: string
  newProduct?: InventoryProductDraft
  type: 'IN' | 'OUT' | 'ADJUST' | 'RETURN' | 'DAMAGE'
  quantity: number
  price?: number
  costPrice?: number
  costPerUnit?: number
  totalCost?: number
  supplierId?: string
  supplierName?: string
  invoiceNo?: string
  paymentMethod?: string
  recordExpense?: boolean
  note?: string
}
export interface InventoryOperationResult {
  productId: string
  movementId?: string
  quantityBefore: number
  quantityAfter: number
}

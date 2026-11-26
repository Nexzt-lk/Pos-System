import type { InventoryOperationRequest, InventoryOperationResult } from '../../shared/inventory'
import { apiClient } from './apiClient'

export interface RecordStockMovementRequest {
  productId: string
  type: 'IN' | 'OUT' | 'SALE' | 'ADJUST' | 'RETURN' | 'DAMAGE'
  quantity: number
  note?: string
  costPerUnit?: number
  doneBy?: string
  supplierId?: string
  supplierName?: string
  totalCost?: number
  invoiceNo?: string
  paymentMethod?: string
  recordExpense?: boolean
}

export interface StockMovementDto {
  id: string
  productId: string
  type: string
  quantity: number
  quantityBefore: number
  quantityAfter: number
  referenceId?: string
  note?: string
  costPerUnit?: number
  totalCost?: number
  supplierId?: string
  supplierName?: string
  invoiceNo?: string
  paymentMethod?: string
  doneBy?: string
  createdAt: string
}

export interface StockPurchaseRecord {
  id: string
  productId: string
  productName: string
  itemCode: string
  unit: string
  type: string
  quantity: number
  quantityBefore: number
  quantityAfter: number
  costPerUnit: number
  totalCost: number
  supplierId?: string
  supplierName: string
  invoiceNo?: string
  paymentMethod: string
  note?: string
  doneBy: string
  createdAt: string
}

export interface StockPurchaseFilter {
  from?: string
  to?: string
  productId?: string
  supplierId?: string
  search?: string
}

export const inventoryApi = {
  saveOperation: (request: InventoryOperationRequest): Promise<InventoryOperationResult> =>
    apiClient.post<InventoryOperationResult>('/inventory/operation', request),
  recordMovement: (data: RecordStockMovementRequest, _shopId?: string): Promise<StockMovementDto> =>
    apiClient.post<StockMovementDto>('/inventory/movement', data),
  getStockPurchases: (params?: StockPurchaseFilter): Promise<StockPurchaseRecord[]> =>
    apiClient.get<StockPurchaseRecord[]>('/inventory/purchases', {params}),
  getLowStock: (): Promise<{productId:string;productName:string;unit:string;currentStock:number;minQuantity:number}[]> =>
    apiClient.get('/inventory/low-stock'),
  getMovementsByProduct: (productId: string): Promise<StockMovementDto[]> =>
    apiClient.get<StockMovementDto[]>('/inventory/movements/'+encodeURIComponent(productId))
}

export default inventoryApi

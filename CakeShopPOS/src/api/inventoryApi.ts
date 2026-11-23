import type { InventoryOperationRequest, InventoryOperationResult } from '../../shared/inventory'
import { routeBackend } from './backendRouter'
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
  saveOperation: (request: InventoryOperationRequest): Promise<InventoryOperationResult> => routeBackend(
    bridge => bridge.saveInventoryOperation(request),
    () => apiClient.post<InventoryOperationResult>('/inventory/operation', request)
  ),
  recordMovement: async (data: RecordStockMovementRequest, shopId?: string): Promise<StockMovementDto> => {
    try {
      if (typeof window !== 'undefined' && window.electronAPI?.recordStockMovement) {
        const res = await window.electronAPI.recordStockMovement({
          shopId,
          ...data
        })
        if (!res?.success || !res.movementId) throw new Error('Stock movement was not saved')
        return {
          id: res.movementId,
          productId: data.productId,
          type: data.type,
          quantity: data.quantity,
          quantityBefore: res.quantityBefore,
          quantityAfter: res.quantityAfter,
          note: data.note,
          costPerUnit: res.costPerUnit,
          totalCost: res.totalCost,
          supplierId: data.supplierId,
          supplierName: data.supplierName,
          invoiceNo: data.invoiceNo,
          paymentMethod: data.paymentMethod,
          doneBy: data.doneBy,
          createdAt: new Date().toISOString()
        }
      }
      return await apiClient.post<StockMovementDto>('/inventory/movement', data)
    } catch (err) { throw err }
  },

  getStockPurchases: (params?: StockPurchaseFilter): Promise<StockPurchaseRecord[]> => routeBackend(
    bridge => bridge.getStockPurchases(params),
    () => apiClient.get<StockPurchaseRecord[]>('/inventory/purchases', {params})
  ),

  getMovementsByProduct: (productId: string): Promise<StockMovementDto[]> =>
    apiClient.get<StockMovementDto[]>(`/inventory/movements/${productId}`)
}

export default inventoryApi

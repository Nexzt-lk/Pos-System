import { apiClient } from './apiClient'
import { routeBackend } from './backendRouter'
import type { SupplierDto, SupplierInput } from '../../shared/suppliers'
export type { SupplierDto } from '../../shared/suppliers'
export type CreateSupplierRequest = SupplierInput
export const suppliersApi = {
  getAll: (): Promise<SupplierDto[]> => routeBackend(bridge => bridge.getSuppliers(), () => apiClient.get<SupplierDto[]>('/suppliers')),
  create: (data: SupplierInput): Promise<SupplierDto> => routeBackend(bridge => bridge.createSupplier(data), () => apiClient.post<SupplierDto>('/suppliers', data)),
  update: (id: string, data: SupplierInput): Promise<SupplierDto> => routeBackend(bridge => bridge.updateSupplier(id,data), () => apiClient.put<SupplierDto>('/suppliers/' + encodeURIComponent(id),data)),
  delete: (id: string): Promise<boolean> => routeBackend(bridge => bridge.deleteSupplier(id), async () => {
    await apiClient.delete('/suppliers/' + encodeURIComponent(id))
    return true
  })
}
export default suppliersApi

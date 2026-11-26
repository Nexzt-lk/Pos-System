import { apiClient } from './apiClient'
import type { SupplierDto, SupplierInput } from '../../shared/suppliers'
export type { SupplierDto } from '../../shared/suppliers'
export type CreateSupplierRequest = SupplierInput
export const suppliersApi = {
  getAll: (): Promise<SupplierDto[]> => apiClient.get<SupplierDto[]>('/suppliers'),
  create: (data: SupplierInput): Promise<SupplierDto> => apiClient.post<SupplierDto>('/suppliers', data),
  update: (id: string, data: SupplierInput): Promise<SupplierDto> => apiClient.put<SupplierDto>('/suppliers/' + encodeURIComponent(id), data),
  delete: async (id: string): Promise<boolean> => {
    await apiClient.delete('/suppliers/' + encodeURIComponent(id))
    return true
  }
}
export default suppliersApi

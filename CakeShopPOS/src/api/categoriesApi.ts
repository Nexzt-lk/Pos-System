import { routeBackend } from './backendRouter'
import { apiClient } from './apiClient'
import { normalizeDisplayName } from '../../shared/textNormalization'

export interface CategoryDto {
  id: string
  name: string
  codePrefix?: string
  code_prefix?: string
  color: string
  icon?: string
  sortOrder?: number
  sort_order?: number
  isActive: boolean
  is_active?: number | boolean
  createdAt?: string
  created_at?: string
}

export interface CreateCategoryRequest {
  name: string
  codePrefix: string
  color?: string
  icon?: string
}

export const categoriesApi = {
  getAll: (shopId?: string): Promise<CategoryDto[]> => routeBackend(
    async bridge => (await bridge.getCategories(shopId)).map((row: CategoryDto) => ({
      ...row,codePrefix:row.codePrefix ?? row.code_prefix,sortOrder:row.sortOrder ?? row.sort_order ?? 0,
      isActive:row.isActive ?? Boolean(row.is_active),createdAt:row.createdAt ?? row.created_at
    })),
    () => apiClient.get<CategoryDto[]>('/categories')
  ),
  create: (data: CreateCategoryRequest): Promise<CategoryDto> => routeBackend(
    async bridge => {
      const id = crypto.randomUUID()
      await bridge.upsertCategory({id,name:normalizeDisplayName(data.name),code_prefix:data.codePrefix,color:data.color ?? '#6366f1',icon:data.icon ?? 'cake',sort_order:0,is_active:1})
      return {id,...data,name:normalizeDisplayName(data.name),color:data.color ?? '#6366f1',isActive:true}
    },
    () => apiClient.post<CategoryDto>('/categories',{...data,name:normalizeDisplayName(data.name)})
  ),
  delete: (id: string): Promise<void> => routeBackend(
    bridge => bridge.upsertCategory({id,is_active:0}),
    () => apiClient.delete<void>('/categories/'+encodeURIComponent(id))
  )
}
export default categoriesApi

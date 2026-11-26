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
  getAll: (_shopId?: string): Promise<CategoryDto[]> => apiClient.get<CategoryDto[]>('/categories'),
  create: (data: CreateCategoryRequest): Promise<CategoryDto> => apiClient.post<CategoryDto>('/categories',{...data,name:normalizeDisplayName(data.name)}),
  delete: (id: string): Promise<void> => apiClient.delete<void>('/categories/'+encodeURIComponent(id))
}
export default categoriesApi

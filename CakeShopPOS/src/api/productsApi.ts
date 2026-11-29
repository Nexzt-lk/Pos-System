import { apiClient } from './apiClient'

export interface ProductDto {
  id: string
  categoryId?: string
  category_id?: string
  categoryName?: string
  category_name?: string
  categoryColor?: string
  category_color?: string
  itemCode?: string
  item_code?: string
  productCode?: string
  product_code?: string
  name: string
  description?: string
  price: number
  costPrice?: number
  discountPercent?: number
  cost_price?: number
  barcode?: string
  unit: string
  trackInventory?: boolean
  track_inventory?: number | boolean
  isActive?: boolean
  is_active?: number | boolean
  currentStock?: number
  current_stock?: number
  isLowStock?: boolean
  imagePath?: string
  image_path?: string
  shop_id?: string
}

export interface CreateProductRequest {
  operationId: string
  categoryId?: string
  category_id?: string
  itemCode?: string
  item_code?: string
  productCode?: string
  product_code?: string
  name: string
  description?: string
  price: number
  costPrice?: number
  discountPercent?: number
  cost_price?: number
  barcode?: string
  unit: string
  trackInventory: boolean
  initialStock?: number
  minStockAlert?: number
  imagePath?: string
  image_path?: string
  shopId?: string
  shop_id?: string
}

export interface UpdateProductRequest {
  categoryId?: string
  name: string
  description?: string
  price: number
  costPrice?: number
  discountPercent?: number
  barcode?: string
  unit: string
  trackInventory: boolean
  isActive: boolean
  imagePath?: string
  image_path?: string
  shop_id?: string
  shopId?: string
}

export const productsApi = {
  getAll: async (includeInactive = false, shopId?: string): Promise<ProductDto[]> =>
    (await apiClient.get<ProductDto[]>('/products', {params:{includeInactive,shopId}})).map(mapProduct),
  getByBarcode: async (barcode: string, shopId?: string): Promise<ProductDto> =>
    mapProduct(await apiClient.get<ProductDto>('/products/by-barcode/'+encodeURIComponent(barcode), {params:{shopId}})),
  create: async (data: CreateProductRequest): Promise<ProductDto> => mapProduct(await apiClient.post<ProductDto>('/products',data)),
  update: (id: string, data: UpdateProductRequest): Promise<void> => apiClient.put<void>('/products/'+encodeURIComponent(id),data),
  delete: (id: string): Promise<void> => apiClient.delete<void>('/products/'+encodeURIComponent(id))
}
export default productsApi

function mapProduct(product: ProductDto): ProductDto {
  const stock = product.currentStock ?? product.current_stock ?? 0
  const tracked = product.trackInventory ?? Boolean(product.track_inventory)
  const image = product.imagePath ?? product.image_path ?? ''
  return {...product, categoryId:product.categoryId ?? product.category_id,
    categoryName:product.categoryName ?? product.category_name,
    categoryColor:product.categoryColor ?? product.category_color,
    itemCode:product.itemCode ?? product.item_code, costPrice:product.costPrice ?? product.cost_price,
    trackInventory:tracked,isActive:product.isActive ?? Boolean(product.is_active),
    currentStock:stock,isLowStock:tracked && stock<=5,imagePath:image,image_path:image}
}

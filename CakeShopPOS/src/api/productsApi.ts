import { routeBackend } from './backendRouter'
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
  getAll: (includeInactive = false, shopId?: string): Promise<ProductDto[]> => routeBackend(
    async bridge => (await bridge.getProducts(shopId,includeInactive)).map(mapProduct),
    async () => (await apiClient.get<ProductDto[]>('/products', {params:{includeInactive,shopId}})).map(mapProduct)
  ),
  getByBarcode: (barcode: string, shopId?: string): Promise<ProductDto> => routeBackend(
    async bridge => {
      const product = await bridge.getProductByBarcode({shopId,barcode})
      if (!product) throw new Error('Product not found')
      return mapProduct(product)
    },
    async () => mapProduct(await apiClient.get<ProductDto>('/products/by-barcode/'+encodeURIComponent(barcode), {params:{shopId}}))
  ),
  create: (data: CreateProductRequest): Promise<ProductDto> => routeBackend(
    async bridge => mapProduct(await bridge.createProduct({
      operationId:data.operationId,shopId:data.shopId ?? data.shop_id,categoryId:data.categoryId ?? data.category_id,
      name:data.name,description:data.description,price:data.price,costPrice:data.costPrice ?? data.cost_price,
      barcode:data.barcode,unit:data.unit,trackInventory:data.trackInventory,
      imagePath:data.imagePath ?? data.image_path,initialStock:data.initialStock ?? 0,minStockAlert:data.minStockAlert
    })),
    async () => mapProduct(await apiClient.post<ProductDto>('/products',data))
  ),
  update: (id: string, data: UpdateProductRequest): Promise<void> => routeBackend(
    async bridge => { await bridge.upsertProduct({
      id,shop_id:data.shopId ?? data.shop_id,category_id:data.categoryId,
      name:data.name,description:data.description,price:data.price,cost_price:data.costPrice,
      barcode:data.barcode,unit:data.unit,track_inventory:data.trackInventory,is_active:data.isActive,
      image_path:data.imagePath ?? data.image_path
    }) },
    () => apiClient.put<void>('/products/'+encodeURIComponent(id),data)
  ),
  delete: (id: string): Promise<void> => routeBackend(
    async bridge => { await bridge.upsertProduct({id,is_active:0}) },
    () => apiClient.delete<void>('/products/'+encodeURIComponent(id))
  )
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

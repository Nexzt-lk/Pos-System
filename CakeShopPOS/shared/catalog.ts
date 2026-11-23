export interface ProductRecord {
  id: string
  category_id?: string
  item_code?: string
  product_code?: string
  name: string
  description?: string
  price: number
  cost_price?: number
  barcode?: string
  image_path?: string
  unit: string
  track_inventory: number
  is_active: number
  shop_id?: string
  created_at: string
  updated_at: string
  category_name?: string
  category_color?: string
  current_stock?: number
}
/** Database command fields shared by the preload and renderer adapter. */
export interface ProductWrite {
  id?: string
  shop_id?: string
  shopId?: string
  category_id?: string
  categoryId?: string
  item_code?: string
  itemCode?: string
  name?: string
  description?: string
  price?: number
  cost_price?: number
  costPrice?: number
  barcode?: string
  image_path?: string
  imagePath?: string
  unit?: string
  track_inventory?: number | boolean
  is_active?: number | boolean
  initialStock?: number
  current_stock?: number
  currentStock?: number
  min_quantity?: number
}

export interface ProductCreateInput {
  operationId: string
  shopId?: string
  categoryId?: string
  name: string
  description?: string
  price: number
  costPrice?: number
  barcode?: string
  unit: string
  trackInventory: boolean
  initialStock?: number
  minStockAlert?: number
  imagePath?: string
}

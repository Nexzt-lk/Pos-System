import type { CreateProductRequest } from '../../api/productsApi'
import type { Product, Category } from '../../types/product'
import { getAutoMatchedProductImage } from '../../lib/imageHelper'
import { baseQuantity } from '../../lib/quantityInput'
import { normalizeDisplayName } from '../../../shared/textNormalization'

export interface ProductFormValues {
  name: string
  category_id?: string
  description?: string
  barcode?: string
  price?: number | null
  cost_price?: number | null
  discount_percent?: number | null
  unit?: string
  track_inventory?: boolean
  image_path?: string
  initial_stock?: number | null
  initial_stock_kg?: number | null
  initial_stock_g?: number | null
}
export function productFormRequest(values: ProductFormValues, shopId: string, mode: 'kg'|'g', categories: Category[], existing?: Product | null): Omit<CreateProductRequest,'operationId'> {
  const unit=values.unit || 'pcs'
  const name=normalizeDisplayName(values.name)
  return {
    shopId,categoryId:values.category_id,name,description:values.description || '',barcode:values.barcode?.trim() || undefined,
    price:Number(values.price ?? 0),costPrice:Number(values.cost_price ?? 0),discountPercent:Number(values.discount_percent ?? 0),unit,trackInventory:Boolean(values.track_inventory),
    imagePath:values.image_path || existing?.image_path || existing?.imagePath || getAutoMatchedProductImage(name,categories.find(c=>c.id===values.category_id)?.name),
    initialStock:existing || !values.track_inventory ? 0 : baseQuantity(unit,mode,values.initial_stock,values.initial_stock_kg,values.initial_stock_g),
    minStockAlert:5
  }
}

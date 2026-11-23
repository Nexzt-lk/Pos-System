import { baseQuantity } from '../../lib/quantityInput'
import { normalizeDisplayName } from '../../../shared/textNormalization'
import type { InventoryOperationRequest } from '../../../shared/inventory'
import type { Product, Category } from '../../types/product'
import { getAutoMatchedProductImage } from '../../lib/imageHelper'

type Amount = number | null
export interface InventoryFormValues {
  product_id?: string
  type: InventoryOperationRequest['type']
  quantity?: Amount
  weight_kg?: Amount
  weight_g?: Amount
  price?: Amount
  cost_price?: Amount
  new_stock_value?: Amount
  stock_value?: Amount
  note?: string
  supplier_id?: string
  supplier_name?: string
  total_stock_cost?: Amount
  invoice_no?: string
  payment_method?: string
  record_expense?: boolean
  new_category_id?: string
  new_name?: string
  new_description?: string
  new_price?: Amount
  new_cost_price?: Amount
  new_barcode?: string
  new_unit?: string
  new_image_path?: string
  new_quantity?: Amount
  new_weight_kg?: Amount
  new_weight_g?: Amount
  new_note?: string
}
interface FormContext {
  shopId: string
  operationId: string
  entryMode: 'EXISTING' | 'NEW'
  movementWeightMode: 'kg' | 'g'
  newProductWeightMode: 'kg' | 'g'
  movementEntryMode: 'weight' | 'amount'
  priceBasis: 'selling' | 'cost'
  products: Product[]
  categories: Category[]
  suppliers: {id:string;name:string}[]
}
export function inventoryFormRequest(v: InventoryFormValues, c: FormContext): InventoryOperationRequest {
  const common = {
    operationId:c.operationId,shopId:c.shopId,
    supplierId:v.supplier_id,
    supplierName:v.supplier_name || c.suppliers.find(s=>s.id===v.supplier_id)?.name,
    totalCost:v.total_stock_cost == null ? undefined : Number(v.total_stock_cost),
    invoiceNo:v.invoice_no?.trim() || undefined,paymentMethod:v.payment_method || 'CASH',recordExpense:v.record_expense !== false
  }
  if (c.entryMode === 'NEW') {
    const name=normalizeDisplayName(v.new_name || '')
    const unit=v.new_unit || 'pcs'
    return {...common,type:'IN',quantity:baseQuantity(unit,c.newProductWeightMode,v.new_quantity,v.new_weight_kg,v.new_weight_g),
      note:v.new_note || 'Initial stock receipt',costPerUnit:Number(v.new_cost_price ?? 0),
      newProduct:{categoryId:v.new_category_id,name,description:v.new_description,price:Number(v.new_price ?? 0),costPrice:Number(v.new_cost_price ?? 0),
        barcode:v.new_barcode?.trim() || undefined,unit,imagePath:v.new_image_path || getAutoMatchedProductImage(name,c.categories.find(cat=>cat.id===v.new_category_id)?.name)}}
  }
  const product=c.products.find(p=>p.id===v.product_id && p.track_inventory)
  if (!product) throw new Error('Please select a product in inventory')
  const extra=c.movementEntryMode==='amount' && v.stock_value ? '[Rs. '+Number(v.stock_value).toLocaleString()+' ('+(c.priceBasis==='cost'?'Cost':'Selling')+' Price)]' : ''
  return {...common,productId:product.id,type:v.type,
    quantity:baseQuantity(product.unit,c.movementWeightMode,v.quantity,v.weight_kg,v.weight_g),
    note:[v.note?.trim(),extra].filter(Boolean).join(' '),
    price:v.price == null || Number(v.price) === product.price ? undefined : Number(v.price),
    costPrice:v.cost_price == null || Number(v.cost_price) === (product.cost_price ?? 0) ? undefined : Number(v.cost_price),
    costPerUnit:v.cost_price == null ? undefined : Number(v.cost_price)}
}

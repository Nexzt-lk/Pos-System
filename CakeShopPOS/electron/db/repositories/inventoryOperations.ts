import { createHash, randomUUID } from 'node:crypto'
import type { POSDatabase } from '../store'
import type { InventoryOperationRequest, InventoryOperationResult } from '../../../shared/inventory'
import { quantityMillis, toMinor } from '../../../shared/pricing'
import { upsertProduct, type DBProduct } from './productRepo'
import { recordStockMovement } from './inventoryRepo'

type AuthorizedOperation = InventoryOperationRequest & { doneBy: string }
function canonical(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  const obj = value as Record<string, unknown>
  return '{' + Object.keys(obj).filter(k => obj[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canonical(obj[k])).join(',') + '}'
}
export function saveInventoryOperation(db: POSDatabase, request: AuthorizedOperation): InventoryOperationResult {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(request.operationId) || !request.shopId || !request.doneBy) throw new Error('Inventory operation identity is required')
  if (!!request.productId === !!request.newProduct) throw new Error('Choose an existing product or a new product')
  if (!['IN','OUT','ADJUST','RETURN','DAMAGE'].includes(request.type)) throw new Error('Invalid movement type')
  if (request.newProduct?.trackInventory === false && request.quantity !== 0) throw new Error('Untracked products cannot have opening stock')
  if (request.newProduct && request.type !== 'IN') throw new Error('Opening stock must be a receipt')
  if (!(request.quantity === 0 && (request.newProduct || request.type === 'ADJUST'))) quantityMillis(request.quantity)
  for (const amount of [request.price, request.costPrice, request.costPerUnit, request.totalCost]) if (amount != null) toMinor(amount)
  if (request.paymentMethod && !['CASH','CARD','TRANSFER'].includes(request.paymentMethod)) throw new Error('Invalid payment method')
  const fingerprint = createHash('sha256').update(canonical(request)).digest('hex')
  let result!: InventoryOperationResult
  db.batch(() => {
    const previous = db.queryOne<{request_hash:string;result_json:string}>('SELECT request_hash,result_json FROM inventory_operations WHERE shop_id=? AND operation_id=?', [request.shopId,request.operationId])
    if (previous) {
      if (previous.request_hash !== fingerprint) throw new Error('This inventory operation was already saved with different details. Open a new stock entry.')
      result = JSON.parse(previous.result_json)
      return
    }
    let supplierName = request.supplierName
    if (request.supplierId) {
      const supplier = db.queryOne<{name:string}>('SELECT name FROM suppliers WHERE id=? AND shop_id=? AND is_active=1', [request.supplierId,request.shopId])
      if (!supplier) throw new Error('Supplier not found in this shop')
      supplierName = supplier.name
    }
    const productId = request.productId || randomUUID()
    if (request.newProduct) {
      const draft = request.newProduct
      if (typeof draft.unit !== 'string' || !draft.unit.trim()) throw new Error('Product unit is required')
      // Opening stock is applied only by the movement below.
      upsertProduct(db, {id:productId,shop_id:request.shopId,category_id:draft.categoryId,name:draft.name,description:draft.description,
        price:draft.price,cost_price:draft.costPrice,barcode:draft.barcode,unit:draft.unit,image_path:draft.imagePath,track_inventory:draft.trackInventory !== false,min_quantity:draft.minStockAlert ?? 5,initialStock:0})
    } else {
      const product = db.queryOne<DBProduct>('SELECT * FROM products WHERE id=? AND shop_id=? AND is_active=1', [productId,request.shopId])
      if (!product) throw new Error('Product not found in this shop')
      if (request.price != null || request.costPrice != null) upsertProduct(db, {...product,price:request.price ?? product.price,cost_price:request.costPrice ?? product.cost_price})
    }
    if (request.newProduct && request.quantity === 0) {
      result = {productId,quantityBefore:0,quantityAfter:0}
    } else {
      const movement = recordStockMovement(db, {...request,productId,supplierName})
      result = {productId,movementId:movement.movementId,quantityBefore:movement.quantityBefore,quantityAfter:movement.quantityAfter}
    }
    db.run('INSERT INTO inventory_operations(shop_id,operation_id,request_hash,result_json) VALUES (?,?,?,?)', [request.shopId,request.operationId,fingerprint,JSON.stringify(result)])
  })
  return result
}

import type { POSDatabase } from '../store'
import type { ProductCreateInput, ProductRecord } from '../../../shared/catalog'
import { saveInventoryOperation } from './inventoryOperations'

export function createCatalogProduct(db: POSDatabase, request: ProductCreateInput & {shopId:string;doneBy:string}): ProductRecord {
  const result=saveInventoryOperation(db,{
    operationId:request.operationId,shopId:request.shopId,doneBy:request.doneBy,type:'IN',quantity:request.initialStock ?? 0,
    recordExpense:false,note:'Opening stock on product creation',
    newProduct:{categoryId:request.categoryId,name:request.name,description:request.description,price:request.price,costPrice:request.costPrice,
      barcode:request.barcode,unit:request.unit,imagePath:request.imagePath,trackInventory:request.trackInventory,minStockAlert:request.minStockAlert ?? 5}
  })
  const saved=db.queryOne<ProductRecord>('SELECT p.*,COALESCE(i.quantity,0) AS current_stock FROM products p LEFT JOIN inventory i ON i.product_id=p.id WHERE p.id=? AND p.shop_id=?',[result.productId,request.shopId])
  if (!saved) throw new Error('Saved product is unavailable')
  return saved
}

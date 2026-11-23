import type { POSDatabase } from '../store'
import { validateShopUpdate, type ShopDto, type UpdateShopRequest } from '../../../shared/shop'

export function getShop(db: POSDatabase, shopId: string): ShopDto {
  if (!shopId) throw new Error('Shop is required')
  const shop=db.queryOne<ShopDto>('SELECT id,shop_code AS shopCode,name,branch_code AS branchCode,address,phone,email,currency,receipt_footer AS receiptFooter FROM shops WHERE id=?',[shopId])
  if (!shop) throw new Error('Shop is not configured')
  return shop
}
export function updateShop(db: POSDatabase, shopId: string, input: UpdateShopRequest): ShopDto {
  const data=validateShopUpdate(input)
  let result!: ShopDto
  db.batch(()=>{
    getShop(db,shopId)
    db.run('UPDATE shops SET name=?,branch_code=?,address=?,phone=?,email=?,currency=?,receipt_footer=?,updated_at=? WHERE id=?',
      [data.name,data.branchCode,data.address??null,data.phone??null,data.email??null,data.currency,data.receiptFooter,new Date().toISOString(),shopId])
    result=getShop(db,shopId)
    db.run("INSERT INTO sync_queue(table_name,operation,record_id,payload,status,created_at) VALUES ('shops','UPDATE',?,?,'pending',datetime('now'))",[shopId,JSON.stringify(result)])
  })
  return result
}

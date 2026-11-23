import { validateIpcPayload } from './ipcValidation'
import { validateReportDates } from '../../shared/reportDates'
import type { POSDatabase } from '../db/store'
import { toMinor, quantityMillis } from '../../shared/pricing'
export interface SessionUser { id:string; name:string; role:string; shop_id:string; pin_hash:string;password_hash:string;is_active:number;credential_reset_required:number }
const cashiers=new Set(['db:get-products','db:get-product-by-barcode','db:get-categories','db:get-shop-current','db:get-next-order-no','db:create-order','db:get-orders','db:get-low-stock','db:get-today-cash-session','db:create-cash-session','printer:print-receipt','sync:status','sync:pending-count','app:get-api-url','app:get-version','auth:logout'])
const managers=new Set([...cashiers,'db:upsert-product','db:create-product','db:update-shop-current','db:get-daily-summary','db:get-analytics','db:record-stock-movement','db:save-inventory-operation','db:get-stock-purchases','db:get-expenses','db:get-expense-by-id','db:create-expense','db:update-expense','db:delete-expense','db:get-expense-summary','db:get-cash-session-by-date','db:get-recent-cash-sessions','printer:print-expense-voucher','image:select-dialog','image:save','image:save-base64','db:get-suppliers'])
const owners=new Set([...managers,'backup:run','backup:list','backup:connect','backup:disconnect','db:upsert-category','db:list-users','db:create-user','db:delete-user','db:create-supplier','db:update-supplier','db:delete-supplier','sync:trigger'])
function object(value:unknown):Record<string,any>{
  if(value==null)return {}
  if(typeof value!=='object'||Array.isArray(value))throw new Error('Invalid request')
  return {...value as Record<string,unknown>}
}
export function authorizeInput(db:POSDatabase,channel:string,user:SessionUser,input:unknown):any {
  const allowed=user.role==='owner'?owners:user.role==='manager'?managers:cashiers
  if(!['owner','manager','cashier','staff'].includes(user.role)||!allowed.has(channel))throw new Error('Permission denied')
  validateIpcPayload(channel,input)
  const shop=user.shop_id
  if(!shop)throw new Error('Account has no shop')
  if(JSON.stringify(input??null).length>(channel==='image:save-base64'?14_700_000:1_000_000))throw new Error('Request is too large')
  const scope=(data:Record<string,any>)=>{
    for(const key of ['shopId','shop_id'])if(data[key]!=null&&data[key]!==shop)throw new Error('Cross-shop access denied')
    data.shopId=shop;data.shop_id=shop;return data
  }
  const belongs=(table:string,id:unknown,optional=false)=>{
    if(optional&&(id==null||id===''))return
    if(typeof id!=='string'||!db.queryOne('SELECT id FROM '+table+' WHERE id=? AND shop_id=?',[id,shop]))throw new Error('Record not found in this shop')
  }
  if(channel==='db:get-products'){
    const query=scope(typeof input==='string'?{shopId:input}:object(input))
    if(query.includeInactive!=null && typeof query.includeInactive!=='boolean')throw new Error('Invalid product filter')
    if(query.includeInactive && !['owner','manager'].includes(user.role))throw new Error('Permission denied')
    return {shopId:shop,includeInactive:query.includeInactive===true}
  }
  if(['db:get-categories','db:get-low-stock'].includes(channel)){
    if(input!=null&&input!==shop)throw new Error('Cross-shop access denied');return shop
  }
  if(channel==='db:get-shop-current'||channel==='db:get-suppliers'||channel==='db:list-users')return {shopId:shop}
  if(channel==='db:get-today-cash-session')return {terminalId:input??'T1',shopId:shop}
  if(channel==='db:get-recent-cash-sessions')return {limit:Math.min(100,Math.max(1,Number(input)||30)),shopId:shop}
  if(['db:get-expense-by-id','db:delete-expense'].includes(channel)){belongs('expenses',input);return {id:input,shopId:shop}}
  if(channel==='db:delete-supplier'){belongs('suppliers',input);return {id:input,shopId:shop}}
  if(channel.startsWith('image:')||channel.startsWith('printer:')||channel.startsWith('sync:')||channel.startsWith('app:')||channel==='auth:logout')return input
  const data=scope(object(input))
  if(channel==='db:get-analytics')validateReportDates(data)
  if(channel==='db:get-product-by-barcode' && (typeof data.barcode!=='string' || data.barcode.length===0 || data.barcode.length>256))throw new Error('Invalid barcode')
  if(channel==='db:update-expense'||channel==='db:update-supplier'){
    belongs(channel==='db:update-expense'?'expenses':'suppliers',data.id)
    data.data=scope(object(data.data))
  }
  const body=(channel==='db:update-expense'||channel==='db:update-supplier')?data.data:data
  if(channel==='db:delete-user'){const data=scope(object(input));if(typeof data.id!=='string')throw new Error('Invalid account');return {id:data.id,shopId:shop,actorId:user.id}}
  if(channel==='db:create-user'){if(!['owner','cashier','staff'].includes(data.role))throw new Error('Invalid account role');return {shopId:shop,actorId:user.id,username:data.username,role:data.role,password:data.password}}
  if(channel==='db:create-order'){data.cashier_id=user.id;data.cashier_name=user.name}
  if(channel==='db:upsert-product'){
    belongs('products',body.id)
    if(body.is_active!==0){if(typeof body.name!=='string'||!body.name.trim())throw new Error('Product name required');toMinor(Number(body.price));if(body.cost_price!=null)toMinor(Number(body.cost_price))}
    for(const key of ['initial_stock','min_quantity','current_stock'])if(body[key]!=null&&(!Number.isFinite(Number(body[key]))||Number(body[key])<0))throw new Error('Invalid stock')
  }
  if(channel==='db:save-inventory-operation'||channel==='db:create-product') data.doneBy=user.id
  if(channel==='db:record-stock-movement'){
    belongs('products',body.productId)
    belongs('suppliers',body.supplierId,true)
    if(!['IN','OUT','ADJUST','RETURN','DAMAGE'].includes(body.type))throw new Error('Invalid stock movement')
    if(body.type==='ADJUST'&&body.quantity===0){}else quantityMillis(body.quantity)
    if(body.costPerUnit!=null)toMinor(body.costPerUnit)
    if(body.totalCost!=null)toMinor(body.totalCost)
    body.doneBy=user.id
  }
  if(channel==='db:create-expense'||channel==='db:update-expense'){
    if(typeof body.description!=='string'||!body.description.trim()||toMinor(body.amount)<=0)throw new Error('A description and positive amount are required')
    belongs('products',body.linkedProductId,true);belongs('suppliers',body.supplierId,true);belongs('stock_movements',body.linkedStockMovementId,true)
    body.addedBy=user.id
  }
  if(channel==='db:create-cash-session'){toMinor(body.openingFloat);body.cashierId=user.id;body.cashierName=user.name;delete body.sessionDate}
  if(channel==='db:upsert-category'&&body.id){
    const category=db.queryOne<{shop_id:string|null}>('SELECT shop_id FROM categories WHERE id=?',[body.id])
    if(category?.shop_id&&category.shop_id!==shop)throw new Error('Cross-shop access denied')
  }
  if(body.limit!=null)body.limit=Math.min(1000,Math.max(1,Number(body.limit)||100))
  return data
}

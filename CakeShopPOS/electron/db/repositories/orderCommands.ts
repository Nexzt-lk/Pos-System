import { randomUUID } from 'crypto'
import type { POSDatabase } from '../store'
import { calculateTotals, toMinor, quantityMillis } from '../../../shared/pricing'

export interface SaleInput {
  id?:string; local_id?:string; shop_id:string; cashier_id:string; cashier_name?:string; terminal_id?:string
  discount_type?:'fixed'|'percent'; discount_amount?:number; tax_amount?:number; note?:string
  items: {product_id:string;quantity:number;discount?:number}[]
  payments: {method:string;cash_given?:number;reference_no?:string}[]
}
type Product={id:string;name:string;item_code:string;price:number;cost_price:number|null;is_active:number;shop_id:string;track_inventory:number}
export function businessDate(now=new Date()):string {
  return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Colombo',year:'numeric',month:'2-digit',day:'2-digit'}).format(now)
}
export function nextOrderNumber(db:POSDatabase,_shop:string,terminal:string):string {
  if(!/^[A-Za-z0-9]{1,16}$/.test(terminal))throw new Error('Invalid terminal ID')
  const prefix='ORD-'+businessDate().replace(/-/g,'')+'-'
  db.run('INSERT INTO order_counters(prefix,last_seq) VALUES (?,COALESCE((SELECT MAX(CAST(substr(order_no,?) AS INTEGER)) FROM orders WHERE substr(order_no,1,?)=?),0)+1) ON CONFLICT(prefix) DO UPDATE SET last_seq=last_seq+1',[prefix,prefix.length+1,prefix.length,prefix])
  return prefix+String(db.queryOne<{last_seq:number}>('SELECT last_seq FROM order_counters WHERE prefix=?',[prefix])!.last_seq).padStart(4,'0')
}
export function createSale(db:POSDatabase,input:SaleInput) {
  if(!input||!input.shop_id||!input.cashier_id||!Array.isArray(input.items)||input.items.length<1||input.items.length>200)throw new Error('Invalid sale')
  if(!Array.isArray(input.payments)||input.payments.length!==1)throw new Error('Select one payment method')
  const localId=input.local_id??input.id??randomUUID()
  if(typeof localId!=='string'||localId.length<1||localId.length>128)throw new Error('Invalid idempotency key')
  let result: {success:boolean;orderId:string;orderNo:string;order:Record<string,unknown>}|undefined
  db.batch(()=>{
    const existing=db.queryOne<{id:string;order_no:string;shop_id:string}>('SELECT * FROM orders WHERE local_id=?',[localId])
    if(existing){
      if(existing.shop_id!==input.shop_id)throw new Error('Idempotency key already used')
      const saved = db.queryOne<{cashier_id:string;discount_amount:number;tax_amount:number;note:string|null}>('SELECT cashier_id,discount_amount,tax_amount,note FROM orders WHERE id=?',[existing.id])!
      const savedLines = db.query<{product_id:string;quantity:number;discount:number}>('SELECT product_id,quantity,discount FROM order_items WHERE order_id=?',[existing.id])
      const signature = (lines: {product_id:string;quantity:number;discount?:number}[]) => JSON.stringify(lines.map(line => [line.product_id,line.quantity,line.discount??0]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))))
      const payment = db.queryOne<{method:string;cash_given:number|null;reference_no:string|null}>('SELECT method,cash_given,reference_no FROM payments WHERE order_id=?',[existing.id])!
      const tender = input.payments[0]
      if (saved.cashier_id!==input.cashier_id || saved.discount_amount!==(input.discount_amount??0) || saved.tax_amount!==(input.tax_amount??0) ||
          (saved.note??'')!==(input.note??'') || signature(savedLines)!==signature(input.items) || payment.method!==tender.method?.toUpperCase() ||
          (payment.method==='CASH' && payment.cash_given!==tender.cash_given) || (payment.reference_no??'')!==(tender.reference_no??'')) {
        throw new Error('This retry key belongs to a different sale. Recover the original receipt before starting another sale.')
      }
      result={success:true,orderId:existing.id,orderNo:existing.order_no,order:{...existing,items:db.query('SELECT * FROM order_items WHERE order_id=?',[existing.id]),payments:db.query('SELECT * FROM payments WHERE order_id=?',[existing.id])}}
      return
    }
    const products=input.items.map(line=>{
      if(!line||typeof line.product_id!=='string')throw new Error('Invalid product')
      quantityMillis(line.quantity)
      const product=db.queryOne<Product>('SELECT * FROM products WHERE id=? AND shop_id=? AND is_active=1',[line.product_id,input.shop_id])
      if(!product)throw new Error('Product unavailable in this shop')
      return product
    })
    const priced=input.items.map((line,i)=>({unit_price:Number(products[i].price),quantity:line.quantity,discount:line.discount??0}))
    const totals=calculateTotals(priced,'fixed',input.discount_amount??0)
    const tax=toMinor(input.tax_amount??0)
    const totalMinor=toMinor(totals.total)+tax
    toMinor(totalMinor/100)
    const tender=input.payments[0],method=tender.method?.toUpperCase()
    if(method!=='CASH'&&method!=='CARD'&&method!=='TRANSFER')throw new Error('Unsupported payment method')
    const cash=method==='CASH'?toMinor(tender.cash_given??-1):null
    if(cash!==null&&cash<totalMinor)throw new Error('Cash given is less than the total')
    const id=randomUUID(),created=new Date().toISOString(),terminal=input.terminal_id??'T1'
    const orderNo=nextOrderNumber(db,input.shop_id,terminal)
    const items=priced.map((line,i)=>({...line,product_id:products[i].id,product_name:products[i].name,item_code:products[i].item_code,cost_price:products[i].cost_price,subtotal:totals.lines[i].subtotalMinor/100}))
    const payment={method,amount:totalMinor/100,cash_given:cash===null?null:cash/100,change_given:cash===null?null:(cash-totalMinor)/100,reference_no:tender.reference_no??null}
    const order={id,local_id:localId,order_no:orderNo,shop_id:input.shop_id,cashier_id:input.cashier_id,cashier_name:input.cashier_name??'',terminal_id:terminal,subtotal:totals.subtotal,discount_type:input.discount_type??'fixed',discount_amount:totals.orderDiscount,tax_amount:tax/100,total_amount:totalMinor/100,status:'completed',note:input.note??null,created_at:created,items,payments:[payment]}
    db.run("INSERT INTO orders(id,local_id,order_no,shop_id,cashier_id,cashier_name,terminal_id,subtotal,discount_type,discount_amount,tax_amount,total_amount,status,note,created_at,sync_status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'pending')",[id,localId,orderNo,input.shop_id,input.cashier_id,order.cashier_name,terminal,totals.subtotal.toFixed(2),order.discount_type,totals.orderDiscount.toFixed(2),(tax/100).toFixed(2),(totalMinor/100).toFixed(2),'completed',order.note,created])
    items.forEach((item,index)=>{
      db.run('INSERT INTO order_items(id,order_id,product_id,product_name,item_code,unit_price,cost_price,quantity,discount,subtotal) VALUES (?,?,?,?,?,?,?,?,?,?)',[randomUUID(),id,item.product_id,item.product_name,item.item_code,item.unit_price.toFixed(2),item.cost_price?.toFixed(2)??null,item.quantity,item.discount.toFixed(2),item.subtotal.toFixed(2)])
      if(products[index].track_inventory){
        const before=Number(db.queryOne<{quantity:number}>('SELECT quantity FROM inventory WHERE product_id=?',[item.product_id])?.quantity??0)
        db.run("UPDATE inventory SET quantity=ROUND(quantity-?,3),updated_at=? WHERE product_id=? AND quantity>=?",[item.quantity,created,item.product_id,item.quantity])
        if(db.db.getRowsModified()!==1)throw new Error('Insufficient stock for '+item.product_name)
        const after=Number(db.queryOne<{quantity:number}>('SELECT quantity FROM inventory WHERE product_id=?',[item.product_id])!.quantity)
        db.run("INSERT INTO stock_movements(id,product_id,shop_id,type,quantity,quantity_before,quantity_after,reference_id,done_by,note,created_at,sync_status) VALUES (?,?,?,'SALE',?,?,?,?,?,?,?,'pending')",[randomUUID(),item.product_id,input.shop_id,item.quantity,before,after,id,input.cashier_id,'Sale '+orderNo,created])
      }
    })
    db.run('INSERT INTO payments(id,order_id,method,amount,cash_given,change_given,reference_no,created_at) VALUES (?,?,?,?,?,?,?,?)',[randomUUID(),id,method,payment.amount.toFixed(2),payment.cash_given?.toFixed(2)??null,payment.change_given?.toFixed(2)??null,payment.reference_no,created])
    db.run("INSERT INTO sync_queue(table_name,operation,record_id,payload,status,created_at) VALUES ('orders','INSERT',?,?,'pending',?)",[id,JSON.stringify(order),created])
    result={success:true,orderId:id,orderNo,order}
  })
  return result!
}

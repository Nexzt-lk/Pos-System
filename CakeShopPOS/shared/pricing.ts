export interface PricedLine { unit_price: number; quantity: number; discount?: number }
export const toMinor = (amount: number): number => {
  if(!Number.isFinite(amount) || amount<0 || amount>1_000_000_000)throw new Error('Invalid money amount')
  const cents=Math.round(amount*100)
  if(Math.abs(amount*100-cents)>0.00001)throw new Error('Money requires at most two decimal places')
  return cents
}
export const quantityMillis = (quantity: number): number => {
  const scaled=Math.round(quantity*1000)
  if(!Number.isFinite(quantity)||quantity<=0||quantity>1_000_000||Math.abs(quantity*1000-scaled)>0.00001)throw new Error('Quantity must be positive with at most three decimal places')
  return scaled
}
export function lineGross(price:number,quantity:number):number {
  const cents=Number((BigInt(toMinor(price))*BigInt(quantityMillis(quantity))+500n)/1000n)
  if(!Number.isSafeInteger(cents)||cents>100_000_000_000)throw new Error('Line total exceeds supported range')
  return cents
}
export function calculateTotals(items: PricedLine[], type: 'fixed'|'percent'='fixed', value=0, taxRate=0) {
  const lines=items.map(item=>{
    const gross=lineGross(item.unit_price,item.quantity),discount=toMinor(item.discount??0)
    if(discount>gross)throw new Error('Line discount exceeds price')
    return {subtotalMinor:gross-discount,discountMinor:discount}
  })
  const subtotal=lines.reduce((sum,line)=>sum+line.subtotalMinor,0)
  if(!Number.isFinite(value)||value<0||!Number.isFinite(taxRate)||taxRate<0||taxRate>100)throw new Error('Invalid discount or tax')
  if(type==='percent'&&value>100)throw new Error('Discount cannot exceed 100 percent')
  const discount=type==='percent'?Math.round(subtotal*value/100):toMinor(value)
  if(discount>subtotal)throw new Error('Order discount exceeds subtotal')
  const tax=Math.round((subtotal-discount)*taxRate/100)
  const total=subtotal-discount+tax
  if(!Number.isSafeInteger(total)||total>100_000_000_000)throw new Error('Total exceeds supported range')
  return {lines,subtotal:subtotal/100,orderDiscount:discount/100,lineDiscount:lines.reduce((s,l)=>s+l.discountMinor,0)/100,tax:tax/100,total:total/100}
}

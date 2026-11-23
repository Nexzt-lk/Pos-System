
import { validateReportDates } from '../../shared/reportDates'
import { toMinor } from '../../shared/pricing'

export function requestObject(value: unknown): Record<string, unknown> {
  if (value == null) return {}
  if (typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid request')
  return {...value as Record<string, unknown>}
}
function text(value: unknown, label: string, max = 256): void {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new Error('Invalid ' + label)
}
export function validateIpcPayload(channel: string, input: unknown): void {
  if (channel === 'db:get-today-cash-session') {
    if (input != null) text(input, 'terminal', 64)
    return
  }
  if (channel === 'db:get-recent-cash-sessions') {
    if (input != null && (typeof input !== 'number' || !Number.isSafeInteger(input) || input < 1 || input > 1000)) throw new Error('Invalid limit')
    return
  }
  if (['db:get-expense-by-id','db:delete-expense','db:delete-supplier','image:save'].includes(channel)) {
    text(input, 'record', channel === 'image:save' ? 4096 : 128)
    return
  }
  if (['db:get-categories','db:get-low-stock'].includes(channel) || (channel === 'db:get-products' && typeof input === 'string')) {
    if (input != null) text(input, 'shop', 128)
    return
  }
  const data = requestObject(input)
  for (const key of ['id','shopId','shop_id','productId','supplierId','categoryId','terminalId']) {
    if (data[key] != null) text(data[key],key,128)
  }
  for (const key of ['search','category','invoiceNo']) {
    if (data[key] != null && (typeof data[key] !== 'string' || (data[key] as string).length > 256)) throw new Error('Invalid ' + key)
  }
  if (data.limit != null && (typeof data.limit !== 'number' || !Number.isSafeInteger(data.limit) || data.limit < 1 || data.limit > 1000)) throw new Error('Invalid limit')
  for (const key of ['date','dateStr','from','to','expenseDate']) {
    if (data[key] != null) validateReportDates({dateStr: data[key] as string})
  }
  if (typeof data.from === 'string' && typeof data.to === 'string' && data.from > data.to) throw new Error('Invalid date range')
  if (channel === 'backup:connect') {
    text(data.email,'backup email',320);text(data.password,'backup password',1024)
  }
  if (channel.startsWith('printer:')) {
    if (data.printerName != null) text(data.printerName,'printer name')
    const document = requestObject(data.data)
    text(document.dateTime,'print date')
    if (channel === 'printer:print-receipt') {
      text(document.orderNo,'order number');text(document.shopName,'shop name')
      for (const key of ['subtotal','discountAmount','taxAmount','totalAmount']) toMinor(document[key] as number)
      if (!Array.isArray(document.items) || !document.items.length || document.items.length > 1000) throw new Error('Invalid receipt items')
      for (const value of document.items) {
        const item=requestObject(value);text(item.name,'item name')
        if (!['number','string'].includes(typeof item.quantity) || !Number.isFinite(Number(item.quantity)) || Number(item.quantity) <= 0) throw new Error('Invalid print quantity')
        toMinor(item.unitPrice as number);toMinor(item.subtotal as number)
      }
    } else {
      text(document.voucherNo,'voucher number');text(document.description,'description',4000);toMinor(document.amount as number)
    }
  }
}

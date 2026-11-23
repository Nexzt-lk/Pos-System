import { routeBackend } from './backendRouter'
import { ordersApi, CreateSaleRequest } from './ordersApi'
import type { DiscountType, PaymentMethod } from '../types/order'

export interface CheckoutOrder {
  id: string
  local_id: string
  shop_id: string
  terminal_id: string
  order_no: string
  cashier_id: string
  cashier_name: string
  subtotal: number
  discount_type: DiscountType
  discount_amount: number
  tax_amount: number
  total_amount: number
  status: string
  created_at: string
  items: {product_id: string; product_name: string; unit_price: number; cost_price?: number; quantity: number; discount: number; subtotal: number}[]
  payments: {method: string; amount: number; cash_given?: number; change_given?: number; reference_no?: string}[]
}

export const checkoutApi = {
  save: (draft: CheckoutOrder): Promise<CheckoutOrder> => routeBackend(
    async bridge => {
      const result = await bridge.createOrder(draft)
      if (!result?.success || !result.order?.id || !Array.isArray(result.order.items) || !Array.isArray(result.order.payments)) {
        throw new Error('Sale was not saved')
      }
      return {...draft, ...result.order}
    },
    async () => {
      const tender = draft.payments[0]
      const request: CreateSaleRequest = {
        idempotencyKey: draft.local_id, localId: draft.local_id, cashierId: draft.cashier_id, terminalId: draft.terminal_id,
        items: draft.items.map(item => ({productId: item.product_id, quantity: item.quantity, discount: item.discount})),
        discountType: draft.discount_type, discountAmount: draft.discount_amount, taxAmount: draft.tax_amount,
        paymentMethod: tender.method as PaymentMethod, cashGiven: tender.cash_given, cardReferenceNo: tender.reference_no
      }
      const saved = await ordersApi.createSale(request, draft.local_id)
      return {...draft, id:saved.id, local_id:saved.localId, order_no:saved.orderNo, created_at:saved.createdAt,
        status:saved.status, subtotal:saved.subtotal, discount_amount:saved.discountAmount,
        tax_amount:saved.taxAmount, total_amount:saved.totalAmount,
        items:saved.items.map((item,index)=>({...draft.items[index],product_name:item.productName,
          unit_price:item.unitPrice,quantity:item.quantity,discount:item.discount,subtotal:item.subtotal})),
        payments:saved.payments.map(payment=>({method:payment.method,amount:payment.amount,
          cash_given:payment.cashGiven,change_given:payment.changeGiven}))}
    }
  )
}

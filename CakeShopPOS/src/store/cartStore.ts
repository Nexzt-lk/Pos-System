import { calculateTotals, lineGross } from '../../shared/pricing'
import { create } from 'zustand'
import { Product } from '../types/product'
import { OrderItem, DiscountType, PaymentMethod } from '../types/order'

export interface CartItem extends OrderItem {
  barcode?: string
  image_path?: string
  unit: string
  current_stock?: number
  track_inventory?: boolean
  // The owner's discount on this product, in percent. The server lets cashiers give at most this.
  discount_percent?: number
  // True when the cashier typed the price (weighed items): the discount is then only the rounding left over.
  priced_by_amount?: boolean
}

// The product's discount for a line, in rupees. Rounded down to the cent so it never exceeds what the
// server allows (it rounds the same amount to the nearest cent).
const productDiscount = (unitPrice: number, quantity: number, percent = 0): number =>
  percent > 0 ? Math.floor(lineGross(unitPrice, quantity) * percent / 100 + 1e-9) / 100 : 0

interface CartState {
  items: CartItem[]
  discountType: DiscountType
  discountValue: number // percentage (0-100) or fixed amount
  taxRate: number // percentage e.g. 0%
  customerNote: string
  paymentMethod: PaymentMethod
  cashTendered: number

  // Actions
  addItem: (product: Product, quantity?: number, replaceQty?: boolean, customSubtotal?: number) => void
  removeItem: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => void
  setItemQuantity: (productId: string, quantity: number) => void
  setItemDiscount: (productId: string, discountAmount: number) => void
  setOrderDiscount: (type: DiscountType, value: number) => void
  setCustomerNote: (note: string) => void
  setPaymentMethod: (method: PaymentMethod) => void
  setCashTendered: (amount: number) => void
  clearCart: () => void

  // Computed Selectors
  getSubtotal: () => number
  getDiscountAmount: () => number
  getTaxAmount: () => number
  getTotalAmount: () => number
  getChangeAmount: () => number
  getItemCount: () => number
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  discountType: 'fixed',
  discountValue: 0,
  taxRate: 0,
  customerNote: '',
  paymentMethod: 'CASH',
  cashTendered: 0,

  addItem: (product, quantity = 1, replaceQty = false, customSubtotal?: number) => {
    if (!Number.isFinite(quantity) || quantity <= 0 || (customSubtotal !== undefined && !Number.isFinite(customSubtotal))) return
    set(state => {
      const previous = state.items.find(item => item.product_id === product.id)
      const requested = replaceQty ? quantity : (previous?.quantity ?? 0) + quantity
      const quantityLimit = product.track_inventory ? product.current_stock ?? requested : requested
      const qty = Math.round(Math.min(requested, quantityLimit) * 1000) / 1000
      if (qty <= 0) return state
      const gross = lineGross(product.price, qty) / 100
      const discountPercent = product.discount_percent ?? 0
      const discount = customSubtotal === undefined
        ? Math.min(productDiscount(product.price, qty, discountPercent), gross)
        : Math.max(0, Math.min(gross, Math.round((gross - customSubtotal) * 100) / 100))
      const item: CartItem = {
        shop_id: product.shop_id || 'default', product_id: product.id, product_name: product.name,
        unit_price: product.price, cost_price: product.cost_price, quantity: qty, discount,
        subtotal: calculateTotals([{unit_price:product.price,quantity:qty,discount}]).subtotal,
        barcode: product.barcode, image_path: product.image_path || product.imagePath,
        unit: product.unit || 'pcs', current_stock: product.current_stock,
        track_inventory: product.track_inventory,
        discount_percent: discountPercent, priced_by_amount: customSubtotal !== undefined
      }
      return {items: previous ? state.items.map(existing => existing.product_id === product.id ? item : existing) : [...state.items,item]}
    })
  },

  removeItem: (productId) => {
    set((state) => ({
      items: state.items.filter((i) => i.product_id !== productId)
    }))
  },

  setItemQuantity: (productId, quantity) => {
    if (!Number.isFinite(quantity)) return
    set(state => ({items: state.items.flatMap(item => {
      if (item.product_id !== productId) return [item]
      const available = item.track_inventory ? item.current_stock ?? quantity : quantity
      const qty = Math.round(Math.min(quantity, available) * 1000) / 1000
      if (qty <= 0) return []
      // Typing a new quantity drops a typed price, so the product's own discount applies again.
      const discount = Math.min(productDiscount(item.unit_price, qty, item.discount_percent), lineGross(item.unit_price,qty)/100)
      const next = {...item,quantity:qty,discount,priced_by_amount:false}
      return [{...next,subtotal:calculateTotals([next]).subtotal}]
    })}))
  },
  updateQuantity: (productId, quantity) => get().setItemQuantity(productId,quantity),

  setItemDiscount: (productId, discountAmount) => {
    if (!Number.isFinite(discountAmount)) return
    set(state => ({items: state.items.map(item => {
      if (item.product_id !== productId) return item
      const gross = lineGross(item.unit_price, item.quantity) / 100
      const discount = Math.min(gross, Math.max(0, Math.round(discountAmount * 100) / 100))
      const next = {...item, discount}
      return {...next, subtotal: calculateTotals([next]).subtotal}
    })}))
  },

  setOrderDiscount: (type, value) => {
    if (Number.isFinite(value)) set({ discountType: type, discountValue: Math.max(0, Math.round(value * 100) / 100) })
  },

  setCustomerNote: (note) => set({ customerNote: note }),
  setPaymentMethod: (method) => set({ paymentMethod: method }),
  setCashTendered: (amount) => set({ cashTendered: amount }),

  clearCart: () =>
    set({
      items: [],
      discountType: 'fixed',
      discountValue: 0,
      customerNote: '',
      cashTendered: 0
    }),

  getSubtotal: () => calculateTotals(get().items).subtotal,
  getDiscountAmount: () => {
    const state = get()
    const subtotal = calculateTotals(state.items).subtotal
    const value = Math.min(state.discountValue, state.discountType === 'percent' ? 100 : subtotal)
    return calculateTotals(state.items, state.discountType, value).orderDiscount
  },
  getTaxAmount: () => calculateTotals(get().items, 'fixed', get().getDiscountAmount(), get().taxRate).tax,
  getTotalAmount: () => calculateTotals(get().items, 'fixed', get().getDiscountAmount(), get().taxRate).total,

  getChangeAmount: () => {
    const { cashTendered } = get()
    const total = get().getTotalAmount()
    return Math.max(0, cashTendered - total)
  },

  getItemCount: () => {
    return get().items.reduce((sum, item) => sum + item.quantity, 0)
  }
}))

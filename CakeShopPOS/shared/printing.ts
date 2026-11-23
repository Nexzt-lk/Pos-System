export interface ReceiptPrintData {
  shopName: string
  branchName?: string
  address?: string
  phone?: string
  orderNo: string
  cashierName?: string
  dateTime: string
  items: Array<{
    name: string
    quantity: number | string
    unitPrice: number
    subtotal: number
  }>
  subtotal: number
  discountAmount: number
  taxAmount: number
  totalAmount: number
  paymentMethod: string
  cashGiven?: number
  changeGiven?: number
  footerNote?: string
}

export interface ExpenseVoucherPrintData {
  shopName?: string
  branchName?: string
  address?: string
  phone?: string
  voucherNo: string
  dateTime: string
  category: string
  description: string
  amount: number
  addedBy?: string
  footerNote?: string
}


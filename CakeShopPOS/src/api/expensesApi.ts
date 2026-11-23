import { routeBackend } from './backendRouter'
import { validateReportDates } from '../../shared/reportDates'
import type { ExpenseVoucherPrintData } from '../../shared/printing'
import { apiClient } from './apiClient'

export interface ExpenseDto {
  id: string
  shopId?: string
  shop_id?: string
  category?: string
  description: string
  amount: number
  expenseDate: string
  supplierId?: string | null
  supplierName?: string | null
  invoiceNo?: string | null
  paymentMethod?: string
  linkedProductId?: string | null
  linkedStockMovementId?: string | null
  addedBy?: string
  createdAt?: string
  localId?: string
  syncStatus?: string
}

export interface CreateExpenseRequest {
  shopId?: string
  shop_id?: string
  category?: string
  description: string
  amount: number
  expenseDate?: string
  supplierId?: string | null
  supplierName?: string | null
  invoiceNo?: string | null
  paymentMethod?: string
  linkedProductId?: string | null
  linkedStockMovementId?: string | null
  addedBy?: string
}

export interface UpdateExpenseRequest {
  shopId?: string
  shop_id?: string
  category?: string
  description: string
  amount: number
  expenseDate: string
  supplierId?: string | null
  supplierName?: string | null
  invoiceNo?: string | null
  paymentMethod?: string
  addedBy?: string
}

export interface ExpenseSummaryDto {
  totalAmount: number
  count: number
  avgAmount: number
  maxAmount: number
  todayTotal: number
  todayCount: number
  monthTotal: number
  categoryBreakdown: Array<{ category: string; total: number; count: number }>
}


interface ExpenseRecord extends Partial<ExpenseDto> {
  expense_date?: string; shop_id?: string; supplier_id?: string | null; supplier_name?: string | null;
  invoice_no?: string | null; payment_method?: string; linked_product_id?: string | null;
  linked_stock_movement_id?: string | null; added_by?: string; created_at?: string;
  local_id?: string; sync_status?: string
}
export function normalizeExpense(value: unknown): ExpenseDto {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid expense response')
  const raw = value as ExpenseRecord
  const date = raw.expenseDate ?? raw.expense_date
  if (typeof raw.id !== 'string' || !raw.id || typeof raw.description !== 'string' ||
      raw.amount == null || !Number.isFinite(Number(raw.amount)) || Number(raw.amount) < 0 ||
      typeof date !== 'string') throw new Error('Invalid expense response')
  validateReportDates({dateStr:date})
  return {
    id:raw.id, shopId:raw.shopId ?? raw.shop_id, shop_id:raw.shop_id ?? raw.shopId,
    category:raw.category ?? 'Other',description:raw.description,amount:Number(raw.amount),expenseDate:date,
    supplierId:raw.supplierId ?? raw.supplier_id ?? null,supplierName:raw.supplierName ?? raw.supplier_name ?? null,
    invoiceNo:raw.invoiceNo ?? raw.invoice_no ?? null,paymentMethod:raw.paymentMethod ?? raw.payment_method ?? 'CASH',
    linkedProductId:raw.linkedProductId ?? raw.linked_product_id ?? null,
    linkedStockMovementId:raw.linkedStockMovementId ?? raw.linked_stock_movement_id ?? null,
    addedBy:raw.addedBy ?? raw.added_by,createdAt:raw.createdAt ?? raw.created_at,
    localId:raw.localId ?? raw.local_id,syncStatus:raw.syncStatus ?? raw.sync_status
  }
}
function normalizeExpenses(rows: unknown): ExpenseDto[] {
  if (!Array.isArray(rows)) throw new Error('Invalid expense list response')
  return rows.map(normalizeExpense)
}
type ExpenseQuery = { from?: string; to?: string; category?: string; search?: string; shopId?: string }
async function list(params?: ExpenseQuery): Promise<ExpenseDto[]> {
  const rows = await routeBackend<unknown>(api => api.getExpenses(params), () => apiClient.get<unknown>('/expenses',{params}))
  return normalizeExpenses(rows)
}
export const expensesApi = {
  getAll: (params?: ExpenseQuery) => list(params),
  getByDateRange: (from: string,to: string,category?: string,search?: string,shopId?: string) => list({from,to,category,search,shopId}),
  getById: async (id: string): Promise<ExpenseDto | null> => {
    const row = await routeBackend<unknown>(api => api.getExpenseById(id), async () => (await list()).find(item => item.id === id) ?? null)
    return row == null ? null : normalizeExpense(row)
  },
  create: async (data: CreateExpenseRequest): Promise<ExpenseDto> => normalizeExpense(await routeBackend<unknown>(
    api => api.createExpense(data), () => apiClient.post<unknown>('/expenses',data))),
  update: async (id: string,data: UpdateExpenseRequest): Promise<ExpenseDto> => normalizeExpense(await routeBackend<unknown>(
    api => api.updateExpense(id,data), () => apiClient.put<unknown>('/expenses/'+encodeURIComponent(id),data))),
  delete: async (id: string): Promise<void> => {
    await routeBackend<void>(async api => {await api.deleteExpense(id)}, () => apiClient.delete<void>('/expenses/'+encodeURIComponent(id)))
  },
  getSummary: (params?: {from?:string;to?:string}): Promise<ExpenseSummaryDto> => routeBackend(
    api => api.getExpenseSummary(params), () => Promise.reject(new Error('Expense summary is available in the desktop POS'))),
  printVoucher: (data: ExpenseVoucherPrintData,printerName?: string) => routeBackend<{success:boolean;message?:string;printerUsed?:string}>(
    api => api.printExpenseVoucher(data,printerName),
    async () => ({success:false,message:'Printer service not available in current environment'}))
}
export default expensesApi

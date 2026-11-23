import type { POSDatabase } from '../../store'
import type { resolveReportRange } from './reportRange'

interface DetailedExpensesRow {
  id: string
  category: string
  description: string
  amount: number
  expense_date: string
  added_by: string
  payment_method: string
  notes: string
  shop_id: string
}

const detailedExpensesSql = `
      SELECT 
        id,
        COALESCE(category, 'General') as category,
        COALESCE(description, '') as description,
        COALESCE(amount, 0) as amount,
        COALESCE(substr(expense_date, 1, 10), substr(created_at, 1, 10), date('now')) as expense_date,
        COALESCE(added_by, 'Staff') as added_by,
        COALESCE(payment_method, 'CASH') as payment_method,
        COALESCE(supplier_name, invoice_no, '') as notes,
        COALESCE(shop_id, 'b0000000-0000-0000-0000-000000000001') as shop_id
      FROM expenses
      WHERE COALESCE(substr(expense_date, 1, 10), substr(created_at, 1, 10), date('now')) >= ?
        AND COALESCE(substr(expense_date, 1, 10), substr(created_at, 1, 10), date('now')) <= ?
        AND (? = 0 OR shop_id = ? OR (shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
      ORDER BY expense_date DESC, created_at DESC
    `

interface Input {
  db: POSDatabase
  startDateStr: ReturnType<typeof resolveReportRange>['startDateStr']
  endDateStr: ReturnType<typeof resolveReportRange>['endDateStr']
  isSpecificShop: boolean
  targetShopId: string
}

export function readExpenseLedger({ db, startDateStr, endDateStr, isSpecificShop, targetShopId }: Input) {
  // Detailed expenses list for drill-down & reports
  const detailedExpenses = db.query<DetailedExpensesRow>(
    detailedExpensesSql,
    [startDateStr, endDateStr, isSpecificShop ? 1 : 0, targetShopId, targetShopId]
  )

  return { detailedExpenses }
}

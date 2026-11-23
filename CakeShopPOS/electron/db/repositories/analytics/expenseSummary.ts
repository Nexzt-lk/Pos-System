import type { POSDatabase } from '../../store'
import type { resolveReportRange } from './reportRange'

interface ExpensesSummaryRow {
  total_expenses: number
  expense_count: number
}

const expensesSummarySql = `
      SELECT 
        COALESCE((sum(money_cents(amount)) / 100.0), 0) as total_expenses,
        count(*) as expense_count
      FROM expenses
      WHERE COALESCE(substr(expense_date, 1, 10), substr(created_at, 1, 10), date('now')) >= ?
        AND COALESCE(substr(expense_date, 1, 10), substr(created_at, 1, 10), date('now')) <= ?
        AND (? = 0 OR shop_id = ? OR (shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
    `

interface ExpenseCategoriesRow {
  category: string
  total_amount: number
  count: number
}

const expenseCategoriesSql = `
      SELECT 
        COALESCE(category, 'General') as category,
        COALESCE((sum(money_cents(amount)) / 100.0), 0) as total_amount,
        count(*) as count
      FROM expenses
      WHERE COALESCE(substr(expense_date, 1, 10), substr(created_at, 1, 10), date('now')) >= ?
        AND COALESCE(substr(expense_date, 1, 10), substr(created_at, 1, 10), date('now')) <= ?
        AND (? = 0 OR shop_id = ? OR (shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
      GROUP BY COALESCE(category, 'General')
      ORDER BY total_amount DESC
    `

interface Input {
  db: POSDatabase
  startDateStr: ReturnType<typeof resolveReportRange>['startDateStr']
  endDateStr: ReturnType<typeof resolveReportRange>['endDateStr']
  isSpecificShop: boolean
  targetShopId: string
}

export function readExpenseSummary({ db, startDateStr, endDateStr, isSpecificShop, targetShopId }: Input) {
  // 9. Owner's Executive Business Intelligence Metrics
  // Expenses query (matching both expense_date and created_at fallback)
  const expensesSummary = db.queryOne<ExpensesSummaryRow>(
    expensesSummarySql,
    [startDateStr, endDateStr, isSpecificShop ? 1 : 0, targetShopId, targetShopId]
  )

  const expenseCategories = db.query<ExpenseCategoriesRow>(
    expenseCategoriesSql,
    [startDateStr, endDateStr, isSpecificShop ? 1 : 0, targetShopId, targetShopId]
  )

  return { expensesSummary, expenseCategories }
}

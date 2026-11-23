import type { POSDatabase } from '../../store'
import type { resolveReportRange } from './reportRange'

interface CashierPerformanceRow {
  cashier_name: string
  orders_count: number
  total_revenue: number
  total_discount: number
  avg_ticket: number
}

const cashierPerformanceSql = `
      SELECT 
        COALESCE(o.cashier_name, u.name, 'Cashier') as cashier_name,
        count(o.id) as orders_count,
        COALESCE((sum(money_cents(o.total_amount)) / 100.0), 0) as total_revenue,
        COALESCE((sum(money_cents(o.discount_amount)) / 100.0), 0) as total_discount,
        COALESCE(avg(o.total_amount), 0) as avg_ticket
      FROM orders o
      LEFT JOIN users u ON o.cashier_id = u.id
      WHERE COALESCE(business_date(o.created_at), substr(o.created_at, 1, 10)) >= ? 
        AND COALESCE(business_date(o.created_at), substr(o.created_at, 1, 10)) <= ? 
        AND (LOWER(o.status) = 'completed' OR o.status IS NULL OR o.status = '')
        AND (? = 0 OR o.shop_id = ? OR (o.shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
      GROUP BY COALESCE(o.cashier_name, u.name, 'Cashier')
      ORDER BY total_revenue DESC
    `

interface Input {
  db: POSDatabase
  startDateStr: ReturnType<typeof resolveReportRange>['startDateStr']
  endDateStr: ReturnType<typeof resolveReportRange>['endDateStr']
  isSpecificShop: boolean
  targetShopId: string
}

export function readCashierPerformance({ db, startDateStr, endDateStr, isSpecificShop, targetShopId }: Input) {
  // Staff / Cashier sales performance
  const cashierPerformance = db.query<CashierPerformanceRow>(
    cashierPerformanceSql,
    [startDateStr, endDateStr, isSpecificShop ? 1 : 0, targetShopId, targetShopId]
  )

  return { cashierPerformance }
}

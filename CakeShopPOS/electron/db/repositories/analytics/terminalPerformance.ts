import type { POSDatabase } from '../../store'
import type { resolveReportRange } from './reportRange'

interface TerminalPerformanceRow {
  terminal_id: string
  orders_count: number
  total_revenue: number
}

const terminalPerformanceSql = `
      SELECT 
        COALESCE(terminal_id, 'T1') as terminal_id,
        count(id) as orders_count,
        COALESCE((sum(money_cents(total_amount)) / 100.0), 0) as total_revenue
      FROM orders
      WHERE COALESCE(business_date(created_at), substr(created_at, 1, 10)) >= ? 
        AND COALESCE(business_date(created_at), substr(created_at, 1, 10)) <= ? 
        AND (LOWER(status) = 'completed' OR status IS NULL OR status = '')
        AND (? = 0 OR shop_id = ? OR (shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
      GROUP BY COALESCE(terminal_id, 'T1')
      ORDER BY total_revenue DESC
    `

interface Input {
  db: POSDatabase
  startDateStr: ReturnType<typeof resolveReportRange>['startDateStr']
  endDateStr: ReturnType<typeof resolveReportRange>['endDateStr']
  isSpecificShop: boolean
  targetShopId: string
}

export function readTerminalPerformance({ db, startDateStr, endDateStr, isSpecificShop, targetShopId }: Input) {
  // Terminal Breakdown
  const terminalPerformance = db.query<TerminalPerformanceRow>(
    terminalPerformanceSql,
    [startDateStr, endDateStr, isSpecificShop ? 1 : 0, targetShopId, targetShopId]
  )

  return { terminalPerformance }
}

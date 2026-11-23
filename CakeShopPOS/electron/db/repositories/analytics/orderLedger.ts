import type { POSDatabase } from '../../store'
import type { resolveReportRange } from './reportRange'

interface RecentOrdersRow {
  id: string
  order_no: string
  created_at: string
  subtotal: number
  tax_amount: number
  total_amount: number
  discount_amount: number
  status: string
  items_count: number
  payment_method: string
  cashier_name: string
  terminal_id: string
}

const recentOrdersSql = `
      SELECT 
        o.id,
        o.order_no,
        o.created_at,
        COALESCE(o.subtotal, o.total_amount) as subtotal,
        COALESCE(o.tax_amount, 0) as tax_amount,
        o.total_amount,
        COALESCE(o.discount_amount, 0) as discount_amount,
        COALESCE(o.status, 'completed') as status,
        COALESCE((SELECT sum(quantity) FROM order_items WHERE order_id = o.id), 0) as items_count,
        CASE
          WHEN (SELECT count(DISTINCT UPPER(method)) FROM payments WHERE order_id = o.id) > 1 THEN 'MIXED'
          ELSE COALESCE((SELECT UPPER(method) FROM payments WHERE order_id = o.id LIMIT 1), 'CASH')
        END as payment_method,
        COALESCE(o.cashier_name, u.name, '') as cashier_name,
        COALESCE(o.terminal_id, 'T1') as terminal_id,
        COALESCE(o.shop_id, 'b0000000-0000-0000-0000-000000000001') as shop_id
      FROM orders o
      LEFT JOIN users u ON o.cashier_id = u.id
      WHERE COALESCE(business_date(o.created_at), substr(o.created_at, 1, 10)) >= ? 
        AND COALESCE(business_date(o.created_at), substr(o.created_at, 1, 10)) <= ? 
        AND (LOWER(o.status) = 'completed' OR o.status IS NULL OR o.status = '')
        AND (? = 0 OR o.shop_id = ? OR (o.shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
      ORDER BY o.created_at DESC
    `

interface Input {
  db: POSDatabase
  startDateStr: ReturnType<typeof resolveReportRange>['startDateStr']
  endDateStr: ReturnType<typeof resolveReportRange>['endDateStr']
  isSpecificShop: boolean
  targetShopId: string
}

export function readOrderLedger({ db, startDateStr, endDateStr, isSpecificShop, targetShopId }: Input) {
  // 7. Full Completed Orders Ledger for this range (used by the orders log + CSV exports)
  const recentOrders = db.query<RecentOrdersRow>(
    recentOrdersSql,
    [startDateStr, endDateStr, isSpecificShop ? 1 : 0, targetShopId, targetShopId]
  )

  return { recentOrders }
}

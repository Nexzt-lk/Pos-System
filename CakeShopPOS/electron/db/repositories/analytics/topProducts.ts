import type { POSDatabase } from '../../store'
import type { resolveReportRange } from './reportRange'

interface TopProductsRow {
  product_name: string
  total_qty: number
  total_revenue: number
}

const topProductsSql = `
      SELECT 
        COALESCE(oi.product_name, p.name, 'Unknown Item') as product_name,
        COALESCE(sum(oi.quantity), 0) as total_qty,
        COALESCE((sum(money_cents(oi.subtotal)) / 100.0), 0) as total_revenue
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE COALESCE(business_date(o.created_at), substr(o.created_at, 1, 10)) >= ? 
        AND COALESCE(business_date(o.created_at), substr(o.created_at, 1, 10)) <= ? 
        AND (LOWER(o.status) = 'completed' OR o.status IS NULL OR o.status = '')
        AND (? = 0 OR o.shop_id = ? OR (o.shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
      GROUP BY COALESCE(oi.product_name, p.name, 'Unknown Item')
      ORDER BY total_revenue DESC
      LIMIT 8
    `

interface Input {
  db: POSDatabase
  startDateStr: ReturnType<typeof resolveReportRange>['startDateStr']
  endDateStr: ReturnType<typeof resolveReportRange>['endDateStr']
  isSpecificShop: boolean
  targetShopId: string
}

export function readTopProducts({ db, startDateStr, endDateStr, isSpecificShop, targetShopId }: Input) {
  // 4. Top Selling Products
  const topProducts = db.query<TopProductsRow>(
    topProductsSql,
    [startDateStr, endDateStr, isSpecificShop ? 1 : 0, targetShopId, targetShopId]
  )

  return { topProducts }
}

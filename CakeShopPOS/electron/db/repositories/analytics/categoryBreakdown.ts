import type { POSDatabase } from '../../store'
import type { resolveReportRange } from './reportRange'

interface CategoryRowsRow {
  category_name: string
  color: string
  total_qty: number
  total_revenue: number
}

const categoryRowsSql = `
      SELECT 
        COALESCE(c.name, 'General') as category_name,
        COALESCE(c.color, '#16a34a') as color,
        COALESCE(sum(oi.quantity), 0) as total_qty,
        COALESCE((sum(money_cents(oi.subtotal)) / 100.0), 0) as total_revenue
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      LEFT JOIN products p ON oi.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE COALESCE(business_date(o.created_at), substr(o.created_at, 1, 10)) >= ? 
        AND COALESCE(business_date(o.created_at), substr(o.created_at, 1, 10)) <= ? 
        AND (LOWER(o.status) = 'completed' OR o.status IS NULL OR o.status = '')
        AND (? = 0 OR o.shop_id = ? OR (o.shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
      GROUP BY COALESCE(c.name, 'General')
      ORDER BY total_revenue DESC
    `

interface Input {
  db: POSDatabase
  startDateStr: ReturnType<typeof resolveReportRange>['startDateStr']
  endDateStr: ReturnType<typeof resolveReportRange>['endDateStr']
  isSpecificShop: boolean
  targetShopId: string
}

export function readCategoryBreakdown({ db, startDateStr, endDateStr, isSpecificShop, targetShopId }: Input) {
  // 5. Category Distribution
  const categoryRows = db.query<CategoryRowsRow>(
    categoryRowsSql,
    [startDateStr, endDateStr, isSpecificShop ? 1 : 0, targetShopId, targetShopId]
  )

  return { categoryRows }
}

import type { POSDatabase } from '../../store'
import type { resolveReportRange } from './reportRange'
import type { readSalesSummary } from './salesSummary'

interface ItemRowsRow {
  product_id: string
  product_name: string
  item_code: string
  category_name: string
  avg_unit_price: number
  avg_cost_price: number
  total_qty: number
  total_discount: number
  total_revenue: number
  total_cogs: number
  gross_profit: number
}

const itemRowsSql = `
      SELECT 
        COALESCE(oi.product_id, p.id, '') as product_id,
        COALESCE(oi.product_name, p.name, 'Unknown Item') as product_name,
        COALESCE(oi.item_code, p.item_code, '-') as item_code,
        COALESCE(c.name, 'General') as category_name,
        COALESCE(avg(oi.unit_price), p.price, 0) as avg_unit_price,
        COALESCE(avg(oi.cost_price), p.cost_price, 0) as avg_cost_price,
        COALESCE(sum(oi.quantity), 0) as total_qty,
        COALESCE(sum(oi.discount), 0) as total_discount,
        COALESCE((sum(money_cents(oi.subtotal)) / 100.0), 0) as total_revenue,
        COALESCE((sum(money_cents(oi.quantity * COALESCE(oi.cost_price, p.cost_price, 0))) / 100.0), 0) as total_cogs,
        COALESCE((sum(money_cents(oi.subtotal)) / 100.0) - (sum(money_cents(oi.quantity * COALESCE(oi.cost_price, p.cost_price, 0))) / 100.0), 0) as gross_profit
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      LEFT JOIN products p ON oi.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE COALESCE(business_date(o.created_at), substr(o.created_at, 1, 10)) >= ? 
        AND COALESCE(business_date(o.created_at), substr(o.created_at, 1, 10)) <= ? 
        AND (LOWER(o.status) = 'completed' OR o.status IS NULL OR o.status = '')
        AND (? = 0 OR o.shop_id = ? OR (o.shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
      GROUP BY COALESCE(oi.product_name, p.name, 'Unknown Item'), COALESCE(oi.item_code, p.item_code, '-')
      ORDER BY total_revenue DESC
    `

interface Input {
  db: POSDatabase
  startDateStr: ReturnType<typeof resolveReportRange>['startDateStr']
  endDateStr: ReturnType<typeof resolveReportRange>['endDateStr']
  isSpecificShop: boolean
  targetShopId: string
  totalRevenue: ReturnType<typeof readSalesSummary>['totalRevenue']
}

export function readItemPerformance({ db, startDateStr, endDateStr, isSpecificShop, targetShopId, totalRevenue }: Input) {
  // 8. Item-Wise Sales & Profit Performance Breakdown
  const itemRows = db.query<ItemRowsRow>(
    itemRowsSql,
    [startDateStr, endDateStr, isSpecificShop ? 1 : 0, targetShopId, targetShopId]
  )

  const itemBreakdown = itemRows.map((item) => {
    const marginPct = item.total_revenue > 0
      ? Number(((item.gross_profit / item.total_revenue) * 100).toFixed(1))
      : 0
    const revenueSharePct = totalRevenue > 0
      ? Number(((item.total_revenue / totalRevenue) * 100).toFixed(1))
      : 0
    return {
      ...item,
      margin_pct: marginPct,
      revenue_share_pct: revenueSharePct
    }
  })

  return { itemBreakdown }
}

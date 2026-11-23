import type { POSDatabase } from '../../store'
import type { resolveReportRange } from './reportRange'

interface SummaryRow {
  total_orders: number
  total_revenue: number
  total_subtotal: number
  total_discount: number
  total_tax: number
  avg_order_value: number
}

const summaryRowSql = `
      SELECT 
        count(*) as total_orders,
        COALESCE((sum(money_cents(total_amount)) / 100.0), 0) as total_revenue,
        COALESCE((sum(money_cents(subtotal)) / 100.0), 0) as total_subtotal,
        COALESCE((sum(money_cents(discount_amount)) / 100.0), 0) as total_discount,
        COALESCE((sum(money_cents(tax_amount)) / 100.0), 0) as total_tax,
        COALESCE(avg(total_amount), 0) as avg_order_value
      FROM orders
      WHERE COALESCE(business_date(created_at), substr(created_at, 1, 10)) >= ? 
        AND COALESCE(business_date(created_at), substr(created_at, 1, 10)) <= ? 
        AND (LOWER(status) = 'completed' OR status IS NULL OR status = '')
        AND (? = 0 OR shop_id = ? OR (shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
    `

interface PrevSummaryRow {
  total_orders: number
  total_revenue: number
}

const prevSummaryRowSql = `
      SELECT 
        count(*) as total_orders,
        COALESCE((sum(money_cents(total_amount)) / 100.0), 0) as total_revenue
      FROM orders
      WHERE COALESCE(business_date(created_at), substr(created_at, 1, 10)) >= ? 
        AND COALESCE(business_date(created_at), substr(created_at, 1, 10)) <= ? 
        AND (LOWER(status) = 'completed' OR status IS NULL OR status = '')
        AND (? = 0 OR shop_id = ? OR (shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
    `

interface ItemsStatsRow {
  total_items_sold: number
  total_cost: number
}

const itemsStatsSql = `
      SELECT 
        COALESCE(sum(oi.quantity), 0) as total_items_sold,
        COALESCE((sum(money_cents(oi.quantity * COALESCE(oi.cost_price, p.cost_price, 0))) / 100.0), 0) as total_cost
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE COALESCE(business_date(o.created_at), substr(o.created_at, 1, 10)) >= ? 
        AND COALESCE(business_date(o.created_at), substr(o.created_at, 1, 10)) <= ? 
        AND (LOWER(o.status) = 'completed' OR o.status IS NULL OR o.status = '')
        AND (? = 0 OR o.shop_id = ? OR (o.shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
    `

interface Input {
  db: POSDatabase
  startDateStr: ReturnType<typeof resolveReportRange>['startDateStr']
  endDateStr: ReturnType<typeof resolveReportRange>['endDateStr']
  isSpecificShop: boolean
  targetShopId: string
  prevStartDateStr: ReturnType<typeof resolveReportRange>['prevStartDateStr']
  prevEndDateStr: ReturnType<typeof resolveReportRange>['prevEndDateStr']
}

export function readSalesSummary({ db, startDateStr, endDateStr, isSpecificShop, targetShopId, prevStartDateStr, prevEndDateStr }: Input) {
  // 1. Current Period Summary
  const summaryRow = db.queryOne<SummaryRow>(
    summaryRowSql,
    [startDateStr, endDateStr, isSpecificShop ? 1 : 0, targetShopId, targetShopId]
  )

  // Previous Period Summary for growth calculation
  const prevSummaryRow = db.queryOne<PrevSummaryRow>(
    prevSummaryRowSql,
    [prevStartDateStr, prevEndDateStr, isSpecificShop ? 1 : 0, targetShopId, targetShopId]
  )

  // Items Cost and Items Count in Current Period
  const itemsStats = db.queryOne<ItemsStatsRow>(
    itemsStatsSql,
    [startDateStr, endDateStr, isSpecificShop ? 1 : 0, targetShopId, targetShopId]
  )

  const totalRevenue = summaryRow?.total_revenue || 0
  const totalOrders = summaryRow?.total_orders || 0
  const totalDiscount = summaryRow?.total_discount || 0
  const totalCost = itemsStats?.total_cost || 0
  const netRevenue = totalRevenue - (summaryRow?.total_tax || 0)
  const estimatedProfit = netRevenue - totalCost
  const profitMargin = totalRevenue > 0 ? ((estimatedProfit / totalRevenue) * 100) : 0

  const prevRevenue = prevSummaryRow?.total_revenue || 0
  const prevOrders = prevSummaryRow?.total_orders || 0
  const revenueGrowthPct = prevRevenue > 0
    ? Number((((totalRevenue - prevRevenue) / prevRevenue) * 100).toFixed(1))
    : totalRevenue > 0 ? 100 : 0
  const ordersGrowthPct = prevOrders > 0
    ? Number((((totalOrders - prevOrders) / prevOrders) * 100).toFixed(1))
    : totalOrders > 0 ? 100 : 0

  return { summaryRow, itemsStats, totalRevenue, totalOrders, totalDiscount, totalCost, netRevenue, estimatedProfit, profitMargin, prevRevenue, prevOrders, revenueGrowthPct, ordersGrowthPct }
}

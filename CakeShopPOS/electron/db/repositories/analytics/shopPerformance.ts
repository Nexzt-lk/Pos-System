import type { POSDatabase } from '../../store'
import type { calculateCashDrawer } from './cashDrawer'
import type { resolveReportRange } from './reportRange'
import type { readSalesSummary } from './salesSummary'

interface AllRegisteredShopsRow {
  id: string
  name: string
  branch_code: string
  address: string
  phone: string
}

const allRegisteredShopsSql = `SELECT id, name, branch_code, address, phone FROM shops WHERE id=? ORDER BY branch_code ASC`

interface BSummaryRow {
  total_orders: number
  total_revenue: number
  avg_order_value: number
}

const bSummarySql = `SELECT 
           count(*) as total_orders,
           COALESCE((sum(money_cents(total_amount)) / 100.0), 0) as total_revenue,
           COALESCE(avg(total_amount), 0) as avg_order_value
         FROM orders
         WHERE COALESCE(business_date(created_at), substr(created_at, 1, 10)) >= ? 
           AND COALESCE(business_date(created_at), substr(created_at, 1, 10)) <= ? 
           AND (LOWER(status) = 'completed' OR status IS NULL OR status = '')
           AND (shop_id = ? OR (shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))`

interface BCostRow { total_cost: number }

const bCostSql = `SELECT COALESCE((sum(money_cents(oi.quantity * COALESCE(oi.cost_price, p.cost_price, 0))) / 100.0), 0) as total_cost
         FROM order_items oi
         JOIN orders o ON oi.order_id = o.id
         LEFT JOIN products p ON oi.product_id = p.id
         WHERE COALESCE(business_date(o.created_at), substr(o.created_at, 1, 10)) >= ? 
           AND COALESCE(business_date(o.created_at), substr(o.created_at, 1, 10)) <= ? 
           AND (LOWER(o.status) = 'completed' OR o.status IS NULL OR o.status = '')
           AND (o.shop_id = ? OR (o.shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))`

interface BExpensesRow { total_expenses: number }

const bExpensesSql = `SELECT COALESCE((sum(money_cents(amount)) / 100.0), 0) as total_expenses
         FROM expenses
         WHERE COALESCE(substr(expense_date, 1, 10), substr(created_at, 1, 10), date('now')) >= ?
           AND COALESCE(substr(expense_date, 1, 10), substr(created_at, 1, 10), date('now')) <= ?
           AND (shop_id = ? OR (shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))`

interface BCashSalesRow { total_cash: number }

const bCashSalesSql = `SELECT COALESCE((sum(money_cents(p.amount)) / 100.0), 0) as total_cash
         FROM payments p
         JOIN orders o ON p.order_id = o.id
         WHERE UPPER(COALESCE(p.method, 'CASH')) = 'CASH'
           AND COALESCE(business_date(o.created_at), substr(o.created_at, 1, 10)) >= ? 
           AND COALESCE(business_date(o.created_at), substr(o.created_at, 1, 10)) <= ? 
           AND (LOWER(o.status) = 'completed' OR o.status IS NULL OR o.status = '')
           AND (o.shop_id = ? OR (o.shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))`

interface BInvRow {
  total_products: number
  total_cost_value: number
  total_retail_value: number
  low_stock_count: number
}

const bInvSql = `SELECT 
           count(p.id) as total_products,
           COALESCE((sum(money_cents(MAX(COALESCE(i.quantity, 0), 0) * COALESCE(p.cost_price, 0))) / 100.0), 0) as total_cost_value,
           COALESCE((sum(money_cents(MAX(COALESCE(i.quantity, 0), 0) * COALESCE(p.price, 0))) / 100.0), 0) as total_retail_value,
           sum(CASE WHEN COALESCE(i.quantity, 0) <= COALESCE(i.min_quantity, 5) AND COALESCE(i.quantity, 0) > 0 THEN 1 ELSE 0 END) as low_stock_count
         FROM products p
         LEFT JOIN inventory i ON p.id = i.product_id AND (i.shop_id = ? OR (i.shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
         WHERE (p.is_active = 1 OR p.is_active IS NULL)
           AND (p.shop_id = ? OR (p.shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))`

interface Input {
  db: POSDatabase
  targetShopId: string
  startDateStr: ReturnType<typeof resolveReportRange>['startDateStr']
  endDateStr: ReturnType<typeof resolveReportRange>['endDateStr']
  summaryRow: ReturnType<typeof readSalesSummary>['summaryRow']
  cashExpenses: ReturnType<typeof calculateCashDrawer>['cashExpenses']
}

export function readShopPerformance({ db, targetShopId, startDateStr, endDateStr, summaryRow, cashExpenses }: Input) {
  // 10. Multi-Branch Comparative Breakdown for Executive Owner Intelligence
  const allRegisteredShops = db.query<AllRegisteredShopsRow>(
    allRegisteredShopsSql, [targetShopId]
  )

  const branchBreakdown = allRegisteredShops.map((s) => {
    const sId = s.id
    const bSummary = db.queryOne<BSummaryRow>(
      bSummarySql,
      [startDateStr, endDateStr, sId, sId]
    )

    const bCost = db.queryOne<BCostRow>(
      bCostSql,
      [startDateStr, endDateStr, sId, sId]
    )?.total_cost || 0

    const bExpenses = db.queryOne<BExpensesRow>(
      bExpensesSql,
      [startDateStr, endDateStr, sId, sId]
    )?.total_expenses || 0

    const bCashSales = db.queryOne<BCashSalesRow>(
      bCashSalesSql,
      [startDateStr, endDateStr, sId, sId]
    )?.total_cash || 0

    const bInv = db.queryOne<BInvRow>(
      bInvSql,
      [sId, sId, sId, sId]
    )

    const bRev = bSummary?.total_revenue || 0
    const bGrossProfit = bRev - (summaryRow?.total_tax || 0) - bCost
    const bNetProfit = bGrossProfit - bExpenses
    const bNetMargin = bRev > 0 ? Number(((bNetProfit / bRev) * 100).toFixed(1)) : 0
    const bGrossMargin = bRev > 0 ? Number(((bGrossProfit / bRev) * 100).toFixed(1)) : 0

    return {
      shopId: s.id,
      shopName: s.name,
      branchCode: s.branch_code || '',
      address: s.address,
      phone: s.phone,
      totalOrders: bSummary?.total_orders || 0,
      totalRevenue: bRev,
      avgTicket: bSummary?.avg_order_value || 0,
      costOfGoods: bCost,
      grossProfit: bGrossProfit,
      grossProfitMargin: bGrossMargin,
      totalExpenses: bExpenses,
      netProfit: bNetProfit,
      netProfitMargin: bNetMargin,
      cashSales: bCashSales,
      cashExpenses,
      netCashInDrawer: bCashSales - cashExpenses,
      totalProducts: bInv?.total_products || 0,
      inventoryCostValue: bInv?.total_cost_value || 0,
      inventoryRetailValue: bInv?.total_retail_value || 0,
      lowStockCount: bInv?.low_stock_count || 0
    }
  })

  return { branchBreakdown }
}

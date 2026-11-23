import type { readCategoryBreakdown } from './categoryBreakdown'
import type { readItemPerformance } from './itemPerformance'
import type { readOrderLedger } from './orderLedger'
import type { buildOwnerMetrics } from './ownerMetrics'
import type { readPaymentBreakdown } from './paymentBreakdown'
import type { findPeakPeriod } from './peakPeriod'
import type { resolveReportRange } from './reportRange'
import type { readSalesSummary } from './salesSummary'
import type { readSalesTimeline } from './salesTimeline'
import type { readShopPerformance } from './shopPerformance'
import type { readTopProducts } from './topProducts'

interface Input {
  period: "daily" | "weekly" | "monthly" | "custom"
  startDateStr: ReturnType<typeof resolveReportRange>['startDateStr']
  endDateStr: ReturnType<typeof resolveReportRange>['endDateStr']
  totalOrders: ReturnType<typeof readSalesSummary>['totalOrders']
  totalRevenue: ReturnType<typeof readSalesSummary>['totalRevenue']
  summaryRow: ReturnType<typeof readSalesSummary>['summaryRow']
  totalDiscount: ReturnType<typeof readSalesSummary>['totalDiscount']
  netRevenue: ReturnType<typeof readSalesSummary>['netRevenue']
  totalCost: ReturnType<typeof readSalesSummary>['totalCost']
  estimatedProfit: ReturnType<typeof readSalesSummary>['estimatedProfit']
  profitMargin: ReturnType<typeof readSalesSummary>['profitMargin']
  itemsStats: ReturnType<typeof readSalesSummary>['itemsStats']
  revenueGrowthPct: ReturnType<typeof readSalesSummary>['revenueGrowthPct']
  ordersGrowthPct: ReturnType<typeof readSalesSummary>['ordersGrowthPct']
  prevRevenue: ReturnType<typeof readSalesSummary>['prevRevenue']
  prevOrders: ReturnType<typeof readSalesSummary>['prevOrders']
  timeline: ReturnType<typeof readSalesTimeline>['timeline']
  paymentBreakdown: ReturnType<typeof readPaymentBreakdown>['paymentBreakdown']
  topProducts: ReturnType<typeof readTopProducts>['topProducts']
  categoryRows: ReturnType<typeof readCategoryBreakdown>['categoryRows']
  itemBreakdown: ReturnType<typeof readItemPerformance>['itemBreakdown']
  ownerMetrics: ReturnType<typeof buildOwnerMetrics>['ownerMetrics']
  peakSlot: ReturnType<typeof findPeakPeriod>['peakSlot']
  recentOrders: ReturnType<typeof readOrderLedger>['recentOrders']
  branchBreakdown: ReturnType<typeof readShopPerformance>['branchBreakdown']
}
export function buildReportResult({ period, startDateStr, endDateStr, totalOrders, totalRevenue, summaryRow, totalDiscount, netRevenue, totalCost, estimatedProfit, profitMargin, itemsStats, revenueGrowthPct, ordersGrowthPct, prevRevenue, prevOrders, timeline, paymentBreakdown, topProducts, categoryRows, itemBreakdown, ownerMetrics, peakSlot, recentOrders, branchBreakdown }: Input) {
  return {
    period,
    startDate: startDateStr,
    endDate: endDateStr,
    summary: {
      total_orders: totalOrders,
      total_revenue: totalRevenue,
      total_subtotal: summaryRow?.total_subtotal || 0,
      total_discount: totalDiscount,
      total_tax: summaryRow?.total_tax || 0,
      avg_order_value: summaryRow?.avg_order_value || 0,
      net_revenue: netRevenue,
      total_cost: totalCost,
      estimated_profit: estimatedProfit,
      profit_margin_pct: Number(profitMargin.toFixed(1)),
      total_items_sold: itemsStats?.total_items_sold || 0,
      revenue_growth_pct: revenueGrowthPct,
      orders_growth_pct: ordersGrowthPct,
      prev_revenue: prevRevenue,
      prev_orders: prevOrders
    },
    timeline,
    paymentBreakdown,
    topProducts,
    categoryBreakdown: categoryRows,
    itemBreakdown,
    ownerMetrics,
    peakSlot,
    recentOrders,
    branchBreakdown
  }
}

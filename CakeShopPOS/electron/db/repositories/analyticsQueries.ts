import { buildReportResult } from './analytics/reportResult'
import { calculateProfitSummary } from './analytics/profitSummary'
import dayjs from 'dayjs'
import timezone from 'dayjs/plugin/timezone'
import utc from 'dayjs/plugin/utc'
import { validateReportDates } from '../../../shared/reportDates'
import { getDatabase } from '../database'
import type { POSDatabase } from '../store'
import { calculateCashDrawer } from './analytics/cashDrawer'
import { readCashierPerformance } from './analytics/cashierPerformance'
import { readCategoryBreakdown } from './analytics/categoryBreakdown'
import { readDamageLedger } from './analytics/damageLedger'
import { readDamageSummary } from './analytics/damageSummary'
import { readExpenseLedger } from './analytics/expenseLedger'
import { readExpenseSummary } from './analytics/expenseSummary'
import { readInventoryValuation } from './analytics/inventoryValuation'
import { readItemPerformance } from './analytics/itemPerformance'
import { readLowStock } from './analytics/lowStock'
import { readOrderLedger } from './analytics/orderLedger'
import { buildOwnerMetrics } from './analytics/ownerMetrics'
import { readPaymentBreakdown } from './analytics/paymentBreakdown'
import { findPeakPeriod } from './analytics/peakPeriod'
import { resolveReportRange } from './analytics/reportRange'
import { readSalesSummary } from './analytics/salesSummary'
import { readSalesTimeline } from './analytics/salesTimeline'
import { readShopPerformance } from './analytics/shopPerformance'
import { readTerminalPerformance } from './analytics/terminalPerformance'
import { readTopProducts } from './analytics/topProducts'
import type { AnalyticsRequest } from './analytics/types'

dayjs.extend(utc)
dayjs.extend(timezone)
const businessZone = process.env.NEXZT_BUSINESS_TIME_ZONE || 'Asia/Colombo'

export function readAnalyticsReport(db: POSDatabase, params: AnalyticsRequest) {
  validateReportDates(params)

  const localTime = (value: unknown) => dayjs.utc(String(value)).tz(businessZone)
  db.db.create_function('money_cents', value => Math.round(Number(value ?? 0) * 100))
  db.db.create_function('business_date', value => localTime(value).format('YYYY-MM-DD'))
  db.db.create_function('business_hour', value => localTime(value).format('HH'))
  if (!params.shopId || params.shopId === 'all') throw new Error('A specific authorized shop is required')
  const period = params.period || 'daily'
  const isSpecificShop = Boolean(params.shopId && params.shopId !== 'all')
  const targetShopId = params.shopId || ''

  const { startDateStr, endDateStr, prevStartDateStr, prevEndDateStr } = resolveReportRange({ params, businessZone, period })

  const { summaryRow, itemsStats, totalRevenue, totalOrders, totalDiscount, totalCost, netRevenue, estimatedProfit, profitMargin, prevRevenue, prevOrders, revenueGrowthPct, ordersGrowthPct } = readSalesSummary({ db, startDateStr, endDateStr, isSpecificShop, targetShopId, prevStartDateStr, prevEndDateStr })

  const { timeline } = readSalesTimeline({ period, db, startDateStr, isSpecificShop, targetShopId, endDateStr })

  const { paymentRows, paymentBreakdown } = readPaymentBreakdown({ db, startDateStr, endDateStr, isSpecificShop, targetShopId })

  const { topProducts } = readTopProducts({ db, startDateStr, endDateStr, isSpecificShop, targetShopId })

  const { categoryRows } = readCategoryBreakdown({ db, startDateStr, endDateStr, isSpecificShop, targetShopId })

  const { peakSlot } = findPeakPeriod({ timeline })

  const { recentOrders } = readOrderLedger({ db, startDateStr, endDateStr, isSpecificShop, targetShopId })

  const { itemBreakdown } = readItemPerformance({ db, startDateStr, endDateStr, isSpecificShop, targetShopId, totalRevenue })

  const { expensesSummary, expenseCategories } = readExpenseSummary({ db, startDateStr, endDateStr, isSpecificShop, targetShopId })

  const { cashierPerformance } = readCashierPerformance({ db, startDateStr, endDateStr, isSpecificShop, targetShopId })

  const { terminalPerformance } = readTerminalPerformance({ db, startDateStr, endDateStr, isSpecificShop, targetShopId })

  const { inventoryValuation } = readInventoryValuation({ db, isSpecificShop, targetShopId })

  const { damageLossRow } = readDamageSummary({ db, startDateStr, endDateStr, isSpecificShop, targetShopId })

  const { detailedExpenses } = readExpenseLedger({ db, startDateStr, endDateStr, isSpecificShop, targetShopId })

  const { lowStockList } = readLowStock({ db, isSpecificShop, targetShopId })

  const { damageLossList } = readDamageLedger({ db, startDateStr, endDateStr, isSpecificShop, targetShopId })

  const { cashPayments, cashExpenses, netCashInDrawer } = calculateCashDrawer({ paymentRows, detailedExpenses })

  const { branchBreakdown } = readShopPerformance({ db, targetShopId, startDateStr, endDateStr, summaryRow, cashExpenses })

  const { totalExpenses, netProfit, netProfitMarginPct } = calculateProfitSummary({ expensesSummary, estimatedProfit, totalRevenue })

  const { ownerMetrics } = buildOwnerMetrics({ totalExpenses, netProfit, damageLossList, expenseCategories, cashierPerformance, terminalPerformance, cashExpenses, detailedExpenses, lowStockList, branchBreakdown, estimatedProfit, profitMargin, netProfitMarginPct, inventoryValuation, damageLossRow, cashPayments, netCashInDrawer })

  return buildReportResult({ period, startDateStr, endDateStr, totalOrders, totalRevenue, summaryRow, totalDiscount, netRevenue, totalCost, estimatedProfit, profitMargin, itemsStats, revenueGrowthPct, ordersGrowthPct, prevRevenue, prevOrders, timeline, paymentBreakdown, topProducts, categoryRows, itemBreakdown, ownerMetrics, peakSlot, recentOrders, branchBreakdown })
}

export const analyticsQueries = {
  getAnalytics: async (params: AnalyticsRequest) => readAnalyticsReport(await getDatabase(), params)
}

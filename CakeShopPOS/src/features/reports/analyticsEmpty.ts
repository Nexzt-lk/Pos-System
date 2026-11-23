import dayjs from 'dayjs'
import type { AnalyticsState, PeriodType } from './analyticsTypes'
// Clean Real Empty Analytics State Generator (No Mock/Dummy Numbers)
export function generateEmptyTimeline(
  period: PeriodType,
  dateStr: string,
  customStart?: string,
  customEnd?: string
): AnalyticsState['timeline'] {
  const d = dayjs(dateStr)
  const timeline: AnalyticsState['timeline'] = []

  if (period === 'daily') {
    for (let hr = 6; hr <= 22; hr++) {
      const hrStr = hr.toString().padStart(2, '0') + ':00'
      timeline.push({
        label: hrStr,
        hour: hrStr,
        revenue: 0,
        orders: 0,
        discount: 0,
        avgTicket: 0
      })
    }
  } else if (period === 'weekly') {
    for (let i = 6; i >= 0; i--) {
      const dayDate = d.subtract(i, 'day')
      timeline.push({
        label: dayDate.format('ddd (DD)'),
        date: dayDate.format('YYYY-MM-DD'),
        revenue: 0,
        orders: 0,
        discount: 0,
        avgTicket: 0
      })
    }
  } else if (period === 'monthly') {
    const daysCount = d.daysInMonth()
    for (let i = 1; i <= daysCount; i++) {
      const dayDate = d.date(i)
      timeline.push({
        label: dayDate.format('DD MMM'),
        date: dayDate.format('YYYY-MM-DD'),
        revenue: 0,
        orders: 0,
        discount: 0,
        avgTicket: 0
      })
    }
  } else {
    // Custom date range
    let curr = customStart ? dayjs(customStart) : d.subtract(29, 'day')
    const end = customEnd ? dayjs(customEnd) : d

    while (curr.isBefore(end) || curr.isSame(end, 'day')) {
      timeline.push({
        label: curr.format('MM-DD'),
        date: curr.format('YYYY-MM-DD'),
        revenue: 0,
        orders: 0,
        discount: 0,
        avgTicket: 0
      })
      curr = curr.add(1, 'day')
    }
  }

  return timeline
}

export function generateEmptyAnalytics(
  period: PeriodType,
  dateStr: string,
  customStart?: string,
  customEnd?: string
): AnalyticsState {
  const timeline = generateEmptyTimeline(period, dateStr, customStart, customEnd)

  return {
    period,
    startDate: period === 'custom' && customStart ? customStart : dateStr,
    endDate: period === 'custom' && customEnd ? customEnd : dateStr,
    summary: {
      total_orders: 0,
      total_revenue: 0,
      total_subtotal: 0,
      total_discount: 0,
      total_tax: 0,
      avg_order_value: 0,
      net_revenue: 0,
      total_cost: 0,
      estimated_profit: 0,
      profit_margin_pct: 0,
      total_items_sold: 0,
      revenue_growth_pct: 0,
      orders_growth_pct: 0,
      prev_revenue: 0,
      prev_orders: 0
    },
    timeline,
    paymentBreakdown: [],
    topProducts: [],
    categoryBreakdown: [],
    itemBreakdown: [],
    ownerMetrics: {
      grossProfit: 0,
      grossProfitMargin: 0,
      totalExpenses: 0,
      netProfit: 0,
      netProfitMargin: 0,
      expenseCategories: [],
      cashierPerformance: [],
      terminalPerformance: [],
      inventoryValuation: {
        totalProducts: 0,
        totalCostValue: 0,
        totalRetailValue: 0,
        potentialMarginValue: 0,
        lowStockCount: 0,
        outOfStockCount: 0
      },
      damageLoss: {
        cost: 0,
        quantity: 0,
        events: 0
      },
      cashDrawer: {
        cashSales: 0,
        cashExpenses: 0,
        netCashEstimated: 0
      },
      detailedExpenses: [],
      lowStockList: [],
      damageLossList: []
    },
    peakSlot: null,
    recentOrders: []
  }
}

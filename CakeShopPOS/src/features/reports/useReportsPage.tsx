import { message } from 'antd'
import dayjs from 'dayjs'
import {
Banknote,
Building2,
CreditCard,
Layers
} from 'lucide-react'
import React,{ useMemo,useState } from 'react'
import { csvDate,CsvRow,csvTime,downloadCsv,money,pct,qty } from '../../lib/csvExport'
import { useAppStore } from '../../store/appStore'
import { DetailModalType } from './AnalyticsDetailModal'

import type { PeriodType } from './analyticsTypes'
import { useReportAnalytics } from './useReportAnalytics'
export type { BranchMetric,PeriodType } from './analyticsTypes'

const PAYMENT_COLORS: Record<string, string> = {
  CASH: '#16a34a',
  CARD: '#0f172a',
  TRANSFER: '#334155',
  MIXED: '#d97706'
}

const PAYMENT_ICONS: Record<string, React.ReactNode> = {
  CASH: <Banknote size={15} color="#16a34a" />,
  CARD: <CreditCard size={15} color="#0f172a" />,
  TRANSFER: <Building2 size={15} color="#334155" />,
  MIXED: <Layers size={15} color="#d97706" />
}

const CATEGORY_PALETTE = ['#16a34a', '#0f172a', '#059669', '#334155', '#15803d', '#475569', '#d97706', '#64748b']

export function useReportsPage() {
  const currentShop = useAppStore((state) => state.currentShop)
  const [period, setPeriod] = useState<PeriodType>('daily')
  const [selectedDate, setSelectedDate] = useState<string>(dayjs().format('YYYY-MM-DD'))
  const [customStartDate, setCustomStartDate] = useState<string>(dayjs().subtract(7, 'day').format('YYYY-MM-DD'))
  const [customEndDate, setCustomEndDate] = useState<string>(dayjs().format('YYYY-MM-DD'))
  const [chartMode, setChartMode] = useState<'revenue' | 'orders' | 'both'>('revenue')
  const [tableTab, setTableTab] = useState<'items' | 'orders'>('items')
  const [itemSearch, setItemSearch] = useState('')
  const [itemCategoryFilter, setItemCategoryFilter] = useState('ALL')
  const [itemSortKey, setItemSortKey] = useState<'revenue' | 'qty' | 'profit' | 'margin'>('revenue')
  const [detailModal, setDetailModal] = useState<DetailModalType>(null)
  const [showReportGen, setShowReportGen] = useState<boolean>(false)

  const {analytics,loading,error,loadAnalytics}=useReportAnalytics({shopId:currentShop?.id??'',period,selectedDate,customStartDate,customEndDate})

  // Date Navigation Handlers
  const handlePrevPeriod = () => {
    const current = dayjs(selectedDate)
    if (period === 'daily') {
      setSelectedDate(current.subtract(1, 'day').format('YYYY-MM-DD'))
    } else if (period === 'weekly') {
      setSelectedDate(current.subtract(7, 'day').format('YYYY-MM-DD'))
    } else if (period === 'monthly') {
      setSelectedDate(current.subtract(1, 'month').format('YYYY-MM-DD'))
    }
  }

  const handleNextPeriod = () => {
    const current = dayjs(selectedDate)
    const today = dayjs()
    if (current.isBefore(today, 'day') || (period === 'monthly' && current.isBefore(today, 'month'))) {
      if (period === 'daily') {
        setSelectedDate(current.add(1, 'day').format('YYYY-MM-DD'))
      } else if (period === 'weekly') {
        setSelectedDate(current.add(7, 'day').format('YYYY-MM-DD'))
      } else if (period === 'monthly') {
        setSelectedDate(current.add(1, 'month').format('YYYY-MM-DD'))
      }
    }
  }

  const handleSetToday = () => {
    setSelectedDate(dayjs().format('YYYY-MM-DD'))
  }

  // Display label for current selected period
  const periodDisplayLabel = useMemo(() => {
    const d = dayjs(selectedDate)
    if (period === 'daily') {
      return d.format('dddd, DD MMMM YYYY')
    } else if (period === 'weekly') {
      const start = d.subtract(6, 'day')
      return `${start.format('DD MMM YYYY')} – ${d.format('DD MMM YYYY')} (7 Days)`
    } else if (period === 'monthly') {
      return d.format('MMMM YYYY')
    } else {
      return `${dayjs(customStartDate).format('DD MMM')} – ${dayjs(customEndDate).format('DD MMM YYYY')}`
    }
  }, [period, selectedDate, customStartDate, customEndDate])

  // ─── Export Tabular CSVs (Clean, single table per file, uniform columns) ───

  // 1. Product-wise Sales & Profit Performance (12 uniform columns)
  const handleExportProductsCSV = () => {
    if (!analytics) return
    const items = analytics.itemBreakdown || []
    if (items.length === 0) {
      message.warning('No product sales data to export for this period.')
      return
    }

    const rangeLabel = analytics.startDate === analytics.endDate
      ? analytics.startDate
      : `${analytics.startDate}_to_${analytics.endDate}`

    const headers = [
      'Item Code',
      'Product Name',
      'Category',
      'Units Sold',
      'Avg Selling Price (LKR)',
      'Avg Cost Price (LKR)',
      'Total Discounts (LKR)',
      'Gross Revenue (LKR)',
      'Total COGS (LKR)',
      'Gross Profit (LKR)',
      'Gross Margin %',
      'Revenue Share %'
    ]

    let totalQty = 0
    let totalDiscount = 0
    let totalRevenue = 0
    let totalCogs = 0
    let totalProfit = 0

    const rows: CsvRow[] = [headers]

    for (const i of items) {
      const q = Number(i.total_qty) || 0
      const d = Number(i.total_discount) || 0
      const r = Number(i.total_revenue) || 0
      const c = Number(i.total_cogs) || 0
      const p = Number(i.gross_profit) || 0

      totalQty += q
      totalDiscount += d
      totalRevenue += r
      totalCogs += c
      totalProfit += p

      rows.push([
        i.item_code || '',
        i.product_name || '',
        i.category_name || '',
        qty(q),
        money(i.avg_unit_price),
        money(i.avg_cost_price),
        money(d),
        money(r),
        money(c),
        money(p),
        pct(i.margin_pct),
        pct(i.revenue_share_pct)
      ])
    }

    const overallMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0

    rows.push([
      `TOTAL (${items.length} Products)`,
      '',
      '',
      qty(totalQty),
      '',
      '',
      money(totalDiscount),
      money(totalRevenue),
      money(totalCogs),
      money(totalProfit),
      pct(overallMargin),
      '100.0%'
    ])

    downloadCsv(`Product_Sales_Performance_${period}_${rangeLabel}.csv`, rows)
    message.success(`Product performance exported successfully (${items.length} products)`)
  }

  // 2. Completed Orders Ledger (12 uniform columns)
  const handleExportOrdersCSV = () => {
    if (!analytics) return
    const orders = analytics.recentOrders || []
    if (orders.length === 0) {
      message.warning('No completed orders to export for this period.')
      return
    }

    const rangeLabel = analytics.startDate === analytics.endDate
      ? analytics.startDate
      : `${analytics.startDate}_to_${analytics.endDate}`

    const headers = [
      'Order No',
      'Date',
      'Time',
      'Cashier',
      'Terminal',
      'Items Count',
      'Payment Method',
      'Subtotal (LKR)',
      'Discount (LKR)',
      'Tax (LKR)',
      'Total Amount (LKR)',
      'Status'
    ]

    let totalItems = 0
    let totalSubtotal = 0
    let totalDiscount = 0
    let totalTax = 0
    let totalAmount = 0

    const rows: CsvRow[] = [headers]

    for (const o of orders) {
      const itmCount = Number(o.items_count) || 0
      const sub = Number(o.subtotal ?? o.total_amount) || 0
      const disc = Number(o.discount_amount) || 0
      const tx = Number(o.tax_amount) || 0
      const tot = Number(o.total_amount) || 0

      totalItems += itmCount
      totalSubtotal += sub
      totalDiscount += disc
      totalTax += tx
      totalAmount += tot

      rows.push([
        o.order_no,
        csvDate(o.created_at),
        csvTime(o.created_at),
        o.cashier_name || 'Cashier',
        o.terminal_id || '',
        qty(itmCount),
        (o.payment_method || 'CASH').toUpperCase(),
        money(sub),
        money(disc),
        money(tx),
        money(tot),
        (o.status || 'completed').toUpperCase()
      ])
    }

    rows.push([
      `TOTAL (${orders.length} Orders)`,
      '',
      '',
      '',
      '',
      qty(totalItems),
      '',
      money(totalSubtotal),
      money(totalDiscount),
      money(totalTax),
      money(totalAmount),
      ''
    ])

    downloadCsv(`Completed_Orders_Ledger_${period}_${rangeLabel}.csv`, rows)
    message.success(`Orders ledger exported successfully (${orders.length} orders)`)
  }

  // 3. Sales Timeline Breakdown (6 uniform columns)
  const handleExportTimelineCSV = () => {
    if (!analytics) return
    const timeline = analytics.timeline || []
    if (timeline.length === 0) {
      message.warning('No timeline data to export for this period.')
      return
    }

    const rangeLabel = analytics.startDate === analytics.endDate
      ? analytics.startDate
      : `${analytics.startDate}_to_${analytics.endDate}`

    const headers = [
      period === 'daily' ? 'Hour Interval' : 'Date',
      'Completed Orders',
      'Gross Sales (LKR)',
      'Discounts (LKR)',
      'Net Revenue (LKR)',
      'Average Ticket (LKR)'
    ]

    let totalOrders = 0
    let totalGross = 0
    let totalDiscount = 0
    let totalRevenue = 0

    const rows: CsvRow[] = [headers]

    for (const t of timeline) {
      const ords = Number(t.orders) || 0
      const rev = Number(t.revenue) || 0
      const disc = Number(t.discount) || 0
      const gross = rev + disc

      totalOrders += ords
      totalGross += gross
      totalDiscount += disc
      totalRevenue += rev

      rows.push([
        period === 'daily' ? t.label : (t.date || t.label),
        qty(ords),
        money(gross),
        money(disc),
        money(rev),
        money(t.avgTicket)
      ])
    }

    const overallAov = totalOrders > 0 ? totalRevenue / totalOrders : 0

    rows.push([
      'TOTAL',
      qty(totalOrders),
      money(totalGross),
      money(totalDiscount),
      money(totalRevenue),
      money(overallAov)
    ])

    downloadCsv(`Sales_Timeline_${period}_${rangeLabel}.csv`, rows)
    message.success('Timeline breakdown exported successfully')
  }

  // 4. Executive Financial Summary (4 uniform columns)
  const handleExportSummaryCSV = () => {
    if (!analytics) return
    const s = analytics.summary
    const owner = analytics.ownerMetrics
    const rangeLabel = analytics.startDate === analytics.endDate
      ? analytics.startDate
      : `${analytics.startDate}_to_${analytics.endDate}`

    const headers = ['Financial Metric', 'Value', 'Unit', 'Notes']
    const rows: CsvRow[] = [
      headers,
      ['Completed Orders', qty(s.total_orders), 'Orders', 'Total paid transactions'],
      ['Items Sold', qty(s.total_items_sold), 'Units', 'Total quantity of units sold'],
      ['Gross Sales Subtotal', money(s.total_subtotal), 'LKR', 'Gross sales value before discounts'],
      ['Customer Discounts', money(s.total_discount), 'LKR', 'Promotions and order discounts'],
      ['Tax / VAT Collected', money(s.total_tax), 'LKR', 'Sales tax collected'],
      ['Net Sales Revenue', money(s.total_revenue), 'LKR', 'Gross Subtotal minus Discounts'],
      ['Cost of Goods Sold (COGS)', money(s.total_cost), 'LKR', 'Cost of goods sold based on recipe/inventory costs'],
      ['Gross Profit', money(s.estimated_profit), 'LKR', 'Net Revenue minus COGS'],
      ['Gross Profit Margin', pct(s.profit_margin_pct), '%', 'Gross profit percentage'],
      ['Operating Expenses', money(owner?.totalExpenses), 'LKR', 'Total recorded operating expenses'],
      ['Net Operating Profit', money(owner?.netProfit ?? s.estimated_profit), 'LKR', 'Gross Profit minus Operating Expenses'],
      ['Net Profit Margin', pct(owner?.netProfitMargin ?? s.profit_margin_pct), '%', 'Bottom line net profit margin'],
      ['Average Order Value (AOV)', money(s.avg_order_value), 'LKR', 'Average sales revenue per order ticket'],
      ['Physical Cash Sales', money(owner?.cashDrawer?.cashSales), 'LKR', 'Cash tenders received at register'],
      ['Physical Cash Paid Out', money(owner?.cashDrawer?.cashExpenses), 'LKR', 'Petty cash expenses paid out of drawer'],
      ['Net Cash in Drawer', money(owner?.cashDrawer?.netCashEstimated), 'LKR', 'Cash collected minus petty cash paid out']
    ]

    downloadCsv(`Financial_Executive_Summary_${period}_${rangeLabel}.csv`, rows)
    message.success('Financial summary exported successfully')
  }

  // Default export action (matches current active table tab)
  const handleExportCSV = () => {
    if (tableTab === 'items') {
      handleExportProductsCSV()
    } else {
      handleExportOrdersCSV()
    }
  }

  // Custom Chart Tooltip
  

  // Filtered & Sorted Items for Item-Wise Breakdown
  const filteredAndSortedItems = useMemo(() => {
    if (!analytics?.itemBreakdown) return []
    let list = [...analytics.itemBreakdown]

    if (itemSearch.trim()) {
      const q = itemSearch.toLowerCase().trim()
      list = list.filter(
        (i) =>
          i.product_name.toLowerCase().includes(q) ||
          i.item_code.toLowerCase().includes(q) ||
          i.category_name.toLowerCase().includes(q)
      )
    }

    if (itemCategoryFilter !== 'ALL') {
      list = list.filter((i) => i.category_name === itemCategoryFilter)
    }

    list.sort((a, b) => {
      if (itemSortKey === 'qty') return b.total_qty - a.total_qty
      if (itemSortKey === 'profit') return b.gross_profit - a.gross_profit
      if (itemSortKey === 'margin') return b.margin_pct - a.margin_pct
      return b.total_revenue - a.total_revenue
    })

    return list
  }, [analytics?.itemBreakdown, itemSearch, itemCategoryFilter, itemSortKey])

  // Unique categories for the filter dropdown
  const uniqueCategories = useMemo(() => {
    if (!analytics?.itemBreakdown) return []
    const set = new Set<string>()
    analytics.itemBreakdown.forEach((i) => {
      if (i.category_name) set.add(i.category_name)
    })
    return Array.from(set)
  }, [analytics?.itemBreakdown])

  // Item summary quick stats
  const itemSummary = useMemo(() => {
    const items = analytics?.itemBreakdown || []
    const totalQty = items.reduce((sum, i) => sum + i.total_qty, 0)
    const uniqueCount = items.length
    const topRevenueItem = [...items].sort((a, b) => b.total_revenue - a.total_revenue)[0] || null
    const topProfitItem = [...items].sort((a, b) => b.gross_profit - a.gross_profit)[0] || null
    const topMarginItem = [...items].filter((i) => i.total_qty >= 2).sort((a, b) => b.margin_pct - a.margin_pct)[0] || null

    return {
      totalQty,
      uniqueCount,
      topRevenueItem,
      topProfitItem,
      topMarginItem
    }
  }, [analytics?.itemBreakdown])

  const isCurrentDayFuture = dayjs(selectedDate).isSame(dayjs(), 'day')

  return { error, PAYMENT_COLORS, PAYMENT_ICONS, CATEGORY_PALETTE, currentShop, period, setPeriod, customStartDate, setCustomStartDate, customEndDate, setCustomEndDate, chartMode, setChartMode, tableTab, setTableTab, itemSearch, setItemSearch, itemCategoryFilter, setItemCategoryFilter, itemSortKey, setItemSortKey, detailModal, setDetailModal, showReportGen, setShowReportGen, analytics, loading, loadAnalytics, handlePrevPeriod, handleNextPeriod, handleSetToday, periodDisplayLabel, handleExportProductsCSV, handleExportOrdersCSV, handleExportTimelineCSV, handleExportSummaryCSV, handleExportCSV, filteredAndSortedItems, uniqueCategories, itemSummary, isCurrentDayFuture }
}

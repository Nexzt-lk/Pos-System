import { message } from 'antd'
import dayjs from 'dayjs'
import { csvDate, CsvRow, csvTime, downloadCsv, money, pct, qty } from '../../lib/csvExport'
import type { AnalyticsState } from './analyticsTypes'
import type { ReportKind } from './ReportGeneratorModal'
interface Props {
  summary: AnalyticsState['summary']
  analytics: AnalyticsState
  selectedReport: ReportKind
  owner: NonNullable<AnalyticsState['ownerMetrics']>
}
export function exportGeneratedCsv({ summary, analytics, selectedReport, owner }: Props) {

  const revenue = Number(summary.total_revenue) || 0
  const pctOfRevenue = (v: number) => (revenue > 0 ? (v / revenue) * 100 : 0)
  const rangeLabel = analytics.startDate === analytics.endDate
    ? (analytics.startDate || dayjs().format('YYYY-MM-DD'))
    : `${analytics.startDate || dayjs().format('YYYY-MM-DD')}_to_${analytics.endDate || dayjs().format('YYYY-MM-DD')}`

  if (selectedReport === 'pnl') {
    const cd = owner.cashDrawer
    const rows: CsvRow[] = [
      ['Section', 'Line Item', 'Amount (LKR)', '% of Net Revenue', 'Description'],
      ['1. REVENUE', 'Gross Orders Subtotal', money(summary.total_subtotal), pct(pctOfRevenue(Number(summary.total_subtotal) || 0)), 'Total sales volume before discounts'],
      ['1. REVENUE', 'Customer Discounts', money(summary.total_discount), pct(pctOfRevenue(Number(summary.total_discount) || 0)), 'Customer promotions and coupon deductions'],
      ['1. REVENUE', 'Tax / VAT Collected', money(summary.total_tax), pct(pctOfRevenue(Number(summary.total_tax) || 0)), 'Sales tax collected on completed orders'],
      ['1. REVENUE', 'Net Sales Revenue', money(revenue), '100.0%', 'Gross Subtotal minus Customer Discounts'],
      ['2. COST OF SALES', 'Cost of Goods Sold (COGS)', money(summary.total_cost), pct(pctOfRevenue(Number(summary.total_cost) || 0)), 'Direct recipe and wholesale cost of sold products'],
      ['3. PROFITABILITY', 'Gross Profit', money(owner.grossProfit ?? summary.estimated_profit), pct(owner.grossProfitMargin ?? summary.profit_margin_pct), 'Net Sales Revenue minus Cost of Goods Sold'],
      ['4. OPERATING EXPENSES', 'Total Operating Expenses', money(owner.totalExpenses), pct(pctOfRevenue(Number(owner.totalExpenses) || 0)), 'Salaries, utilities, packaging, rent and maintenance'],
      ['5. PROFITABILITY', 'Net Operating Profit (Bottom Line)', money(owner.netProfit), pct(owner.netProfitMargin), 'Gross Profit minus Operating Expenses'],
      ['6. CASH RECONCILIATION', 'Physical Cash Collected', money(cd.cashSales), pct(pctOfRevenue(Number(cd.cashSales) || 0)), 'Physical cash tenders received into drawer from sales'],
      ['6. CASH RECONCILIATION', 'Physical Cash Paid Out', money(cd.cashExpenses), pct(pctOfRevenue(Number(cd.cashExpenses) || 0)), 'Petty cash expenses paid out of register'],
      ['6. CASH RECONCILIATION', 'Net Cash in Register', money(cd.netCashEstimated), pct(pctOfRevenue(Number(cd.netCashEstimated) || 0)), 'Cash sales minus petty cash expenses']
    ]
    downloadCsv(`Executive_PnL_Statement_${rangeLabel}.csv`, rows)
    message.success('Executive P&L statement exported successfully')

  } else if (selectedReport === 'sales') {
    const orders = analytics.recentOrders || []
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
      const itm = Number(o.items_count) || 0
      const sub = Number(o.subtotal ?? o.total_amount) || 0
      const disc = Number(o.discount_amount) || 0
      const tx = Number(o.tax_amount) || 0
      const tot = Number(o.total_amount) || 0

      totalItems += itm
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
        qty(itm),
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

    downloadCsv(`Sales_Orders_Ledger_${rangeLabel}.csv`, rows)
    message.success(`Sales ledger exported successfully (${orders.length} orders)`)

  } else if (selectedReport === 'expenses') {
    const expenses = owner.detailedExpenses || []
    const headers = [
      'Voucher ID',
      'Date',
      'Category',
      'Description',
      'Recorded By',
      'Payment Method',
      'Amount (LKR)',
      'Notes'
    ]

    let totalAmount = 0
    const rows: CsvRow[] = [headers]

    for (const e of expenses) {
      const amt = Number(e.amount) || 0
      totalAmount += amt

      rows.push([
        e.id || '',
        csvDate(e.expense_date),
        e.category || 'Other',
        e.description || '',
        e.added_by || 'Staff',
        (e.payment_method || 'CASH').toUpperCase(),
        money(amt),
        e.notes || ''
      ])
    }

    rows.push([
      `TOTAL (${expenses.length} Vouchers)`,
      '',
      '',
      '',
      '',
      '',
      money(totalAmount),
      ''
    ])

    downloadCsv(`Operating_Expenses_Ledger_${rangeLabel}.csv`, rows)
    message.success(`Operating expenses exported successfully (${expenses.length} vouchers)`)

  } else if (selectedReport === 'inventory') {
    const lowStock = owner.lowStockList || []
    const headers = [
      'Item Code',
      'Product Name',
      'Category',
      'Current Stock',
      'Min Threshold',
      'Unit',
      'Cost Price (LKR)',
      'Retail Price (LKR)',
      'Total Cost Value (LKR)',
      'Stock Status'
    ]

    let totalStockCost = 0
    const rows: CsvRow[] = [headers]

    for (const i of lowStock) {
      const curStock = Number(i.current_stock) || 0
      const costPrice = Number(i.cost_price) || 0
      const stockCost = curStock * costPrice
      totalStockCost += stockCost

      rows.push([
        i.item_code || '',
        i.product_name || '',
        i.category_name || '',
        qty(curStock),
        qty(i.min_quantity || 0),
        i.unit || 'pcs',
        money(costPrice),
        money(i.price),
        money(stockCost),
        curStock <= 0 ? 'OUT OF STOCK' : 'LOW STOCK'
      ])
    }

    rows.push([
      `TOTAL (${lowStock.length} Low Stock Items)`,
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      money(totalStockCost),
      ''
    ])

    downloadCsv(`Inventory_LowStock_Audit_${rangeLabel}.csv`, rows)
    message.success(`Inventory low-stock audit exported successfully (${lowStock.length} items)`)

  } else if (selectedReport === 'products') {
    const items = analytics.itemBreakdown || []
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

    for (const p of items) {
      const q = Number(p.total_qty) || 0
      const d = Number(p.total_discount) || 0
      const r = Number(p.total_revenue) || 0
      const c = Number(p.total_cogs) || 0
      const profit = Number(p.gross_profit) || 0

      totalQty += q
      totalDiscount += d
      totalRevenue += r
      totalCogs += c
      totalProfit += profit

      rows.push([
        p.item_code || '',
        p.product_name || '',
        p.category_name || '',
        qty(q),
        money(p.avg_unit_price),
        money(p.avg_cost_price),
        money(d),
        money(r),
        money(c),
        money(profit),
        pct(p.margin_pct),
        pct(p.revenue_share_pct)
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

    downloadCsv(`Product_Sales_Profit_${rangeLabel}.csv`, rows)
    message.success(`Product profit report exported successfully (${items.length} products)`)
  }

}

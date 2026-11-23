export type PeriodType = 'daily' | 'weekly' | 'monthly' | 'custom'

export interface BranchMetric {
  shopId: string
  shopName: string
  branchCode: string
  address?: string
  phone?: string
  totalOrders: number
  totalRevenue: number
  avgTicket: number
  costOfGoods: number
  grossProfit: number
  grossProfitMargin: number
  totalExpenses: number
  netProfit: number
  netProfitMargin: number
  cashSales: number
  cashExpenses: number
  netCashInDrawer: number
  totalProducts: number
  inventoryCostValue: number
  inventoryRetailValue: number
  lowStockCount: number
}

export interface AnalyticsState {
  period: PeriodType
  startDate: string
  endDate: string
  summary: {
    total_orders: number
    total_revenue: number
    total_subtotal: number
    total_discount: number
    total_tax: number
    avg_order_value: number
    net_revenue: number
    total_cost: number
    estimated_profit: number
    profit_margin_pct: number
    total_items_sold: number
    revenue_growth_pct: number
    orders_growth_pct: number
    prev_revenue: number
    prev_orders: number
  }
  timeline: Array<{
    label: string
    date?: string
    hour?: string
    revenue: number
    orders: number
    discount: number
    avgTicket: number
  }>
  paymentBreakdown: Array<{
    method: string
    total_amount: number
    count: number
    percent: number
  }>
  topProducts: Array<{
    product_name: string
    total_qty: number
    total_revenue: number
  }>
  categoryBreakdown: Array<{
    category_name: string
    color: string
    total_qty: number
    total_revenue: number
  }>
  itemBreakdown?: Array<{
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
    margin_pct: number
    revenue_share_pct: number
  }>
  ownerMetrics?: {
    grossProfit: number
    grossProfitMargin: number
    totalExpenses: number
    netProfit: number
    netProfitMargin: number
    expenseCategories: Array<{ category: string; total_amount: number; count: number }>
    cashierPerformance: Array<{ cashier_name: string; orders_count: number; total_revenue: number; total_discount: number; avg_ticket: number }>
    terminalPerformance: Array<{ terminal_id: string; orders_count: number; total_revenue: number }>
    inventoryValuation: {
      totalProducts: number
      totalCostValue: number
      totalRetailValue: number
      potentialMarginValue: number
      lowStockCount: number
      outOfStockCount: number
    }
    damageLoss: {
      cost: number
      quantity: number
      events: number
    }
    cashDrawer: {
      cashSales: number
      cashExpenses: number
      netCashEstimated: number
    }
    detailedExpenses?: Array<{
      id: string
      category: string
      description: string
      amount: number
      expense_date: string
      added_by: string
      payment_method: string
      notes: string
    }>
    lowStockList?: Array<{
      id: string
      product_name: string
      item_code: string
      category_name: string
      current_stock: number
      min_quantity: number
      cost_price: number
      price: number
      unit: string
    }>
    damageLossList?: Array<{
      id: string
      product_name: string
      quantity: number
      cost_per_unit: number
      total_cost: number
      note: string
      created_at: string
    }>
    branchBreakdown?: BranchMetric[]
  }
  branchBreakdown?: BranchMetric[]
  peakSlot: { label: string; revenue: number; orders: number } | null
  recentOrders: Array<{
    id: string
    order_no: string
    created_at: string
    total_amount: number
    discount_amount: number
    status: string
    items_count: number
    payment_method: string
    subtotal?: number
    tax_amount?: number
    cashier_name?: string
    terminal_id?: string
  }>
}


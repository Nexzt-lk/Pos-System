import type { calculateProfitSummary } from './profitSummary'
import type { readShopPerformance } from './shopPerformance'
import type { readLowStock } from './lowStock'
import type { readExpenseLedger } from './expenseLedger'
import type { readTerminalPerformance } from './terminalPerformance'
import type { readCashierPerformance } from './cashierPerformance'
import type { readExpenseSummary } from './expenseSummary'
import type { calculateCashDrawer } from './cashDrawer'
import type { readDamageLedger } from './damageLedger'
import type { readDamageSummary } from './damageSummary'
import type { readInventoryValuation } from './inventoryValuation'
import type { readSalesSummary } from './salesSummary'

interface Input {
  branchBreakdown: ReturnType<typeof readShopPerformance>['branchBreakdown']
  lowStockList: ReturnType<typeof readLowStock>['lowStockList']
  detailedExpenses: ReturnType<typeof readExpenseLedger>['detailedExpenses']
  cashExpenses: ReturnType<typeof calculateCashDrawer>['cashExpenses']
  terminalPerformance: ReturnType<typeof readTerminalPerformance>['terminalPerformance']
  cashierPerformance: ReturnType<typeof readCashierPerformance>['cashierPerformance']
  expenseCategories: ReturnType<typeof readExpenseSummary>['expenseCategories']
  damageLossList: ReturnType<typeof readDamageLedger>['damageLossList']
  netProfit: ReturnType<typeof calculateProfitSummary>['netProfit']
  totalExpenses: ReturnType<typeof calculateProfitSummary>['totalExpenses']
  estimatedProfit: ReturnType<typeof readSalesSummary>['estimatedProfit']
  profitMargin: ReturnType<typeof readSalesSummary>['profitMargin']
  netProfitMarginPct: ReturnType<typeof calculateProfitSummary>['netProfitMarginPct']
  inventoryValuation: ReturnType<typeof readInventoryValuation>['inventoryValuation']
  damageLossRow: ReturnType<typeof readDamageSummary>['damageLossRow']
  cashPayments: ReturnType<typeof calculateCashDrawer>['cashPayments']
  netCashInDrawer: ReturnType<typeof calculateCashDrawer>['netCashInDrawer']
}

export function buildOwnerMetrics({ totalExpenses, netProfit, damageLossList, expenseCategories, cashierPerformance, terminalPerformance, cashExpenses, detailedExpenses, lowStockList, branchBreakdown, estimatedProfit, profitMargin, netProfitMarginPct, inventoryValuation, damageLossRow, cashPayments, netCashInDrawer }: Input) {
  const ownerMetrics = {
    grossProfit: estimatedProfit,
    grossProfitMargin: Number(profitMargin.toFixed(1)),
    totalExpenses,
    netProfit,
    netProfitMargin: netProfitMarginPct,
    expenseCategories,
    cashierPerformance,
    terminalPerformance,
    inventoryValuation: {
      totalProducts: inventoryValuation?.total_products || 0,
      totalCostValue: inventoryValuation?.total_cost_value || 0,
      totalRetailValue: inventoryValuation?.total_retail_value || 0,
      potentialMarginValue: Math.max(0, (inventoryValuation?.total_retail_value || 0) - (inventoryValuation?.total_cost_value || 0)),
      lowStockCount: inventoryValuation?.low_stock_count || 0,
      outOfStockCount: inventoryValuation?.out_of_stock_count || 0
    },
    damageLoss: {
      cost: damageLossRow?.damage_cost || 0,
      quantity: damageLossRow?.damage_qty || 0,
      events: damageLossRow?.damage_events || 0
    },
    cashDrawer: {
      cashSales: cashPayments,
      cashExpenses,
      netCashEstimated: netCashInDrawer
    },
    detailedExpenses,
    lowStockList,
    damageLossList,
    branchBreakdown
  }

  return { ownerMetrics }
}

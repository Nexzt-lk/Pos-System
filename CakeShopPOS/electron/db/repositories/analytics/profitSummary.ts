import type { readExpenseSummary } from './expenseSummary'

interface Input { expensesSummary: ReturnType<typeof readExpenseSummary>['expensesSummary']; estimatedProfit: number; totalRevenue: number }
export function calculateProfitSummary({ expensesSummary, estimatedProfit, totalRevenue }: Input) {
  const totalExpenses = expensesSummary?.total_expenses || 0
  const netProfit = estimatedProfit - totalExpenses
  const netProfitMarginPct = totalRevenue > 0
    ? Number(((netProfit / totalRevenue) * 100).toFixed(1))
    : 0

  return { totalExpenses, netProfit, netProfitMarginPct }
}

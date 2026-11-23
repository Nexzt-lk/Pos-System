import type { readExpenseLedger } from './expenseLedger'
import type { readPaymentBreakdown } from './paymentBreakdown'

interface Input {
  paymentRows: ReturnType<typeof readPaymentBreakdown>['paymentRows']
  detailedExpenses: ReturnType<typeof readExpenseLedger>['detailedExpenses']
}

export function calculateCashDrawer({ paymentRows, detailedExpenses }: Input) {
  // Cash in drawer estimation
  const cashPayments = paymentRows.find(p => p.method === 'CASH')?.total_amount || 0
  const cashExpenses = detailedExpenses.filter(expense => expense.payment_method.toUpperCase() === 'CASH').reduce((sum, expense) => sum + Number(expense.amount), 0)
  const netCashInDrawer = cashPayments - cashExpenses

  return { cashPayments, cashExpenses, netCashInDrawer }
}

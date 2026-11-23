import type { POSDatabase } from '../../store'
import type { resolveReportRange } from './reportRange'

interface PaymentRowsRow {
  method: string
  total_amount: number
  payment_count: number
}

const paymentRowsSql = `
      SELECT 
        UPPER(COALESCE(p.method, 'CASH')) as method, 
        COALESCE((sum(money_cents(p.amount)) / 100.0), 0) as total_amount,
        count(p.id) as payment_count
      FROM payments p
      JOIN orders o ON p.order_id = o.id
      WHERE COALESCE(business_date(o.created_at), substr(o.created_at, 1, 10)) >= ? 
        AND COALESCE(business_date(o.created_at), substr(o.created_at, 1, 10)) <= ? 
        AND (LOWER(o.status) = 'completed' OR o.status IS NULL OR o.status = '')
        AND (? = 0 OR o.shop_id = ? OR (o.shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
      GROUP BY UPPER(COALESCE(p.method, 'CASH'))
      ORDER BY total_amount DESC
    `

interface Input {
  db: POSDatabase
  startDateStr: ReturnType<typeof resolveReportRange>['startDateStr']
  endDateStr: ReturnType<typeof resolveReportRange>['endDateStr']
  isSpecificShop: boolean
  targetShopId: string
}

export function readPaymentBreakdown({ db, startDateStr, endDateStr, isSpecificShop, targetShopId }: Input) {
  // 3. Payment Methods Breakdown
  const paymentRows = db.query<PaymentRowsRow>(
    paymentRowsSql,
    [startDateStr, endDateStr, isSpecificShop ? 1 : 0, targetShopId, targetShopId]
  )

  const totalPaymentsAmount = paymentRows.reduce((sum, p) => sum + (Number(p.total_amount) || 0), 0)
  const paymentBreakdown = paymentRows.map((p) => ({
    method: p.method,
    total_amount: p.total_amount,
    count: p.payment_count,
    percent: totalPaymentsAmount > 0 ? Number(((p.total_amount / totalPaymentsAmount) * 100).toFixed(1)) : 0
  }))

  return { paymentRows, paymentBreakdown }
}

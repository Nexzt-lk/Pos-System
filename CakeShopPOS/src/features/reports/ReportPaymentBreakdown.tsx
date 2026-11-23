import type { AnalyticsState } from './analyticsTypes'
import {
  CreditCard
} from 'lucide-react'
import type React from 'react'
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip
} from 'recharts'
import { formatCurrency } from '../../lib/formatters'

interface Props {
  analytics: AnalyticsState
  PAYMENT_COLORS: Record<string, string>
  PAYMENT_ICONS: Record<string, React.ReactNode>
}

export function ReportPaymentBreakdown({ analytics, PAYMENT_COLORS, PAYMENT_ICONS }: Props) {
  return (<div style={{
    background: '#ffffff',
    borderRadius: 12,
    border: '1px solid #e2e8f0',
    padding: 20,
    boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.04)'
  }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
      <h3 style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: 7, letterSpacing: '-0.01em' }}>
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, borderRadius: 6, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
          <CreditCard size={14} color="#0f172a" />
        </span>
        Payment Methods
      </h3>
      <span style={{ fontSize: 11, fontWeight: 700, color: '#0f172a', background: '#f8fafc', padding: '2px 8px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
        {analytics?.paymentBreakdown.reduce((sum, p) => sum + p.count, 0)} Total Payments
      </span>
    </div>

    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 }}>
      {/* Donut Chart */}
      <div style={{ width: 125, height: 125, flexShrink: 0 }}>
        {analytics && analytics.paymentBreakdown.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={analytics.paymentBreakdown}
                dataKey="total_amount"
                nameKey="method"
                cx="50%"
                cy="50%"
                innerRadius={36}
                outerRadius={56}
                paddingAngle={3}
              >
                {analytics.paymentBreakdown.map((entry) => (
                  <Cell
                    key={entry.method}
                    fill={PAYMENT_COLORS[entry.method] || '#94a3b8'}
                  />
                ))}
              </Pie>
              <Tooltip formatter={(value: number | string | ReadonlyArray<number | string> | undefined) => formatCurrency(Number(value))} />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: '#94a3b8' }}>
            No Data
          </div>
        )}
      </div>

      {/* Payment List Details */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
        {['CASH', 'CARD', 'TRANSFER', 'MIXED'].map((method) => {
          const found = analytics?.paymentBreakdown.find((p) => p.method === method)
          const amount = found?.total_amount || 0
          const percent = found?.percent || 0
          const count = found?.count || 0
          const color = PAYMENT_COLORS[method] || '#64748b'
          const methodStyles: Record<string, { bg: string; border: string }> = {
            CASH: { bg: '#f0fdf4', border: '#dcfce7' },
            CARD: { bg: '#f8fafc', border: '#e2e8f0' },
            TRANSFER: { bg: '#f1f5f9', border: '#cbd5e1' },
            MIXED: { bg: '#fffbeb', border: '#fef3c7' }
          }
          const mStyle = methodStyles[method] || { bg: '#f8fafc', border: '#f1f5f9' }

          return (
            <div key={method} style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '7px 10px',
              borderRadius: 8,
              background: mStyle.bg,
              border: `1px solid ${mStyle.border}`
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ display: 'flex' }}>{PAYMENT_ICONS[method]}</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#0f172a' }}>
                  {method}
                </span>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: color, fontVariantNumeric: 'tabular-nums' }}>
                  {formatCurrency(amount)}
                </div>
                <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>
                  {count} txns · <strong style={{ color }}>{percent}%</strong>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  </div>)
}

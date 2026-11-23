import type { AnalyticsState } from './analyticsTypes'
import type React from 'react'
import { formatCurrency, formatDateTime } from '../../lib/formatters'

interface Props {
  analytics: AnalyticsState
  PAYMENT_ICONS: Record<string, React.ReactNode>
}

export function ReportOrderTable({ analytics, PAYMENT_ICONS }: Props) {
  return (<div style={{ overflowX: 'auto' }}>
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
      <thead>
        <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
          <th style={{ textAlign: 'left', padding: '10px 14px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: 10 }}>Order No.</th>
          <th style={{ textAlign: 'left', padding: '10px 14px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: 10 }}>Time</th>
          <th style={{ textAlign: 'center', padding: '10px 14px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: 10 }}>Items</th>
          <th style={{ textAlign: 'center', padding: '10px 14px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: 10 }}>Payment</th>
          <th style={{ textAlign: 'right', padding: '10px 14px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: 10 }}>Discount</th>
          <th style={{ textAlign: 'right', padding: '10px 14px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: 10 }}>Total Amount</th>
          <th style={{ textAlign: 'center', padding: '10px 14px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: 10 }}>Status</th>
        </tr>
      </thead>
      <tbody>
        {analytics?.recentOrders && analytics.recentOrders.length > 0 ? (
          analytics.recentOrders.map((ord, idx) => (
            <tr
              key={ord.id || ord.order_no}
              style={{
                borderBottom: '1px solid #f1f5f9',
                background: idx % 2 === 0 ? '#ffffff' : '#fafbfc'
              }}
            >
              <td style={{ padding: '10px 14px', fontWeight: 700, color: '#0f172a' }}>
                {ord.order_no}
              </td>
              <td style={{ padding: '10px 14px', color: '#64748b' }}>
                {formatDateTime(ord.created_at)}
              </td>
              <td style={{ padding: '10px 14px', textAlign: 'center', fontWeight: 600, color: '#475569' }}>
                {ord.items_count || 1} items
              </td>
              <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 11,
                  fontWeight: 600,
                  padding: '2px 8px',
                  borderRadius: 4,
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  color: '#0f172a'
                }}>
                  {PAYMENT_ICONS[ord.payment_method] || null}
                  {ord.payment_method}
                </span>
              </td>
              <td style={{ padding: '10px 14px', textAlign: 'right', color: '#64748b', fontVariantNumeric: 'tabular-nums' }}>
                {ord.discount_amount > 0 ? formatCurrency(ord.discount_amount) : '-'}
              </td>
              <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 800, color: '#0f172a', fontVariantNumeric: 'tabular-nums' }}>
                {formatCurrency(ord.total_amount)}
              </td>
              <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                <span style={{
                  background: '#f0fdf4',
                  color: '#059669',
                  border: '1px solid #bbf7d0',
                  fontSize: 10,
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 4
                }}>
                  COMPLETED
                </span>
              </td>
            </tr>
          ))
        ) : (
          <tr>
            <td colSpan={7} style={{ padding: 24, textAlign: 'center', color: '#94a3b8' }}>
              No orders completed in this period
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>)
}

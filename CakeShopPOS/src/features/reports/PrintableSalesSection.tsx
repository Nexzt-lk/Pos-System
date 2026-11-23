import { formatCurrency, formatDateTime } from '../../lib/formatters'
import type { AnalyticsState } from './analyticsTypes'
interface Props {
  summary: AnalyticsState['summary']
  analytics: AnalyticsState
}
export function PrintableSalesSection({ summary, analytics }: Props) {
  return (<div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
      <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Total Revenue</div>
        <div style={{ fontSize: 18, fontWeight: 800, color: '#16a34a', marginTop: 4 }}>{formatCurrency(summary.total_revenue || 0)}</div>
      </div>
      <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Total Orders</div>
        <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{summary.total_orders || 0}</div>
      </div>
      <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Avg Ticket</div>
        <div style={{ fontSize: 18, fontWeight: 800, color: '#8b5cf6', marginTop: 4 }}>{formatCurrency(summary.avg_order_value || 0)}</div>
      </div>
    </div>

    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, marginBottom: 24 }}>
      <thead>
        <tr style={{ background: '#f1f5f9', borderBottom: '2px solid #cbd5e1' }}>
          <th style={{ padding: '6px 8px', textAlign: 'left', fontWeight: 800 }}>Order No</th>
          <th style={{ padding: '6px 8px', textAlign: 'left', fontWeight: 800 }}>Date &amp; Time</th>
          <th style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 800 }}>Items</th>
          <th style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 800 }}>Method</th>
          <th style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 800 }}>Discount</th>
          <th style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 800 }}>Amount (Rs.)</th>
        </tr>
      </thead>
      <tbody>
        {(analytics.recentOrders || []).map((o, idx: number) => (
          <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
            <td style={{ padding: '6px 8px', fontWeight: 700 }}>{o.order_no}</td>
            <td style={{ padding: '6px 8px', color: '#64748b' }}>{formatDateTime(o.created_at)}</td>
            <td style={{ padding: '6px 8px', textAlign: 'center' }}>{o.items_count || 1}</td>
            <td style={{ padding: '6px 8px', textAlign: 'center' }}>{o.payment_method}</td>
            <td style={{ padding: '6px 8px', textAlign: 'right' }}>{o.discount_amount > 0 ? formatCurrency(o.discount_amount) : '-'}</td>
            <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 800, color: '#16a34a' }}>{formatCurrency(o.total_amount)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>)
}

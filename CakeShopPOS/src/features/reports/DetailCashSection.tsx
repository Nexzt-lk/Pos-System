import { formatCurrency } from '../../lib/formatters'
import type { AnalyticsState } from './analyticsTypes'
interface Props {
  owner: NonNullable<AnalyticsState['ownerMetrics']>
}
export function DetailCashSection({ owner }: Props) {
  return (<>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
      <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '16px 18px', borderRadius: 10 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#166534', textTransform: 'uppercase' }}>Cash Inflow (Sales)</div>
        <div style={{ fontSize: 24, fontWeight: 900, color: '#16a34a', marginTop: 4 }}>
          {formatCurrency(owner.cashDrawer?.cashSales || 0)}
        </div>
        <div style={{ fontSize: 11, color: '#15803d', marginTop: 2 }}>Collected from physical cash bills</div>
      </div>

      <div style={{ background: '#fef2f2', border: '1px solid #fecaca', padding: '16px 18px', borderRadius: 10 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#991b1b', textTransform: 'uppercase' }}>Cash Outflow (Drawer Expenses)</div>
        <div style={{ fontSize: 24, fontWeight: 900, color: '#dc2626', marginTop: 4 }}>
          {formatCurrency(owner.cashDrawer?.cashExpenses || 0)}
        </div>
        <div style={{ fontSize: 11, color: '#b91c1c', marginTop: 2 }}>Petty cash paid out of register</div>
      </div>

      <div style={{ background: '#fffbeb', border: '1px solid #fde68a', padding: '16px 18px', borderRadius: 10 }}>
        <div style={{ fontSize: 11, fontWeight: 800, color: '#92400e', textTransform: 'uppercase' }}>Net Cash in Drawer</div>
        <div style={{ fontSize: 24, fontWeight: 900, color: '#d97706', marginTop: 4 }}>
          {formatCurrency(owner.cashDrawer?.netCashEstimated || 0)}
        </div>
        <div style={{ fontSize: 11, color: '#b45309', marginTop: 2 }}>Expected physical notes + coins (excl. opening float)</div>
      </div>
    </div>

    {/* Staff Breakdown */}
    <div style={{ background: 'var(--surface, #ffffff)', border: '1px solid var(--border, #e2e8f0)', borderRadius: 12, padding: 18 }}>
      <h4 style={{ fontSize: 14, fontWeight: 800, margin: '0 0 12px', color: 'var(--text-primary, #0f172a)' }}>
        Cashier &amp; Staff Register Activity
      </h4>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead>
            <tr style={{ background: 'var(--surface-2, #f8fafc)', borderBottom: '1px solid var(--border, #e2e8f0)' }}>
              <th style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 700 }}>Staff Member</th>
              <th style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700 }}>Orders Finalized</th>
              <th style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700 }}>Revenue Collected</th>
              <th style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700 }}>Discounts</th>
              <th style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700 }}>Avg Ticket</th>
            </tr>
          </thead>
          <tbody>
            {(owner.cashierPerformance || []).length > 0 ? (
              owner.cashierPerformance.map((c, idx: number) => (
                <tr key={idx} style={{ borderBottom: '1px solid var(--border-light, #f1f5f9)' }}>
                  <td style={{ padding: '8px 10px', fontWeight: 700, color: 'var(--text-primary, #0f172a)' }}>{c.cashier_name}</td>
                  <td style={{ padding: '8px 10px', textAlign: 'center' }}>{c.orders_count}</td>
                  <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 800, color: '#16a34a' }}>{formatCurrency(c.total_revenue)}</td>
                  <td style={{ padding: '8px 10px', textAlign: 'right', color: c.total_discount > 0 ? '#d97706' : 'var(--text-muted, #94a3b8)' }}>
                    {c.total_discount > 0 ? formatCurrency(c.total_discount) : '-'}
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'right', color: 'var(--text-secondary, #64748b)' }}>{formatCurrency(c.avg_ticket)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted, #94a3b8)' }}>
                  No specific cashier transactions separated for this period.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  </>)
}

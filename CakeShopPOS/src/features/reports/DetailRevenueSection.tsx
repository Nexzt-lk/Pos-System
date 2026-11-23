import {
  Search
} from 'lucide-react'
import React from 'react'
import { formatCurrency, formatDateTime } from '../../lib/formatters'
import type { AnalyticsState } from './analyticsTypes'
interface Props {
  analytics: AnalyticsState
  paymentBreakdown: AnalyticsState['paymentBreakdown']
  periodLabel: string
  filteredOrders: AnalyticsState['recentOrders']
  searchTerm: string
  setSearchTerm: React.Dispatch<React.SetStateAction<string>>
}
export function DetailRevenueSection({ analytics, paymentBreakdown, periodLabel, filteredOrders, searchTerm, setSearchTerm }: Props) {
  return (<>
    {/* Stat Cards */}
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
      <div style={{ background: 'var(--surface-2, #f8fafc)', padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border, #e2e8f0)' }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted, #94a3b8)', textTransform: 'uppercase' }}>Gross Revenue</div>
        <div style={{ fontSize: 22, fontWeight: 900, color: '#16a34a', marginTop: 4 }}>{formatCurrency(analytics.summary.total_revenue)}</div>
        <div style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', marginTop: 2 }}>{analytics.summary.total_orders} total orders</div>
      </div>
      <div style={{ background: 'var(--surface-2, #f8fafc)', padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border, #e2e8f0)' }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted, #94a3b8)', textTransform: 'uppercase' }}>Subtotal (Before Disc.)</div>
        <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--text-primary, #0f172a)', marginTop: 4 }}>{formatCurrency(analytics.summary.total_subtotal || analytics.summary.total_revenue)}</div>
        <div style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', marginTop: 2 }}>Item base pricing</div>
      </div>
      <div style={{ background: 'var(--surface-2, #f8fafc)', padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border, #e2e8f0)' }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted, #94a3b8)', textTransform: 'uppercase' }}>Discounts Awarded</div>
        <div style={{ fontSize: 22, fontWeight: 900, color: '#d97706', marginTop: 4 }}>{formatCurrency(analytics.summary.total_discount)}</div>
        <div style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', marginTop: 2 }}>Customer savings</div>
      </div>
      <div style={{ background: 'var(--surface-2, #f8fafc)', padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border, #e2e8f0)' }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted, #94a3b8)', textTransform: 'uppercase' }}>Avg Ticket (AOV)</div>
        <div style={{ fontSize: 22, fontWeight: 900, color: '#8b5cf6', marginTop: 4 }}>{formatCurrency(analytics.summary.avg_order_value)}</div>
        <div style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', marginTop: 2 }}>Per completed bill</div>
      </div>
    </div>

    {/* Payment Methods Distribution */}
    <div style={{ background: 'var(--surface, #ffffff)', border: '1px solid var(--border, #e2e8f0)', borderRadius: 12, padding: 18 }}>
      <h4 style={{ fontSize: 14, fontWeight: 800, margin: '0 0 12px', color: 'var(--text-primary, #0f172a)' }}>
        Payment Method Distribution (ගෙවීම් ක්‍රම)
      </h4>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
        {paymentBreakdown.map((pm, idx: number) => (
          <div
            key={idx}
            style={{
              padding: '12px 14px',
              borderRadius: 8,
              background: 'var(--surface-2, #f8fafc)',
              border: '1px solid var(--border, #e2e8f0)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary, #0f172a)' }}>
                {pm.method}
              </span>
              <span style={{ fontSize: 11, fontWeight: 800, color: '#16a34a' }}>
                {pm.percent}%
              </span>
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#16a34a' }}>
              {formatCurrency(pm.total_amount)}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', marginTop: 4 }}>
              {pm.count} transaction{pm.count !== 1 ? 's' : ''}
            </div>
          </div>
        ))}
      </div>
    </div>

    {/* Completed Orders List */}
    <div style={{ background: 'var(--surface, #ffffff)', border: '1px solid var(--border, #e2e8f0)', borderRadius: 12, padding: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <h4 style={{ fontSize: 14, fontWeight: 800, margin: 0, color: 'var(--text-primary, #0f172a)' }}>
          Completed Orders for {periodLabel} ({filteredOrders.length})
        </h4>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--surface-2, #f8fafc)', padding: '4px 10px', borderRadius: 6, border: '1px solid var(--border, #e2e8f0)' }}>
            <Search size={13} color="var(--text-muted, #94a3b8)" />
            <input
              type="text"
              placeholder="Search bill no..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: 12, width: 140 }}
            />
          </div>
        </div>
      </div>

      <div style={{ overflowX: 'auto', maxHeight: 340 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead>
            <tr style={{ background: 'var(--surface-2, #f8fafc)', borderBottom: '1px solid var(--border, #e2e8f0)', position: 'sticky', top: 0 }}>
              <th style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 700 }}>Bill No.</th>
              <th style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 700 }}>Time</th>
              <th style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700 }}>Items</th>
              <th style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700 }}>Method</th>
              <th style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700 }}>Discount</th>
              <th style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700 }}>Total (Rs.)</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.length > 0 ? (
              filteredOrders.map((ord, idx: number) => (
                <tr key={idx} style={{ borderBottom: '1px solid var(--border-light, #f1f5f9)' }}>
                  <td style={{ padding: '8px 10px', fontWeight: 700, color: 'var(--text-primary, #0f172a)' }}>{ord.order_no}</td>
                  <td style={{ padding: '8px 10px', color: 'var(--text-secondary, #64748b)' }}>{formatDateTime(ord.created_at)}</td>
                  <td style={{ padding: '8px 10px', textAlign: 'center' }}>{ord.items_count || 1}</td>
                  <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 6px', borderRadius: 4, background: 'var(--surface-2, #f8fafc)' }}>
                      {ord.payment_method}
                    </span>
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'right', color: ord.discount_amount > 0 ? '#d97706' : 'var(--text-muted, #94a3b8)' }}>
                    {ord.discount_amount > 0 ? formatCurrency(ord.discount_amount) : '-'}
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 800, color: '#16a34a' }}>
                    {formatCurrency(ord.total_amount)}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted, #94a3b8)' }}>
                  No orders found matching the filter
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  </>)
}

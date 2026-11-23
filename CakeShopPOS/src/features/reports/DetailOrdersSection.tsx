import {
  Search
} from 'lucide-react'
import React from 'react'
import { formatCurrency, formatDateTime } from '../../lib/formatters'
import type { AnalyticsState } from './analyticsTypes'
interface Props {
  analytics: AnalyticsState
  searchTerm: string
  setSearchTerm: React.Dispatch<React.SetStateAction<string>>
  filteredOrders: AnalyticsState['recentOrders']
}
export function DetailOrdersSection({ analytics, searchTerm, setSearchTerm, filteredOrders }: Props) {
  return (<>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
      <div style={{ background: 'var(--surface-2, #f8fafc)', padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border, #e2e8f0)' }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted, #94a3b8)', textTransform: 'uppercase' }}>Total Completed Bills</div>
        <div style={{ fontSize: 22, fontWeight: 900, color: '#0284c7', marginTop: 4 }}>{analytics.summary.total_orders}</div>
        <div style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', marginTop: 2 }}>Transactions finalized</div>
      </div>
      <div style={{ background: 'var(--surface-2, #f8fafc)', padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border, #e2e8f0)' }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted, #94a3b8)', textTransform: 'uppercase' }}>Total Units Sold</div>
        <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--text-primary, #0f172a)', marginTop: 4 }}>{analytics.summary.total_items_sold || 0}</div>
        <div style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', marginTop: 2 }}>Individual item count</div>
      </div>
      <div style={{ background: 'var(--surface-2, #f8fafc)', padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border, #e2e8f0)' }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted, #94a3b8)', textTransform: 'uppercase' }}>Average Ticket Value</div>
        <div style={{ fontSize: 22, fontWeight: 900, color: '#8b5cf6', marginTop: 4 }}>{formatCurrency(analytics.summary.avg_order_value)}</div>
        <div style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', marginTop: 2 }}>Customer basket size</div>
      </div>
      <div style={{ background: 'var(--surface-2, #f8fafc)', padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border, #e2e8f0)' }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted, #94a3b8)', textTransform: 'uppercase' }}>Peak Hour Activity</div>
        <div style={{ fontSize: 16, fontWeight: 900, color: '#16a34a', marginTop: 8 }}>{analytics.peakSlot?.label || 'Midday'}</div>
        <div style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', marginTop: 2 }}>{analytics.peakSlot ? `${analytics.peakSlot.orders} bills` : 'Highest velocity'}</div>
      </div>
    </div>

    {/* Orders Table */}
    <div style={{ background: 'var(--surface, #ffffff)', border: '1px solid var(--border, #e2e8f0)', borderRadius: 12, padding: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <h4 style={{ fontSize: 14, fontWeight: 800, margin: 0, color: 'var(--text-primary, #0f172a)' }}>
          Complete Transaction Log
        </h4>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--surface-2, #f8fafc)', padding: '4px 10px', borderRadius: 6, border: '1px solid var(--border, #e2e8f0)' }}>
          <Search size={13} color="var(--text-muted, #94a3b8)" />
          <input
            type="text"
            placeholder="Search bill..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: 12, width: 140 }}
          />
        </div>
      </div>
      <div style={{ overflowX: 'auto', maxHeight: 340 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead>
            <tr style={{ background: 'var(--surface-2, #f8fafc)', borderBottom: '1px solid var(--border, #e2e8f0)' }}>
              <th style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 700 }}>Order No</th>
              <th style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 700 }}>Timestamp</th>
              <th style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700 }}>Items Count</th>
              <th style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700 }}>Payment Method</th>
              <th style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700 }}>Discount</th>
              <th style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700 }}>Total (Rs.)</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.length > 0 ? (
              filteredOrders.map((ord, idx: number) => (
                <tr key={idx} style={{ borderBottom: '1px solid var(--border-light, #f1f5f9)' }}>
                  <td style={{ padding: '8px 10px', fontWeight: 700 }}>{ord.order_no}</td>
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
                  <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 800, color: '#0284c7' }}>
                    {formatCurrency(ord.total_amount)}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted, #94a3b8)' }}>
                  No orders found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  </>)
}

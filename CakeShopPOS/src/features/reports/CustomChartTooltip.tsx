import { formatCurrency } from '../../lib/formatters'
import type { AnalyticsState } from './analyticsTypes'
export const CustomChartTooltip = ({ active, payload }: { active?: boolean; payload?: ReadonlyArray<{ payload: AnalyticsState['timeline'][number] }> }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div style={{
          background: '#0f172a',
          color: '#ffffff',
          padding: '12px 16px',
          borderRadius: 10,
          boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.4)',
          border: '1px solid #334155',
          fontSize: 12,
          minWidth: 190
        }}>
          <div style={{ fontWeight: 700, color: '#94a3b8', marginBottom: 8, borderBottom: '1px solid #1e293b', paddingBottom: 6 }}>
            {data.label}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, marginBottom: 5 }}>
            <span style={{ color: '#94a3b8' }}>Revenue</span>
            <span style={{ fontWeight: 800, color: '#ffffff', fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(data.revenue)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, marginBottom: 5 }}>
            <span style={{ color: '#94a3b8' }}>Orders</span>
            <span style={{ fontWeight: 700, color: '#f1f5f9', fontVariantNumeric: 'tabular-nums' }}>{data.orders} bills</span>
          </div>
          {data.discount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, marginBottom: 5 }}>
              <span style={{ color: '#94a3b8' }}>Discounts</span>
              <span style={{ fontWeight: 600, color: '#f8fafc', fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(data.discount)}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, paddingTop: 4, borderTop: '1px solid #1e293b' }}>
            <span style={{ color: '#64748b' }}>Avg Ticket</span>
            <span style={{ fontWeight: 600, color: '#cbd5e1', fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(data.avgTicket)}</span>
          </div>
        </div>
      )
    }
    return null
  }

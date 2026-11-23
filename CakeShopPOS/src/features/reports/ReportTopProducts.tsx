import type { AnalyticsState } from './analyticsTypes'
import {
  Award
} from 'lucide-react'
import { formatCurrency } from '../../lib/formatters'

interface Props {
  analytics: AnalyticsState
}

export function ReportTopProducts({ analytics }: Props) {
  return (<div style={{
    background: '#ffffff',
    borderRadius: 12,
    border: '1px solid #e2e8f0',
    padding: 20,
    boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.04)'
  }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
      <h3 style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: 7, letterSpacing: '-0.01em' }}>
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, borderRadius: 6, background: '#fffbeb', border: '1px solid #fde68a' }}>
          <Award size={14} color="#d97706" />
        </span>
        Top Selling Products
      </h3>
      <span style={{ fontSize: 11, fontWeight: 700, color: '#b45309', background: '#fffbeb', padding: '2px 8px', borderRadius: 6, border: '1px solid #fde68a' }}>
        By Revenue
      </span>
    </div>

    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {analytics?.topProducts && analytics.topProducts.length > 0 ? (
        analytics.topProducts.slice(0, 5).map((prod, idx) => {
          const maxRev = analytics.topProducts[0]?.total_revenue || 1
          const pct = Math.round((prod.total_revenue / maxRev) * 100)
          const rankStyles = [
            { bg: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)', text: '#b45309', border: '#fcd34d', bar: '#16a34a' },
            { bg: '#f0fdf4', text: '#15803d', border: '#bbf7d0', bar: '#16a34a' },
            { bg: '#fff7ed', text: '#c2410c', border: '#fed7aa', bar: '#ea580c' },
            { bg: '#f8fafc', text: '#334155', border: '#e2e8f0', bar: '#475569' },
            { bg: '#f8fafc', text: '#475569', border: '#e2e8f0', bar: '#64748b' }
          ]
          const curRank = rankStyles[idx] || rankStyles[4]

          return (
            <div key={prod.product_name} style={{
              padding: '8px 12px',
              borderRadius: 8,
              background: '#f8fafc',
              border: '1px solid #f1f5f9'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{
                    width: 20,
                    height: 20,
                    borderRadius: 6,
                    background: curRank.bg,
                    color: curRank.text,
                    border: `1px solid ${curRank.border}`,
                    fontSize: 10,
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    {idx + 1}
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {prod.product_name}
                  </span>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: 12, fontWeight: 800, color: '#0f172a', fontVariantNumeric: 'tabular-nums' }}>
                    {formatCurrency(prod.total_revenue)}
                  </span>
                  <span style={{ fontSize: 10, color: '#64748b', marginLeft: 6 }}>
                    ({prod.total_qty} sold)
                  </span>
                </div>
              </div>
              {/* Progress Bar */}
              <div style={{ height: 4, background: '#e2e8f0', borderRadius: 99, overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${pct}%`,
                  background: curRank.bar,
                  borderRadius: 99,
                  transition: 'width 0.4s ease'
                }} />
              </div>
            </div>
          )
        })
      ) : (
        <div style={{ padding: 20, textAlign: 'center', color: '#94a3b8', fontSize: 12 }}>
          No product sales recorded in this period
        </div>
      )}
    </div>
  </div>)
}

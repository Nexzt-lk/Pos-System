import type { AnalyticsState } from './analyticsTypes'
import {
  Layers
} from 'lucide-react'
import { formatCurrency } from '../../lib/formatters'

interface Props {
  analytics: AnalyticsState
  CATEGORY_PALETTE: string[]
}

export function ReportCategoryBreakdown({ analytics, CATEGORY_PALETTE }: Props) {
  return (<div style={{
    background: '#ffffff',
    borderRadius: 12,
    border: '1px solid #e2e8f0',
    padding: 20,
    boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.04)'
  }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
      <h3 style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: 7, letterSpacing: '-0.01em' }}>
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, borderRadius: 6, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
          <Layers size={14} color="#0f172a" />
        </span>
        Category Distribution
      </h3>
      <span style={{ fontSize: 11, fontWeight: 700, color: '#475569', background: '#f1f5f9', padding: '2px 8px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
        Sales Share
      </span>
    </div>

    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {analytics?.categoryBreakdown && analytics.categoryBreakdown.length > 0 ? (
        analytics.categoryBreakdown.map((cat, idx) => {
          const totalRev = analytics.summary.total_revenue || 1
          const pct = ((cat.total_revenue / totalRev) * 100).toFixed(1)
          const catColor = CATEGORY_PALETTE[idx % CATEGORY_PALETTE.length]

          return (
            <div key={cat.category_name} style={{
              padding: '8px 12px',
              borderRadius: 8,
              background: '#f8fafc',
              border: '1px solid #f1f5f9'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{
                    width: 8,
                    height: 8,
                    borderRadius: 99,
                    background: catColor
                  }} />
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#0f172a' }}>
                    {cat.category_name}
                  </span>
                </div>
                <div>
                  <span style={{ fontSize: 12, fontWeight: 800, color: '#0f172a', fontVariantNumeric: 'tabular-nums' }}>
                    {formatCurrency(cat.total_revenue)}
                  </span>
                  <span style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: catColor,
                    background: `${catColor}15`,
                    padding: '1px 6px',
                    borderRadius: 4,
                    border: `1px solid ${catColor}35`,
                    marginLeft: 6
                  }}>
                    {pct}%
                  </span>
                </div>
              </div>
              {/* Progress Bar */}
              <div style={{ height: 4, background: '#e2e8f0', borderRadius: 99, overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${pct}%`,
                  background: catColor,
                  borderRadius: 99,
                  transition: 'width 0.4s ease'
                }} />
              </div>
            </div>
          )
        })
      ) : (
        <div style={{ padding: 20, textAlign: 'center', color: '#94a3b8', fontSize: 12 }}>
          No category data for this period
        </div>
      )}
    </div>
  </div>)
}

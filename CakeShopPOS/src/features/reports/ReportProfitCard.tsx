import type { DetailModalType } from './AnalyticsDetailModal'
import type { AnalyticsState } from './analyticsTypes'
import {
  TrendingUp
} from 'lucide-react'
import type React from 'react'
import { formatCurrency } from '../../lib/formatters'

interface Props {
  setDetailModal: React.Dispatch<React.SetStateAction<DetailModalType>>
  analytics: AnalyticsState
}

export function ReportProfitCard({ setDetailModal, analytics }: Props) {
  return (<div
    onClick={() => setDetailModal('profit')}
    role="button"
    tabIndex={0}
    style={{
      background: '#ffffff',
      padding: '18px 20px',
      borderRadius: 14,
      border: '1px solid #e2e8f0',
      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.03)',
      cursor: 'pointer',
      transition: 'all 0.18s ease'
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.transform = 'translateY(-2px)'
      e.currentTarget.style.boxShadow = '0 8px 20px -4px rgba(5, 150, 105, 0.12)'
      e.currentTarget.style.borderColor = '#a7f3d0'
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.transform = 'none'
      e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.03)'
      e.currentTarget.style.borderColor = '#e2e8f0'
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
      <span style={{ fontSize: 11, fontWeight: 700, color: '#065f46', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        Net Profit (Bottom Line)
      </span>
      <div style={{
        width: 36,
        height: 36,
        borderRadius: 10,
        background: '#ecfdf5',
        border: '1px solid #a7f3d0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#059669'
      }}>
        <TrendingUp size={18} />
      </div>
    </div>
    <div style={{ fontSize: 24, fontWeight: 900, color: (analytics?.ownerMetrics?.netProfit || 0) >= 0 ? '#059669' : '#dc2626', letterSpacing: '-0.03em', marginBottom: 8, fontVariantNumeric: 'tabular-nums' }}>
      {formatCurrency(analytics?.ownerMetrics?.netProfit ?? analytics?.summary?.estimated_profit ?? 0)}
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
      <span style={{
        background: (analytics?.ownerMetrics?.netProfitMargin || 0) >= 15 ? '#ecfdf5' : '#fff1f2',
        border: `1px solid ${(analytics?.ownerMetrics?.netProfitMargin || 0) >= 15 ? '#a7f3d0' : '#fecdd3'}`,
        color: (analytics?.ownerMetrics?.netProfitMargin || 0) >= 15 ? '#047857' : '#e11d48',
        padding: '2px 7px',
        borderRadius: 6,
        fontWeight: 700
      }}>
        {analytics?.ownerMetrics?.netProfitMargin ?? analytics?.summary?.profit_margin_pct ?? 0}% Net Margin
      </span>
      <span style={{ color: '#047857', fontWeight: 600 }}>
        Take-home
      </span>
    </div>
  </div>)
}

import type { DetailModalType } from './AnalyticsDetailModal'
import type { AnalyticsState } from './analyticsTypes'
import {
  ArrowDownRight,
  ArrowUpRight,
  DollarSign
} from 'lucide-react'
import type React from 'react'
import { formatCurrency } from '../../lib/formatters'

interface Props {
  setDetailModal: React.Dispatch<React.SetStateAction<DetailModalType>>
  analytics: AnalyticsState
}

export function ReportRevenueCard({ setDetailModal, analytics }: Props) {
  return (<div
    onClick={() => setDetailModal('revenue')}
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
      e.currentTarget.style.boxShadow = '0 8px 20px -4px rgba(22, 101, 52, 0.12)'
      e.currentTarget.style.borderColor = '#bbf7d0'
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.transform = 'none'
      e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.03)'
      e.currentTarget.style.borderColor = '#e2e8f0'
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
      <span style={{ fontSize: 11, fontWeight: 700, color: '#166534', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        Total Revenue
      </span>
      <div style={{
        width: 36,
        height: 36,
        borderRadius: 10,
        background: '#f0fdf4',
        border: '1px solid #bbf7d0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#16a34a'
      }}>
        <DollarSign size={18} />
      </div>
    </div>
    <div style={{ fontSize: 24, fontWeight: 900, color: '#15803d', letterSpacing: '-0.03em', marginBottom: 8, fontVariantNumeric: 'tabular-nums' }}>
      {formatCurrency(analytics?.summary?.total_revenue || 0)}
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
      {analytics && analytics.summary.revenue_growth_pct >= 0 ? (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 2,
          color: '#059669',
          background: '#f0fdf4',
          border: '1px solid #bbf7d0',
          padding: '2px 7px',
          borderRadius: 6,
          fontWeight: 700
        }}>
          <ArrowUpRight size={12} /> +{analytics.summary.revenue_growth_pct}%
        </span>
      ) : (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 2,
          color: '#e11d48',
          background: '#fff1f2',
          border: '1px solid #fecdd3',
          padding: '2px 7px',
          borderRadius: 6,
          fontWeight: 700
        }}>
          <ArrowDownRight size={12} /> {analytics?.summary.revenue_growth_pct}%
        </span>
      )}
      <span style={{ color: '#16a34a', fontWeight: 600 }}>{analytics?.summary?.total_orders || 0} bills</span>
    </div>
  </div>)
}

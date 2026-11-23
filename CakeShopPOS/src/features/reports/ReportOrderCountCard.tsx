import type { DetailModalType } from './AnalyticsDetailModal'
import type { AnalyticsState } from './analyticsTypes'
import {
  Receipt
} from 'lucide-react'
import type React from 'react'
import { formatCurrency } from '../../lib/formatters'

interface Props {
  setDetailModal: React.Dispatch<React.SetStateAction<DetailModalType>>
  analytics: AnalyticsState
}

export function ReportOrderCountCard({ setDetailModal, analytics }: Props) {
  return (<div
    onClick={() => setDetailModal('orders')}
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
      e.currentTarget.style.boxShadow = '0 8px 20px -4px rgba(15, 23, 42, 0.08)'
      e.currentTarget.style.borderColor = '#cbd5e1'
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.transform = 'none'
      e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.03)'
      e.currentTarget.style.borderColor = '#e2e8f0'
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
      <span style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        Orders &amp; Avg Ticket
      </span>
      <div style={{
        width: 36,
        height: 36,
        borderRadius: 10,
        background: '#f8fafc',
        border: '1px solid #e2e8f0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#0f172a'
      }}>
        <Receipt size={18} />
      </div>
    </div>
    <div style={{ fontSize: 24, fontWeight: 900, color: '#0f172a', letterSpacing: '-0.03em', marginBottom: 8, fontVariantNumeric: 'tabular-nums' }}>
      {analytics?.summary?.total_orders || 0}
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
      <span style={{
        background: '#f1f5f9',
        border: '1px solid #e2e8f0',
        color: '#334155',
        padding: '2px 7px',
        borderRadius: 6,
        fontWeight: 600
      }}>
        AOV: {formatCurrency(analytics?.summary?.avg_order_value || 0)}
      </span>
      <span style={{ color: '#64748b', fontWeight: 500 }}>per bill</span>
    </div>
  </div>)
}

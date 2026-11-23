import type { DetailModalType } from './AnalyticsDetailModal'
import type { AnalyticsState } from './analyticsTypes'
import {
  TrendingDown
} from 'lucide-react'
import type React from 'react'
import { formatCurrency } from '../../lib/formatters'

interface Props {
  setDetailModal: React.Dispatch<React.SetStateAction<DetailModalType>>
  analytics: AnalyticsState
}

export function ReportExpenseCard({ setDetailModal, analytics }: Props) {
  return (<div
    onClick={() => setDetailModal('expenses')}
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
      e.currentTarget.style.boxShadow = '0 8px 20px -4px rgba(220, 38, 38, 0.12)'
      e.currentTarget.style.borderColor = '#fecaca'
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.transform = 'none'
      e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.03)'
      e.currentTarget.style.borderColor = '#e2e8f0'
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
      <span style={{ fontSize: 11, fontWeight: 700, color: '#991b1b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        Operating Expenses
      </span>
      <div style={{
        width: 36,
        height: 36,
        borderRadius: 10,
        background: '#fef2f2',
        border: '1px solid #fecaca',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#dc2626'
      }}>
        <TrendingDown size={18} />
      </div>
    </div>
    <div style={{ fontSize: 24, fontWeight: 900, color: '#dc2626', letterSpacing: '-0.03em', marginBottom: 8, fontVariantNumeric: 'tabular-nums' }}>
      {formatCurrency(analytics?.ownerMetrics?.totalExpenses || 0)}
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
      <span style={{
        background: '#fef2f2',
        border: '1px solid #fecaca',
        color: '#b91c1c',
        padding: '2px 7px',
        borderRadius: 6,
        fontWeight: 600
      }}>
        {analytics?.ownerMetrics?.expenseCategories?.length || 0} categories
      </span>
      <span style={{ color: '#b91c1c', fontWeight: 600 }}>
        Paid: {formatCurrency(analytics?.ownerMetrics?.cashDrawer?.cashExpenses || analytics?.ownerMetrics?.totalExpenses || 0)}
      </span>
    </div>
  </div>)
}

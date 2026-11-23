import type { DetailModalType } from './AnalyticsDetailModal'
import type { AnalyticsState } from './analyticsTypes'
import {
  Wallet
} from 'lucide-react'
import type React from 'react'
import { formatCurrency } from '../../lib/formatters'

interface Props {
  setDetailModal: React.Dispatch<React.SetStateAction<DetailModalType>>
  analytics: AnalyticsState
}

export function ReportCashDrawerCard({ setDetailModal, analytics }: Props) {
  return (<div
    onClick={() => setDetailModal('cash')}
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
      e.currentTarget.style.boxShadow = '0 8px 20px -4px rgba(217, 119, 6, 0.12)'
      e.currentTarget.style.borderColor = '#fde68a'
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.transform = 'none'
      e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.03)'
      e.currentTarget.style.borderColor = '#e2e8f0'
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
      <span style={{ fontSize: 11, fontWeight: 700, color: '#92400e', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        Cash In Register
      </span>
      <div style={{
        width: 36,
        height: 36,
        borderRadius: 10,
        background: '#fffbeb',
        border: '1px solid #fde68a',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#d97706'
      }}>
        <Wallet size={18} />
      </div>
    </div>
    <div style={{ fontSize: 24, fontWeight: 900, color: '#d97706', letterSpacing: '-0.03em', marginBottom: 8, fontVariantNumeric: 'tabular-nums' }}>
      {formatCurrency(analytics?.ownerMetrics?.cashDrawer?.netCashEstimated || 0)}
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
      <span style={{ color: '#15803d', fontWeight: 700 }}>+{formatCurrency(analytics?.ownerMetrics?.cashDrawer?.cashSales || 0)}</span>
      <span style={{ color: '#cbd5e1' }}>/</span>
      <span style={{ color: '#dc2626', fontWeight: 700 }}>-{formatCurrency(analytics?.ownerMetrics?.cashDrawer?.cashExpenses || 0)}</span>
    </div>
  </div>)
}

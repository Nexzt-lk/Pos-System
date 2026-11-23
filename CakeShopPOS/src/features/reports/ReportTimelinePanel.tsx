import type { AnalyticsState } from './analyticsTypes'
import {
  BarChart3,
  Sparkles,
  TrendingUp
} from 'lucide-react'
import type React from 'react'
import { formatCurrency } from '../../lib/formatters'
import type { PeriodType } from './analyticsTypes'
import { SalesTimelineChart } from './SalesTimelineChart'

interface Props {
  period: PeriodType
  setChartMode: React.Dispatch<React.SetStateAction<"revenue" | "orders" | "both">>
  chartMode: "revenue" | "orders" | "both"
  analytics: AnalyticsState
}

export function ReportTimelinePanel({ period, setChartMode, chartMode, analytics }: Props) {
  return (<div style={{
    background: '#ffffff',
    borderRadius: 12,
    border: '1px solid #e2e8f0',
    padding: '20px 24px',
    boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.04)'
  }}>
    {/* Chart Header */}
    <div style={{
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 20,
      gap: 12
    }}>
      <div>
        <h3 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: 7 }}>
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, borderRadius: 6, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
            <TrendingUp size={15} color="#15803d" />
          </span>
          Sales &amp; Revenue Progression
        </h3>
        <p style={{ fontSize: 12, color: '#64748b', margin: '4px 0 0' }}>
          {period === 'daily' && 'Hourly sales velocity and transaction distribution'}
          {period === 'weekly' && 'Daily revenue trends over the 7-day period'}
          {period === 'monthly' && 'Full month day-by-day revenue pattern'}
          {period === 'custom' && 'Timeline breakdown across custom dates'}
        </p>
      </div>

      {/* Chart View Switcher */}
      <div style={{
        display: 'flex',
        background: '#f1f5f9',
        padding: 3,
        borderRadius: 8,
        border: '1px solid #e2e8f0',
        gap: 3
      }}>
        <button
          onClick={() => setChartMode('revenue')}
          style={{
            padding: '5px 14px',
            borderRadius: 6,
            border: chartMode === 'revenue' ? '1px solid #bbf7d0' : '1px solid transparent',
            fontSize: 12,
            fontWeight: chartMode === 'revenue' ? 700 : 600,
            cursor: 'pointer',
            background: chartMode === 'revenue' ? '#f0fdf4' : 'transparent',
            color: chartMode === 'revenue' ? '#15803d' : '#64748b',
            boxShadow: chartMode === 'revenue' ? '0 1px 2px rgba(22,163,74,0.1)' : 'none',
            transition: 'all 0.15s ease'
          }}
        >
          Revenue (Rs.)
        </button>
        <button
          onClick={() => setChartMode('orders')}
          style={{
            padding: '5px 14px',
            borderRadius: 6,
            border: chartMode === 'orders' ? '1px solid #0f172a' : '1px solid transparent',
            fontSize: 12,
            fontWeight: chartMode === 'orders' ? 700 : 600,
            cursor: 'pointer',
            background: chartMode === 'orders' ? '#0f172a' : 'transparent',
            color: chartMode === 'orders' ? '#ffffff' : '#64748b',
            boxShadow: chartMode === 'orders' ? '0 1px 3px rgba(15,23,42,0.15)' : 'none',
            transition: 'all 0.15s ease'
          }}
        >
          Orders Count
        </button>
        <button
          onClick={() => setChartMode('both')}
          style={{
            padding: '5px 14px',
            borderRadius: 6,
            border: chartMode === 'both' ? '1px solid #0f172a' : '1px solid transparent',
            fontSize: 12,
            fontWeight: chartMode === 'both' ? 700 : 600,
            cursor: 'pointer',
            background: chartMode === 'both' ? '#f1f5f9' : 'transparent',
            color: chartMode === 'both' ? '#0f172a' : '#64748b',
            boxShadow: chartMode === 'both' ? '0 1px 3px rgba(15,23,42,0.08)' : 'none',
            transition: 'all 0.15s ease'
          }}
        >
          Combined View
        </button>
      </div>
    </div>

    {/* Visual Graph Canvas */}
    <div style={{ width: '100%', height: 320 }}>
      {analytics && analytics.timeline.length > 0 ? (
        <SalesTimelineChart {...{ chartMode, analytics }} />
      ) : (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          color: '#94a3b8'
        }}>
          <BarChart3 size={36} style={{ marginBottom: 8, opacity: 0.4 }} />
          <div style={{ fontSize: 13, fontWeight: 600 }}>No sales recorded for this period</div>
        </div>
      )}
    </div>

    {/* Highlights Bar underneath chart */}
    {analytics?.peakSlot && analytics.peakSlot.revenue > 0 && (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        marginTop: 16,
        padding: '12px 16px',
        background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
        borderRadius: 10,
        border: '1px solid #fde68a'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 30,
          height: 30,
          borderRadius: 8,
          background: '#ffffff',
          color: '#d97706',
          border: '1px solid #fde68a',
          boxShadow: '0 1px 3px rgba(217, 119, 6, 0.12)'
        }}>
          <Sparkles size={16} />
        </div>
        <div style={{ fontSize: 12.5, color: '#92400e' }}>
          <strong style={{ color: '#78350f' }}>Peak Performance Window:</strong> Highest sales occurred at{' '}
          <strong style={{ color: '#b45309', background: '#fef3c7', padding: '1px 6px', borderRadius: 4, border: '1px solid #fde68a' }}>{analytics.peakSlot.label}</strong> generating{' '}
          <strong style={{ color: '#15803d' }}>{formatCurrency(analytics.peakSlot.revenue)}</strong> across{' '}
          <strong style={{ color: '#0f172a' }}>{analytics.peakSlot.orders} orders</strong>.
        </div>
      </div>
    )}
  </div>)
}

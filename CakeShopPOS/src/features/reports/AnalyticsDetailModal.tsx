import {
  Download,
  Printer,
  X
} from 'lucide-react'
import React from 'react'
import { DetailCashSection } from './DetailCashSection'
import { DetailExpensesSection } from './DetailExpensesSection'
import { DetailInventorySection } from './DetailInventorySection'
import { DetailOrdersSection } from './DetailOrdersSection'
import { DetailProfitSection } from './DetailProfitSection'
import { DetailRevenueSection } from './DetailRevenueSection'
import { useAnalyticsDetailFilters } from './useAnalyticsDetailFilters'
import type { AnalyticsState } from './analyticsTypes'
import { exportDetailCsv } from './exportDetailCsv'
import { modalConfig as detailModalConfig } from './modalConfig'

export type DetailModalType = null | 'revenue' | 'expenses' | 'profit' | 'inventory' | 'orders' | 'cash'

interface AnalyticsDetailModalProps {
  type: DetailModalType
  onClose: () => void
  analytics: AnalyticsState
  shopName?: string
  periodLabel: string
}

export const AnalyticsDetailModal: React.FC<AnalyticsDetailModalProps> = ({
  type,
  onClose,
  analytics,
  shopName = 'Current shop',
  periodLabel
}) => {

  const { searchTerm, setSearchTerm, categoryFilter, setCategoryFilter, paymentBreakdown, filteredOrders, owner, detailedExpenses, expenseCategories, filteredExpenses, damageLossList, filteredLowStock } = useAnalyticsDetailFilters(analytics)
  const handlePrint = () => window.print()

  // CSV Export for the current modal (Pure single-table per modal type, uniform columns, no metadata noise)
  const handleExportCSV = () => exportDetailCsv({ analytics, type, filteredOrders, filteredExpenses, filteredLowStock, owner })

  if (!type || !analytics) return null

  // Titles and icons by modal type
  const modalConfig = detailModalConfig[type]

  return (
    <div role="dialog" aria-modal="true" aria-label="Analytics details"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1050,
        background: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        style={{
          background: 'var(--surface, #ffffff)',
          borderRadius: 16,
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          border: '1px solid var(--border, #e2e8f0)',
          width: '100%',
          maxWidth: 960,
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          animation: 'fadeInScale 0.2s ease-out'
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 24px',
            borderBottom: '1px solid var(--border, #e2e8f0)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--surface-2, #f8fafc)',
            gap: 12,
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: modalConfig.bgColor,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 6px rgba(0, 0, 0, 0.05)',
                border: `1px solid ${modalConfig.borderColor}`
              }}
            >
              {modalConfig.icon}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h2 style={{ fontSize: 16, fontWeight: 800, margin: 0, color: '#0f172a', letterSpacing: '-0.02em' }}>
                  {modalConfig.title}
                </h2>
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 6,
                    background: modalConfig.pillBg,
                    color: modalConfig.pillColor,
                    border: `1px solid ${modalConfig.pillBorder}`,
                    letterSpacing: '0.03em'
                  }}
                >
                  LIVE BREAKDOWN
                </span>
              </div>
              <p style={{ fontSize: 11.5, color: '#64748b', margin: '2px 0 0' }}>
                {modalConfig.sinhalaTitle} · {shopName} ({periodLabel})
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              onClick={handleExportCSV}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                borderRadius: 8,
                border: '1px solid var(--border, #cbd5e1)',
                background: 'var(--surface, #ffffff)',
                color: 'var(--text-primary, #1e293b)',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer'
              }}
              title="Export this data to CSV"
            >
              <Download size={14} color="var(--primary, #16a34a)" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={handlePrint}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                borderRadius: 8,
                border: '1px solid var(--border, #cbd5e1)',
                background: 'var(--surface, #ffffff)',
                color: 'var(--text-primary, #1e293b)',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer'
              }}
              title="Print this sheet"
            >
              <Printer size={14} />
              <span>Print</span>
            </button>

            <button
              onClick={onClose}
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                border: '1px solid var(--border, #cbd5e1)',
                background: 'var(--surface, #ffffff)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: 'var(--text-secondary, #64748b)'
              }}
              title="Close Modal"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div style={{ padding: 24, overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* ──────────────── 1. REVENUE BREAKDOWN ──────────────── */}
          {type === 'revenue' && (
            <DetailRevenueSection {...{ analytics, paymentBreakdown, periodLabel, filteredOrders, searchTerm, setSearchTerm }} />
          )}

          {/* ──────────────── 2. EXPENSES BREAKDOWN ──────────────── */}
          {type === 'expenses' && (
            <DetailExpensesSection {...{ owner, detailedExpenses, expenseCategories, analytics, filteredExpenses, categoryFilter, setCategoryFilter, searchTerm, setSearchTerm }} />
          )}

          {/* ──────────────── 3. PROFIT & LOSS BREAKDOWN ──────────────── */}
          {type === 'profit' && (
            <DetailProfitSection {...{ analytics, owner }} />
          )}

          {/* ──────────────── 4. INVENTORY BREAKDOWN ──────────────── */}
          {type === 'inventory' && (
            <DetailInventorySection {...{ owner, filteredLowStock, searchTerm, setSearchTerm, damageLossList }} />
          )}

          {/* ──────────────── 5. ORDERS BREAKDOWN ──────────────── */}
          {type === 'orders' && (
            <DetailOrdersSection {...{ analytics, searchTerm, setSearchTerm, filteredOrders }} />
          )}

          {/* ──────────────── 6. CASH DRAWER BREAKDOWN ──────────────── */}
          {type === 'cash' && (
            <DetailCashSection {...{ owner }} />
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '12px 24px',
            borderTop: '1px solid var(--border, #e2e8f0)',
            background: 'var(--surface-2, #f8fafc)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <div style={{ fontSize: 11, color: 'var(--text-muted, #94a3b8)' }}>
            Showing verified offline-first ledger records from local SQLite POS database
          </div>
          <button
            onClick={onClose}
            style={{
              padding: '6px 16px',
              borderRadius: 8,
              border: '1px solid var(--border, #cbd5e1)',
              background: 'var(--surface, #ffffff)',
              color: 'var(--text-primary, #1e293b)',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

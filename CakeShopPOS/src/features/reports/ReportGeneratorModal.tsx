import dayjs from 'dayjs'
import React, { useState } from 'react'
import { generateEmptyAnalytics } from './analyticsEmpty'
import type { AnalyticsState } from './analyticsTypes'
import { exportGeneratedCsv } from './exportGeneratedCsv'
import { PrintableExpensesSection } from './PrintableExpensesSection'
import { PrintableInventorySection } from './PrintableInventorySection'
import { PrintablePnlSection } from './PrintablePnlSection'
import { PrintableProductsSection } from './PrintableProductsSection'
import { PrintableSalesSection } from './PrintableSalesSection'
import { ReportGeneratorHeader } from './ReportGeneratorHeader'
import { reportTypes } from './reportTypes'

export type ReportKind = 'pnl' | 'sales' | 'expenses' | 'inventory' | 'products'

interface ReportGeneratorModalProps {
  onClose: () => void
  analytics: AnalyticsState
  currentShop?: { name?: string; address?: string; phone?: string } | null
  currentPeriodLabel: string
}

export const ReportGeneratorModal: React.FC<ReportGeneratorModalProps> = ({
  onClose,
  analytics,
  currentShop,
  currentPeriodLabel
}) => {
  const [selectedReport, setSelectedReport] = useState<ReportKind>('pnl')

  if (!analytics) return null

  const owner = analytics.ownerMetrics || generateEmptyAnalytics(analytics.period, analytics.startDate).ownerMetrics!
  const summary = analytics.summary
  const shopName = currentShop?.name || 'Current shop'
  const shopAddress = currentShop?.address || ''
  const shopPhone = currentShop?.phone || ''
  const generatedTime = dayjs().format('YYYY-MM-DD hh:mm A')

  // CSV Export for the chosen report type (Pure single-table per report, uniform columns, no metadata noise)
  const handleExportCSV = () => exportGeneratedCsv({ summary, analytics, selectedReport, owner })

  const handlePrint = () => {
    window.print()
  }



  return (
    <div role="dialog" aria-modal="true" aria-label="Report generator"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1100,
        background: 'rgba(15, 23, 42, 0.7)',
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
          background: '#ffffff',
          borderRadius: 16,
          boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
          border: '1px solid #e2e8f0',
          width: '100%',
          maxWidth: 1040,
          maxHeight: '94vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        {/* Top Header */}
        <ReportGeneratorHeader {...{ handleExportCSV, handlePrint, onClose }} />

        {/* Report Type Selector Pills */}
        <div
          style={{
            padding: '12px 24px',
            background: '#ffffff',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            gap: 10,
            overflowX: 'auto'
          }}
        >
          {reportTypes.map((rt) => {
            const isSelected = selectedReport === rt.key
            return (
              <button
                key={rt.key}
                onClick={() => setSelectedReport(rt.key)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 14px',
                  borderRadius: 8,
                  border: isSelected ? '1px solid #0f172a' : '1px solid #e2e8f0',
                  background: isSelected ? '#0f172a' : '#f8fafc',
                  color: isSelected ? '#ffffff' : '#0f172a',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                  flexShrink: 0
                }}
              >
                <span style={{ color: isSelected ? '#ffffff' : '#475569', display: 'flex' }}>
                  {rt.icon}
                </span>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: isSelected ? '#ffffff' : '#0f172a' }}>
                    {rt.title}
                  </div>
                  <div style={{ fontSize: 10, color: isSelected ? '#cbd5e1' : '#64748b' }}>
                    {rt.sinhala}
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        {/* Document Preview Pane */}
        <div style={{ flex: 1, padding: '20px 24px', overflowY: 'auto', background: '#e2e8f0' }}>
          {/* Printable Report Sheet Document */}
          <div
            id="printable-report-content"
            style={{
              background: '#ffffff',
              borderRadius: 12,
              padding: '36px 42px',
              maxWidth: 880,
              margin: '0 auto',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
              color: '#0f172a',
              fontFamily: 'Inter, system-ui, -apple-system, sans-serif'
            }}
          >
            {/* Store & Report Letterhead */}
            <div style={{ borderBottom: '2px solid #0f172a', paddingBottom: 16, marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: '-0.5px', textTransform: 'uppercase', color: '#0f172a' }}>
                  {shopName}
                </div>
                <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>{[shopAddress, shopPhone && `Tel: ${shopPhone}`].filter(Boolean).join(" | ")}</div>
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>POS Management &amp; Fiscal Audit System</div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 14, fontWeight: 900, textTransform: 'uppercase', color: '#16a34a' }}>
                  {reportTypes.find(r => r.key === selectedReport)?.title}
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#1e293b', marginTop: 3 }}>
                  Period: {currentPeriodLabel}
                </div>
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                  Generated on: {generatedTime}
                </div>
              </div>
            </div>

            {/* 1. REPORT CONTENT: P&L STATEMENT */}
            {selectedReport === 'pnl' && (
              <PrintablePnlSection {...{ summary, owner }} />
            )}

            {/* 2. REPORT CONTENT: SALES & INVOICES */}
            {selectedReport === 'sales' && (
              <PrintableSalesSection {...{ summary, analytics }} />
            )}

            {/* 3. REPORT CONTENT: OPERATING EXPENSES */}
            {selectedReport === 'expenses' && (
              <PrintableExpensesSection {...{ owner }} />
            )}

            {/* 4. REPORT CONTENT: INVENTORY & LOW STOCK */}
            {selectedReport === 'inventory' && (
              <PrintableInventorySection {...{ owner }} />
            )}

            {/* 5. REPORT CONTENT: PRODUCTS PROFIT */}
            {selectedReport === 'products' && (
              <PrintableProductsSection {...{ analytics }} />
            )}

            {/* Signatures & Certification Block */}
            <div style={{ borderTop: '1px solid #cbd5e1', paddingTop: 28, marginTop: 32, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24, textAlign: 'center', fontSize: 11 }}>
              <div>
                <div style={{ borderBottom: '1px dashed #94a3b8', height: 24, marginBottom: 6 }} />
                <div style={{ fontWeight: 700, color: '#0f172a' }}>Prepared By (Cashier/Staff)</div>
                <div style={{ color: '#64748b', fontSize: 10 }}>Signature &amp; Date</div>
              </div>

              <div>
                <div style={{ borderBottom: '1px dashed #94a3b8', height: 24, marginBottom: 6 }} />
                <div style={{ fontWeight: 700, color: '#0f172a' }}>Checked By (Store Manager)</div>
                <div style={{ color: '#64748b', fontSize: 10 }}>Signature &amp; Date</div>
              </div>

              <div>
                <div style={{ borderBottom: '1px dashed #94a3b8', height: 24, marginBottom: 6 }} />
                <div style={{ fontWeight: 800, color: '#16a34a' }}>Approved By (Business Owner)</div>
                <div style={{ color: '#64748b', fontSize: 10 }}>Official Seal &amp; Signature</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

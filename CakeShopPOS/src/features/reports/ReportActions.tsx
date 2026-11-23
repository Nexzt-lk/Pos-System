import { Dropdown } from 'antd'
import {
  Download,
  FileText,
  Printer
} from 'lucide-react'
import type React from 'react'
import { RefreshButton } from '../../components/RefreshButton'

interface Props {
  loadAnalytics: () => Promise<void>
  loading: boolean
  setShowReportGen: React.Dispatch<React.SetStateAction<boolean>>
  tableTab: "orders" | "items"
  handleExportCSV: () => void
  handleExportProductsCSV: () => void
  handleExportOrdersCSV: () => void
  handleExportTimelineCSV: () => void
  handleExportSummaryCSV: () => void
}

export function ReportActions({ loadAnalytics, loading, setShowReportGen, tableTab, handleExportCSV, handleExportProductsCSV, handleExportOrdersCSV, handleExportTimelineCSV, handleExportSummaryCSV }: Props) {
  return (<div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
    <RefreshButton onClick={loadAnalytics} isLoading={loading} label="" />

    <button
      onClick={() => setShowReportGen(true)}
      style={{
        height: 38,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        padding: '0 16px',
        borderRadius: 10,
        border: 'none',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
        fontSize: 13,
        fontWeight: 700,
        cursor: 'pointer',
        color: '#ffffff',
        boxShadow: '0 2px 8px rgba(15, 23, 42, 0.25)',
        transition: 'all 0.15s ease',
        whiteSpace: 'nowrap',
        flexShrink: 0
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.opacity = '0.92'
        e.currentTarget.style.transform = 'translateY(-1px)'
        e.currentTarget.style.boxShadow = '0 4px 12px rgba(15, 23, 42, 0.35)'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.opacity = '1'
        e.currentTarget.style.transform = 'none'
        e.currentTarget.style.boxShadow = '0 2px 8px rgba(15, 23, 42, 0.25)'
      }}
      title="Generate Official Business Report (වාර්තා සැකසීම)"
    >
      <FileText size={15} style={{ flexShrink: 0 }} />
      <span style={{ whiteSpace: 'nowrap' }}>Generate Report</span>
    </button>

    <Dropdown
      menu={{
        items: [
          {
            key: 'current',
            label: tableTab === 'items'
              ? 'Product Sales & Profit (Current View)'
              : 'Completed Orders Ledger (Current View)',
            onClick: handleExportCSV
          },
          {
            type: 'divider'
          },
          {
            key: 'products',
            label: 'Product-wise Sales & Profit',
            onClick: handleExportProductsCSV
          },
          {
            key: 'orders',
            label: 'Completed Orders Ledger',
            onClick: handleExportOrdersCSV
          },
          {
            key: 'timeline',
            label: 'Sales Timeline Breakdown',
            onClick: handleExportTimelineCSV
          },
          {
            key: 'summary',
            label: 'Financial Executive Summary',
            onClick: handleExportSummaryCSV
          }
        ]
      }}
      placement="bottomRight"
    >
      <button
        onClick={handleExportCSV}
        style={{
          height: 38,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '0 14px',
          borderRadius: 10,
          border: '1.5px solid var(--border)',
          background: '#ffffff',
          fontSize: 12.5,
          fontWeight: 600,
          cursor: 'pointer',
          color: 'var(--text-secondary)',
          transition: 'all 0.15s ease',
          whiteSpace: 'nowrap',
          flexShrink: 0
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = 'var(--primary)'
          e.currentTarget.style.color = 'var(--primary)'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = 'var(--border)'
          e.currentTarget.style.color = 'var(--text-secondary)'
        }}
        title="Export Clean Tabular CSV (CSV බාගත කරගැනීම)"
      >
        <Download size={14} style={{ color: 'inherit' }} />
        <span>CSV</span>
      </button>
    </Dropdown>

    <button
      onClick={() => window.print()}
      style={{
        height: 38,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '0 14px',
        borderRadius: 10,
        border: '1.5px solid var(--border)',
        background: '#ffffff',
        fontSize: 12.5,
        fontWeight: 600,
        cursor: 'pointer',
        color: 'var(--text-secondary)',
        transition: 'all 0.15s ease',
        whiteSpace: 'nowrap',
        flexShrink: 0
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = '#0f172a'
        e.currentTarget.style.color = '#0f172a'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = 'var(--border)'
        e.currentTarget.style.color = 'var(--text-secondary)'
      }}
    >
      <Printer size={14} style={{ color: 'inherit' }} />
      <span>Print</span>
    </button>
  </div>)
}

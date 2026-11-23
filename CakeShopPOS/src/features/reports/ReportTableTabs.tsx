import type { AnalyticsState } from './analyticsTypes'
import {
  Package,
  Receipt
} from 'lucide-react'
import type React from 'react'

interface Props {
  setTableTab: React.Dispatch<React.SetStateAction<"orders" | "items">>
  tableTab: "orders" | "items"
  filteredAndSortedItems: { product_id: string; product_name: string; item_code: string; category_name: string; avg_unit_price: number; avg_cost_price: number; total_qty: number; total_discount: number; total_revenue: number; total_cogs: number; gross_profit: number; margin_pct: number; revenue_share_pct: number }[]
  analytics: AnalyticsState
  periodDisplayLabel: string
}

export function ReportTableTabs({ setTableTab, tableTab, filteredAndSortedItems, analytics, periodDisplayLabel }: Props) {
  return (<div style={{
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid #e2e8f0',
    paddingBottom: 14,
    marginBottom: 16
  }}>
    <div style={{
      display: 'inline-flex',
      background: '#f1f5f9',
      padding: 3,
      borderRadius: 8,
      border: '1px solid #e2e8f0',
      gap: 2
    }}>
      <button
        onClick={() => setTableTab('items')}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 14px',
          borderRadius: 6,
          border: tableTab === 'items' ? '1px solid #0f172a' : '1px solid transparent',
          fontSize: 12,
          fontWeight: tableTab === 'items' ? 700 : 600,
          cursor: 'pointer',
          background: tableTab === 'items' ? '#0f172a' : 'transparent',
          color: tableTab === 'items' ? '#ffffff' : '#64748b',
          boxShadow: tableTab === 'items' ? '0 1px 2px rgba(15,23,42,0.15)' : 'none',
          transition: 'all 0.15s ease'
        }}
      >
        <Package size={14} color={tableTab === 'items' ? '#ffffff' : '#64748b'} />
        <span>Item-Wise Performance Breakdown ({filteredAndSortedItems.length})</span>
      </button>
      <button
        onClick={() => setTableTab('orders')}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 14px',
          borderRadius: 6,
          border: tableTab === 'orders' ? '1px solid #bbf7d0' : '1px solid transparent',
          fontSize: 12,
          fontWeight: tableTab === 'orders' ? 700 : 600,
          cursor: 'pointer',
          background: tableTab === 'orders' ? '#f0fdf4' : 'transparent',
          color: tableTab === 'orders' ? '#15803d' : '#64748b',
          boxShadow: tableTab === 'orders' ? '0 1px 2px rgba(22,163,74,0.08)' : 'none',
          transition: 'all 0.15s ease'
        }}
      >
        <Receipt size={14} color={tableTab === 'orders' ? '#16a34a' : '#64748b'} />
        <span>Completed Orders Log ({analytics?.recentOrders?.length || 0})</span>
      </button>
    </div>

    <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>
      {periodDisplayLabel}
    </span>
  </div>)
}

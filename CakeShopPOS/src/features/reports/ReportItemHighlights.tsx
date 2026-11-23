import { formatCurrency } from '../../lib/formatters'

interface Props {
  itemSummary: { totalQty: number; uniqueCount: number; topRevenueItem: { product_id: string; product_name: string; item_code: string; category_name: string; avg_unit_price: number; avg_cost_price: number; total_qty: number; total_discount: number; total_revenue: number; total_cogs: number; gross_profit: number; margin_pct: number; revenue_share_pct: number }; topProfitItem: { product_id: string; product_name: string; item_code: string; category_name: string; avg_unit_price: number; avg_cost_price: number; total_qty: number; total_discount: number; total_revenue: number; total_cogs: number; gross_profit: number; margin_pct: number; revenue_share_pct: number }; topMarginItem: { product_id: string; product_name: string; item_code: string; category_name: string; avg_unit_price: number; avg_cost_price: number; total_qty: number; total_discount: number; total_revenue: number; total_cogs: number; gross_profit: number; margin_pct: number; revenue_share_pct: number } }
}

export function ReportItemHighlights({ itemSummary }: Props) {
  return (<div style={{
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: 12,
    marginBottom: 16
  }}>
    <div style={{
      background: '#f8fafc',
      padding: '12px 16px',
      borderRadius: 10,
      border: '1px solid #e2e8f0'
    }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        Total Units Sold
      </div>
      <div style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', marginTop: 3, fontVariantNumeric: 'tabular-nums' }}>
        {itemSummary.totalQty} units
      </div>
      <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, marginTop: 2 }}>
        across {itemSummary.uniqueCount} unique menu items
      </div>
    </div>

    <div style={{
      background: '#f0fdf4',
      padding: '12px 16px',
      borderRadius: 10,
      border: '1px solid #bbf7d0'
    }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: '#166534', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        Top Revenue Generator
      </div>
      <div style={{ fontSize: 15, fontWeight: 800, color: '#15803d', marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {itemSummary.topRevenueItem?.product_name || 'None'}
      </div>
      <div style={{ fontSize: 11, color: '#16a34a', fontWeight: 600, marginTop: 2 }}>
        {itemSummary.topRevenueItem ? formatCurrency(itemSummary.topRevenueItem.total_revenue) : '-'} ({itemSummary.topRevenueItem?.total_qty || 0} sold)
      </div>
    </div>

    <div style={{
      background: '#ecfdf5',
      padding: '12px 16px',
      borderRadius: 10,
      border: '1px solid #a7f3d0'
    }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: '#065f46', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        Most Profitable Item
      </div>
      <div style={{ fontSize: 15, fontWeight: 800, color: '#059669', marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {itemSummary.topProfitItem?.product_name || 'None'}
      </div>
      <div style={{ fontSize: 11, color: '#047857', fontWeight: 600, marginTop: 2 }}>
        Profit: {itemSummary.topProfitItem ? formatCurrency(itemSummary.topProfitItem.gross_profit) : '-'}
      </div>
    </div>

    <div style={{
      background: '#fffbeb',
      padding: '12px 16px',
      borderRadius: 10,
      border: '1px solid #fde68a'
    }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: '#92400e', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        Highest Margin Product
      </div>
      <div style={{ fontSize: 15, fontWeight: 800, color: '#b45309', marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {itemSummary.topMarginItem?.product_name || 'None'}
      </div>
      <div style={{ fontSize: 11, color: '#d97706', fontWeight: 600, marginTop: 2 }}>
        {itemSummary.topMarginItem?.margin_pct || 0}% Gross Margin
      </div>
    </div>
  </div>)
}

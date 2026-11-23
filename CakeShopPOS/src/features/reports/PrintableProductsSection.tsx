import { formatCurrency } from '../../lib/formatters'
import type { AnalyticsState } from './analyticsTypes'
interface Props {
  analytics: AnalyticsState
}
export function PrintableProductsSection({ analytics }: Props) {
  return (<div>
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, marginBottom: 24 }}>
      <thead>
        <tr style={{ background: '#f1f5f9', borderBottom: '2px solid #cbd5e1' }}>
          <th style={{ padding: '6px 8px', textAlign: 'left', fontWeight: 800 }}>Product Name</th>
          <th style={{ padding: '6px 8px', textAlign: 'left', fontWeight: 800 }}>Category</th>
          <th style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 800 }}>Qty Sold</th>
          <th style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 800 }}>Revenue</th>
          <th style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 800 }}>COGS</th>
          <th style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 800 }}>Gross Profit</th>
          <th style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 800 }}>Margin %</th>
        </tr>
      </thead>
      <tbody>
        {(analytics.itemBreakdown || []).map((p, idx: number) => (
          <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
            <td style={{ padding: '6px 8px', fontWeight: 700 }}>{p.product_name}</td>
            <td style={{ padding: '6px 8px', color: '#64748b' }}>{p.category_name}</td>
            <td style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 700 }}>{p.total_qty}</td>
            <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 700 }}>{formatCurrency(p.total_revenue)}</td>
            <td style={{ padding: '6px 8px', textAlign: 'right', color: '#6366f1' }}>{formatCurrency(p.total_cogs)}</td>
            <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 800, color: '#0891b2' }}>{formatCurrency(p.gross_profit)}</td>
            <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 700 }}>{p.margin_pct}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>)
}

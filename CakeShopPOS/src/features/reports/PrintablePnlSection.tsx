import { formatCurrency } from '../../lib/formatters'
import type { AnalyticsState } from './analyticsTypes'
interface Props {
  summary: AnalyticsState['summary']
  owner: NonNullable<AnalyticsState['ownerMetrics']>
}
export function PrintablePnlSection({ summary, owner }: Props) {
  return (<div>
    {/* Highlights Grid */}
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 24 }}>
      <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Gross Revenue</div>
        <div style={{ fontSize: 18, fontWeight: 800, color: '#16a34a', marginTop: 4 }}>{formatCurrency(summary.total_revenue || 0)}</div>
      </div>
      <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Product Cost (COGS)</div>
        <div style={{ fontSize: 18, fontWeight: 800, color: '#6366f1', marginTop: 4 }}>{formatCurrency(summary.total_cost || 0)}</div>
      </div>
      <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Operating Expenses</div>
        <div style={{ fontSize: 18, fontWeight: 800, color: '#ea580c', marginTop: 4 }}>{formatCurrency(owner.totalExpenses || 0)}</div>
      </div>
      <div style={{ background: '#f0fdf4', padding: 12, borderRadius: 8, border: '1px solid #86efac' }}>
        <div style={{ fontSize: 10, fontWeight: 800, color: '#166534', textTransform: 'uppercase' }}>Net Profit</div>
        <div style={{ fontSize: 18, fontWeight: 900, color: '#16a34a', marginTop: 4 }}>{formatCurrency(owner.netProfit || 0)}</div>
      </div>
    </div>

    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, marginBottom: 24 }}>
      <thead>
        <tr style={{ background: '#f1f5f9', borderBottom: '2px solid #cbd5e1' }}>
          <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: 800 }}>Financial Statement Line</th>
          <th style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 800 }}>Amount (Rs.)</th>
          <th style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 800 }}>% of Gross Revenue</th>
        </tr>
      </thead>
      <tbody>
        <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
          <td style={{ padding: '10px 12px', fontWeight: 700 }}>1. Gross Sales Revenue</td>
          <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 800 }}>{formatCurrency(summary.total_revenue || 0)}</td>
          <td style={{ padding: '10px 12px', textAlign: 'right' }}>100.0%</td>
        </tr>
        <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
          <td style={{ padding: '10px 12px', color: '#64748b', paddingLeft: 24 }}>- Gross Subtotal (Before Discounts)</td>
          <td style={{ padding: '10px 12px', textAlign: 'right', color: '#64748b' }}>{formatCurrency(summary.total_subtotal || summary.total_revenue || 0)}</td>
          <td style={{ padding: '10px 12px', textAlign: 'right', color: '#64748b' }}>-</td>
        </tr>
        <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
          <td style={{ padding: '10px 12px', color: '#d97706', paddingLeft: 24 }}>- Total Discounts Awarded</td>
          <td style={{ padding: '10px 12px', textAlign: 'right', color: '#d97706' }}>-{formatCurrency(summary.total_discount || 0)}</td>
          <td style={{ padding: '10px 12px', textAlign: 'right', color: '#d97706' }}>{summary.total_revenue > 0 ? `${((summary.total_discount / summary.total_revenue) * 100).toFixed(1)}%` : '0%'}</td>
        </tr>
        <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
          <td style={{ padding: '10px 12px', fontWeight: 700, color: '#6366f1' }}>2. Less: Cost of Goods Sold (COGS)</td>
          <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 800, color: '#6366f1' }}>-{formatCurrency(summary.total_cost || 0)}</td>
          <td style={{ padding: '10px 12px', textAlign: 'right', color: '#6366f1' }}>{summary.total_revenue > 0 ? `${((summary.total_cost / summary.total_revenue) * 100).toFixed(1)}%` : '0%'}</td>
        </tr>
        <tr style={{ borderBottom: '2px solid #cbd5e1', background: '#f8fafc' }}>
          <td style={{ padding: '10px 12px', fontWeight: 800 }}>3. GROSS PROFIT (දළ ලාභය)</td>
          <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 900, color: '#0891b2' }}>{formatCurrency(owner.grossProfit || summary.estimated_profit || 0)}</td>
          <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 800, color: '#0891b2' }}>{owner.grossProfitMargin || summary.profit_margin_pct || 0}%</td>
        </tr>
        <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
          <td style={{ padding: '10px 12px', fontWeight: 700, color: '#ea580c' }}>4. Less: Operating Expenses</td>
          <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 800, color: '#ea580c' }}>-{formatCurrency(owner.totalExpenses || 0)}</td>
          <td style={{ padding: '10px 12px', textAlign: 'right', color: '#ea580c' }}>{summary.total_revenue > 0 ? `${((owner.totalExpenses / summary.total_revenue) * 100).toFixed(1)}%` : '0%'}</td>
        </tr>
        <tr style={{ borderBottom: '2px solid #0f172a', background: '#f0fdf4' }}>
          <td style={{ padding: '12px', fontWeight: 900, fontSize: 13, color: '#166534' }}>5. NET BOTTOM LINE PROFIT (ශුද්ධ ලාභය)</td>
          <td style={{ padding: '12px', textAlign: 'right', fontWeight: 900, fontSize: 14, color: '#16a34a' }}>{formatCurrency(owner.netProfit || 0)}</td>
          <td style={{ padding: '12px', textAlign: 'right', fontWeight: 900, fontSize: 13, color: '#16a34a' }}>{owner.netProfitMargin || 0}%</td>
        </tr>
      </tbody>
    </table>
  </div>)
}

import { formatCurrency } from '../../lib/formatters'
import type { AnalyticsState } from './analyticsTypes'
interface Props {
  analytics: AnalyticsState
  owner: NonNullable<AnalyticsState['ownerMetrics']>
}
export function DetailProfitSection({ analytics, owner }: Props) {
  return (<>
    {/* Full P&L Statement Waterfall */}
    <div style={{ background: 'var(--surface, #ffffff)', border: '1px solid var(--border, #e2e8f0)', borderRadius: 12, padding: 20 }}>
      <h4 style={{ fontSize: 15, fontWeight: 800, margin: '0 0 16px', color: 'var(--text-primary, #0f172a)' }}>
        Executive Profit &amp; Loss Breakdown (P&amp;L Waterfall)
      </h4>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* Step 1: Gross Revenue */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderRadius: 8, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 22, height: 22, borderRadius: 99, background: '#16a34a', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800 }}>1</span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 800, color: '#166534' }}>Gross Sales Revenue (මුළු විකුණුම් ආදායම)</div>
              <div style={{ fontSize: 11, color: '#15803d' }}>Total customer billings across all categories</div>
            </div>
          </div>
          <div style={{ fontSize: 18, fontWeight: 900, color: '#16a34a' }}>{formatCurrency(analytics.summary.total_revenue)}</div>
        </div>

        {/* Step 2: Cost of Goods Sold */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderRadius: 8, background: '#eef2ff', border: '1px solid #c7d2fe' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 22, height: 22, borderRadius: 99, background: '#6366f1', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800 }}>2</span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 800, color: '#3730a3' }}>(-) Cost of Goods Sold (COGS - භාණ්ඩ පිරිවැය)</div>
              <div style={{ fontSize: 11, color: '#4338ca' }}>Direct ingredient and recipe wholesale production cost</div>
            </div>
          </div>
          <div style={{ fontSize: 18, fontWeight: 900, color: '#6366f1' }}>-{formatCurrency(analytics.summary.total_cost)}</div>
        </div>

        {/* Step 3: Gross Profit */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderRadius: 8, background: '#ecfeff', border: '1px solid #a5f3fc' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 22, height: 22, borderRadius: 99, background: '#0891b2', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800 }}>3</span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 800, color: '#155e75' }}>(=) Gross Profit (දළ ලාභය)</div>
              <div style={{ fontSize: 11, color: '#0e7490' }}>Gross Margin: {owner.grossProfitMargin || analytics.summary.profit_margin_pct || 0}%</div>
            </div>
          </div>
          <div style={{ fontSize: 18, fontWeight: 900, color: '#0891b2' }}>{formatCurrency(owner.grossProfit || analytics.summary.estimated_profit || 0)}</div>
        </div>

        {/* Step 4: Operating Expenses */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderRadius: 8, background: '#fff7ed', border: '1px solid #fed7aa' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 22, height: 22, borderRadius: 99, background: '#ea580c', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800 }}>4</span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 800, color: '#9a3412' }}>(-) Operating Expenses (මෙහෙයුම් වියදම්)</div>
              <div style={{ fontSize: 11, color: '#c2410c' }}>Rent, utilities, wages, maintenance, transport, etc.</div>
            </div>
          </div>
          <div style={{ fontSize: 18, fontWeight: 900, color: '#ea580c' }}>-{formatCurrency(owner.totalExpenses || 0)}</div>
        </div>

        {/* Step 5: Net Profit Bottom Line */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '16px 18px',
            borderRadius: 10,
            background: (owner.netProfit || 0) >= 0 ? 'rgba(22, 163, 74, 0.1)' : 'rgba(220, 38, 38, 0.1)',
            border: `2px solid ${(owner.netProfit || 0) >= 0 ? '#16a34a' : '#dc2626'}`
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 26, height: 26, borderRadius: 99, background: (owner.netProfit || 0) >= 0 ? '#16a34a' : '#dc2626', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 900 }}>5</span>
            <div>
              <div style={{ fontSize: 15, fontWeight: 900, color: (owner.netProfit || 0) >= 0 ? '#166534' : '#991b1b' }}>
                (=) NET BOTTOM LINE PROFIT (හිමිකරුගේ ශුද්ධ ලාභය)
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: (owner.netProfit || 0) >= 0 ? '#15803d' : '#b91c1c' }}>
                Net Take-Home Margin: {owner.netProfitMargin || 0}% of sales
              </div>
            </div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: (owner.netProfit || 0) >= 0 ? '#16a34a' : '#dc2626' }}>
            {formatCurrency(owner.netProfit || 0)}
          </div>
        </div>
      </div>
    </div>
  </>)
}

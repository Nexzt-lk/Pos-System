import {
  Package
} from 'lucide-react'
import { formatCurrency } from '../../lib/formatters'

interface Props {
  filteredAndSortedItems: { product_id: string; product_name: string; item_code: string; category_name: string; avg_unit_price: number; avg_cost_price: number; total_qty: number; total_discount: number; total_revenue: number; total_cogs: number; gross_profit: number; margin_pct: number; revenue_share_pct: number }[]
}

export function ReportItemTable({ filteredAndSortedItems }: Props) {
  return (<div style={{ overflowX: 'auto' }}>
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
      <thead>
        <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
          <th style={{ textAlign: 'left', padding: '10px 12px', fontWeight: 700, color: '#475569', width: 60, textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: 10 }}>
            Code
          </th>
          <th style={{ textAlign: 'left', padding: '10px 14px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: 10 }}>
            Product / Item Name
          </th>
          <th style={{ textAlign: 'left', padding: '10px 12px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: 10 }}>
            Category
          </th>
          <th style={{ textAlign: 'right', padding: '10px 12px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: 10 }}>
            Price / Cost
          </th>
          <th style={{ textAlign: 'center', padding: '10px 14px', fontWeight: 700, color: '#475569', width: 120, textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: 10 }}>
            Units Sold
          </th>
          <th style={{ textAlign: 'right', padding: '10px 14px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: 10 }}>
            Revenue
          </th>
          <th style={{ textAlign: 'right', padding: '10px 14px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: 10 }}>
            COGS Cost
          </th>
          <th style={{ textAlign: 'right', padding: '10px 14px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: 10 }}>
            Gross Profit
          </th>
          <th style={{ textAlign: 'center', padding: '10px 12px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: 10 }}>
            Margin %
          </th>
          <th style={{ textAlign: 'right', padding: '10px 12px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: 10 }}>
            Share
          </th>
        </tr>
      </thead>
      <tbody>
        {filteredAndSortedItems.length > 0 ? (
          filteredAndSortedItems.map((item, idx) => {
            const maxQty = filteredAndSortedItems[0]?.total_qty || 1
            const qtyBarWidth = Math.min(100, Math.round((item.total_qty / maxQty) * 100))

            return (
              <tr
                key={item.product_id || item.product_name + idx}
                style={{
                  borderBottom: '1px solid #f1f5f9',
                  background: idx % 2 === 0 ? '#ffffff' : '#fafbfc',
                  transition: 'background 0.15s ease'
                }}
              >
                <td style={{ padding: '10px 12px', color: '#64748b', fontWeight: 600 }}>
                  <span style={{
                    fontSize: 10,
                    background: '#f1f5f9',
                    padding: '2px 6px',
                    borderRadius: 4,
                    border: '1px solid #e2e8f0',
                    color: '#475569'
                  }}>
                    {item.item_code || idx + 1}
                  </span>
                </td>

                <td style={{ padding: '10px 14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontWeight: 700, color: '#0f172a', fontSize: 13 }}>
                      {item.product_name}
                    </span>
                    {idx === 0 && (
                      <span style={{
                        background: '#fef3c7',
                        color: '#b45309',
                        border: '1px solid #fde68a',
                        fontSize: 9,
                        fontWeight: 800,
                        padding: '1px 6px',
                        borderRadius: 4,
                        letterSpacing: '0.03em'
                      }}>
                        TOP SELLER
                      </span>
                    )}
                    {item.margin_pct >= 50 && (
                      <span style={{
                        background: '#f0fdf4',
                        color: '#059669',
                        border: '1px solid #bbf7d0',
                        fontSize: 9,
                        fontWeight: 700,
                        padding: '1px 6px',
                        borderRadius: 4
                      }}>
                        HIGH MARGIN
                      </span>
                    )}
                  </div>
                </td>

                <td style={{ padding: '10px 12px', color: '#475569', fontWeight: 600 }}>
                  <span style={{
                    background: '#f1f5f9',
                    border: '1px solid #e2e8f0',
                    padding: '2px 8px',
                    borderRadius: 4,
                    fontSize: 11
                  }}>
                    {item.category_name}
                  </span>
                </td>

                <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                  <div style={{ fontWeight: 700, color: '#0f172a', fontVariantNumeric: 'tabular-nums' }}>
                    {formatCurrency(item.avg_unit_price)}
                  </div>
                  <div style={{ fontSize: 10, color: '#64748b' }}>
                    Cost: {formatCurrency(item.avg_cost_price)}
                  </div>
                </td>

                <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                  <div style={{ fontWeight: 800, color: '#0f172a', fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
                    {item.total_qty}
                  </div>
                  <div style={{ width: '100%', height: 4, background: '#e2e8f0', borderRadius: 99, marginTop: 4, overflow: 'hidden' }}>
                    <div style={{
                      height: '100%',
                      width: `${qtyBarWidth}%`,
                      background: idx === 0 ? '#16a34a' : '#0f172a',
                      borderRadius: 99
                    }} />
                  </div>
                </td>

                <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 800, color: '#0f172a', fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
                  {formatCurrency(item.total_revenue)}
                </td>

                <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 600, color: '#64748b', fontVariantNumeric: 'tabular-nums' }}>
                  {formatCurrency(item.total_cogs)}
                </td>

                <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 700, color: item.gross_profit >= 0 ? '#059669' : '#e11d48', fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
                  {formatCurrency(item.gross_profit)}
                </td>

                <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                  <span style={{
                    display: 'inline-block',
                    padding: '2px 8px',
                    borderRadius: 4,
                    fontSize: 11,
                    fontWeight: 700,
                    background: '#f1f5f9',
                    border: '1px solid #e2e8f0',
                    color: '#0f172a'
                  }}>
                    {item.margin_pct}%
                  </span>
                </td>

                <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 600, color: '#64748b', fontVariantNumeric: 'tabular-nums' }}>
                  {item.revenue_share_pct}%
                </td>
              </tr>
            )
          })
        ) : (
          <tr>
            <td colSpan={10} style={{ padding: 32, textAlign: 'center', color: '#94a3b8' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <Package size={28} color="#cbd5e1" />
                <span style={{ fontSize: 13, fontWeight: 600 }}>No item sales recorded matching your filters</span>
              </div>
            </td>
          </tr>
        )}
      </tbody>

      {/* Totals Summary Footer */}
      {filteredAndSortedItems.length > 0 && (
        <tfoot>
          <tr style={{ background: '#f8fafc', borderTop: '2px solid #e2e8f0', fontWeight: 800 }}>
            <td colSpan={4} style={{ padding: '12px 14px', color: '#0f172a' }}>
              TOTALS ({filteredAndSortedItems.length} Products Displayed)
            </td>
            <td style={{ padding: '12px 14px', textAlign: 'center', color: '#0f172a', fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
              {filteredAndSortedItems.reduce((sum, i) => sum + i.total_qty, 0)} units
            </td>
            <td style={{ padding: '12px 14px', textAlign: 'right', color: '#0f172a', fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
              {formatCurrency(filteredAndSortedItems.reduce((sum, i) => sum + i.total_revenue, 0))}
            </td>
            <td style={{ padding: '12px 14px', textAlign: 'right', color: '#64748b', fontVariantNumeric: 'tabular-nums' }}>
              {formatCurrency(filteredAndSortedItems.reduce((sum, i) => sum + i.total_cogs, 0))}
            </td>
            <td style={{ padding: '12px 14px', textAlign: 'right', color: '#059669', fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
              {formatCurrency(filteredAndSortedItems.reduce((sum, i) => sum + i.gross_profit, 0))}
            </td>
            <td style={{ padding: '12px 14px', textAlign: 'center', color: '#0f172a' }}>
              {(() => {
                const rev = filteredAndSortedItems.reduce((sum, i) => sum + i.total_revenue, 0)
                const prof = filteredAndSortedItems.reduce((sum, i) => sum + i.gross_profit, 0)
                return rev > 0 ? `${((prof / rev) * 100).toFixed(1)}%` : '0%'
              })()}
            </td>
            <td style={{ padding: '12px 14px', textAlign: 'right', color: '#0f172a' }}>
              {(() => {
                const shareSum = filteredAndSortedItems.reduce((sum, i) => sum + i.revenue_share_pct, 0)
                return `${Math.min(100, Math.round(shareSum))}%`
              })()}
            </td>
          </tr>
        </tfoot>
      )}
    </table>
  </div>)
}

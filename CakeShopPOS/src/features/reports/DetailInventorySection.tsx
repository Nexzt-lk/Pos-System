import {
  AlertTriangle,
  Search
} from 'lucide-react'
import React from 'react'
import { formatCurrency, formatDateTime } from '../../lib/formatters'
import type { AnalyticsState } from './analyticsTypes'
interface Props {
  owner: NonNullable<AnalyticsState['ownerMetrics']>
  filteredLowStock: NonNullable<NonNullable<AnalyticsState['ownerMetrics']>['lowStockList']>
  searchTerm: string
  setSearchTerm: React.Dispatch<React.SetStateAction<string>>
  damageLossList: NonNullable<NonNullable<AnalyticsState['ownerMetrics']>['damageLossList']>
}
export function DetailInventorySection({ owner, filteredLowStock, searchTerm, setSearchTerm, damageLossList }: Props) {
  return (<>
    {/* Stat Cards */}
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
      <div style={{ background: 'var(--surface-2, #f8fafc)', padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border, #e2e8f0)' }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted, #94a3b8)', textTransform: 'uppercase' }}>Capital in Stock (At Cost)</div>
        <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--text-primary, #0f172a)', marginTop: 4 }}>
          {formatCurrency(owner.inventoryValuation?.totalCostValue || 0)}
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', marginTop: 2 }}>{owner.inventoryValuation?.totalProducts || 0} active products</div>
      </div>
      <div style={{ background: 'var(--surface-2, #f8fafc)', padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border, #e2e8f0)' }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted, #94a3b8)', textTransform: 'uppercase' }}>Retail Selling Value</div>
        <div style={{ fontSize: 22, fontWeight: 900, color: '#0f172a', marginTop: 4 }}>
          {formatCurrency(owner.inventoryValuation?.totalRetailValue || 0)}
        </div>
        <div style={{ fontSize: 11, color: '#16a34a', fontWeight: 600, marginTop: 2 }}>
          +{formatCurrency(owner.inventoryValuation?.potentialMarginValue || 0)} profit potential
        </div>
      </div>
      <div style={{ background: (owner.inventoryValuation?.lowStockCount || 0) > 0 ? '#fef3c7' : 'var(--surface-2, #f8fafc)', padding: '14px 16px', borderRadius: 10, border: '1px solid #fde68a' }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#d97706', textTransform: 'uppercase' }}>Low Stock Items</div>
        <div style={{ fontSize: 22, fontWeight: 900, color: '#d97706', marginTop: 4 }}>
          {owner.inventoryValuation?.lowStockCount || 0}
        </div>
        <div style={{ fontSize: 11, color: '#b45309', marginTop: 2 }}>Need re-ordering soon</div>
      </div>
      <div style={{ background: (owner.inventoryValuation?.outOfStockCount || 0) > 0 ? '#fee2e2' : 'var(--surface-2, #f8fafc)', padding: '14px 16px', borderRadius: 10, border: '1px solid #fecaca' }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#dc2626', textTransform: 'uppercase' }}>Out of Stock</div>
        <div style={{ fontSize: 22, fontWeight: 900, color: '#dc2626', marginTop: 4 }}>
          {owner.inventoryValuation?.outOfStockCount || 0}
        </div>
        <div style={{ fontSize: 11, color: '#b91c1c', marginTop: 2 }}>Completely depleted items</div>
      </div>
    </div>

    {/* Critical Low Stock Items Table */}
    <div style={{ background: 'var(--surface, #ffffff)', border: '1px solid var(--border, #e2e8f0)', borderRadius: 12, padding: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertTriangle size={18} color="#d97706" />
          <h4 style={{ fontSize: 14, fontWeight: 800, margin: 0, color: 'var(--text-primary, #0f172a)' }}>
            Critical Low Stock &amp; Depleted Items ({filteredLowStock.length})
          </h4>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--surface-2, #f8fafc)', padding: '4px 10px', borderRadius: 6, border: '1px solid var(--border, #e2e8f0)' }}>
          <Search size={13} color="var(--text-muted, #94a3b8)" />
          <input
            type="text"
            placeholder="Search low stock item..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: 12, width: 140 }}
          />
        </div>
      </div>

      <div style={{ overflowX: 'auto', maxHeight: 300 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead>
            <tr style={{ background: 'var(--surface-2, #f8fafc)', borderBottom: '1px solid var(--border, #e2e8f0)', position: 'sticky', top: 0 }}>
              <th style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 700 }}>Item Name</th>
              <th style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 700 }}>Code</th>
              <th style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 700 }}>Category</th>
              <th style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700 }}>Current Stock</th>
              <th style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700 }}>Min Threshold</th>
              <th style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700 }}>Cost Price</th>
              <th style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700 }}>Selling Price</th>
              <th style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700 }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredLowStock.length > 0 ? (
              filteredLowStock.map((item, idx: number) => {
                const isOut = (item.current_stock || 0) <= 0
                return (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--border-light, #f1f5f9)' }}>
                    <td style={{ padding: '8px 10px', fontWeight: 700, color: 'var(--text-primary, #0f172a)' }}>{item.product_name}</td>
                    <td style={{ padding: '8px 10px', color: 'var(--text-secondary, #64748b)' }}>{item.item_code}</td>
                    <td style={{ padding: '8px 10px', color: 'var(--text-secondary, #64748b)' }}>{item.category_name}</td>
                    <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 800, color: isOut ? '#dc2626' : '#d97706' }}>
                      {item.current_stock} {item.unit || 'pcs'}
                    </td>
                    <td style={{ padding: '8px 10px', textAlign: 'center', color: 'var(--text-muted, #94a3b8)' }}>{item.min_quantity}</td>
                    <td style={{ padding: '8px 10px', textAlign: 'right', color: 'var(--text-secondary, #64748b)' }}>{formatCurrency(item.cost_price)}</td>
                    <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: 'var(--text-primary, #0f172a)' }}>{formatCurrency(item.price)}</td>
                    <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                      <span style={{ fontSize: 10, fontWeight: 800, padding: '2px 8px', borderRadius: 99, background: isOut ? '#fee2e2' : '#fef3c7', color: isOut ? '#dc2626' : '#d97706' }}>
                        {isOut ? 'OUT OF STOCK' : 'LOW STOCK'}
                      </span>
                    </td>
                  </tr>
                )
              })
            ) : (
              <tr>
                <td colSpan={8} style={{ padding: 24, textAlign: 'center', color: '#16a34a', fontWeight: 600 }}>
                  All items have sufficient stock levels
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>

    {/* Spoilage / Damage Loss Table */}
    <div style={{ background: 'var(--surface, #ffffff)', border: '1px solid var(--border, #e2e8f0)', borderRadius: 12, padding: 18 }}>
      <h4 style={{ fontSize: 14, fontWeight: 800, margin: '0 0 12px', color: '#dc2626' }}>
        Spoilage, Expiry &amp; Damage Loss Incidents (අපතේ යාම් / හානි වූ තොග)
      </h4>
      {damageLossList.length > 0 ? (
        <div style={{ overflowX: 'auto', maxHeight: 220 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ background: 'var(--surface-2, #f8fafc)', borderBottom: '1px solid var(--border, #e2e8f0)' }}>
                <th style={{ padding: '6px 10px', textAlign: 'left', fontWeight: 700 }}>Date</th>
                <th style={{ padding: '6px 10px', textAlign: 'left', fontWeight: 700 }}>Item</th>
                <th style={{ padding: '6px 10px', textAlign: 'center', fontWeight: 700 }}>Quantity Lost</th>
                <th style={{ padding: '6px 10px', textAlign: 'right', fontWeight: 700 }}>Loss Amount (Rs.)</th>
                <th style={{ padding: '6px 10px', textAlign: 'left', fontWeight: 700 }}>Reason / Note</th>
              </tr>
            </thead>
            <tbody>
              {damageLossList.map((d, idx: number) => (
                <tr key={idx} style={{ borderBottom: '1px solid var(--border-light, #f1f5f9)' }}>
                  <td style={{ padding: '6px 10px', color: 'var(--text-secondary, #64748b)' }}>{formatDateTime(d.created_at)}</td>
                  <td style={{ padding: '6px 10px', fontWeight: 700, color: 'var(--text-primary, #0f172a)' }}>{d.product_name}</td>
                  <td style={{ padding: '6px 10px', textAlign: 'center', color: '#dc2626', fontWeight: 700 }}>{d.quantity}</td>
                  <td style={{ padding: '6px 10px', textAlign: 'right', color: '#dc2626', fontWeight: 800 }}>{formatCurrency(d.total_cost)}</td>
                  <td style={{ padding: '6px 10px', color: 'var(--text-secondary, #64748b)' }}>{d.note || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ padding: 14, textAlign: 'center', color: 'var(--text-muted, #94a3b8)', fontSize: 12 }}>
          No damage or spoilage loss recorded for this period.
        </div>
      )}
    </div>
  </>)
}

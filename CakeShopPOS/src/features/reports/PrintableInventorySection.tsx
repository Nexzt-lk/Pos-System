import { formatCurrency } from '../../lib/formatters'
import type { AnalyticsState } from './analyticsTypes'
interface Props {
  owner: NonNullable<AnalyticsState['ownerMetrics']>
}
export function PrintableInventorySection({ owner }: Props) {
  return (<div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
      <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Cost Value (Locked)</div>
        <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{formatCurrency(owner.inventoryValuation?.totalCostValue || 0)}</div>
      </div>
      <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Retail Selling Value</div>
        <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{formatCurrency(owner.inventoryValuation?.totalRetailValue || 0)}</div>
      </div>
      <div style={{ background: '#fef3c7', padding: 12, borderRadius: 8, border: '1px solid #fde68a' }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: '#b45309', textTransform: 'uppercase' }}>Low Stock Items</div>
        <div style={{ fontSize: 18, fontWeight: 800, color: '#d97706', marginTop: 4 }}>{owner.inventoryValuation?.lowStockCount || 0}</div>
      </div>
      <div style={{ background: '#fee2e2', padding: 12, borderRadius: 8, border: '1px solid #fecaca' }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: '#b91c1c', textTransform: 'uppercase' }}>Out of Stock</div>
        <div style={{ fontSize: 18, fontWeight: 800, color: '#dc2626', marginTop: 4 }}>{owner.inventoryValuation?.outOfStockCount || 0}</div>
      </div>
    </div>

    <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8, color: '#0f172a' }}>
      Critical Low Stock &amp; Depleted Inventory Reorder Schedule
    </div>
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, marginBottom: 24 }}>
      <thead>
        <tr style={{ background: '#f1f5f9', borderBottom: '2px solid #cbd5e1' }}>
          <th style={{ padding: '6px 8px', textAlign: 'left', fontWeight: 800 }}>Product Name</th>
          <th style={{ padding: '6px 8px', textAlign: 'left', fontWeight: 800 }}>Code</th>
          <th style={{ padding: '6px 8px', textAlign: 'left', fontWeight: 800 }}>Category</th>
          <th style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 800 }}>Current Stock</th>
          <th style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 800 }}>Min Stock</th>
          <th style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 800 }}>Cost Price</th>
          <th style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 800 }}>Retail Price</th>
        </tr>
      </thead>
      <tbody>
        {(owner.lowStockList || []).map((i, idx: number) => (
          <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
            <td style={{ padding: '6px 8px', fontWeight: 700 }}>{i.product_name}</td>
            <td style={{ padding: '6px 8px', color: '#64748b' }}>{i.item_code}</td>
            <td style={{ padding: '6px 8px' }}>{i.category_name}</td>
            <td style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 800, color: (i.current_stock || 0) <= 0 ? '#dc2626' : '#d97706' }}>
              {i.current_stock} {i.unit || 'pcs'}
            </td>
            <td style={{ padding: '6px 8px', textAlign: 'center', color: '#64748b' }}>{i.min_quantity}</td>
            <td style={{ padding: '6px 8px', textAlign: 'right' }}>{formatCurrency(i.cost_price)}</td>
            <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 700 }}>{formatCurrency(i.price)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>)
}

import {
  Package
} from 'lucide-react'
import { formatCurrency, formatStockQty } from '../../lib/formatters'

interface Props {
  targetName: string
  targetQty: number
  targetUnit: string
  targetCostPrice: number
  computedAutoCost: number
}

export function StockPurchaseSummary({ targetName, targetQty, targetUnit, targetCostPrice, computedAutoCost }: Props) {
  return (<div
    style={{
      background: '#ffffff',
      border: '1.5px solid #e2e8f0',
      borderRadius: 14,
      padding: '16px 20px',
      boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 16
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: 12,
          background: '#f8fafc',
          border: '1.5px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#0f172a',
          flexShrink: 0
        }}
      >
        <Package size={24} />
      </div>
      <div>
        <div style={{ fontSize: 16, fontWeight: 900, color: '#0f172a' }}>
          {targetName}
        </div>
        <div style={{ fontSize: 12.5, color: '#64748b', display: 'flex', alignItems: 'center', gap: 10, marginTop: 3 }}>
          <span style={{ background: '#f0fdf4', color: '#15803d', border: '1px solid #bbf7d0', padding: '1px 8px', borderRadius: 6, fontWeight: 800 }}>
            Receiving: +{formatStockQty(targetQty, targetUnit)}
          </span>
          <span>·</span>
          <span>
            Unit Cost: <strong style={{ color: '#0f172a' }}>Rs. {targetCostPrice.toLocaleString()} / {targetUnit}</strong>
          </span>
        </div>
      </div>
    </div>

    <div style={{ textAlign: 'right', background: '#f8fafc', padding: '8px 16px', borderRadius: 10, border: '1px solid #e2e8f0' }}>
      <div style={{ fontSize: 10.5, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        Auto-Calculated Value
      </div>
      <div style={{ fontSize: 20, fontWeight: 900, color: '#15803d', marginTop: 1, fontVariantNumeric: 'tabular-nums' }}>
        {formatCurrency(computedAutoCost)}
      </div>
    </div>
  </div>)
}

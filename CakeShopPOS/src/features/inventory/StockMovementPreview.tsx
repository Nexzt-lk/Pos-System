import { formatStockQty } from '../../lib/formatters'
import type { Product } from '../../types/product'

interface Props {
  currentStock: number
  selectedProd: Product
  mType: string
  isWeight: boolean
  kgPart: number
  gPart: number
  currentQty: number
  projectedStock: number
}

export function StockMovementPreview({ currentStock, selectedProd, mType, isWeight, kgPart, gPart, currentQty, projectedStock }: Props) {
  return (<div style={{
    marginTop: 'auto',
    paddingTop: 16
  }}>
    <div style={{
      padding: '14px 18px',
      borderRadius: 12,
      background: '#ffffff',
      border: '1.5px solid #e2e8f0',
      boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12
    }}>
      <div>
        <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          Current Balance
        </div>
        <div style={{ fontSize: 15, fontWeight: 800, color: '#334155', marginTop: 2 }}>
          {formatStockQty(currentStock, selectedProd.unit)}
        </div>
      </div>

      <div style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        padding: '6px 14px',
        borderRadius: 99,
        background: mType === 'DAMAGE' ? '#fef2f2' : '#f0fdf4',
        border: `1.5px solid ${mType === 'DAMAGE' ? '#fecaca' : '#bbf7d0'}`,
        color: mType === 'DAMAGE' ? '#dc2626' : '#16a34a',
        fontWeight: 800,
        fontSize: 13,
        whiteSpace: 'nowrap'
      }}>
        <span>{mType === 'DAMAGE' ? '−' : mType === 'ADJUST' ? '~' : '+'}</span>
        <span>{isWeight ? `${kgPart} kg ${gPart} g` : `${currentQty} ${selectedProd.unit || 'pcs'}`}</span>
      </div>

      <div style={{ textAlign: 'right' }}>
        <div style={{ fontSize: 10.5, color: '#15803d', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          Projected Balance
        </div>
        <div style={{ fontSize: 17, fontWeight: 900, color: '#15803d', marginTop: 2 }}>
          {formatStockQty(projectedStock, selectedProd.unit)}
        </div>
      </div>
    </div>
  </div>)
}

import { Form } from 'antd'
import {
  Layers,
  Scale
} from 'lucide-react'
import type { InventoryFormValues } from './inventoryForm'
import { StockWeightMovementFields } from './StockWeightMovementFields'
import { StockMovementControls } from './StockMovementControls'
import { StockAmountMovementFields } from './StockAmountMovementFields'
import { StockMovementPreview } from './StockMovementPreview'
import { StockPricingFields } from './StockPricingFields'
import { StockProductSelection } from './StockProductSelection'

interface Props {
  tracked: import("../../types/product").Product[]
  handleProductSelectInMovementModal: (productId: string) => void
  movementEntryMode: "weight" | "amount"
  setMovementEntryMode: import("react").Dispatch<import("react").SetStateAction<"weight" | "amount">>
  form: import("antd").FormInstance<InventoryFormValues>
  priceBasis: "selling" | "cost"
  handleMoneyAmountChange: (val: number | null, overrideBasis?: "selling" | "cost") => void
  setPriceBasis: import("react").Dispatch<import("react").SetStateAction<"selling" | "cost">>
  updateStockValueFromWeights: (kg: number, g: number) => void
  updateStockValueFromQty: (qty: number) => void
}
export function ExistingStockEntryForm({ tracked, handleProductSelectInMovementModal, movementEntryMode, setMovementEntryMode, form, priceBasis, handleMoneyAmountChange, setPriceBasis, updateStockValueFromWeights, updateStockValueFromQty }: Props) {
  return (<Form.Item
    noStyle
    shouldUpdate={(prev, cur) =>
      prev.product_id !== cur.product_id ||
      prev.type !== cur.type ||
      prev.quantity !== cur.quantity ||
      prev.weight_kg !== cur.weight_kg ||
      prev.weight_g !== cur.weight_g ||
      prev.stock_value !== cur.stock_value ||
      prev.price !== cur.price ||
      prev.cost_price !== cur.cost_price
    }
  >
    {({ getFieldValue }) => {
      const pId = getFieldValue('product_id')
      const selectedProd = tracked.find((p) => p.id === pId)
      const isWeight = selectedProd?.unit?.toLowerCase() === 'kg' || selectedProd?.unit?.toLowerCase() === 'g'
      const isBaseGram = selectedProd?.unit?.toLowerCase() === 'g'
      const currentQty = Number(getFieldValue('quantity')) || 0
      const kgPart = Number(getFieldValue('weight_kg')) || 0
      const gPart = Number(getFieldValue('weight_g')) || 0
      const mType = getFieldValue('type') || 'IN'
      const sellP = Number(getFieldValue('price')) || selectedProd?.price || 0
      const costP = Number(getFieldValue('cost_price')) || selectedProd?.cost_price || 0
      const profit = sellP - costP
      const margin = sellP > 0 && costP > 0 ? Math.round((profit / sellP) * 100) : null

      // Calculate normalized change in product base unit
      let normalizedChange = currentQty
      if (isWeight) {
        const totalKg = kgPart + gPart / 1000
        normalizedChange = isBaseGram ? (kgPart * 1000 + gPart) : totalKg
      }

      const currentStock = selectedProd?.current_stock ?? 0
      let projectedStock = currentStock
      if (mType === 'IN' || mType === 'RETURN') {
        projectedStock = currentStock + normalizedChange
      } else if (mType === 'DAMAGE') {
        projectedStock = Math.max(0, currentStock - normalizedChange)
      } else if (mType === 'ADJUST') {
        projectedStock = normalizedChange
      }

      return (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: 16,
          alignItems: 'start'
        }}>
          {/* ──── LEFT COLUMN: Target Product & Pricing ──── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* 1. Target Product */}
            <StockProductSelection {...{ selectedProd, handleProductSelectInMovementModal, tracked }} />

            {/* 2. Product Pricing & Reference */}
            <StockPricingFields {...{ margin, sellP, costP, profit }} />
          </div>

          {/* ──── RIGHT COLUMN: Movement Type & Quantity / Value ──── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-section" style={{ margin: 0, height: '100%', display: 'flex', flexDirection: 'column' }}>
              <div className="form-section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    background: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#16a34a'
                  }}>
                    <Layers size={15} />
                  </div>
                  <span className="form-section-title" style={{ color: '#0f172a', fontSize: 12.5 }}>
                    3. Movement & Quantities
                  </span>
                </div>
                {isWeight && (
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#16a34a', background: '#dcfce7', border: '1px solid #bbf7d0', padding: '2px 8px', borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Scale size={13} />
                    <span>Weight Item ({selectedProd?.unit || 'kg'})</span>
                  </span>
                )}
              </div>

              {/* Restock Entry Method Switcher */}
              <StockMovementControls {...{ movementEntryMode, setMovementEntryMode, form, priceBasis, selectedProd, normalizedChange, isWeight }} />

              {movementEntryMode === 'amount' ? (
                /* By Cash Mode */
                <StockAmountMovementFields {...{ handleMoneyAmountChange, isWeight, priceBasis, selectedProd, setPriceBasis, form, kgPart, gPart, currentQty, normalizedChange }} />
              ) : (
                /* By Weight / Quantity Mode */
                <StockWeightMovementFields {...{ isWeight, kgPart, gPart, isBaseGram, form, updateStockValueFromWeights, selectedProd, updateStockValueFromQty, normalizedChange, priceBasis }} />
              )}

              {/* Live Calculation / Stock Preview Banner */}
              {selectedProd && (
                <StockMovementPreview {...{ currentStock, selectedProd, mType, isWeight, kgPart, gPart, currentQty, projectedStock }} />
              )}
            </div>
          </div>
        </div>
      )
    }}
  </Form.Item>)
}

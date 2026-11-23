import { Form } from 'antd'
import { StockPurchaseSummary } from './StockPurchaseSummary'
import { StockSupplierBillingFields } from './StockSupplierBillingFields'

interface Props {
  entryMode: "EXISTING" | "NEW"
  tracked: import("../../types/product").Product[]
  setIsAddSupplierModalOpen: import("react").Dispatch<import("react").SetStateAction<boolean>>
  suppliers: import("../../../shared/suppliers").SupplierDto[]
}
export function StockPurchaseForm({ entryMode, tracked, setIsAddSupplierModalOpen, suppliers }: Props) {
  return (<Form.Item
    noStyle
    shouldUpdate={(prev, cur) =>
      prev.product_id !== cur.product_id ||
      prev.quantity !== cur.quantity ||
      prev.weight_kg !== cur.weight_kg ||
      prev.weight_g !== cur.weight_g ||
      prev.cost_price !== cur.cost_price ||
      prev.price !== cur.price ||
      prev.new_name !== cur.new_name ||
      prev.new_quantity !== cur.new_quantity ||
      prev.new_weight_kg !== cur.new_weight_kg ||
      prev.new_weight_g !== cur.new_weight_g ||
      prev.new_cost_price !== cur.new_cost_price ||
      prev.new_unit !== cur.new_unit ||
      prev.supplier_id !== cur.supplier_id ||
      prev.total_stock_cost !== cur.total_stock_cost
    }
  >
    {({ getFieldValue, setFieldsValue }) => {
      let targetName = ''
      let targetUnit = 'pcs'
      let targetQty = 0
      let targetCostPrice = 0

      if (entryMode === 'EXISTING') {
        const pId = getFieldValue('product_id')
        const selProd = tracked.find((p) => p.id === pId)
        targetName = selProd?.name || 'Selected Item'
        targetUnit = selProd?.unit || 'pcs'
        const isWeight = targetUnit.toLowerCase() === 'kg' || targetUnit.toLowerCase() === 'g'
        const isBaseGram = targetUnit.toLowerCase() === 'g'

        const kg = Number(getFieldValue('weight_kg')) || 0
        const g = Number(getFieldValue('weight_g')) || 0
        const rawQty = Number(getFieldValue('quantity')) || 0
        targetQty = isWeight ? (isBaseGram ? (kg * 1000 + g) : (kg + g / 1000)) : rawQty
        targetCostPrice = Number(getFieldValue('cost_price')) || selProd?.cost_price || 0
      } else {
        targetName = getFieldValue('new_name') || 'New Item'
        targetUnit = getFieldValue('new_unit') || 'pcs'
        const isNewWeight = targetUnit.toLowerCase() === 'kg' || targetUnit.toLowerCase() === 'g'
        const isNewBaseGram = targetUnit.toLowerCase() === 'g'

        const kg = Number(getFieldValue('new_weight_kg')) || 0
        const g = Number(getFieldValue('new_weight_g')) || 0
        const rawQty = Number(getFieldValue('new_quantity')) || 0
        targetQty = isNewWeight ? (isNewBaseGram ? (kg * 1000 + g) : (kg + g / 1000)) : rawQty
        targetCostPrice = Number(getFieldValue('new_cost_price')) || 0
      }

      const computedAutoCost = Math.round(targetQty * targetCostPrice * 100) / 100
      const enteredTotalCost = Number(getFieldValue('total_stock_cost')) || 0
      const isAuto = enteredTotalCost === 0 || Math.abs(enteredTotalCost - computedAutoCost) < 0.01

      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Item Summary Banner */}
          <StockPurchaseSummary {...{ targetName, targetQty, targetUnit, targetCostPrice, computedAutoCost }} />

          {/* 2 Columns: Supplier details & Cost / Expense details */}
          <StockSupplierBillingFields {...{ setIsAddSupplierModalOpen, suppliers, setFieldsValue, isAuto, targetQty, targetUnit, targetCostPrice, enteredTotalCost }} />
        </div>
      )
    }}
  </Form.Item>)
}

import { Form, Input, Segmented } from 'antd'
import {
  Banknote,
  Scale
} from 'lucide-react'
import type { InventoryFormValues } from './inventoryForm'
import { StockNewProductQuantity } from './StockNewProductQuantity'
import { NewProductWeightFields } from './NewProductWeightFields'

interface Props {
  newProductEntryMode: "weight" | "amount"
  setNewProductEntryMode: import("react").Dispatch<import("react").SetStateAction<"weight" | "amount">>
  handleNewProductMoneyAmountChange: (val: number | null) => void
  form: import("antd").FormInstance<InventoryFormValues>
}
export function NewStockQuantityForm({ newProductEntryMode, setNewProductEntryMode, handleNewProductMoneyAmountChange, form }: Props) {
  return (<Form.Item noStyle shouldUpdate={(prev, cur) => prev.new_unit !== cur.new_unit || prev.new_quantity !== cur.new_quantity || prev.new_price !== cur.new_price || prev.new_cost_price !== cur.new_cost_price}>
    {({ getFieldValue }) => {
      const chosenUnit = getFieldValue('new_unit') || 'pcs'
      const isNewWeight = chosenUnit === 'kg' || chosenUnit === 'g'
      const isBaseGram = chosenUnit === 'g'
      const kgPart = Number(getFieldValue('new_weight_kg')) || 0
      const gPart = Number(getFieldValue('new_weight_g')) || 0
      const currentQty = Number(getFieldValue('new_quantity')) || 0
      const normalizedNewStock = isNewWeight ? (isBaseGram ? (kgPart * 1000 + gPart) : (kgPart + gPart / 1000)) : currentQty
      const sellP = Number(getFieldValue('new_price')) || 0
      const costP = Number(getFieldValue('new_cost_price')) || 0
      const unitPrice = sellP > 0 ? sellP : (costP > 0 ? costP : 0)

      return (
        <div>
          {/* Segmented Switcher for New Item */}
          <div style={{ marginBottom: 14 }}>
            <Segmented
              block
              size="middle"
              value={newProductEntryMode}
              onChange={(val) => setNewProductEntryMode(val as 'weight' | 'amount')}
              options={[
                {
                  label: (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontWeight: 700, padding: '3px 0' }}>
                      <Scale size={15} />
                      <span>{isNewWeight ? 'By Weight' : 'By Qty'}</span>
                    </div>
                  ),
                  value: 'weight'
                },
                {
                  label: (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontWeight: 700, color: '#15803d', padding: '3px 0' }}>
                      <Banknote size={15} />
                      <span>By Cash</span>
                    </div>
                  ),
                  value: 'amount'
                }
              ]}
            />
          </div>

          {newProductEntryMode === 'amount' ? (
            <StockNewProductQuantity {...{ handleNewProductMoneyAmountChange, isNewWeight, unitPrice, chosenUnit, kgPart, gPart, normalizedNewStock, currentQty, form }} />
          ) : (
            <NewProductWeightFields {...{ isNewWeight, form, chosenUnit }} />
          )}

          <Form.Item
            name="new_note"
            label={<span style={{ fontWeight: 600, fontSize: 12, color: '#475569', marginTop: 12, display: 'inline-block' }}>Note / Supplier Info</span>}
            rules={[{ max: 250, message: 'Note cannot exceed 250 characters' }]}
            style={{ marginBottom: 0 }}
          >
            <Input placeholder="e.g. Initial supplier batch" size="large" style={{ borderRadius: 8 }} />
          </Form.Item>
        </div>
      )
    }}
  </Form.Item>)
}

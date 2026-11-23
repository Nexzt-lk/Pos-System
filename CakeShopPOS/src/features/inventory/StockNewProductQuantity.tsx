import type { InventoryFormValues } from './inventoryForm'
import type { FormInstance } from 'antd'
import { Form, Input, InputNumber } from 'antd'
import {
  CheckCircle2
} from 'lucide-react'

interface Props {
  handleNewProductMoneyAmountChange: (val: number | null) => void
  isNewWeight: boolean
  unitPrice: number
  chosenUnit: string
  kgPart: number
  gPart: number
  normalizedNewStock: number
  currentQty: number
  form: FormInstance<InventoryFormValues>
}

export function StockNewProductQuantity({ handleNewProductMoneyAmountChange, isNewWeight, unitPrice, chosenUnit, kgPart, gPart, normalizedNewStock, currentQty, form }: Props) {
  return (<div>
    <div style={{ marginBottom: 10 }}>
      <Form.Item
        name="new_stock_value"
        label={<span style={{ fontWeight: 700, fontSize: 12.5, color: '#15803d' }}>Initial Stock Value (Rs.)</span>}
        style={{ marginBottom: 0 }}
      >
        <InputNumber<number>
          min={1}
          step={100}
          placeholder="e.g. 5000"
          size="large"
          prefix={<span style={{ fontWeight: 800, color: '#15803d' }}>Rs.</span>}
          style={{ width: '100%', borderRadius: 8, fontWeight: 800, color: '#15803d' }}
          formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
          parser={(v) => Number((v ?? '').replace(/Rs\.\s?|(,*)/g, ''))}
          onChange={handleNewProductMoneyAmountChange}
        />
      </Form.Item>

      {/* Hidden real values */}
      {isNewWeight && (
        <>
          <Form.Item name="new_weight_kg" hidden><Input /></Form.Item>
          <Form.Item name="new_weight_g" hidden><Input /></Form.Item>
        </>
      )}
      <Form.Item name="new_quantity" hidden><Input /></Form.Item>
    </div>

    {/* Live Calculated Equivalent Badge */}
    <div
      style={{
        background: '#f0fdf4',
        border: '1.5px solid #86efac',
        borderRadius: 10,
        padding: '10px 14px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        marginTop: 6
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <CheckCircle2 size={18} color="#16a34a" />
        <div>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#166534' }}>
            Calculated Stock:
          </div>
          <div style={{ fontSize: 10.5, color: '#65a30d', fontWeight: 600 }}>
            @ Rs. {unitPrice.toLocaleString()}/{chosenUnit}
          </div>
        </div>
      </div>
      <div style={{ textAlign: 'right' }}>
        <span style={{ fontSize: 16, fontWeight: 900, color: '#15803d' }}>
          {isNewWeight
            ? `${kgPart} kg ${gPart} g (${normalizedNewStock} ${chosenUnit})`
            : `${currentQty} ${chosenUnit}`}
        </span>
      </div>
    </div>

    {/* Quick Presets */}
    <div style={{ marginTop: 12 }}>
      <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>
        Quick Amounts
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        {[1000, 2000, 2500, 5000, 7500, 10000, 20000].map((amt) => (
          <span
            key={amt}
            className="form-quick-chip"
            style={{ background: '#f0fdf4', borderColor: '#bbf7d0', color: '#15803d', fontWeight: 700, padding: '3px 8px' }}
            onClick={() => {
              form.setFieldsValue({ new_stock_value: amt })
              handleNewProductMoneyAmountChange(amt)
            }}
          >
            Rs. {amt >= 1000 ? `${amt / 1000}k` : amt}
          </span>
        ))}
      </div>
    </div>
  </div>)
}

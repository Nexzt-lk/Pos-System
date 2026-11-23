import type { InventoryFormValues } from './inventoryForm'
import type { FormInstance } from 'antd'
import { Form, Input, InputNumber, Select } from 'antd'
import {
  CheckCircle2
} from 'lucide-react'
import type React from 'react'
import type { Product } from '../../types/product'

interface Props {
  handleMoneyAmountChange: (val: number | null, overrideBasis?: "selling" | "cost") => void
  isWeight: boolean
  priceBasis: "selling" | "cost"
  selectedProd: Product | undefined
  setPriceBasis: React.Dispatch<React.SetStateAction<"selling" | "cost">>
  form: FormInstance<InventoryFormValues>
  kgPart: number
  gPart: number
  currentQty: number
  normalizedChange: number
}

export function StockAmountMovementFields({ handleMoneyAmountChange, isWeight, priceBasis, selectedProd, setPriceBasis, form, kgPart, gPart, currentQty, normalizedChange }: Props) {
  return (<>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
      <Form.Item
        name="type"
        label={<span style={{ fontWeight: 700, fontSize: 12.5 }}>Action Type</span>}
        initialValue="IN"
        rules={[{ required: true, message: 'Please select an action type' }]}
        style={{ marginBottom: 0 }}
      >
        <Select size="large" style={{ borderRadius: 8 }}>
          <Select.Option value="IN">
            <span style={{ color: 'var(--primary-dark)', fontWeight: 700 }}>+ Stock In</span>
          </Select.Option>
          <Select.Option value="DAMAGE">
            <span style={{ color: 'var(--danger)', fontWeight: 700 }}>- Damage</span>
          </Select.Option>
          <Select.Option value="RETURN">
            <span style={{ color: 'var(--info)', fontWeight: 700 }}>+ Return</span>
          </Select.Option>
          <Select.Option value="ADJUST">
            <span style={{ color: 'var(--warning)', fontWeight: 700 }}>~ Adjust</span>
          </Select.Option>
        </Select>
      </Form.Item>

      <div>
        <Form.Item
          name="stock_value"
          label={<span style={{ fontWeight: 700, fontSize: 12.5, color: '#15803d' }}>Total Cash (Rs.)</span>}
          style={{ marginBottom: 0 }}
        >
          <InputNumber<number>
            min={1}
            step={100}
            placeholder="e.g. 5000"
            size="large"
            prefix={<span style={{ fontWeight: 800, color: '#15803d' }}>Rs.</span>}
            style={{ width: '100%', borderRadius: 8, fontWeight: 800, fontSize: 16, color: '#15803d' }}
            formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
            parser={(v) => Number((v ?? '').replace(/Rs\.\s?|(,*)/g, ''))}
            onChange={(val) => handleMoneyAmountChange(val)}
          />
        </Form.Item>

        {/* Hidden real values to keep form state valid */}
        {isWeight && (
          <>
            <Form.Item name="weight_kg" hidden><Input /></Form.Item>
            <Form.Item name="weight_g" hidden><Input /></Form.Item>
          </>
        )}
        <Form.Item name="quantity" hidden><Input /></Form.Item>
      </div>
    </div>

    {/* Live Calculated Equivalent Badge with Rate Switcher */}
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
        marginTop: 4
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <CheckCircle2 size={18} color="#16a34a" />
        <div>
          <div style={{ fontSize: 12.5, fontWeight: 800, color: '#166534' }}>
            Calculated Stock:
          </div>
          <div style={{ fontSize: 11, color: '#65a30d', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
            <span>Rate: Rs. {((priceBasis === 'cost' && selectedProd?.cost_price ? selectedProd.cost_price : (selectedProd?.price || 0))).toLocaleString()}/{selectedProd?.unit || 'pcs'}</span>
            <button
              type="button"
              onClick={() => {
                const nextBasis = priceBasis === 'selling' ? 'cost' : 'selling'
                setPriceBasis(nextBasis)
                const curVal = form.getFieldValue('stock_value')
                if (curVal) handleMoneyAmountChange(curVal, nextBasis)
              }}
              style={{
                fontSize: 11,
                fontWeight: 700,
                background: '#ffffff',
                border: '1px solid #86efac',
                padding: '2px 8px',
                borderRadius: 6,
                cursor: 'pointer',
                color: '#15803d',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#dcfce7'
                e.currentTarget.style.borderColor = '#4ade80'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#ffffff'
                e.currentTarget.style.borderColor = '#86efac'
              }}
              title="Toggle rate basis between Selling Price and Cost Price"
            >
              <span>{priceBasis === 'selling' ? 'Selling Price' : 'Cost Price'} Rate ⇄</span>
            </button>
          </div>
        </div>
      </div>
      <div style={{ textAlign: 'right' }}>
        <span style={{ fontSize: 18, fontWeight: 900, color: '#15803d' }}>
          {isWeight
            ? `${kgPart} kg ${gPart} g`
            : `${currentQty} ${selectedProd?.unit || 'pcs'}`}
        </span>
        {isWeight && (
          <div style={{ fontSize: 11, color: '#166534', fontWeight: 700 }}>
            ({normalizedChange} {selectedProd?.unit || 'kg'})
          </div>
        )}
      </div>
    </div>

    {/* Quick Cash Presets */}
    <div style={{ marginTop: 12 }}>
      <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>
        Quick Cash Presets
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        {[500, 1000, 1500, 2000, 2500, 5000, 7500, 10000, 15000, 20000].map((amt) => (
          <span
            key={amt}
            className="form-quick-chip"
            style={{ background: '#f0fdf4', borderColor: '#bbf7d0', color: '#15803d', fontWeight: 700, padding: '3px 8px' }}
            onClick={() => {
              form.setFieldsValue({ stock_value: amt })
              handleMoneyAmountChange(amt)
            }}
          >
            Rs. {amt >= 1000 ? `${amt / 1000}k` : amt}
          </span>
        ))}
      </div>
    </div>
  </>)
}

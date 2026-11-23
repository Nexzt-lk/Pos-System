import type { InventoryFormValues } from './inventoryForm'
import type { FormInstance } from 'antd'
import { Form, Input, InputNumber, Select } from 'antd'
import type { Product } from '../../types/product'

interface Props {
  isWeight: boolean
  kgPart: number
  gPart: number
  isBaseGram: boolean
  form: FormInstance<InventoryFormValues>
  updateStockValueFromWeights: (kg: number, g: number) => void
  selectedProd: Product | undefined
  updateStockValueFromQty: (qty: number) => void
  normalizedChange: number
  priceBasis: "selling" | "cost"
}

export function StockWeightMovementFields({ isWeight, kgPart, gPart, isBaseGram, form, updateStockValueFromWeights, selectedProd, updateStockValueFromQty, normalizedChange, priceBasis }: Props) {
  return (<>
    <div style={{ display: 'grid', gridTemplateColumns: isWeight ? '1fr 1.35fr' : '1fr 1fr', gap: 12, marginBottom: 12 }}>
      <Form.Item
        name="type"
        label={
          <div style={{ display: 'flex', alignItems: 'center', minHeight: 20 }}>
            <span style={{ fontWeight: 700, fontSize: 12.5 }}>Action Type</span>
          </div>
        }
        initialValue="IN"
        rules={[{ required: true, message: 'Please select an action type' }]}
        style={{ marginBottom: 0 }}
      >
        <Select size="large" style={{ borderRadius: 8 }}>
          <Select.Option value="IN">
            <span style={{ color: 'var(--primary-dark)', fontWeight: 700 }}>+ Stock In / Received</span>
          </Select.Option>
          <Select.Option value="DAMAGE">
            <span style={{ color: 'var(--danger)', fontWeight: 700 }}>- Damage / Wastage</span>
          </Select.Option>
          <Select.Option value="RETURN">
            <span style={{ color: 'var(--info)', fontWeight: 700 }}>+ Customer Return</span>
          </Select.Option>
          <Select.Option value="ADJUST">
            <span style={{ color: 'var(--warning)', fontWeight: 700 }}>~ Count Adjustment</span>
          </Select.Option>
        </Select>
      </Form.Item>

      {isWeight ? (
        /* Dual Weight Input (Kg & Grams) */
        <div>
          <Form.Item
            label={
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', minHeight: 20 }}>
                <span style={{ fontWeight: 700, fontSize: 12.5 }}>Weight (Kg & g)</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#16a34a' }}>
                  = {kgPart} kg {gPart} g ({isBaseGram ? (kgPart * 1000 + gPart) + 'g' : (kgPart + gPart / 1000).toFixed(3) + 'kg'})
                </span>
              </div>
            }
            style={{ marginBottom: 0 }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <Form.Item name="weight_kg" initialValue={0} noStyle>
                <InputNumber<number>
                  min={0}
                  placeholder="0"
                  addonAfter="kg"
                  size="large"
                  style={{ width: '100%', fontWeight: 700 }}
                  onChange={(val) => {
                    const k = Number(val) || 0
                    const g = Number(form.getFieldValue('weight_g')) || 0
                    const totalKg = k + g / 1000
                    form.setFieldsValue({ quantity: isBaseGram ? (k * 1000 + g) : totalKg })
                    updateStockValueFromWeights(k, g)
                  }}
                />
              </Form.Item>
              <Form.Item name="weight_g" initialValue={500} noStyle>
                <InputNumber<number>
                  min={0}
                  max={999}
                  placeholder="0"
                  addonAfter="g"
                  size="large"
                  style={{ width: '100%', fontWeight: 700 }}
                  onChange={(val) => {
                    const g = Number(val) || 0
                    const k = Number(form.getFieldValue('weight_kg')) || 0
                    const totalKg = k + g / 1000
                    form.setFieldsValue({ quantity: isBaseGram ? (k * 1000 + g) : totalKg })
                    updateStockValueFromWeights(k, g)
                  }}
                />
              </Form.Item>
            </div>
          </Form.Item>
          {/* Hidden quantity field to keep form state / validation valid */}
          <Form.Item name="quantity" hidden initialValue={isBaseGram ? 500 : 0.5}>
            <Input />
          </Form.Item>
        </div>
      ) : (
        <Form.Item
          name="quantity"
          label={
            <div style={{ display: 'flex', alignItems: 'center', minHeight: 20 }}>
              <span style={{ fontWeight: 700, fontSize: 12.5 }}>
                Quantity ({selectedProd?.unit || 'pcs'})
              </span>
            </div>
          }
          rules={[
            { required: true, message: 'Please enter quantity' },
            {
              validator: (_, val) => {
                if (val === undefined || val === null || val === '') {
                  return Promise.reject(new Error('Please enter quantity'))
                }
                if (Number(val) <= 0) {
                  return Promise.reject(new Error('Quantity must be greater than 0'))
                }
                if (Number(val) > 1000000) {
                  return Promise.reject(new Error('Quantity exceeds maximum limit (1,000,000)'))
                }
                return Promise.resolve()
              }
            }
          ]}
          initialValue={1}
          style={{ marginBottom: 0 }}
        >
          <InputNumber<number>
            min={1}
            step={1}
            size="large"
            style={{ width: '100%', borderRadius: 8, fontWeight: 700 }}
            onChange={(val) => updateStockValueFromQty(Number(val) || 0)}
          />
        </Form.Item>
      )}
    </div>

    {/* Live Calculated Value Hint in Weight Mode */}
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 4,
      marginBottom: 8,
      padding: '6px 12px',
      background: '#f8fafc',
      borderRadius: 8,
      border: '1px dashed #cbd5e1',
      fontSize: 12
    }}>
      <span style={{ color: '#64748b', fontWeight: 600 }}>
        Equivalent Money Value:
      </span>
      <span style={{ color: '#15803d', fontWeight: 800 }}>
        Rs. {Math.round(normalizedChange * ((priceBasis === 'cost' && selectedProd?.cost_price ? selectedProd.cost_price : (selectedProd?.price || 0))) * 100 / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        <span style={{ color: '#94a3b8', fontWeight: 500, marginLeft: 6 }}>
          (@ Rs. {((priceBasis === 'cost' && selectedProd?.cost_price ? selectedProd.cost_price : (selectedProd?.price || 0))).toLocaleString()}/{selectedProd?.unit || 'kg'})
        </span>
      </span>
    </div>

    {/* Quick Multiplier / Weight Chips */}
    <div style={{ marginTop: 12 }}>
      <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>
        Quick Presets
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        {isWeight ? (
          [
            { label: '250g', kg: 0, g: 250 },
            { label: '500g', kg: 0, g: 500 },
            { label: '1 kg', kg: 1, g: 0 },
            { label: '1.5 kg', kg: 1, g: 500 },
            { label: '2 kg', kg: 2, g: 0 },
            { label: '5 kg', kg: 5, g: 0 },
            { label: '10 kg', kg: 10, g: 0 },
            { label: '25 kg', kg: 25, g: 0 }
          ].map((p) => (
            <span
              key={p.label}
              className="form-quick-chip"
              onClick={() => {
                form.setFieldsValue({
                  weight_kg: p.kg,
                  weight_g: p.g,
                  quantity: isBaseGram ? (p.kg * 1000 + p.g) : (p.kg + p.g / 1000)
                })
                updateStockValueFromWeights(p.kg, p.g)
              }}
            >
              {p.label}
            </span>
          ))
        ) : (
          [1, 5, 10, 20, 50, 100].map((q) => (
            <span
              key={q}
              className="form-quick-chip"
              onClick={() => {
                form.setFieldsValue({ quantity: q })
                updateStockValueFromQty(q)
              }}
            >
              {q} pcs
            </span>
          ))
        )}
      </div>
    </div>
  </>)
}

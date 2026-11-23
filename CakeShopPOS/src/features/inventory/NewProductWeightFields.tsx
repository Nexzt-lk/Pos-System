import type { InventoryFormValues } from './inventoryForm'
import type { FormInstance } from 'antd'
import { Form, Input, InputNumber } from 'antd'

interface Props {
  isNewWeight: boolean
  form: FormInstance<InventoryFormValues>
  chosenUnit: string
}

export function NewProductWeightFields({ isNewWeight, form, chosenUnit }: Props) {
  return (<div>
    {isNewWeight ? (
      <div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <Form.Item
            name="new_weight_kg"
            label={<span style={{ fontWeight: 700, fontSize: 12.5 }}>Weight (kg)</span>}
            initialValue={1}
            rules={[
              {
                validator: (_, val) => {
                  if (val !== undefined && val !== null && val !== '') {
                    if (Number(val) < 0) return Promise.reject(new Error('kg cannot be negative'))
                    if (Number(val) > 10000) return Promise.reject(new Error('kg too large'))
                  }
                  return Promise.resolve()
                }
              }
            ]}
            style={{ marginBottom: 0 }}
          >
            <InputNumber<number>
              min={0}
              step={1}
              placeholder="0"
              size="large"
              addonAfter="kg"
              style={{ width: '100%', borderRadius: 8, fontWeight: 700 }}
              onChange={(val) => {
                const k = Number(val) || 0
                const g = Number(form.getFieldValue('new_weight_g')) || 0
                const isBaseGram = chosenUnit === 'g'
                form.setFieldsValue({ new_quantity: isBaseGram ? (k * 1000 + g) : (k + g / 1000) })
              }}
            />
          </Form.Item>

          <Form.Item
            name="new_weight_g"
            label={<span style={{ fontWeight: 700, fontSize: 12.5 }}>Weight (g)</span>}
            initialValue={0}
            rules={[
              {
                validator: (_, val) => {
                  if (val !== undefined && val !== null && val !== '') {
                    if (Number(val) < 0) return Promise.reject(new Error('g cannot be negative'))
                    if (Number(val) >= 1000) return Promise.reject(new Error('g must be < 1000'))
                  }
                  return Promise.resolve()
                }
              }
            ]}
            style={{ marginBottom: 0 }}
          >
            <InputNumber<number>
              min={0}
              max={999}
              step={50}
              placeholder="0"
              size="large"
              addonAfter="g"
              style={{ width: '100%', borderRadius: 8, fontWeight: 700 }}
              onChange={(val) => {
                const g = Number(val) || 0
                const k = Number(form.getFieldValue('new_weight_kg')) || 0
                const isBaseGram = chosenUnit === 'g'
                form.setFieldsValue({ new_quantity: isBaseGram ? (k * 1000 + g) : (k + g / 1000) })
              }}
            />
          </Form.Item>
        </div>

        <Form.Item name="new_quantity" hidden initialValue={chosenUnit === 'g' ? 1000 : 1}>
          <Input />
        </Form.Item>

        {/* Quick Chips for New Product Weight */}
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>
            Presets
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {[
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
                style={{ padding: '3px 8px' }}
                onClick={() => {
                  form.setFieldsValue({
                    new_weight_kg: p.kg,
                    new_weight_g: p.g,
                    new_quantity: chosenUnit === 'g' ? (p.kg * 1000 + p.g) : (p.kg + p.g / 1000)
                  })
                }}
              >
                {p.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    ) : (
      <>
        <Form.Item
          name="new_quantity"
          label={<span style={{ fontWeight: 700, fontSize: 12.5 }}>Initial Stock ({chosenUnit})</span>}
          rules={[
            { required: true, message: 'Please enter initial stock quantity' },
            {
              validator: (_, val) => {
                if (val === undefined || val === null || val === '') {
                  return Promise.reject(new Error('Please enter initial stock quantity'))
                }
                if (Number(val) < 0) {
                  return Promise.reject(new Error('Stock quantity cannot be negative'))
                }
                if (Number(val) > 1000000) {
                  return Promise.reject(new Error('Stock quantity exceeds maximum limit (1,000,000)'))
                }
                return Promise.resolve()
              }
            }
          ]}
          initialValue={10}
          style={{ marginBottom: 0 }}
        >
          <InputNumber<number>
            min={0}
            step={1}
            size="large"
            style={{ width: '100%', borderRadius: 8, fontWeight: 700 }}
          />
        </Form.Item>

        {/* Quick Chips for Non-Weight Items */}
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>
            Presets
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {[5, 10, 20, 50, 100].map((q) => (
              <span
                key={q}
                className="form-quick-chip"
                style={{ padding: '3px 8px' }}
                onClick={() => form.setFieldsValue({ new_quantity: q })}
              >
                {q} pcs
              </span>
            ))}
          </div>
        </div>
      </>
    )}
  </div>)
}

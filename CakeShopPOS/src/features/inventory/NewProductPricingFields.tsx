import { Form, InputNumber } from 'antd'
import {
  DollarSign
} from 'lucide-react'

interface Props {

}

export function NewProductPricingFields({ }: Props) {
  return (<div className="form-section" style={{ margin: 0 }}>
    <div className="form-section-header">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{
          width: 28,
          height: 28,
          borderRadius: 8,
          background: '#fffbeb',
          border: '1px solid #fde68a',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#d97706'
        }}>
          <DollarSign size={15} />
        </div>
        <span className="form-section-title" style={{ color: '#0f172a', fontSize: 12.5 }}>
          2. Catalog Pricing
        </span>
      </div>
    </div>

    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
      <Form.Item
        name="new_price"
        label={<span style={{ fontWeight: 700, fontSize: 12 }}>Selling Price (Rs.)</span>}
        rules={[
          { required: true, message: 'Please enter selling price' },
          {
            validator: (_, val) => {
              if (val === undefined || val === null || val === '') {
                return Promise.reject(new Error('Please enter selling price'))
              }
              if (Number(val) <= 0) {
                return Promise.reject(new Error('Must be greater than 0'))
              }
              if (Number(val) > 10000000) {
                return Promise.reject(new Error('Exceeds 10,000,000 limit'))
              }
              return Promise.resolve()
            }
          }
        ]}
        style={{ marginBottom: 0 }}
      >
        <InputNumber<number>
          min={0.01}
          size="large"
          style={{ width: '100%', borderRadius: 8, fontWeight: 700, color: 'var(--primary-dark)' }}
          formatter={(v) => `Rs. ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
          parser={(v) => Number((v ?? '').replace(/Rs\.\s?|(,*)/g, ''))}
        />
      </Form.Item>

      <Form.Item
        name="new_cost_price"
        label={<span style={{ fontWeight: 700, fontSize: 12 }}>Cost Price (Rs.)</span>}
        rules={[
          {
            validator: (_, val) => {
              if (val !== undefined && val !== null && val !== '') {
                if (Number(val) < 0) {
                  return Promise.reject(new Error('Cost price cannot be negative'))
                }
                if (Number(val) > 10000000) {
                  return Promise.reject(new Error('Exceeds limit'))
                }
              }
              return Promise.resolve()
            }
          }
        ]}
        style={{ marginBottom: 0 }}
      >
        <InputNumber<number>
          min={0}
          size="large"
          style={{ width: '100%', borderRadius: 8 }}
          formatter={(v) => `Rs. ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
          parser={(v) => Number((v ?? '').replace(/Rs\.\s?|(,*)/g, ''))}
        />
      </Form.Item>
    </div>
  </div>)
}

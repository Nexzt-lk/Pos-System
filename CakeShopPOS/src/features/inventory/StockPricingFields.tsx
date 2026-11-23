import { Form, Input, InputNumber } from 'antd'
import {
  DollarSign
} from 'lucide-react'
import { formatCurrency } from '../../lib/formatters'

interface Props {
  margin: number | null
  sellP: number
  costP: number
  profit: number
}

export function StockPricingFields({ margin, sellP, costP, profit }: Props) {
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
          2. Pricing & Reference
        </span>
      </div>
    </div>

    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
      <Form.Item
        name="price"
        label={
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center', minHeight: 20 }}>
            <span style={{ fontWeight: 700, fontSize: 12, color: '#334155' }}>Selling Price</span>
            {margin !== null && (
              <span style={{ fontSize: 10.5, fontWeight: 700, color: margin >= 0 ? '#16a34a' : '#dc2626' }}>
                Margin: {margin}%
              </span>
            )}
          </div>
        }
        rules={[
          { required: true, message: 'Please enter selling price' },
          {
            validator: (_, val) => {
              if (val === undefined || val === null || val === '') {
                return Promise.reject(new Error('Please enter selling price'))
              }
              if (Number(val) <= 0) {
                return Promise.reject(new Error('Selling price must be greater than 0'))
              }
              if (Number(val) > 10000000) {
                return Promise.reject(new Error('Selling price exceeds maximum limit (10,000,000)'))
              }
              return Promise.resolve()
            }
          }
        ]}
        style={{ marginBottom: 0 }}
      >
        <InputNumber<number>
          min={0.01}
          step={10}
          placeholder="e.g. 3500"
          size="large"
          style={{ width: '100%', borderRadius: 8, fontWeight: 700, color: 'var(--primary-dark)' }}
          formatter={(v) => `Rs. ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
          parser={(v) => Number((v ?? '').replace(/Rs\.\s?|(,*)/g, ''))}
        />
      </Form.Item>

      <Form.Item
        name="cost_price"
        label={
          <div style={{ display: 'flex', alignItems: 'center', width: '100%', minHeight: 20 }}>
            <span style={{ fontWeight: 700, fontSize: 12, color: '#334155' }}>Cost Price</span>
          </div>
        }
        rules={[
          {
            validator: (_, val) => {
              if (val !== undefined && val !== null && val !== '') {
                if (Number(val) < 0) {
                  return Promise.reject(new Error('Cost price cannot be negative'))
                }
                if (Number(val) > 10000000) {
                  return Promise.reject(new Error('Cost price exceeds maximum limit (10,000,000)'))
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
          step={10}
          placeholder="e.g. 2100"
          size="large"
          style={{ width: '100%', borderRadius: 8, fontWeight: 700 }}
          formatter={(v) => `Rs. ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
          parser={(v) => Number((v ?? '').replace(/Rs\.\s?|(,*)/g, ''))}
        />
      </Form.Item>
    </div>

    {sellP > 0 && costP > 0 && (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#f0fdf4',
          border: '1px solid #bbf7d0',
          borderRadius: 8,
          padding: '8px 12px',
          marginBottom: 10,
          fontSize: 12
        }}
      >
        <span style={{ color: '#166534', fontWeight: 600 }}>
          Estimated Profit: <strong style={{ color: '#15803d', fontWeight: 800 }}>{formatCurrency(profit)}</strong>
        </span>
        <span style={{
          color: (margin !== null && margin >= 0) ? '#15803d' : '#dc2626',
          fontWeight: 800,
          background: '#ffffff',
          border: '1px solid #bbf7d0',
          padding: '2px 8px',
          borderRadius: 6,
          fontSize: 11
        }}>
          Profit Margin: {margin}%
        </span>
      </div>
    )}

    <Form.Item
      name="note"
      label={<span style={{ fontWeight: 600, fontSize: 12, color: '#475569' }}>Batch Reference / Note</span>}
      rules={[
        { max: 250, message: 'Note cannot exceed 250 characters' }
      ]}
      style={{ marginBottom: 6 }}
    >
      <Input placeholder="e.g. Morning bake batch, supplier invoice..." size="large" style={{ borderRadius: 8 }} />
    </Form.Item>

    <div style={{ fontSize: 11, color: '#64748b', fontStyle: 'italic' }}>
      Tip: Updating Selling or Cost Price will also update the catalog.
    </div>
  </div>)
}

import type { Category } from '../../types/product'
import { Form, Input, Select } from 'antd'
import {
  Package,
  RotateCcw
} from 'lucide-react'
import type React from 'react'

interface Props {
  categories: Category[]
  setNewProductWeightMode: React.Dispatch<React.SetStateAction<"kg" | "g">>
  handleClearNewBarcode: () => void
}

export function StockNewProductDetails({ categories, setNewProductWeightMode, handleClearNewBarcode }: Props) {
  return (<div className="form-section" style={{ margin: 0 }}>
    <div className="form-section-header">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{
          width: 28,
          height: 28,
          borderRadius: 8,
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#0f172a'
        }}>
          <Package size={15} />
        </div>
        <span className="form-section-title" style={{ color: '#0f172a', fontSize: 12.5 }}>
          1. Product Information
        </span>
      </div>
    </div>

    <Form.Item
      name="new_name"
      label={<span style={{ fontWeight: 700, fontSize: 12.5 }}>Product Name / Title</span>}
      rules={[
        { required: true, message: 'Please enter product name' },
        { whitespace: true, message: 'Product name cannot be blank spaces' },
        { min: 2, message: 'Product name must be at least 2 characters' },
        { max: 100, message: 'Product name cannot exceed 100 characters' }
      ]}
      style={{ marginBottom: 12 }}
    >
      <Input placeholder="e.g. Blueberry Cheesecake 1kg" size="large" style={{ borderRadius: 8 }} />
    </Form.Item>

    <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 10, marginBottom: 12 }}>
      <Form.Item
        name="new_category_id"
        label={<span style={{ fontWeight: 700, fontSize: 12.5 }}>Category</span>}
        rules={[{ required: true, message: 'Please select a category' }]}
        style={{ marginBottom: 0 }}
      >
        <Select
          placeholder="Select category"
          size="large"
          style={{ borderRadius: 8 }}
        >
          {categories.map((c) => (
            <Select.Option key={c.id} value={c.id}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>{c.name}</span>
              </div>
            </Select.Option>
          ))}
        </Select>
      </Form.Item>

      <Form.Item
        name="new_unit"
        label={<span style={{ fontWeight: 700, fontSize: 12.5 }}>Unit</span>}
        initialValue="pcs"
        rules={[{ required: true, message: 'Please select a unit' }]}
        style={{ marginBottom: 0 }}
      >
        <Select
          size="large"
          style={{ borderRadius: 8 }}
          onChange={(val) => {
            if (val === 'g') setNewProductWeightMode('g')
            else if (val === 'kg') setNewProductWeightMode('kg')
          }}
        >
          <Select.Option value="pcs">pcs (Pieces)</Select.Option>
          <Select.Option value="kg">kg (Kilograms)</Select.Option>
          <Select.Option value="g">g (Grams)</Select.Option>
          <Select.Option value="slice">slice (Portion)</Select.Option>
          <Select.Option value="box">box (Pack)</Select.Option>
        </Select>
      </Form.Item>
    </div>

    {/* Barcode / SKU with Auto Code */}
    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10, alignItems: 'flex-end' }}>
      <Form.Item
        name="new_barcode"
        label={
          <span style={{ fontWeight: 700, fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span>Barcode (optional)</span>
            <span style={{ fontSize: 10, color: 'var(--primary)', background: 'var(--primary-bg)', padding: '1px 6px', borderRadius: 4 }}>
              SKU assigned on save
            </span>
          </span>
        }
        rules={[
          { whitespace: true, message: 'Barcode cannot be blank spaces' },
          { min: 2, message: 'Barcode must be at least 2 characters' },
          { max: 50, message: 'Barcode cannot exceed 50 characters' },
          {
            pattern: /^[a-zA-Z0-9_\-\.\/]+$/,
            message: 'Barcode can only contain letters, numbers, hyphens, underscores, slashes, or dots'
          }
        ]}
        style={{ marginBottom: 0 }}
      >
        <Input
          placeholder="Optional scan barcode"
          size="large"
          style={{ borderRadius: 8, fontFamily: 'monospace', fontWeight: 700 }}
        />
      </Form.Item>

      <button
        type="button"
        onClick={handleClearNewBarcode}
        title="Clear optional barcode; SKU is assigned on save"
        style={{
          height: 40,
          padding: '0 14px',
          borderRadius: 8,
          border: '1.5px solid #86efac',
          background: '#f0fdf4',
          color: '#15803d',
          fontSize: 12,
          fontWeight: 700,
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          boxShadow: '0 1px 2px rgba(22, 163, 74, 0.08)',
          marginBottom: 0,
          transition: 'all 0.15s ease'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = '#16a34a'
          e.currentTarget.style.color = '#ffffff'
          e.currentTarget.style.borderColor = '#16a34a'
          e.currentTarget.style.boxShadow = '0 2px 6px rgba(22, 163, 74, 0.25)'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = '#f0fdf4'
          e.currentTarget.style.color = '#15803d'
          e.currentTarget.style.borderColor = '#86efac'
          e.currentTarget.style.boxShadow = '0 1px 2px rgba(22, 163, 74, 0.08)'
        }}
      >
        <RotateCcw size={13} />
        <span>Clear Barcode</span>
      </button>
    </div>
  </div>)
}

import type { InventoryFormValues } from './inventoryForm'
import type { SupplierDto } from '../../../shared/suppliers'
import { Form, Input, InputNumber, Select, Switch } from 'antd'
import {
  Banknote,
  CheckCircle2,
  PlusCircle,
  Truck
} from 'lucide-react'
import type React from 'react'

interface Props {
  setIsAddSupplierModalOpen: React.Dispatch<React.SetStateAction<boolean>>
  suppliers: SupplierDto[]
  setFieldsValue: (values: Partial<InventoryFormValues>) => void
  isAuto: boolean
  targetQty: number
  targetUnit: string
  targetCostPrice: number
  enteredTotalCost: number
}

export function StockSupplierBillingFields({ setIsAddSupplierModalOpen, suppliers, setFieldsValue, isAuto, targetQty, targetUnit, targetCostPrice, enteredTotalCost }: Props) {
  return (<div
    style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
      gap: 16,
      alignItems: 'start'
    }}
  >
    {/* Left: Supplier & Invoice */}
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="form-section" style={{ margin: 0 }}>
        <div className="form-section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#059669'
            }}>
              <Truck size={15} />
            </div>
            <span className="form-section-title" style={{ color: '#0f172a', fontSize: 12.5 }}>
              1. Supplier & Billing
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsAddSupplierModalOpen(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 11.5,
              fontWeight: 700,
              color: '#059669',
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              padding: '4px 10px',
              borderRadius: 7,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              boxShadow: '0 1px 2px rgba(5, 150, 105, 0.08)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#059669'
              e.currentTarget.style.color = '#ffffff'
              e.currentTarget.style.borderColor = '#059669'
              e.currentTarget.style.boxShadow = '0 2px 6px rgba(5, 150, 105, 0.25)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#ecfdf5'
              e.currentTarget.style.color = '#059669'
              e.currentTarget.style.borderColor = '#a7f3d0'
              e.currentTarget.style.boxShadow = '0 1px 2px rgba(5, 150, 105, 0.08)'
            }}
          >
            <PlusCircle size={13} />
            <span>+ New Supplier</span>
          </button>
        </div>

        <Form.Item
          name="supplier_id"
          label={<span style={{ fontWeight: 700, fontSize: 12.5, color: '#334155' }}>Select Supplier</span>}
          rules={[{ required: true, message: 'Please select a supplier for this stock' }]}
          style={{ marginBottom: 12 }}
        >
          <Select
            placeholder="Choose or search supplier..."
            showSearch
            size="large"
            style={{ width: '100%', borderRadius: 8 }}
            optionFilterProp="label"
            onChange={(val) => {
              const s = suppliers.find((sup) => sup.id === val)
              if (s) setFieldsValue({ supplier_name: s.name })
            }}
            options={suppliers.map((s) => ({
              value: s.id,
              label: `${s.name}${s.phone ? ` (${s.phone})` : ''}${s.contactPerson ? ` · ${s.contactPerson}` : ''}`
            }))}
          />
        </Form.Item>

        <Form.Item name="supplier_name" hidden><Input /></Form.Item>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <Form.Item
            name="invoice_no"
            label={<span style={{ fontWeight: 700, fontSize: 12, color: '#475569' }}>Bill / Invoice No</span>}
            style={{ marginBottom: 0 }}
          >
            <Input placeholder="e.g. INV-2026-901" size="large" style={{ borderRadius: 8 }} />
          </Form.Item>

          <Form.Item
            name="payment_method"
            label={<span style={{ fontWeight: 700, fontSize: 12, color: '#475569' }}>Payment Method</span>}
            initialValue="CASH"
            style={{ marginBottom: 0 }}
          >
            <Select size="large" style={{ borderRadius: 8 }}>
              <Select.Option value="CASH">
                <span style={{ fontWeight: 700, color: '#16a34a' }}>Cash Drawer</span>
              </Select.Option>
              <Select.Option value="BANK">
                <span style={{ fontWeight: 700, color: '#0f172a' }}>Bank Transfer</span>
              </Select.Option>
              <Select.Option value="CREDIT">
                <span style={{ fontWeight: 700, color: '#d97706' }}>Credit / Pay Later</span>
              </Select.Option>
            </Select>
          </Form.Item>
        </div>
      </div>
    </div>

    {/* Right: Total Cost & Owner Visibility */}
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="form-section" style={{ margin: 0 }}>
        <div className="form-section-header">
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
              <Banknote size={15} />
            </div>
            <span className="form-section-title" style={{ color: '#0f172a', fontSize: 12.5 }}>
              2. Stock Total Value & Expense
            </span>
          </div>
        </div>

        <Form.Item
          name="total_stock_cost"
          label={
            <span style={{ fontWeight: 700, fontSize: 12.5, color: '#0f172a' }}>
              Total Stock Amount (Rs.)
            </span>
          }
          rules={[
            { required: true, message: 'Please enter total stock value' },
            {
              validator: (_, val) => {
                if (val !== undefined && val !== null && Number(val) < 0) {
                  return Promise.reject(new Error('Total amount cannot be negative'))
                }
                return Promise.resolve()
              }
            }
          ]}
          style={{ marginBottom: 10 }}
        >
          <InputNumber<number>
            min={0}
            step={100}
            placeholder="e.g. 15000"
            size="large"
            prefix={<span style={{ fontWeight: 800, color: '#15803d' }}>Rs.</span>}
            style={{ width: '100%', borderRadius: 8, fontWeight: 800, fontSize: 16, color: '#15803d' }}
            formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
            parser={(v) => Number((v ?? '').replace(/Rs\.\s?|(,*)/g, ''))}
          />
        </Form.Item>

        {/* Live Status indicator */}
        <div
          style={{
            background: isAuto ? '#f0fdf4' : '#fffbeb',
            border: `1.5px solid ${isAuto ? '#86efac' : '#fde68a'}`,
            borderRadius: 10,
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            marginBottom: 12
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={16} color={isAuto ? '#16a34a' : '#d97706'} />
            <div>
              <div style={{ fontSize: 12, fontWeight: 800, color: isAuto ? '#166534' : '#92400e' }}>
                {isAuto
                  ? 'Auto-Calculated Value'
                  : 'Manual Amount Override'}
              </div>
              <div style={{ fontSize: 11, color: isAuto ? '#15803d' : '#b45309', marginTop: 1 }}>
                {isAuto
                  ? `${targetQty} ${targetUnit} × Rs. ${targetCostPrice.toLocaleString()} / ${targetUnit}`
                  : `Effective Rate: Rs. ${(targetQty > 0 ? (enteredTotalCost / targetQty) : 0).toFixed(2)} / ${targetUnit}`}
              </div>
            </div>
          </div>
          <span style={{ fontSize: 15, fontWeight: 900, color: isAuto ? '#15803d' : '#b45309' }}>
            Rs. {enteredTotalCost.toLocaleString()}
          </span>
        </div>

        {/* Owner Visibility Switch */}
        <div
          style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 10,
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12
          }}
        >
          <div>
            <div style={{ fontWeight: 800, fontSize: 12.5, color: '#0f172a' }}>
              Record as Store Expense for Owner Visibility
            </div>
            <div style={{ fontSize: 11, color: '#64748b', marginTop: 2, lineHeight: 1.35 }}>
              This expense will be logged under Store Expenses as "Stock Purchase".
            </div>
          </div>
          <Form.Item name="record_expense" valuePropName="checked" noStyle initialValue={true}>
            <Switch defaultChecked />
          </Form.Item>
        </div>
      </div>
    </div>
  </div>)
}

import { DatePicker, Form, Input, InputNumber, Select } from 'antd'
import dayjs from 'dayjs'
import { EXPENSE_CATEGORIES } from './useExpensesPage'
export const ExpenseFormFields = () => (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 12 }}>
        <Form.Item
          name="category"
          label={
            <span style={{ fontWeight: 700, fontSize: 13, color: '#334155' }}>
              Expense Category
            </span>
          }
          rules={[{ required: true, message: 'Please select a category' }]}
        >
          <Select size="large" style={{ borderRadius: 8 }}>
            {EXPENSE_CATEGORIES.map((c) => (
              <Select.Option key={c.value} value={c.value}>
                <span style={{ fontWeight: 600 }}>{c.label}</span>
              </Select.Option>
            ))}
          </Select>
        </Form.Item>

        <Form.Item
          name="expenseDate"
          label={
            <span style={{ fontWeight: 700, fontSize: 13, color: '#334155' }}>
              Expense Date
            </span>
          }
          rules={[{ required: true, message: 'Select date' }]}
        >
          <DatePicker
            size="large"
            style={{ width: '100%', borderRadius: 8 }}
            format="YYYY-MM-DD"
            disabledDate={(d) => d.isAfter(dayjs())}
          />
        </Form.Item>
      </div>

      <Form.Item
        name="description"
        label={
          <span style={{ fontWeight: 700, fontSize: 13, color: '#334155' }}>
            Description & Purpose
          </span>
        }
        rules={[{ required: true, message: 'Please enter a description' }]}
      >
        <Input
          placeholder="e.g. 5kg Anchor Butter from wholesaler / Litro Gas 12.5kg"
          size="large"
          style={{ borderRadius: 8 }}
        />
      </Form.Item>



      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 12 }}>
        <Form.Item
          name="amount"
          label={
            <span style={{ fontWeight: 700, fontSize: 13, color: '#334155' }}>
              Amount (LKR)
            </span>
          }
          rules={[{ required: true, message: 'Enter expense amount' }]}
        >
          <InputNumber<number>
            min={1}
            size="large"
            placeholder="e.g. 3500"
            style={{
              width: '100%',
              borderRadius: 8,
              fontWeight: 800,
              fontSize: 16,
              color: '#dc2626'
            }}
            formatter={(v) => `Rs. ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
            parser={(v) => Number((v ?? '').replace(/Rs\.\s?|(,*)/g, ''))}
          />
        </Form.Item>

        <Form.Item
          name="addedBy"
          label={
            <span style={{ fontWeight: 700, fontSize: 13, color: '#334155' }}>
              Recorded By (Staff)
            </span>
          }
        >
          <Input placeholder="Cashier Name" size="large" style={{ borderRadius: 8 }} />
        </Form.Item>
      </div>



    </>
  )

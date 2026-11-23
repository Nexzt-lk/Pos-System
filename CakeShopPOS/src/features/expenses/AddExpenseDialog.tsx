import {
Form,
Modal
} from 'antd'
import dayjs from 'dayjs'
import {
Receipt
} from 'lucide-react'
import { ExpenseFormFields } from './ExpenseFormFields'
import type { useExpensesPage } from './useExpensesPage'
type Props = Pick<ReturnType<typeof useExpensesPage>, 'currentUser' | 'isAddModalOpen' | 'setIsAddModalOpen' | 'addForm' | 'handleAdd'>
export function AddExpenseDialog({ currentUser, isAddModalOpen, setIsAddModalOpen, addForm, handleAdd }: Props) {
  return (<Modal
        open={isAddModalOpen}
        onCancel={() => {
          setIsAddModalOpen(false)
          addForm.resetFields()
        }}
        onOk={() => addForm.submit()}
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 4 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)',
                color: '#15803d',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid #86efac'
              }}
            >
              <Receipt size={18} />
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>
                Record Petty Cash Expense
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 500 }}>
                Store Cash Drawer Outflow · Wasana Cake Katugastota
              </div>
            </div>
          </div>
        }
        okText="Record & Deduct from Register"
        okButtonProps={{
          style: {
            background: 'var(--primary, #16a34a)',
            borderColor: 'var(--primary, #16a34a)',
            fontWeight: 700,
            height: 40,
            borderRadius: 8,
            boxShadow: '0 4px 12px rgba(22, 163, 74, 0.25)'
          }
        }}
        cancelButtonProps={{ style: { height: 40, borderRadius: 8, fontWeight: 600 } }}
        centered
        width={540}
      >
        <Form
          form={addForm}
          layout="vertical"
          onFinish={handleAdd}
          style={{ paddingTop: 12 }}
          initialValues={{
            category: 'Ingredients',
            expenseDate: dayjs(),
            addedBy: currentUser?.name || 'Cashier',
            printVoucher: true
          }}
        >
          <ExpenseFormFields />
        </Form>
      </Modal>)
}

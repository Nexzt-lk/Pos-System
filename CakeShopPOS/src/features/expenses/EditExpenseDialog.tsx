import {
Form,
Modal
} from 'antd'
import {
Pencil
} from 'lucide-react'
import { ExpenseFormFields } from './ExpenseFormFields'
import type { useExpensesPage } from './useExpensesPage'
type Props = Pick<ReturnType<typeof useExpensesPage>, 'editingExpense' | 'setEditingExpense' | 'editForm' | 'handleEdit'>
export function EditExpenseDialog({ editingExpense, setEditingExpense, editForm, handleEdit }: Props) {
  return (<Modal
        open={!!editingExpense}
        onCancel={() => {
          setEditingExpense(null)
          editForm.resetFields()
        }}
        onOk={() => editForm.submit()}
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 4 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                color: '#15803d',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid #bbf7d0'
              }}
            >
              <Pencil size={18} />
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>
                Edit Expense Record
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 500 }}>
                Update details or correct amount
              </div>
            </div>
          </div>
        }
        okText="Save Changes"
        okButtonProps={{
          style: {
            background: '#15803d',
            borderColor: '#15803d',
            fontWeight: 700,
            height: 40,
            borderRadius: 8
          }
        }}
        cancelButtonProps={{ style: { height: 40, borderRadius: 8, fontWeight: 600 } }}
        centered
        width={540}
      >
        <Form form={editForm} layout="vertical" onFinish={handleEdit} style={{ paddingTop: 12 }}>
          <ExpenseFormFields />
        </Form>
      </Modal>)
}

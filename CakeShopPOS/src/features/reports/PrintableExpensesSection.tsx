import { formatCurrency } from '../../lib/formatters'
import type { AnalyticsState } from './analyticsTypes'
interface Props {
  owner: NonNullable<AnalyticsState['ownerMetrics']>
}
export function PrintableExpensesSection({ owner }: Props) {
  return (<div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
      <div style={{ background: '#fff7ed', padding: 12, borderRadius: 8, border: '1px solid #fed7aa' }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: '#9a3412', textTransform: 'uppercase' }}>Total Operating Expenses</div>
        <div style={{ fontSize: 18, fontWeight: 800, color: '#ea580c', marginTop: 4 }}>{formatCurrency(owner.totalExpenses || 0)}</div>
      </div>
      <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Total Expense Vouchers</div>
        <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{(owner.detailedExpenses || []).length}</div>
      </div>
      <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Drawer Cash Payouts</div>
        <div style={{ fontSize: 18, fontWeight: 800, color: '#dc2626', marginTop: 4 }}>{formatCurrency(owner.cashDrawer?.cashExpenses || owner.totalExpenses || 0)}</div>
      </div>
    </div>

    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, marginBottom: 24 }}>
      <thead>
        <tr style={{ background: '#f1f5f9', borderBottom: '2px solid #cbd5e1' }}>
          <th style={{ padding: '6px 8px', textAlign: 'left', fontWeight: 800 }}>Date</th>
          <th style={{ padding: '6px 8px', textAlign: 'left', fontWeight: 800 }}>Category</th>
          <th style={{ padding: '6px 8px', textAlign: 'left', fontWeight: 800 }}>Description</th>
          <th style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 800 }}>Added By</th>
          <th style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 800 }}>Payment Mode</th>
          <th style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 800 }}>Amount (Rs.)</th>
        </tr>
      </thead>
      <tbody>
        {(owner.detailedExpenses || []).map((e, idx: number) => (
          <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
            <td style={{ padding: '6px 8px', color: '#64748b' }}>{e.expense_date}</td>
            <td style={{ padding: '6px 8px', fontWeight: 700 }}>{e.category}</td>
            <td style={{ padding: '6px 8px' }}>{e.description || '-'}</td>
            <td style={{ padding: '6px 8px', textAlign: 'center' }}>{e.added_by || 'Staff'}</td>
            <td style={{ padding: '6px 8px', textAlign: 'center' }}>{e.payment_method || 'CASH'}</td>
            <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 800, color: '#ea580c' }}>{formatCurrency(e.amount)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>)
}

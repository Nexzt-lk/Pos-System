import {
  Search
} from 'lucide-react'
import React from 'react'
import { formatCurrency } from '../../lib/formatters'
import type { AnalyticsState } from './analyticsTypes'
interface Props {
  owner: NonNullable<AnalyticsState['ownerMetrics']>
  detailedExpenses: NonNullable<NonNullable<AnalyticsState['ownerMetrics']>['detailedExpenses']>
  expenseCategories: NonNullable<AnalyticsState['ownerMetrics']>['expenseCategories']
  analytics: AnalyticsState
  filteredExpenses: NonNullable<NonNullable<AnalyticsState['ownerMetrics']>['detailedExpenses']>
  categoryFilter: string
  setCategoryFilter: React.Dispatch<React.SetStateAction<string>>
  searchTerm: string
  setSearchTerm: React.Dispatch<React.SetStateAction<string>>
}
export function DetailExpensesSection({ owner, detailedExpenses, expenseCategories, analytics, filteredExpenses, categoryFilter, setCategoryFilter, searchTerm, setSearchTerm }: Props) {
  return (<>
    {/* Stat Cards */}
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
      <div style={{ background: 'var(--surface-2, #f8fafc)', padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border, #e2e8f0)' }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted, #94a3b8)', textTransform: 'uppercase' }}>Total Expenses</div>
        <div style={{ fontSize: 22, fontWeight: 900, color: '#ea580c', marginTop: 4 }}>{formatCurrency(owner.totalExpenses || 0)}</div>
        <div style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', marginTop: 2 }}>{detailedExpenses.length} expense vouchers</div>
      </div>
      <div style={{ background: 'var(--surface-2, #f8fafc)', padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border, #e2e8f0)' }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted, #94a3b8)', textTransform: 'uppercase' }}>Cash Drawer Outflow</div>
        <div style={{ fontSize: 22, fontWeight: 900, color: '#dc2626', marginTop: 4 }}>{formatCurrency(owner.cashDrawer?.cashExpenses || owner.totalExpenses || 0)}</div>
        <div style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', marginTop: 2 }}>Petty cash paid from counter</div>
      </div>
      <div style={{ background: 'var(--surface-2, #f8fafc)', padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border, #e2e8f0)' }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted, #94a3b8)', textTransform: 'uppercase' }}>Active Categories</div>
        <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--text-primary, #0f172a)', marginTop: 4 }}>{expenseCategories.length}</div>
        <div style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', marginTop: 2 }}>Expense types logged</div>
      </div>
      <div style={{ background: 'var(--surface-2, #f8fafc)', padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border, #e2e8f0)' }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted, #94a3b8)', textTransform: 'uppercase' }}>% of Gross Revenue</div>
        <div style={{ fontSize: 22, fontWeight: 900, color: '#ea580c', marginTop: 4 }}>
          {analytics.summary.total_revenue > 0 ? `${Math.round(((owner.totalExpenses || 0) / analytics.summary.total_revenue) * 100)}%` : '0%'}
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', marginTop: 2 }}>Operational overhead load</div>
      </div>
    </div>

    {/* Categories Bar / Breakdown */}
    {expenseCategories.length > 0 && (
      <div style={{ background: 'var(--surface, #ffffff)', border: '1px solid var(--border, #e2e8f0)', borderRadius: 12, padding: 18 }}>
        <h4 style={{ fontSize: 14, fontWeight: 800, margin: '0 0 12px', color: 'var(--text-primary, #0f172a)' }}>
          Expense Categories Breakdown (වියදම් වර්ගීකරණය)
        </h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
          {expenseCategories.map((c, idx: number) => {
            const share = owner.totalExpenses > 0 ? Math.round((c.total_amount / owner.totalExpenses) * 100) : 0
            return (
              <div key={idx} style={{ padding: '10px 12px', borderRadius: 8, background: 'var(--surface-2, #f8fafc)', border: '1px solid var(--border, #e2e8f0)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary, #0f172a)' }}>{c.category}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#ea580c' }}>{share}%</span>
                </div>
                <div style={{ fontSize: 16, fontWeight: 800, color: '#ea580c' }}>{formatCurrency(c.total_amount)}</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted, #94a3b8)', marginTop: 2 }}>{c.count} records</div>
              </div>
            )
          })}
        </div>
      </div>
    )}

    {/* Detailed Expense Vouchers List */}
    <div style={{ background: 'var(--surface, #ffffff)', border: '1px solid var(--border, #e2e8f0)', borderRadius: 12, padding: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <h4 style={{ fontSize: 14, fontWeight: 800, margin: 0, color: 'var(--text-primary, #0f172a)' }}>
          Itemized Operating Expense Vouchers ({filteredExpenses.length})
        </h4>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {expenseCategories.length > 0 && (
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border, #e2e8f0)', fontSize: 12, background: 'var(--surface-2, #f8fafc)' }}
            >
              <option value="ALL">All Categories</option>
              {expenseCategories.map((c) => (
                <option key={c.category} value={c.category}>{c.category}</option>
              ))}
            </select>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--surface-2, #f8fafc)', padding: '4px 10px', borderRadius: 6, border: '1px solid var(--border, #e2e8f0)' }}>
            <Search size={13} color="var(--text-muted, #94a3b8)" />
            <input
              type="text"
              placeholder="Search description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: 12, width: 140 }}
            />
          </div>
        </div>
      </div>

      <div style={{ overflowX: 'auto', maxHeight: 340 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead>
            <tr style={{ background: 'var(--surface-2, #f8fafc)', borderBottom: '1px solid var(--border, #e2e8f0)', position: 'sticky', top: 0 }}>
              <th style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 700 }}>Date</th>
              <th style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 700 }}>Category</th>
              <th style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 700 }}>Description</th>
              <th style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700 }}>Added By</th>
              <th style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700 }}>Payment</th>
              <th style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700 }}>Amount (Rs.)</th>
            </tr>
          </thead>
          <tbody>
            {filteredExpenses.length > 0 ? (
              filteredExpenses.map((exp, idx: number) => (
                <tr key={idx} style={{ borderBottom: '1px solid var(--border-light, #f1f5f9)' }}>
                  <td style={{ padding: '8px 10px', color: 'var(--text-secondary, #64748b)' }}>{exp.expense_date}</td>
                  <td style={{ padding: '8px 10px' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: '#ffedd5', color: '#ea580c' }}>
                      {exp.category}
                    </span>
                  </td>
                  <td style={{ padding: '8px 10px', fontWeight: 600, color: 'var(--text-primary, #0f172a)' }}>
                    {exp.description || 'No description'}
                    {exp.notes ? <div style={{ fontSize: 10, color: 'var(--text-muted, #94a3b8)' }}>{exp.notes}</div> : null}
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'center', color: 'var(--text-secondary, #64748b)' }}>{exp.added_by || 'Staff'}</td>
                  <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                    <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4, background: 'var(--surface-2, #f8fafc)', border: '1px solid var(--border, #e2e8f0)' }}>
                      {exp.payment_method || 'CASH'}
                    </span>
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 800, color: '#ea580c' }}>
                    {formatCurrency(exp.amount)}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted, #94a3b8)' }}>
                  No expenses recorded for this period
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  </>)
}

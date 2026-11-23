import {
Button,
DatePicker,
Input,
Popconfirm,
Select,
Space,
Tooltip
} from 'antd'
import dayjs from 'dayjs'
import {
Banknote,
CalendarDays,
ChevronLeft,
ChevronRight,
DollarSign,
Download,
Layers,
Pencil,
Plus,
Printer,
Receipt,
Search,
Trash2,
TrendingDown,
User
} from 'lucide-react'
import { RefreshButton } from '../../components/RefreshButton'
import { formatCurrency } from '../../lib/formatters'
import { AddExpenseDialog } from './AddExpenseDialog'
import { EditExpenseDialog } from './EditExpenseDialog'
import type { useExpensesPage } from './useExpensesPage'

export function ExpensesView(props: ReturnType<typeof useExpensesPage>) {
  const { RangePicker, EXPENSE_CATEGORIES, currentShop, currentUser, expenses, isLoading, isAddModalOpen, setIsAddModalOpen, editingExpense, setEditingExpense, isPrintingVoucher, addForm, editForm, dateMode, selectedDate, setSelectedDate, selectedRange, setSelectedRange, selectedCategory, setSelectedCategory, searchQuery, setSearchQuery, selectedBranchId, setSelectedBranchId, loadExpenses, categoryCounts, filtered, totalPeriodAmount, todayDrawerAmount, avgExpense, topCategory, getCategoryDef, handlePrevDay, handleNextDay, handleSetToday, handleSetYesterday, handleSetThisMonth, handleSetAllTime, handlePrintVoucher, handleAdd, handleEdit, openEditModal, handleDelete, handleExportCSV } = props
  return (
    <div
      className="page-container"
      style={{
        padding: '18px 24px',
        gap: 14,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden'
      }}
    >
      {/* ── 1. Page Header ── */}
      <div className="page-header" style={{ alignItems: 'center', flexWrap: 'wrap', gap: 14, flexShrink: 0 }}>
        <div style={{ minWidth: 260, flex: '1 1 auto' }}>
          <div className="page-title" style={{ fontSize: 20 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)',
                color: '#dc2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 6px rgba(220, 38, 38, 0.12)',
                border: '1px solid #fecaca'
              }}
            >
              <Receipt size={20} />
            </div>
            <span>Petty Cash & Store Expenses</span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#b91c1c',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                padding: '2px 8px',
                borderRadius: 99,
                marginLeft: 4
              }}
            >
              {filtered.length} Entries
            </span>
          </div>
          <div className="page-subtitle" style={{ marginTop: 4 }}>
            Track store cash drawer outflows, raw material purchases, and operational costs ·{' '}
            <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
              {currentShop?.name || 'Wasana Cake - Katugastota'}
            </span>
          </div>
        </div>

        {/* Header Right Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0, flexWrap: 'nowrap' }}>
          <button
            onClick={handleExportCSV}
            title="Download CSV spreadsheet"
            style={{
              height: 38,
              padding: '0 14px',
              borderRadius: 10,
              fontSize: 12.5,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              background: '#ffffff',
              border: '1.5px solid var(--border)',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              whiteSpace: 'nowrap',
              flexShrink: 0
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--primary)'
              e.currentTarget.style.color = 'var(--primary)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border)'
              e.currentTarget.style.color = 'var(--text-secondary)'
            }}
          >
            <Download size={15} style={{ flexShrink: 0 }} />
            <span style={{ whiteSpace: 'nowrap' }}>Export CSV</span>
          </button>

          <RefreshButton onClick={loadExpenses} isLoading={isLoading} />

          <button
            onClick={() => {
              addForm.setFieldsValue({
                category: 'Ingredients',
                expenseDate: dayjs(),
                addedBy: currentUser?.name || 'Cashier',
                printVoucher: true
              })
              setIsAddModalOpen(true)
            }}
            style={{
              height: 38,
              padding: '0 18px',
              borderRadius: 10,
              fontSize: 13,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              border: 'none',
              background: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)',
              color: '#ffffff',
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(22, 163, 74, 0.3)',
              transition: 'all 0.15s ease',
              whiteSpace: 'nowrap',
              flexShrink: 0
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.opacity = '0.92'
              e.currentTarget.style.transform = 'translateY(-1px)'
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(22, 163, 74, 0.4)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = '1'
              e.currentTarget.style.transform = 'none'
              e.currentTarget.style.boxShadow = '0 2px 8px rgba(22, 163, 74, 0.3)'
            }}
          >
            <Plus size={16} strokeWidth={2.5} style={{ flexShrink: 0 }} />
            <span style={{ whiteSpace: 'nowrap' }}>Record Expense</span>
          </button>
        </div>
      </div>

      {/* ── 2. KPI Metric Cards ── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 14,
          flexShrink: 0
        }}
      >
        {/* Card 1: Total Period Outflow */}
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 14,
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}
        >
          <div>
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#dc2626',
                textTransform: 'uppercase',
                letterSpacing: '0.04em'
              }}
            >
              Total Period Outflow
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#dc2626', marginTop: 2 }}>
              {formatCurrency(totalPeriodAmount)}
            </div>
            <div style={{ fontSize: 11, color: '#b91c1c', fontWeight: 600, marginTop: 1 }}>
              {filtered.length} entries recorded
            </div>
          </div>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: '#fef2f2',
              border: '1px solid #fecaca',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#dc2626'
            }}
          >
            <TrendingDown size={22} />
          </div>
        </div>

        {/* Card 2: Today's Drawer Outflow */}
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 14,
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}
        >
          <div>
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#ea580c',
                textTransform: 'uppercase',
                letterSpacing: '0.04em'
              }}
            >
              Today's Drawer Outflow
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#ea580c', marginTop: 2 }}>
              {formatCurrency(todayDrawerAmount)}
            </div>
            <div style={{ fontSize: 11, color: '#c2410c', fontWeight: 600, marginTop: 1 }}>
              Deducted from cash drawer today
            </div>
          </div>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: '#fff7ed',
              border: '1px solid #fed7aa',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ea580c'
            }}
          >
            <Banknote size={22} />
          </div>
        </div>

        {/* Card 3: Average Ticket */}
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 14,
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}
        >
          <div>
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#166534',
                textTransform: 'uppercase',
                letterSpacing: '0.04em'
              }}
            >
              Average Ticket
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#15803d', marginTop: 2 }}>
              {formatCurrency(avgExpense)}
            </div>
            <div style={{ fontSize: 11, color: '#16a34a', fontWeight: 600, marginTop: 1 }}>
              Average per expense slip
            </div>
          </div>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#16a34a'
            }}
          >
            <DollarSign size={22} />
          </div>
        </div>

        {/* Card 4: Top Category */}
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 14,
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}
        >
          <div>
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#6b21a8',
                textTransform: 'uppercase',
                letterSpacing: '0.04em'
              }}
            >
              Top Outflow Category
            </div>
            <div
              style={{
                fontSize: 22,
                fontWeight: 900,
                color: '#7e22ce',
                marginTop: 2,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: 180
              }}
              title={topCategory.category}
            >
              {topCategory.category}
            </div>
            <div style={{ fontSize: 11, color: '#9333ea', fontWeight: 600, marginTop: 1 }}>
              {formatCurrency(topCategory.amount)} spent
            </div>
          </div>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: '#faf5ff',
              border: '1px solid #e9d5ff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#9333ea'
            }}
          >
            <Layers size={22} />
          </div>
        </div>
      </div>

      {/* ── 3. Filters & Date Controls Bar ── */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: 14,
          border: '1px solid var(--border)',
          padding: '12px 16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          flexShrink: 0,
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
        }}
      >
        {/* Left: Date selector controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {dateMode === 'day' ? (
            <Space.Compact>
              <Button
                icon={<ChevronLeft size={16} />}
                onClick={handlePrevDay}
                title="Previous Day"
                style={{ borderRadius: '8px 0 0 8px' }}
              />
              <DatePicker
                value={selectedDate}
                onChange={(d) => d && setSelectedDate(d)}
                format="YYYY-MM-DD (dddd)"
                allowClear={false}
                disabledDate={(c) => c && c > dayjs().endOf('day')}
                style={{ width: 190, textAlign: 'center', fontWeight: 600 }}
              />
              <Button
                icon={<ChevronRight size={16} />}
                onClick={handleNextDay}
                disabled={selectedDate.isSame(dayjs(), 'day')}
                title="Next Day"
                style={{ borderRadius: '0 8px 8px 0' }}
              />
            </Space.Compact>
          ) : dateMode === 'range' ? (
            <RangePicker
              value={selectedRange}
              onChange={(dates) => setSelectedRange(dates && dates[0] && dates[1] ? [dates[0], dates[1]] : null)}
              format="YYYY-MM-DD"
              style={{ borderRadius: 8 }}
            />
          ) : null}

          {/* Quick Filter Buttons */}
          <Button
            type={dateMode === 'day' && selectedDate.isSame(dayjs(), 'day') ? 'primary' : 'default'}
            onClick={handleSetToday}
            style={{
              fontWeight: 600,
              borderRadius: 8,
              backgroundColor:
                dateMode === 'day' && selectedDate.isSame(dayjs(), 'day') ? '#16a34a' : undefined,
              borderColor:
                dateMode === 'day' && selectedDate.isSame(dayjs(), 'day') ? '#16a34a' : undefined
            }}
          >
            Today
          </Button>

          <Button
            type={
              dateMode === 'day' && selectedDate.isSame(dayjs().subtract(1, 'day'), 'day')
                ? 'primary'
                : 'default'
            }
            onClick={handleSetYesterday}
            style={{
              fontWeight: 600,
              borderRadius: 8,
              backgroundColor:
                dateMode === 'day' && selectedDate.isSame(dayjs().subtract(1, 'day'), 'day')
                  ? '#16a34a'
                  : undefined,
              borderColor:
                dateMode === 'day' && selectedDate.isSame(dayjs().subtract(1, 'day'), 'day')
                  ? '#16a34a'
                  : undefined
            }}
          >
            Yesterday
          </Button>

          <Button
            type={dateMode === 'range' ? 'primary' : 'default'}
            onClick={handleSetThisMonth}
            style={{
              fontWeight: 600,
              borderRadius: 8,
              backgroundColor: dateMode === 'range' ? '#16a34a' : undefined,
              borderColor: dateMode === 'range' ? '#16a34a' : undefined
            }}
          >
            This Month
          </Button>

          <Button
            type={dateMode === 'all' ? 'primary' : 'default'}
            onClick={handleSetAllTime}
            style={{
              fontWeight: 600,
              borderRadius: 8,
              backgroundColor: dateMode === 'all' ? '#16a34a' : undefined,
              borderColor: dateMode === 'all' ? '#16a34a' : undefined
            }}
          >
            All Time
          </Button>
        </div>

        {/* Right: Search Input & Branch Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Select
            value={selectedBranchId}
            onChange={setSelectedBranchId}
            size="middle"
            style={{ width: 190 }}
            options={[
              { value: 'all', label: 'All Branches' },
              { value: 'b0000000-0000-0000-0000-000000000001', label: 'Katugastota (B1)' },
              { value: 'b0000000-0000-0000-0000-000000000002', label: 'Poojapitiya (B2)' }
            ]}
          />
          <div style={{ width: 240 }}>
            <Input
              prefix={<Search size={15} style={{ color: 'var(--text-muted)', marginRight: 6 }} />}
              placeholder="Search expenses, cashier..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              allowClear
              size="middle"
              style={{ borderRadius: 8 }}
            />
          </div>
        </div>
      </div>

      {/* ── 4. Category Filter Tabs ── */}
      <div className="category-tabs" style={{ paddingBottom: 4, flexShrink: 0 }}>
        <button
          className={`cat-pill ${selectedCategory === 'ALL' ? 'active' : ''}`}
          onClick={() => setSelectedCategory('ALL')}
          type="button"
        >
          <span>All Categories</span>
          <span
            style={{
              background: selectedCategory === 'ALL' ? 'rgba(255,255,255,0.3)' : 'var(--surface-2)',
              padding: '1px 7px',
              borderRadius: 99,
              fontSize: 10.5,
              fontWeight: 700
            }}
          >
            {expenses.length}
          </span>
        </button>

        {EXPENSE_CATEGORIES.map((cat) => {
          const count = categoryCounts[cat.value] || 0
          const isActive = selectedCategory.toLowerCase() === cat.value.toLowerCase()
          return (
            <button
              key={cat.value}
              className={`cat-pill ${isActive ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat.value)}
              type="button"
              style={
                isActive
                  ? { backgroundColor: cat.color, borderColor: cat.color, color: '#fff' }
                  : undefined
              }
            >

              <span>{cat.label}</span>
              {count > 0 && (
                <span
                  style={{
                    background: isActive ? 'rgba(255,255,255,0.3)' : cat.bgColor,
                    color: isActive ? '#fff' : cat.color,
                    padding: '1px 7px',
                    borderRadius: 99,
                    fontSize: 10.5,
                    fontWeight: 700
                  }}
                >
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </div>


      {/* ── 6. Main Expenses Table ── */}
      <div
        className="data-table"
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          borderRadius: 14,
          border: '1px solid var(--border)',
          background: '#ffffff',
          overflow: 'hidden'
        }}
      >
        <div style={{ overflowX: 'auto', flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div className="table-wrap" style={{ flex: 1, overflowY: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                textAlign: 'left',
                fontSize: 13
              }}
            >
              <thead
                style={{
                  position: 'sticky',
                  top: 0,
                  zIndex: 10,
                  boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                }}
              >
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  <th
                    style={{
                      padding: '13px 18px',
                      width: 140,
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#64748b',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em'
                    }}
                  >
                    Voucher #
                  </th>
                  <th
                    style={{
                      padding: '13px 16px',
                      width: 170,
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#64748b',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em'
                    }}
                  >
                    Category
                  </th>
                  <th
                    style={{
                      padding: '13px 16px',
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#64748b',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em'
                    }}
                  >
                    Description & Purpose
                  </th>
                  <th
                    style={{
                      padding: '13px 16px',
                      width: 170,
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#64748b',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em'
                    }}
                  >
                    Date & Time
                  </th>
                  <th
                    style={{
                      padding: '13px 16px',
                      width: 150,
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#64748b',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em'
                    }}
                  >
                    Recorded By
                  </th>
                  <th
                    style={{
                      padding: '13px 16px',
                      textAlign: 'right',
                      width: 160,
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#64748b',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em'
                    }}
                  >
                    Amount
                  </th>
                  <th
                    style={{
                      padding: '13px 18px',
                      textAlign: 'center',
                      width: 130,
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#64748b',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em'
                    }}
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      style={{ padding: 60, textAlign: 'center', color: 'var(--text-muted)' }}
                    >
                      <Receipt
                        size={36}
                        style={{ margin: '0 auto 10px', opacity: 0.3, display: 'block' }}
                      />
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: 15,
                          color: 'var(--text-secondary)'
                        }}
                      >
                        No expense records found
                      </div>
                      <div style={{ fontSize: 12, marginTop: 4, color: 'var(--text-muted)' }}>
                        {searchQuery || selectedCategory !== 'ALL'
                          ? 'Try adjusting your category filter or search keywords'
                          : 'Click "Record Expense" to record a petty cash payment'}
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((exp) => {
                    const def = getCategoryDef(exp.category)
                    const isPrinting = isPrintingVoucher === exp.id

                    return (
                      <tr
                        key={exp.id}
                        style={{
                          borderBottom: '1px solid #f1f5f9',
                          transition: 'background 0.12s ease'
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = '#ffffff')}
                      >
                        {/* Voucher ID */}
                        <td style={{ padding: '12px 18px' }}>
                          <span
                            style={{
                              fontFamily: 'monospace',
                              background: '#f1f5f9',
                              border: '1px solid #e2e8f0',
                              padding: '2px 7px',
                              borderRadius: 6,
                              fontSize: 12,
                              fontWeight: 700,
                              color: '#475569'
                            }}
                          >
                            {exp.localId ? exp.localId.slice(-8) : exp.id.slice(0, 8)}
                          </span>
                        </td>

                        {/* Category Badge */}
                        <td style={{ padding: '12px 16px' }}>
                          <span
                            style={{
                              backgroundColor: def.bgColor,
                              color: def.color,
                              border: `1px solid ${def.borderColor}`,
                              fontWeight: 700,
                              fontSize: 11.5,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '3px 9px',
                              borderRadius: 6
                            }}
                          >
                            <span>{exp.category || 'Other'}</span>
                          </span>
                        </td>

                        {/* Description */}
                        <td
                          style={{
                            padding: '12px 16px',
                            fontWeight: 600,
                            color: 'var(--text-primary)',
                            fontSize: 13
                          }}
                        >
                          {exp.description}
                        </td>

                        {/* Date & Time */}
                        <td
                          style={{
                            padding: '12px 16px',
                            color: 'var(--text-muted)',
                            fontSize: 12,
                            fontWeight: 600
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <CalendarDays size={13} style={{ color: '#94a3b8' }} />
                            <span>{exp.expenseDate}</span>
                            {exp.createdAt && (
                              <span style={{ fontSize: 11, color: '#94a3b8' }}>
                                ({dayjs(exp.createdAt).format('hh:mm A')})
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Recorded By */}
                        <td
                          style={{
                            padding: '12px 16px',
                            color: 'var(--text-secondary)',
                            fontSize: 12,
                            fontWeight: 500
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <User size={13} style={{ color: '#94a3b8' }} />
                            <span>{exp.addedBy || 'Cashier'}</span>
                          </div>
                        </td>

                        {/* Amount */}
                        <td
                          style={{
                            padding: '12px 16px',
                            textAlign: 'right',
                            fontWeight: 900,
                            color: '#dc2626',
                            fontSize: 15
                          }}
                        >
                          {formatCurrency(exp.amount)}
                        </td>

                        {/* Quick Actions */}
                        <td style={{ padding: '12px 18px', textAlign: 'center' }}>
                          <div
                            style={{
                              display: 'flex',
                              gap: 6,
                              justifyContent: 'center',
                              alignItems: 'center'
                            }}
                          >
                            <Tooltip title="Print Petty Cash Voucher">
                              <button
                                type="button"
                                onClick={() => handlePrintVoucher(exp)}
                                disabled={isPrinting}
                                style={{
                                  background: '#f8fafc',
                                  border: '1px solid #cbd5e1',
                                  color: '#334155',
                                  cursor: 'pointer',
                                  padding: '5px 8px',
                                  borderRadius: 6,
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  opacity: isPrinting ? 0.6 : 1,
                                  transition: 'all 0.15s'
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.borderColor = '#16a34a'
                                  e.currentTarget.style.color = '#16a34a'
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.borderColor = '#cbd5e1'
                                  e.currentTarget.style.color = '#334155'
                                }}
                              >
                                <Printer size={13} />
                              </button>
                            </Tooltip>

                            <Tooltip title="Edit Expense">
                              <button
                                type="button"
                                onClick={() => openEditModal(exp)}
                                style={{
                                  background: '#f8fafc',
                                  border: '1px solid #cbd5e1',
                                  color: '#334155',
                                  cursor: 'pointer',
                                  padding: '5px 8px',
                                  borderRadius: 6,
                                  display: 'flex',
                                  alignItems: 'center',
                                  transition: 'all 0.15s'
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.borderColor = '#15803d'
                                  e.currentTarget.style.color = '#15803d'
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.borderColor = '#cbd5e1'
                                  e.currentTarget.style.color = '#334155'
                                }}
                              >
                                <Pencil size={13} />
                              </button>
                            </Tooltip>

                            <Popconfirm
                              title="Delete this expense?"
                              description="This will restore cash drawer calculations."
                              onConfirm={() => handleDelete(exp.id)}
                              okText="Delete"
                              okButtonProps={{ danger: true }}
                              cancelText="Cancel"
                            >
                              <Tooltip title="Delete">
                                <button
                                  type="button"
                                  style={{
                                    background: '#fef2f2',
                                    border: '1px solid #fecaca',
                                    color: '#dc2626',
                                    cursor: 'pointer',
                                    padding: '5px 8px',
                                    borderRadius: 6,
                                    display: 'flex',
                                    alignItems: 'center',
                                    transition: 'all 0.15s'
                                  }}
                                  onMouseEnter={(e) => {
                                    e.currentTarget.style.background = '#dc2626'
                                    e.currentTarget.style.color = '#ffffff'
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.background = '#fef2f2'
                                    e.currentTarget.style.color = '#dc2626'
                                  }}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </Tooltip>
                            </Popconfirm>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Sticky Total Footer */}
          {filtered.length > 0 && (
            <div
              style={{
                background: '#f8fafc',
                borderTop: '2px solid #e2e8f0',
                padding: '12px 18px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexShrink: 0
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)' }}>
                TOTAL OUTFLOW ({filtered.length} entries for current view)
              </div>
              <div style={{ fontSize: 18, fontWeight: 900, color: '#dc2626' }}>
                {formatCurrency(totalPeriodAmount)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── 7. Record Expense Modal ── */}
      <AddExpenseDialog {...{ currentUser, isAddModalOpen, setIsAddModalOpen, addForm, handleAdd }} />

      {/* ── 8. Edit Expense Modal ── */}
      <EditExpenseDialog {...{ editingExpense, setEditingExpense, editForm, handleEdit }} />
    </div>
  )
}

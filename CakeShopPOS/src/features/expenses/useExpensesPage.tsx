import { useExpensesData } from './useExpensesData'
import {
DatePicker,
Form,
message
} from 'antd'
import dayjs,{ Dayjs } from 'dayjs'
import type { LucideIcon } from 'lucide-react'
import {
Building,
Coffee,
Flame,
HardHat,
HelpCircle,
Package,
Truck,
Wrench
} from 'lucide-react'
import { useEffect,useMemo,useState } from 'react'
import { ExpenseDto,expensesApi } from '../../api/expensesApi'
import { csvDate,CsvRow,downloadCsv,money } from '../../lib/csvExport'
import { useAppStore } from '../../store/appStore'

const { RangePicker } = DatePicker

// ─── Categories Definition (English Only) ───────────────────────────────────

export interface ExpenseCategoryDef {
  value: string
  label: string
  icon: LucideIcon
  color: string
  bgColor: string
  borderColor: string
}

export const EXPENSE_CATEGORIES: ExpenseCategoryDef[] = [
  {
    value: 'Stock Purchase',
    label: 'Stock Purchase / Supplier GRN',
    icon: Package,
    color: '#16a34a',
    bgColor: '#f0fdf4',
    borderColor: '#bbf7d0'
  },
  {
    value: 'Ingredients',
    label: 'Ingredients & Raw Materials',
    icon: Coffee,
    color: '#16a34a',
    bgColor: '#f0fdf4',
    borderColor: '#bbf7d0'
  },
  {
    value: 'Utilities',
    label: 'Utilities (Gas, Electricity, Water)',
    icon: Flame,
    color: '#16a34a',
    bgColor: '#f0fdf4',
    borderColor: '#bbf7d0'
  },
  {
    value: 'Packaging',
    label: 'Cake Boxes, Boards & Packaging',
    icon: Package,
    color: '#16a34a',
    bgColor: '#f0fdf4',
    borderColor: '#bbf7d0'
  },
  {
    value: 'Staff Meals',
    label: 'Staff Meals & Daily Tea',
    icon: Coffee,
    color: '#16a34a',
    bgColor: '#f0fdf4',
    borderColor: '#bbf7d0'
  },
  {
    value: 'Transport',
    label: 'Transport & Delivery Fuel',
    icon: Truck,
    color: '#16a34a',
    bgColor: '#f0fdf4',
    borderColor: '#bbf7d0'
  },
  {
    value: 'Maintenance',
    label: 'Maintenance & Store Cleaning',
    icon: Wrench,
    color: '#16a34a',
    bgColor: '#f0fdf4',
    borderColor: '#bbf7d0'
  },
  {
    value: 'Daily Labour',
    label: 'Casual Labour & Wages',
    icon: HardHat,
    color: '#16a34a',
    bgColor: '#f0fdf4',
    borderColor: '#bbf7d0'
  },
  {
    value: 'Shop Rent',
    label: 'Shop Rent & Property Rates',
    icon: Building,
    color: '#16a34a',
    bgColor: '#f0fdf4',
    borderColor: '#bbf7d0'
  },
  {
    value: 'Other',
    label: 'Other Miscellaneous',
    icon: HelpCircle,
    color: '#16a34a',
    bgColor: '#f0fdf4',
    borderColor: '#bbf7d0'
  }
]

export const QUICK_PRESETS = [
  { category: 'Utilities', description: 'Litro Gas Refill 12.5kg', amount: 3690 },
  { category: 'Ingredients', description: 'Fresh Cow Milk 10 Litres', amount: 3200 },
  { category: 'Ingredients', description: 'Anchor Butter 5kg Slab', amount: 12500 },
  { category: 'Ingredients', description: 'White Sugar 50kg Sack', amount: 14000 },
  { category: 'Ingredients', description: 'Fresh Farm Eggs (100 pcs)', amount: 3800 },
  { category: 'Packaging', description: 'Cake Boxes & Golden Boards (100 pcs)', amount: 4500 },
  { category: 'Transport', description: 'Delivery Van Diesel Fuel', amount: 3000 },
  { category: 'Staff Meals', description: 'Morning / Evening Staff Tea & Snacks', amount: 1200 },
  { category: 'Maintenance', description: 'Store Cleaning & Sanitizer Supplies', amount: 850 }
]

type DateFilterMode = 'day' | 'range' | 'all'

// ─── Component ────────────────────────────────────────────────────────────────

interface ExpenseFormValues { printVoucher?: boolean; category: string; description: string; amount: number; expenseDate?: Dayjs; addedBy?: string }

export function useExpensesPage() {
  const currentShop = useAppStore((state) => state.currentShop)
  const currentUser = useAppStore((state) => state.currentUser)

  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState<ExpenseDto | null>(null)
  const [isPrintingVoucher, setIsPrintingVoucher] = useState<string | null>(null)

  // Forms
  const [addForm] = Form.useForm<ExpenseFormValues>()
  const [editForm] = Form.useForm<ExpenseFormValues>()

  // Filter States
  const [dateMode, setDateMode] = useState<DateFilterMode>('day')
  const [selectedDate, setSelectedDate] = useState<Dayjs>(dayjs())
  const [selectedRange, setSelectedRange] = useState<[Dayjs, Dayjs] | null>([
    dayjs().startOf('month'),
    dayjs().endOf('month')
  ])
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [selectedBranchId, setSelectedBranchId] = useState<string>('all')

  // ─── Data Loading ───────────────────────────────────────────────────────────

  const from = dateMode === 'day' ? selectedDate.format('YYYY-MM-DD') : dateMode === 'range' ? selectedRange?.[0].format('YYYY-MM-DD') : undefined
  const to = dateMode === 'day' ? from : dateMode === 'range' ? selectedRange?.[1].format('YYYY-MM-DD') : undefined
  const {expenses,isLoading,error,loadExpenses} = useExpensesData(currentShop?.id,from,to)
  useEffect(() => {if(error)message.error(error)},[error])

  // ─── Category counts ────────────────────────────────────────────────────────

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    expenses.forEach((e) => {
      const cat = e.category || 'Other'
      counts[cat] = (counts[cat] || 0) + 1
    })
    return counts
  }, [expenses])

  // ─── Filtered Data ──────────────────────────────────────────────────────────

  const filtered = useMemo(() => {
    let result = expenses

    if (selectedBranchId !== 'all') {
      result = result.filter((e) => {
        const sid = e.shopId || e.shop_id || 'b0000000-0000-0000-0000-000000000001'
        return sid === selectedBranchId
      })
    }

    if (selectedCategory !== 'ALL') {
      result = result.filter(
        (e) => (e.category || 'Other').toLowerCase() === selectedCategory.toLowerCase()
      )
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      result = result.filter(
        (e) =>
          e.description?.toLowerCase().includes(q) ||
          e.category?.toLowerCase().includes(q) ||
          e.addedBy?.toLowerCase().includes(q) ||
          e.localId?.toLowerCase().includes(q)
      )
    }

    return result
  }, [expenses, selectedCategory, searchQuery, selectedBranchId])

  // ─── Metrics Calculation ────────────────────────────────────────────────────

  const totalPeriodAmount = useMemo(() => {
    return filtered.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0)
  }, [filtered])

  const todayDrawerAmount = useMemo(() => {
    const todayStr = dayjs().format('YYYY-MM-DD')
    return expenses
      .filter((e) => e.expenseDate === todayStr)
      .reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0)
  }, [expenses])

  const avgExpense = useMemo(() => {
    return filtered.length > 0 ? Math.round(totalPeriodAmount / filtered.length) : 0
  }, [filtered, totalPeriodAmount])

  const topCategory = useMemo(() => {
    if (filtered.length === 0) return { category: 'None', amount: 0 }
    const catMap: Record<string, number> = {}
    filtered.forEach((e) => {
      const c = e.category || 'Other'
      catMap[c] = (catMap[c] || 0) + (Number(e.amount) || 0)
    })
    let highestCat = 'None'
    let highestAmt = 0
    Object.entries(catMap).forEach(([cat, amt]) => {
      if (amt > highestAmt) {
        highestAmt = amt
        highestCat = cat
      }
    })
    return { category: highestCat, amount: highestAmt }
  }, [filtered])

  // Category appearance helper
  const getCategoryDef = (catName?: string): ExpenseCategoryDef => {
    const found = EXPENSE_CATEGORIES.find(
      (c) => c.value.toLowerCase() === (catName || '').toLowerCase()
    )
    return (
      found || {
        value: catName || 'Other',
        label: catName || 'Other',
        icon: HelpCircle,
        color: '#475569',
        bgColor: '#f8fafc',
        borderColor: '#cbd5e1'
      }
    )
  }

  // ─── Actions & Handlers ─────────────────────────────────────────────────────

  const handlePrevDay = () => setSelectedDate((d) => d.subtract(1, 'day'))
  const handleNextDay = () => setSelectedDate((d) => d.add(1, 'day'))
  const handleSetToday = () => {
    setDateMode('day')
    setSelectedDate(dayjs())
  }
  const handleSetYesterday = () => {
    setDateMode('day')
    setSelectedDate(dayjs().subtract(1, 'day'))
  }
  const handleSetThisMonth = () => {
    setDateMode('range')
    setSelectedRange([dayjs().startOf('month'), dayjs().endOf('month')])
  }
  const handleSetAllTime = () => {
    setDateMode('all')
  }

  const handlePrintVoucher = async (exp: ExpenseDto) => {
    setIsPrintingVoucher(exp.id)
    try {
      const voucherData = {
        shopName: currentShop?.name || 'Wasana Cake - Katugastota',
        branchName: `Branch: ${currentShop?.branch_code || 'B1'} · Petty Cash Register`,
        address: currentShop?.address || 'Horana Wasana Bakers Galagedara Road Katugastota',
        phone: currentShop?.phone || '071-1172201',
        voucherNo: exp.localId
          ? exp.localId.replace('exp-', 'EXP-')
          : `EXP-${exp.id.slice(0, 8).toUpperCase()}`,
        dateTime: `${exp.expenseDate} ${dayjs(exp.createdAt).format('hh:mm A')}`,
        category: exp.category || 'Other',
        description: exp.description,
        amount: exp.amount,
        addedBy: exp.addedBy || currentUser?.name || 'Cashier',
        footerNote: 'Wasana Cake Katugastota · Cash Drawer Outflow Slip'
      }

      const res = await expensesApi.printVoucher(voucherData)
      if (res.success) {
        message.success('Petty cash voucher sent to receipt printer')
      } else {
        message.warning(res.message || 'Thermal printer not detected. Check printer connection.')
      }
    } catch (err: unknown) {
      message.error(err instanceof Error ? err.message : 'Failed to print voucher')
    } finally {
      setIsPrintingVoucher(null)
    }
  }

  const handleAdd = async (values: ExpenseFormValues) => {
    try {
      await expensesApi.create({
        category: values.category,
        description: values.description,
        amount: Number(values.amount),
        expenseDate: (values.expenseDate || dayjs()).format('YYYY-MM-DD'),
        addedBy: values.addedBy || currentUser?.name || 'Cashier',
        shopId: currentShop?.id || 'b0000000-0000-0000-0000-000000000001'
      })

      message.success('Expense recorded successfully')

      setIsAddModalOpen(false)
      addForm.resetFields()
      await loadExpenses()
    } catch (err: unknown) {
      message.error(err instanceof Error ? err.message : 'Failed to record expense')
    }
  }

  const handleEdit = async (values: ExpenseFormValues) => {
    if (!editingExpense) return
    try {
      await expensesApi.update(editingExpense.id, {
        category: values.category,
        description: values.description,
        amount: Number(values.amount),
        expenseDate: (values.expenseDate || dayjs()).format('YYYY-MM-DD'),
        addedBy: values.addedBy || editingExpense.addedBy || currentUser?.name,
        shopId: currentShop?.id || editingExpense.shopId
      })

      message.success('Expense record updated successfully')
      setEditingExpense(null)
      editForm.resetFields()
      await loadExpenses()
    } catch (err: unknown) {
      message.error(err instanceof Error ? err.message : 'Failed to update expense')
    }
  }

  const openEditModal = (exp: ExpenseDto) => {
    setEditingExpense(exp)
    editForm.setFieldsValue({
      category: exp.category || 'Other',
      description: exp.description,
      amount: exp.amount,
      expenseDate: dayjs(exp.expenseDate),
      addedBy: exp.addedBy || currentUser?.name || 'Cashier'
    })
  }

  const handleDelete = async (id: string) => {
    try {
      await expensesApi.delete(id)
      message.success('Expense record removed')
      await loadExpenses()
    } catch (err: unknown) {
      message.error(err instanceof Error ? err.message : 'Failed to delete expense')
    }
  }



  const handleExportCSV = () => {
    if (filtered.length === 0) {
      message.warning('No expenses to export for the selected filter')
      return
    }

    const rangeText =
      dateMode === 'day'
        ? selectedDate.format('YYYY-MM-DD')
        : selectedRange && selectedRange[0] && selectedRange[1]
          ? `${selectedRange[0].format('YYYY-MM-DD')} to ${selectedRange[1].format('YYYY-MM-DD')}`
          : 'All'
    const headers = [
      'Voucher ID',
      'Date',
      'Category',
      'Description',
      'Recorded By',
      'Payment Method',
      'Amount (LKR)',
      'Status'
    ]

    let totalAmount = 0
    const rows: CsvRow[] = [headers]

    for (const e of filtered) {
      const amt = Number(e.amount) || 0
      totalAmount += amt
      rows.push([
        e.localId || e.id,
        csvDate(e.expenseDate),
        e.category || 'Other',
        e.description || '',
        e.addedBy || 'Cashier',
        (e.paymentMethod || 'CASH').toUpperCase(),
        money(amt),
        (e.syncStatus || 'synced').toUpperCase()
      ])
    }

    rows.push([
      `TOTAL (${filtered.length} vouchers)`,
      '',
      '',
      '',
      '',
      '',
      money(totalAmount),
      ''
    ])

    const catSuffix = selectedCategory !== 'all' ? `_${selectedCategory}` : ''
    downloadCsv(`Expenses_Ledger_${rangeText.replace(/\s+/g, '_')}${catSuffix}.csv`, rows)
    message.success(`Expenses exported successfully (${filtered.length} vouchers)`)
  }

  // ─── Modal Form Markup ──────────────────────────────────────────────────────

  

  // ─── Render View ────────────────────────────────────────────────────────────

  return { RangePicker, EXPENSE_CATEGORIES, currentShop, currentUser, expenses, isLoading, isAddModalOpen, setIsAddModalOpen, editingExpense, setEditingExpense, isPrintingVoucher, addForm, editForm, dateMode, selectedDate, setSelectedDate, selectedRange, setSelectedRange, selectedCategory, setSelectedCategory, searchQuery, setSearchQuery, selectedBranchId, setSelectedBranchId, loadExpenses, categoryCounts, filtered, totalPeriodAmount, todayDrawerAmount, avgExpense, topCategory, getCategoryDef, handlePrevDay, handleNextDay, handleSetToday, handleSetYesterday, handleSetThisMonth, handleSetAllTime, handlePrintVoucher, handleAdd, handleEdit, openEditModal, handleDelete, handleExportCSV }
}

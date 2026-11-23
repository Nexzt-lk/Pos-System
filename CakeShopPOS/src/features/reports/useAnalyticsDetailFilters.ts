import { useMemo, useState } from 'react'
import type { AnalyticsState } from './analyticsTypes'
import { generateEmptyAnalytics } from './analyticsEmpty'
export function useAnalyticsDetailFilters(analytics: AnalyticsState) {
  // State for search and filter within modals
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('ALL')


  // 1. REVENUE DATA
  const paymentBreakdown = analytics.paymentBreakdown || []
  const recentOrders = analytics.recentOrders || []
  const filteredOrders = useMemo(() => {
    return recentOrders.filter((ord) => {
      const matchSearch = searchTerm
        ? ord.order_no?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ord.payment_method?.toLowerCase().includes(searchTerm.toLowerCase())
        : true
      const matchCat = categoryFilter !== 'ALL' ? ord.payment_method === categoryFilter : true
      return matchSearch && matchCat
    })
  }, [recentOrders, searchTerm, categoryFilter])

  // 2. EXPENSES DATA
  const owner = analytics.ownerMetrics || generateEmptyAnalytics(analytics.period, analytics.startDate).ownerMetrics!
  const detailedExpenses = owner.detailedExpenses || []
  const expenseCategories = owner.expenseCategories || []
  const filteredExpenses = useMemo(() => {
    return detailedExpenses.filter((exp) => {
      const matchSearch = searchTerm
        ? (exp.description && exp.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (exp.added_by && exp.added_by.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (exp.notes && exp.notes.toLowerCase().includes(searchTerm.toLowerCase()))
        : true
      const matchCat = categoryFilter !== 'ALL' ? exp.category === categoryFilter : true
      return matchSearch && matchCat
    })
  }, [detailedExpenses, searchTerm, categoryFilter])

  // 3. INVENTORY DATA
  const lowStockList = owner.lowStockList || []
  const damageLossList = owner.damageLossList || []
  const filteredLowStock = useMemo(() => {
    return lowStockList.filter((item) => {
      const matchSearch = searchTerm
        ? (item.product_name && item.product_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.item_code && item.item_code.toLowerCase().includes(searchTerm.toLowerCase()))
        : true
      const matchCat = categoryFilter !== 'ALL' ? item.category_name === categoryFilter : true
      return matchSearch && matchCat
    })
  }, [lowStockList, searchTerm, categoryFilter])


return { searchTerm, setSearchTerm, categoryFilter, setCategoryFilter, paymentBreakdown, recentOrders, filteredOrders, owner, detailedExpenses, expenseCategories, filteredExpenses, damageLossList, filteredLowStock }
}

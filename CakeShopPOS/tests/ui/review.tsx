
import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ConfigProvider } from 'antd'
import '../../src/index.css'
import { generateEmptyAnalytics } from '../../src/features/reports/analyticsEmpty'
import { useReportsPage } from '../../src/features/reports/useReportsPage'
import { ReportsView } from '../../src/features/reports/ReportsView'
import { useInventoryPage } from '../../src/features/inventory/useInventoryPage'
import { InventoryView } from '../../src/features/inventory/InventoryView'
import { useAppStore } from '../../src/store/appStore'

const shopId = '00000000-0000-4000-8000-000000000001'
const product = { id: '00000000-0000-4000-8000-000000000002', shop_id: shopId, category_id: 'cakes', category_name: 'Cakes', category_color: '#16a34a', item_code: 'CAKE-0001', name: 'Test Chocolate Cake', price: 350, cost_price: 200, unit: 'pcs', current_stock: 3, quantity: 3, min_stock_level: 5, is_active: 1, track_inventory: 1 }
const report = generateEmptyAnalytics('daily', '2026-11-23')
report.summary = { ...report.summary, total_orders: 1, total_revenue: 700, total_subtotal: 700, net_revenue: 700, total_cost: 400, estimated_profit: 300, profit_margin_pct: 42.9, total_items_sold: 2, avg_order_value: 700 }
report.recentOrders = [{ id: 'order-1', order_no: 'ORD-20261123-0001', created_at: '2026-11-23T10:00:00', total_amount: 700, discount_amount: 0, status: 'completed', items_count: 2, payment_method: 'CASH', subtotal: 700 }]
report.paymentBreakdown = [{ method: 'CASH', total_amount: 700, count: 1, percent: 100 }]
report.itemBreakdown = [{ product_id: product.id, product_name: product.name, item_code: product.item_code, category_name: 'Cakes', avg_unit_price: 350, avg_cost_price: 200, total_qty: 2, total_discount: 0, total_revenue: 700, total_cogs: 400, gross_profit: 300, margin_pct: 42.9, revenue_share_pct: 100 }]
Object.assign(report.ownerMetrics!, { grossProfit: 300, netProfit: 200, totalExpenses: 100, expenseCategories: [{category: 'Utilities', total_amount: 100, count: 1}], detailedExpenses: [{id: 'expense-1', category: 'Utilities', description: 'Test electricity', amount: 100, expense_date: '2026-11-23', added_by: 'Test Owner', payment_method: 'CASH', notes: ''}], lowStockList: [{id: product.id, product_name: product.name, item_code: product.item_code, category_name: 'Cakes', current_stock: 3, min_quantity: 5, cost_price: 200, price: 350, unit: 'pcs'}] })
const review = { saves: [], downloads: [], printCalls: 0, report, product }
window.review = review
window.print = () => { review.printCalls++ }
const originalClick = HTMLAnchorElement.prototype.click
HTMLAnchorElement.prototype.click = function() { if(this.download) { review.downloads.push(this.download); return } originalClick.call(this) }
window.electronAPI = new Proxy({
 getAnalytics: async () => structuredClone(report),
 getProducts: async () => [product],
 getCategories: async () => [{id: 'cakes', name: 'Cakes', color: '#16a34a', is_active: 1}],
 getSuppliers: async () => [{id: '00000000-0000-4000-8000-000000000003', name: 'Test Supplier', is_active: true}],
 getStockPurchases: async () => [],
 saveInventoryOperation: async request => { review.saves.push(request); return { productId: product.id, movementId: 'test-movement' } }
}, {get(target, key) { if(key in target) return target[key]; return () => { throw Error('Unexpected desktop call: '+String(key)) } }})
useAppStore.setState({ currentShop: {id: shopId, name: 'UI Test Bakery', branch_code: 'TEST', currency: 'LKR', is_active: true}, currentUser: {id: 'test-owner', name: 'Test Owner', role: 'owner', shop_id: shopId} })
function Reports() { const model = useReportsPage(); review.reports = model; return <ReportsView {...model} /> }
function Inventory() { const model = useInventoryPage(); review.inventory = model; return <InventoryView {...model} /> }
function Harness() {
 const [page,setPage] = useState('reports')
 review.setPage = setPage
 return <ConfigProvider><main style={{height: '100vh', overflow: 'auto'}}>{page === 'reports' ? <Reports /> : <Inventory />}</main></ConfigProvider>
}
createRoot(document.getElementById('root')!).render(<Harness />)

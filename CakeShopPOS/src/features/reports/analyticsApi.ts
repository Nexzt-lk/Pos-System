import { validateReportDates } from '../../../shared/reportDates'
import { reportsApi } from '../../api/reportsApi'
import type { AnalyticsState, PeriodType } from './analyticsTypes'
import { generateEmptyTimeline } from './analyticsEmpty'
export interface AnalyticsQuery {shopId:string;period:PeriodType;selectedDate:string;customStartDate:string;customEndDate:string}
export async function loadAnalyticsReport(query:AnalyticsQuery):Promise<AnalyticsState> {
  const {shopId,period,selectedDate,customStartDate,customEndDate}=query
  validateReportDates({period,dateStr:selectedDate,startDate:period==='custom'?customStartDate:undefined,endDate:period==='custom'?customEndDate:undefined})

      // 1. First priority: Direct Local SQLite Query via Electron IPC (Offline-first & 100% Real-Time)
      if (window.electronAPI) {
        const localReport = await window.electronAPI.getAnalytics({
          shopId,
          period,
          dateStr: selectedDate,
          startDate: period === 'custom' ? customStartDate : undefined,
          endDate: period === 'custom' ? customEndDate : undefined
        })

        // Desktop mode: the local POS database is the single source of truth.
        // Never substitute backend/estimated figures here.
        if (!localReport) throw new Error('Report data is unavailable')
        return localReport
      }

      // Web mode uses the API as its sole reporting backend.
      const backendReport = await reportsApi.getSalesReport(period, selectedDate,
        period === 'custom' ? customStartDate : undefined,
        period === 'custom' ? customEndDate : undefined)

      if (backendReport) {
        const mappedTimeline = backendReport.timeline

        const mappedTopProducts = (backendReport.topProducts || []).map((tp) => ({
          product_name: tp.productName,
          total_qty: tp.quantitySold,
          total_revenue: tp.revenue
        }))

        const mappedPayments = backendReport.paymentBreakdown ? [
          {method:'TRANSFER',total_amount:backendReport.paymentBreakdown.transferAmount??0,count:backendReport.paymentBreakdown.transferCount??0,percent:backendReport.paymentBreakdown.transferPercentage??0},
          {
            method: 'CASH',
            total_amount: backendReport.paymentBreakdown.cashAmount || 0,
            count: backendReport.paymentBreakdown.cashCount || 0,
            percent: backendReport.paymentBreakdown.cashPercentage || 0
          },
          {
            method: 'CARD',
            total_amount: backendReport.paymentBreakdown.cardAmount || 0,
            count: backendReport.paymentBreakdown.cardCount || 0,
            percent: backendReport.paymentBreakdown.cardPercentage || 0
          }
        ].filter(p => p.count > 0 || p.total_amount > 0) : []

        const mappedCategories = (backendReport.categoryBreakdown || []).map((cb, idx) => ({
          category_name: cb.categoryName,
          color: ['#0f172a', '#334155', '#475569', '#64748b', '#0f766e', '#0d9488', '#059669', '#15803d'][idx % 8],
          total_qty: cb.quantitySold,
          total_revenue: cb.revenue
        }))

        const mappedRecentOrders = (backendReport.recentOrders || []).map((o) => ({
          id: o.id,
          order_no: o.orderNo,
          created_at: o.createdAt,
          total_amount: o.totalAmount,
          discount_amount: o.discountAmount || 0,
          status: o.status || 'completed',
          items_count: (o.items || []).reduce((sum, i) => sum + (Number(i.quantity) || 1), 0),
          payment_method: o.payments && o.payments.length > 0 ? o.payments[0].method : 'CASH'
        }))

        const totalSales = backendReport.totalSales || 0
        const totalCogs = backendReport.costOfGoodsSold || 0
        const grossProfit = totalSales - (backendReport.totalTax || 0) - totalCogs

        return {
          period,
          startDate: backendReport.startDate,
          endDate: backendReport.endDate,
          summary: {
            total_orders: backendReport.orderCount || 0,
            total_revenue: totalSales,
            total_subtotal: backendReport.totalSubtotal,
            total_discount: backendReport.totalDiscount || 0,
            total_tax: backendReport.totalTax || 0,
            avg_order_value: backendReport.orderCount > 0 ? (totalSales / backendReport.orderCount) : 0,
            net_revenue: totalSales - (backendReport.totalTax || 0),
            total_cost: totalCogs,
            estimated_profit: grossProfit,
            profit_margin_pct: totalSales - (backendReport.totalTax || 0) > 0 ? Number(((grossProfit / (totalSales - (backendReport.totalTax || 0))) * 100).toFixed(1)) : 0,
            total_items_sold: backendReport.totalItemsSold,
            revenue_growth_pct: backendReport.previousSales > 0 ? Number(((totalSales - backendReport.previousSales) / backendReport.previousSales * 100).toFixed(1)) : totalSales > 0 ? 100 : 0,
            orders_growth_pct: backendReport.previousOrderCount > 0 ? Number(((backendReport.orderCount - backendReport.previousOrderCount) / backendReport.previousOrderCount * 100).toFixed(1)) : backendReport.orderCount > 0 ? 100 : 0,
            prev_revenue: backendReport.previousSales,
            prev_orders: backendReport.previousOrderCount
          },
          timeline: mappedTimeline.length > 0 ? mappedTimeline : generateEmptyTimeline(period, selectedDate, customStartDate, customEndDate),
          paymentBreakdown: mappedPayments,
          topProducts: mappedTopProducts,
          categoryBreakdown: mappedCategories,
          itemBreakdown: backendReport.itemBreakdown.map(item => ({
            product_id:item.productId,product_name:item.productName,item_code:item.itemCode,category_name:item.categoryName,
            avg_unit_price:item.averageUnitPrice,avg_cost_price:item.averageCostPrice,total_qty:item.quantity,total_discount:item.discount,
            total_revenue:item.revenue,total_cogs:item.cost,gross_profit:item.revenue-item.cost,
            margin_pct:item.revenue > 0 ? Number(((item.revenue-item.cost)/item.revenue*100).toFixed(1)) : 0,
            revenue_share_pct:totalSales > 0 ? Number((item.revenue/totalSales*100).toFixed(1)) : 0
          })),
          peakSlot: backendReport.peakSlot ? {
            label: backendReport.peakSlot.timeSlot,
            orders: backendReport.peakSlot.orderCount,
            revenue: backendReport.peakSlot.revenue
          } : null,
          recentOrders: mappedRecentOrders
        }
      } else {
        throw new Error('Report data is unavailable')
      }

}

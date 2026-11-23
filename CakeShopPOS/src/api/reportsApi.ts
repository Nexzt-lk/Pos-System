import type { OrderDto } from './ordersApi'
import { apiClient } from './apiClient'

export interface TopProductDto {
  productName: string
  quantitySold: number
  revenue: number
}

export interface DailyBreakdownDto {
  date: string
  sales: number
  expenses: number
  orderCount: number
}

export interface PaymentBreakdownDto {
  cashAmount: number
  cashCount: number
  cashPercentage: number
  cardAmount: number
  cardCount: number
  cardPercentage: number
  transferAmount?: number
  transferCount?: number
  transferPercentage?: number
}

export interface CategorySalesDto {
  categoryId?: string
  categoryName: string
  quantitySold: number
  revenue: number
  percentage: number
}

export interface PeakHourDto {
  timeSlot: string
  orderCount: number
  revenue: number
}

export interface SalesReportDto {
  period: 'Daily' | 'Weekly' | 'Monthly' | 'Custom' | number
  fromDate: string
  toDate: string
  orderCount: number
  startDate: string
  endDate: string
  previousSales: number
  previousOrderCount: number
  totalSubtotal: number
  itemBreakdown: Array<{ productId: string; productName: string; itemCode: string; categoryName: string; averageUnitPrice: number; averageCostPrice: number; quantity: number; discount: number; revenue: number; cost: number }>
  totalItemsSold: number
  totalSales: number
  totalDiscount: number
  totalTax: number
  netIncome: number
  totalExpenses: number
  profitEstimate: number
  costOfGoodsSold: number
  paymentBreakdown?: PaymentBreakdownDto
  categoryBreakdown?: CategorySalesDto[]
  peakSlot?: PeakHourDto
  topProducts: TopProductDto[]
  timeline: Array<{label:string;date?:string;hour?:string;revenue:number;orders:number;discount:number;avgTicket:number}>
  dailyBreakdown: DailyBreakdownDto[]
  recentOrders?: OrderDto[]
}

export const reportsApi = {
  getSalesReport: (period: 'daily' | 'weekly' | 'monthly' | 'custom' = 'daily', date?: string, startDate?: string, endDate?: string): Promise<SalesReportDto> => {
    return apiClient.get<SalesReportDto>('/reports/sales', {
      params: { period, date, startDate, endDate }
    })
  }
}

export default reportsApi

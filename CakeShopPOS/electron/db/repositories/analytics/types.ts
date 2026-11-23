

export interface AnalyticsRequest {
  shopId?: string
  period?: 'daily' | 'weekly' | 'monthly' | 'custom'
  dateStr?: string
  startDate?: string
  endDate?: string
}

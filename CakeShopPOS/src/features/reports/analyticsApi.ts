import { validateReportDates } from '../../../shared/reportDates'
import { apiClient } from '../../api/apiClient'
import type { AnalyticsState, PeriodType } from './analyticsTypes'
export interface AnalyticsQuery {shopId:string;period:PeriodType;selectedDate:string;customStartDate:string;customEndDate:string}
// The API computes the owner report from the local database for the signed-in shop; the shop is
// taken from the session, so it is not sent.
export async function loadAnalyticsReport(query:AnalyticsQuery):Promise<AnalyticsState> {
  const {period,selectedDate,customStartDate,customEndDate}=query
  const startDate=period==='custom'?customStartDate:undefined
  const endDate=period==='custom'?customEndDate:undefined
  validateReportDates({period,dateStr:selectedDate,startDate,endDate})
  const report=await apiClient.get<AnalyticsState>('/reports/analytics',{params:{period,date:selectedDate,startDate,endDate}})
  if(!report)throw new Error('Report data is unavailable')
  return report
}

import dayjs from 'dayjs'
import type { AnalyticsRequest } from './types'

interface Input {
  params: AnalyticsRequest
  businessZone: string
  period: "daily" | "weekly" | "monthly" | "custom"
}

export function resolveReportRange({ params, businessZone, period }: Input) {
  let startDateStr = ''
  let endDateStr = ''
  let prevStartDateStr = ''
  let prevEndDateStr = ''

  const anchorDate = params.dateStr ? dayjs(params.dateStr) : dayjs().tz(businessZone)

  if (period === 'daily') {
    startDateStr = anchorDate.format('YYYY-MM-DD')
    endDateStr = startDateStr
    prevStartDateStr = anchorDate.subtract(1, 'day').format('YYYY-MM-DD')
    prevEndDateStr = prevStartDateStr
  } else if (period === 'weekly') {
    // 7-day range ending on anchorDate
    startDateStr = anchorDate.subtract(6, 'day').format('YYYY-MM-DD')
    endDateStr = anchorDate.format('YYYY-MM-DD')
    prevStartDateStr = anchorDate.subtract(13, 'day').format('YYYY-MM-DD')
    prevEndDateStr = anchorDate.subtract(7, 'day').format('YYYY-MM-DD')
  } else if (period === 'monthly') {
    const monthStart = anchorDate.startOf('month')
    const monthEnd = anchorDate.endOf('month')
    startDateStr = monthStart.format('YYYY-MM-DD')
    endDateStr = monthEnd.format('YYYY-MM-DD')
    const prevMonth = anchorDate.subtract(1, 'month')
    prevStartDateStr = prevMonth.startOf('month').format('YYYY-MM-DD')
    prevEndDateStr = prevMonth.endOf('month').format('YYYY-MM-DD')
  } else {
    startDateStr = params.startDate || anchorDate.subtract(29, 'day').format('YYYY-MM-DD')
    endDateStr = params.endDate || anchorDate.format('YYYY-MM-DD')
    const diffDays = dayjs(endDateStr).diff(dayjs(startDateStr), 'day') + 1
    prevEndDateStr = dayjs(startDateStr).subtract(1, 'day').format('YYYY-MM-DD')
    prevStartDateStr = dayjs(prevEndDateStr).subtract(diffDays - 1, 'day').format('YYYY-MM-DD')
  }

  if (!['daily', 'weekly', 'monthly', 'custom'].includes(period) ||
    dayjs(startDateStr).format('YYYY-MM-DD') !== startDateStr || dayjs(endDateStr).format('YYYY-MM-DD') !== endDateStr ||
    dayjs(endDateStr).diff(dayjs(startDateStr), 'day') < 0 || dayjs(endDateStr).diff(dayjs(startDateStr), 'day') > 366) throw new Error('Invalid report date range (maximum 367 days)')

  return { startDateStr, endDateStr, prevStartDateStr, prevEndDateStr }
}

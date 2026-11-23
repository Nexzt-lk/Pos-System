export type ReportPeriod = 'daily' | 'weekly' | 'monthly' | 'custom'
export function validateReportDates(input: { period?: string; dateStr?: string; startDate?: string; endDate?: string }): void {
  if (input.period != null && !['daily','weekly','monthly','custom'].includes(input.period)) throw new Error('Invalid report period')
  for (const value of [input.dateStr, input.startDate, input.endDate]) {
    if (value == null) continue
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Invalid report date')
    const date = new Date(value + 'T00:00:00Z')
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0,10) !== value) throw new Error('Invalid report date')
  }
  if (input.period === 'custom') {
    if (!input.startDate || !input.endDate) throw new Error('Custom report dates are required')
    const days = (Date.parse(input.endDate) - Date.parse(input.startDate)) / 86400000
    if (days < 0 || days > 366) throw new Error('Report date range must be at most 367 days')
  }
}

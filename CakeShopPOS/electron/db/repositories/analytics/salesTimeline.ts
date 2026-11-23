import dayjs from 'dayjs'
import type { POSDatabase } from '../../store'
import type { resolveReportRange } from './reportRange'

interface HourlyDataRow {
  hour_str: string
  orders_count: number
  revenue: number
  discount: number
}

const hourlyDataSql = `
        SELECT 
          COALESCE(business_hour(created_at), strftime('%H', created_at), substr(created_at, 12, 2)) as hour_str,
          count(*) as orders_count,
          COALESCE((sum(money_cents(total_amount)) / 100.0), 0) as revenue,
          COALESCE((sum(money_cents(discount_amount)) / 100.0), 0) as discount
        FROM orders
        WHERE COALESCE(business_date(created_at), substr(created_at, 1, 10)) = ? 
          AND (LOWER(status) = 'completed' OR status IS NULL OR status = '')
          AND (? = 0 OR shop_id = ? OR (shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
        GROUP BY COALESCE(business_hour(created_at), strftime('%H', created_at), substr(created_at, 12, 2))
      `

interface DailyDataRow {
  day_date: string
  orders_count: number
  revenue: number
  discount: number
}

const dailyDataSql = `
        SELECT 
          COALESCE(business_date(created_at), substr(created_at, 1, 10)) as day_date,
          count(*) as orders_count,
          COALESCE((sum(money_cents(total_amount)) / 100.0), 0) as revenue,
          COALESCE((sum(money_cents(discount_amount)) / 100.0), 0) as discount
        FROM orders
        WHERE COALESCE(business_date(created_at), substr(created_at, 1, 10)) >= ? 
          AND COALESCE(business_date(created_at), substr(created_at, 1, 10)) <= ? 
          AND (LOWER(status) = 'completed' OR status IS NULL OR status = '')
          AND (? = 0 OR shop_id = ? OR (shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
        GROUP BY COALESCE(business_date(created_at), substr(created_at, 1, 10))
        ORDER BY day_date ASC
      `

interface Input {
  period: "daily" | "weekly" | "monthly" | "custom"
  db: POSDatabase
  startDateStr: ReturnType<typeof resolveReportRange>['startDateStr']
  isSpecificShop: boolean
  targetShopId: string
  endDateStr: ReturnType<typeof resolveReportRange>['endDateStr']
}

interface TimelineEntry { orders: number; revenue: number; discount: number }
interface TimelinePoint extends TimelineEntry { label: string; hour?: string; date?: string; avgTicket: number }
const emptyEntry: TimelineEntry = { orders: 0, revenue: 0, discount: 0 }

function point(label: string, entry: TimelineEntry): TimelinePoint {
  return { label, ...entry, avgTicket: entry.orders > 0 ? Number((entry.revenue / entry.orders).toFixed(2)) : 0 }
}

function hourlyTimeline({ db, startDateStr, isSpecificShop, targetShopId }: Input): TimelinePoint[] {
  const rows = db.query<HourlyDataRow>(hourlyDataSql, [startDateStr, isSpecificShop ? 1 : 0, targetShopId, targetShopId])
  const hours: Record<string, TimelineEntry> = {}
  for (const row of rows) {
    if (row.hour_str) hours[row.hour_str.padStart(2, '0')] = { orders: row.orders_count, revenue: row.revenue, discount: row.discount }
  }
  const recorded = Object.keys(hours).map(Number).filter(Number.isFinite)
  const first = recorded.length ? Math.min(6, ...recorded) : 6
  const last = recorded.length ? Math.max(22, ...recorded) : 22
  const timeline: TimelinePoint[] = []
  for (let hour = first; hour <= last; hour++) {
    const key = String(hour).padStart(2, '0'), label = key + ':00'
    timeline.push({ ...point(label, hours[key] || emptyEntry), hour: label })
  }
  return timeline
}

function dailyTimeline({ db, startDateStr, endDateStr, isSpecificShop, targetShopId, period }: Input): TimelinePoint[] {
  const rows = db.query<DailyDataRow>(dailyDataSql, [startDateStr, endDateStr, isSpecificShop ? 1 : 0, targetShopId, targetShopId])
  const days: Record<string, TimelineEntry> = {}
  for (const row of rows) {
    if (row.day_date) days[row.day_date] = { orders: row.orders_count, revenue: row.revenue, discount: row.discount }
  }
  const timeline: TimelinePoint[] = [], end = dayjs(endDateStr)
  const labelFormat = period === 'weekly' ? 'ddd (DD)' : period === 'monthly' ? 'DD MMM' : 'MM-DD'
  for (let date = dayjs(startDateStr); !date.isAfter(end, 'day'); date = date.add(1, 'day')) {
    const key = date.format('YYYY-MM-DD')
    timeline.push({ ...point(date.format(labelFormat), days[key] || emptyEntry), date: key })
  }
  return timeline
}

export function readSalesTimeline(input: Input) {
  return { timeline: input.period === 'daily' ? hourlyTimeline(input) : dailyTimeline(input) }
}

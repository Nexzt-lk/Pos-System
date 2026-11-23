import type { readSalesTimeline } from './salesTimeline'

interface Input {
  timeline: ReturnType<typeof readSalesTimeline>['timeline']
}

export function findPeakPeriod({ timeline }: Input) {
  // 6. Peak Hour / Day
  let peakSlot: { label: string; revenue: number; orders: number } | null = null
  const positiveTimeline = timeline.filter(t => t.revenue > 0 || t.orders > 0)
  if (positiveTimeline.length > 0) {
    peakSlot = [...positiveTimeline].sort((a, b) => b.revenue - a.revenue)[0]
  }

  return { peakSlot }
}

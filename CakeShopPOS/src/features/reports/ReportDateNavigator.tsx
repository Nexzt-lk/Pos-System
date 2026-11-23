import {
  Calendar,
  ChevronLeft,
  ChevronRight
} from 'lucide-react'

interface Props {
  handlePrevPeriod: () => void
  periodDisplayLabel: string
  handleNextPeriod: () => void
  isCurrentDayFuture: boolean
  period: "daily" | "weekly" | "monthly"
  handleSetToday: () => void
}

export function ReportDateNavigator({ handlePrevPeriod, periodDisplayLabel, handleNextPeriod, isCurrentDayFuture, period, handleSetToday }: Props) {
  return (<div style={{
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    background: '#f8fafc',
    padding: '3px 6px',
    borderRadius: 8,
    border: '1px solid #e2e8f0'
  }}>
    <button
      onClick={handlePrevPeriod}
      title="Previous Period"
      style={{
        width: 26,
        height: 26,
        borderRadius: 6,
        border: '1px solid #e2e8f0',
        background: '#ffffff',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#475569'
      }}
    >
      <ChevronLeft size={14} />
    </button>

    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      padding: '0 8px',
      fontSize: 12,
      fontWeight: 700,
      color: '#0f172a'
    }}>
      <Calendar size={13} style={{ color: '#475569' }} />
      <span>{periodDisplayLabel}</span>
    </div>

    <button
      onClick={handleNextPeriod}
      disabled={isCurrentDayFuture && period === 'daily'}
      title="Next Period"
      style={{
        width: 26,
        height: 26,
        borderRadius: 6,
        border: '1px solid #e2e8f0',
        background: '#ffffff',
        cursor: isCurrentDayFuture && period === 'daily' ? 'not-allowed' : 'pointer',
        opacity: isCurrentDayFuture && period === 'daily' ? 0.4 : 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#475569'
      }}
    >
      <ChevronRight size={14} />
    </button>

    <button
      onClick={handleSetToday}
      style={{
        padding: '3px 8px',
        borderRadius: 6,
        border: '1px solid #e2e8f0',
        background: '#ffffff',
        fontSize: 11,
        fontWeight: 700,
        cursor: 'pointer',
        color: '#0f172a',
        marginLeft: 2
      }}
    >
      Today
    </button>
  </div>)
}

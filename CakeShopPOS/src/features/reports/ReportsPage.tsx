import { ReportsView } from './ReportsView'
import { useReportsPage } from './useReportsPage'
export * from './useReportsPage'

export function ReportsPage() {
  const model = useReportsPage()
  return <ReportsView {...model} />
}

import { ExpensesView } from './ExpensesView'
import { useExpensesPage } from './useExpensesPage'
export * from './useExpensesPage'

export function ExpensesPage() {
  const model = useExpensesPage()
  return <ExpensesView {...model} />
}
export default ExpensesPage

import { InventoryView } from './InventoryView'
import { useInventoryPage } from './useInventoryPage'
export * from './useInventoryPage'

export function InventoryPage() {
  const model = useInventoryPage()
  return <InventoryView {...model} />
}

import { ProductsView } from './ProductsView'
import { useProductsPage } from './useProductsPage'
export * from './useProductsPage'

export function ProductsPage() {
  const model = useProductsPage()
  return <ProductsView {...model} />
}

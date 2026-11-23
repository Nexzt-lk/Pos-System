import { useCallback, useEffect, useRef, useState } from 'react'
import { loadProductCatalog } from '../../api/catalogApi'
import { inventoryApi, StockPurchaseRecord } from '../../api/inventoryApi'
import { suppliersApi, SupplierDto } from '../../api/suppliersApi'
import { Product, Category } from '../../types/product'

interface InventoryData {
  shopId?: string
  products: Product[]
  categories: Category[]
  suppliers: SupplierDto[]
  stockPurchases: StockPurchaseRecord[]
}
const empty: InventoryData = {products: [], categories: [], suppliers: [], stockPurchases: []}

export function useInventoryData(shopId?: string) {
  const [data, setData] = useState<InventoryData>(empty)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const request = useRef(0)

  const loadData = useCallback(async () => {
    const version = ++request.current
    if (!shopId) { setData(empty); setError(null); setIsLoading(false); return }
    setIsLoading(true)
    setError(null)
    try {
      const [catalog, suppliers, stockPurchases] = await Promise.all([
        loadProductCatalog(shopId), suppliersApi.getAll(), inventoryApi.getStockPurchases()
      ])
      if (version !== request.current) return
      setData({...catalog, suppliers, stockPurchases})
    } catch (failure) {
      if (version === request.current) setError(failure instanceof Error ? failure.message : 'Failed to load inventory')
    } finally {
      if (version === request.current) setIsLoading(false)
    }
  }, [shopId])

  useEffect(() => {
    void loadData()
    return () => { request.current++ }
  }, [loadData])

  const setSuppliers = useCallback((update: (previous: SupplierDto[]) => SupplierDto[]) => {
    setData(previous => previous.shopId === shopId ? {...previous, suppliers: update(previous.suppliers)} : previous)
  }, [shopId])

  // Never render the previous shop's inventory while the next request is loading.
  return {...(data.shopId === shopId ? data : empty), isLoading, error, loadData, setSuppliers}
}

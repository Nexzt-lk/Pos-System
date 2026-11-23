import { useCallback, useEffect, useRef, useState } from 'react'
import { loadProductCatalog } from '../../api/catalogApi'
import type { Product, Category } from '../../types/product'
interface Catalog { shopId?:string; products:Product[]; categories:Category[] }
const empty:Catalog={products:[],categories:[]}
export function useProductCatalog(shopId?:string) {
  const [data,setData]=useState<Catalog>(empty)
  const [isLoading,setIsLoading]=useState(false)
  const [error,setError]=useState<string|null>(null)
  const request=useRef(0)
  const loadData=useCallback(async()=>{
    const version=++request.current
    if (!shopId) {setData(empty);setError(null);setIsLoading(false);return}
    setIsLoading(true);setError(null)
    try {
      const catalog=await loadProductCatalog(shopId)
      if (version===request.current) setData(catalog)
    } catch (failure) {
      if(version===request.current) setError(failure instanceof Error ? failure.message : 'Unable to load the product catalog')
    } finally {
      if(version===request.current) setIsLoading(false)
    }
  },[shopId])
  useEffect(()=>{void loadData();return ()=>{request.current++}},[loadData])
  return {...(data.shopId===shopId?data:empty),isLoading,error,loadData}
}

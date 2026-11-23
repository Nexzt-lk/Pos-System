
import { useCallback, useEffect, useRef, useState } from 'react'
import { expensesApi, type ExpenseDto } from '../../api/expensesApi'

export function useExpensesData(shopId?: string, from?: string, to?: string) {
  const key = JSON.stringify([shopId,from,to])
  const [data,setData] = useState<{key:string;rows:ExpenseDto[]}>({key:'',rows:[]})
  const [isLoading,setLoading] = useState(false)
  const [error,setError] = useState<string | null>(null)
  const request = useRef(0)
  const loadExpenses = useCallback(async () => {
    const version = ++request.current
    if (!shopId) {setData({key,rows:[]});setError(null);setLoading(false);return}
    setLoading(true)
    setError(null)
    try {
      const rows = await expensesApi.getAll({shopId,from,to})
      if (version === request.current) setData({key,rows})
    } catch (failure) {
      if (version === request.current) {
        setData({key,rows:[]})
        setError(failure instanceof Error ? failure.message : 'Unable to load expenses')
      }
    } finally {
      if (version === request.current) setLoading(false)
    }
  },[shopId,from,to,key])
  useEffect(() => {void loadExpenses();return () => {request.current++}},[loadExpenses])
  return {expenses:data.key===key?data.rows:[],isLoading,error,loadExpenses}
}

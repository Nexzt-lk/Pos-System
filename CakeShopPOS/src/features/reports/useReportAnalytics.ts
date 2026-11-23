import { useCallback, useEffect, useRef, useState } from 'react'
import { AnalyticsQuery, loadAnalyticsReport } from './analyticsApi'
import type { AnalyticsState } from './analyticsTypes'
export function useReportAnalytics(query:AnalyticsQuery) {
  const [analytics,setAnalytics]=useState<AnalyticsState|null>(null)
  const [loading,setLoading]=useState(false)
  const [error,setError]=useState<string|null>(null)
  const request=useRef(0)
  const {shopId,period,selectedDate,customStartDate,customEndDate}=query
  const loadAnalytics=useCallback(async()=>{
    const version=++request.current
    setLoading(true)
    try {
      const report=await loadAnalyticsReport({shopId,period,selectedDate,customStartDate,customEndDate})
      if(version===request.current){setAnalytics(report);setError(null)}
    } catch(failure){if(version===request.current)setError(failure instanceof Error?failure.message:'Report loading failed')}
    finally{if(version===request.current)setLoading(false)}
  },[shopId,period,selectedDate,customStartDate,customEndDate])
  useEffect(()=>{
    setAnalytics(null)
    void loadAnalytics()
    const refresh=()=>void loadAnalytics()
    window.addEventListener('pos:order-completed',refresh)
    window.addEventListener('focus',refresh)
    const timer=setInterval(refresh,15000)
    return()=>{request.current++;clearInterval(timer);window.removeEventListener('pos:order-completed',refresh);window.removeEventListener('focus',refresh)}
  },[loadAnalytics])
  return {analytics,loading,error,loadAnalytics}
}

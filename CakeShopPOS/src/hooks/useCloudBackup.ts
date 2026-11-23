import { useCallback, useEffect, useState } from 'react'
import type { CloudBackupStatus } from '../../electron/services/backupCoordinator'
export function useCloudBackup() {
  const [status,setStatus]=useState<CloudBackupStatus|null>(null)
  const [error,setError]=useState<string|null>(null)
  const refresh=useCallback(async()=>{
    try {
      if(!window.electronAPI)return
      setStatus(await window.electronAPI.getCloudBackupStatus())
      setError(null)
    } catch(failure){setError(failure instanceof Error?failure.message:'Backup status unavailable')}
  },[])
  useEffect(()=>{void refresh();const timer=setInterval(()=>void refresh(),15000);return()=>clearInterval(timer)},[refresh])
  return {status,error,refresh}
}

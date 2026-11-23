import { Cloud, CloudOff, RefreshCw } from 'lucide-react'
import { useCloudBackup } from '../hooks/useCloudBackup'
export const SyncIndicator = () => {
  const {status,error}=useCloudBackup()
  const disabled=!status?.enabled
  const label=error?'Backup status unavailable':disabled?'Cloud backup off':status.running?'Backing up...':status.error?'Backup needs attention':status.pendingCount?'Backup pending':'Backed up'
  return <div className={'sync-badge '+(disabled||error||status?.error?'offline':'online')} title={error||status?.error||'Local POS stays available. Manage cloud backups in Settings.'}>
    {disabled?<CloudOff size={12}/>:status?.running?<RefreshCw size={12}/>:<Cloud size={12}/>}
    <span>{label}</span>
  </div>
}

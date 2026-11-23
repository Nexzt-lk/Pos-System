// Compatibility facade for existing IPC names. Cloud operations upload backup files only.
import fs from 'fs'
import path from 'path'
import { getDatabase } from '../db/database'
import { atomicWrite } from '../db/atomicFile'
import { createLocalBackup } from './localBackup'
import { uploadBackupFile } from './cloudBackupUpload'
import { createBackupCoordinator, BackupCheckpoint } from './backupCoordinator'
const statePath=async()=> (await getDatabase()).dbPath+'.cloud-backup.json'
async function revision() {
  const info=fs.statSync((await getDatabase()).dbPath,{bigint:true})
  return (process.env.NEXZT_SUPABASE_URL??'')+':'+info.mtimeNs+':'+info.size
}
const coordinator=createBackupCoordinator({
  enabled:()=>process.env.NEXZT_SUPABASE_SYNC_ENABLED==='true',
  revision,
  checkpoint:async()=>{
    const file=await statePath()
    if(!fs.existsSync(file))return null
    try{return JSON.parse(fs.readFileSync(file,'utf8')) as BackupCheckpoint}catch{return null}
  },
  saveCheckpoint:async state=>atomicWrite(await statePath(),Buffer.from(JSON.stringify(state))),
  snapshot:async()=>{
    const db=await getDatabase(),current=await revision(),pendingFile=db.dbPath+'.cloud-backup-pending.json'
    try {
      const pending=JSON.parse(fs.readFileSync(pendingFile,'utf8')) as {revision:string;file:string}
      if(pending.revision===current&&path.dirname(pending.file)===path.join(path.dirname(db.dbPath),'backups')&&fs.existsSync(pending.file)&&fs.existsSync(pending.file+'.json'))return pending.file
    } catch { /* A missing pending pointer means a new snapshot is needed. */ }
    const file=createLocalBackup(db).filePath!
    atomicWrite(pendingFile,Buffer.from(JSON.stringify({revision:current,file})))
    return file
  },
  upload:uploadBackupFile
})
let interval:NodeJS.Timeout|undefined
let timer:NodeJS.Timeout|undefined
export const syncService={
  invalidateCheckpoint:async()=>atomicWrite(await statePath(),Buffer.from('null')),
  getStatus:()=>coordinator.status(),
  getPendingCount:async()=>(await coordinator.status()).pendingCount,
  processSyncQueue:()=>coordinator.run(true),
  triggerSync:()=>{
    if(process.env.NEXZT_SUPABASE_SYNC_ENABLED!=='true'||timer)return
    timer=setTimeout(()=>{timer=undefined;void coordinator.run()},15*60_000)
  },
  startBackgroundSync:()=>{
    if(process.env.NEXZT_SUPABASE_SYNC_ENABLED!=='true'||interval)return
    interval=setInterval(()=>{void coordinator.run()},6*60*60_000)
    timer=setTimeout(()=>{timer=undefined;void coordinator.run()},10_000)
  },
  stopBackgroundSync:()=>{
    if(interval)clearInterval(interval)
    if(timer)clearTimeout(timer)
    interval=undefined;timer=undefined
  }
}

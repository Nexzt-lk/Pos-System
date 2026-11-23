import { getDatabase } from '../db/database'
import { createLocalBackup } from './localBackup'
let timer:NodeJS.Timeout|undefined
let startup:NodeJS.Timeout|undefined
export function startLocalBackups() {
  if(timer)return
  const run=async()=>{try{createLocalBackup(await getDatabase())}catch{console.error('Scheduled local backup failed. Check disk space and use Settings to retry.')}}
  startup=setTimeout(()=>void run(),30_000)
  timer=setInterval(()=>void run(),6*60*60_000)
}
export function stopLocalBackups() {if(timer)clearInterval(timer);if(startup)clearTimeout(startup);timer=undefined;startup=undefined}

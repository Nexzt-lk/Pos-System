import { app, safeStorage } from 'electron'
import fs from 'fs'
import path from 'path'
import axios from 'axios'
import { atomicWrite } from '../db/atomicFile'
export function cloudConfig() {
  if (process.env.NEXZT_SUPABASE_SYNC_ENABLED !== 'true') throw new Error('Cloud backups are temporarily disconnected')
  const url = new URL(process.env.NEXZT_SUPABASE_URL || '')
  const key = process.env.NEXZT_SUPABASE_PUBLISHABLE_KEY || ''
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash || !key.startsWith('sb_publishable_')) {
    throw new Error('Cloud backup requires an HTTPS project URL and publishable key')
  }
  return {url:url.origin,key}
}
const credentialPath = () => path.join(app.getPath('userData'),'cloud-backup-session.bin')
interface AuthResponse {access_token:string;refresh_token:string;user:{id:string}}
let authGate: Promise<unknown> = Promise.resolve()
function serial<T>(operation:()=>Promise<T>):Promise<T> {
  const result = authGate.then(operation,operation)
  authGate = result.then(()=>undefined,()=>undefined)
  return result
}
function protectSession(config:{url:string}, session:AuthResponse):void {
  if (!session.access_token || !session.refresh_token || !/^[a-f0-9-]{36}$/i.test(session.user?.id ?? '')) throw new Error('Cloud authentication response was invalid')
  if (!safeStorage.isEncryptionAvailable() || (process.platform === 'linux' && safeStorage.getSelectedStorageBackend?.() === 'basic_text')) throw new Error('Secure operating-system credential storage is unavailable')
  atomicWrite(credentialPath(),safeStorage.encryptString(JSON.stringify({url:config.url,refreshToken:session.refresh_token})))
}
async function requestSession(grant:'password'|'refresh_token',body:unknown):Promise<{url:string;key:string;token:string;userId:string}> {
  const config = cloudConfig()
  let session:AuthResponse
  try {
    const response = await axios.post<AuthResponse>(config.url+'/auth/v1/token?grant_type='+grant,body,
      {headers:{apikey:config.key},timeout:15000,maxRedirects:0})
    session = response.data
  } catch { throw new Error('Cloud sign-in failed. Check your backup account and connection.') }
  protectSession(config,session)
  return {...config,token:session.access_token,userId:session.user.id}
}
export function connectCloudBackup(email:string,password:string) {
  return serial(async()=>{
    if (typeof email!=='string'||!email.trim()||email.length>254||typeof password!=='string'||!password||password.length>1024) throw new Error('Enter a valid cloud account email and password')
    await requestSession('password',{email:email.trim(),password})
    return {success:true}
  })
}
export function cloudBackupSession() {
  return serial(async()=>{
    const config=cloudConfig()
    if (!fs.existsSync(credentialPath()) || !safeStorage.isEncryptionAvailable()) throw new Error('Connect a cloud backup account in Settings first')
    const saved=JSON.parse(safeStorage.decryptString(fs.readFileSync(credentialPath()))) as {url:string;refreshToken:string}
    if(saved.url!==config.url)throw new Error('Cloud project changed. Connect your backup account again')
    return requestSession('refresh_token',{refresh_token:saved.refreshToken})
  })
}
export function disconnectCloudBackup() {
  return serial(async()=>{if(fs.existsSync(credentialPath()))fs.unlinkSync(credentialPath());return {success:true}})
}

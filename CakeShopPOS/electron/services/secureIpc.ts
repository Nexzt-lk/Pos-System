import { ipcMain, BrowserWindow, IpcMainInvokeEvent } from 'electron'
import { createHash } from 'crypto'
import { getDatabase } from '../db/database'
import { authorizeInput, SessionUser } from './ipcAuthorization'
type Session={id:string;expires:number;version:string}
const sessions=new Map<number,Session>()
const fingerprint=(u:SessionUser)=>createHash('sha256').update([u.pin_hash,u.password_hash,u.shop_id,u.role].join('|')).digest('hex')
export function secureHandler(channel:string,handler:(event:IpcMainInvokeEvent,input:any)=>unknown) {
  ipcMain.handle(channel,async(event,input:unknown)=>{
    const window=BrowserWindow.fromWebContents(event.sender)
    if(!window||event.senderFrame!==event.sender.mainFrame)throw new Error('Untrusted IPC sender')
    const url=event.senderFrame.url
    const trusted=window.webContents.getURL()
    if(url!==trusted||(!url.startsWith('file:')&&!/^http:\/\/(localhost|127\.0\.0\.1):\d+\//.test(url)))throw new Error('Untrusted IPC origin')
    if(channel==='app:get-version')return handler(event,input)
    if(channel==='auth:login-email'){
      sessions.delete(event.sender.id)
      const result=await handler(event,input) as {success:boolean;user?:SessionUser}
      if(result.success&&result.user){
        const db=await getDatabase(),user=db.queryOne<SessionUser>('SELECT * FROM users WHERE id=?',[result.user.id])
        if(!user||!user.is_active||user.credential_reset_required!==0)throw new Error('Account unavailable')
        sessions.set(event.sender.id,{id:user.id,expires:Date.now()+8*3600_000,version:fingerprint(user)})
      }
      return result
    }
    if(channel==='auth:logout'){sessions.delete(event.sender.id);return {success:true}}
    const session=sessions.get(event.sender.id),db=await getDatabase()
    if(!session||session.expires<Date.now())throw new Error('Please sign in')
    const user=db.queryOne<SessionUser>('SELECT * FROM users WHERE id=?',[session.id])
    if(!user||!user.is_active||user.credential_reset_required!==0||fingerprint(user)!==session.version){sessions.delete(event.sender.id);throw new Error('Session expired. Please sign in again')}
    let authorized:unknown
    try{authorized=authorizeInput(db,channel,user,input)}
    catch(error){
      db.run("INSERT INTO auth_audit VALUES (lower(hex(randomblob(16))),?,?,?,?)",[new Date().toISOString(),user.id,'authorization_denied','desktop:'+channel])
      throw error
    }
    return handler(event,authorized)
  })
}

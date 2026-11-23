import { randomUUID } from 'crypto'
import type { POSDatabase } from '../db/store'
import { hashCredential } from './credentialHash'
import { nextReferenceCode } from '../db/referenceCode'

export interface NewUser { username:string;role:'owner'|'cashier'|'staff';password:string;shopId:string;actorId:string }
const accountFields='id,user_code AS userCode,name,email AS username,role,shop_id AS shopId,is_active AS isActive,credential_reset_required AS credentialResetRequired,last_login AS lastLogin'
export const listUsers=(db:POSDatabase,shopId:string)=>db.query(`SELECT ${accountFields} FROM users WHERE shop_id=? ORDER BY name`,[shopId])
export function createUser(db:POSDatabase,input:NewUser){
 const username=input.username?.trim().toLowerCase()
 if(!username||!(/^[a-z][a-z0-9._-]{2,31}$/.test(username))||!['owner','cashier','staff'].includes(input.role))throw Error('Use a unique username (3-32 letters, numbers, dots, underscores or hyphens) and a valid role')
 if(typeof input.password!=='string'||input.password.length<6||input.password.length>1024)throw Error('Password must have 6-1024 characters')
 if(db.queryOne('SELECT id FROM users WHERE LOWER(email)=?',[username]))throw Error('Username is already in use')
 const id=randomUUID()
 db.batch(run=>{
  run('INSERT INTO users(id,shop_id,user_code,name,email,pin_hash,password_hash,role,is_active,credential_reset_required) VALUES (?,?,?,?,?,?,?,?,?,0)',[id,input.shopId,nextReferenceCode(db,'user'),username,username,hashCredential(randomUUID()),hashCredential(input.password),input.role,1])
  run('INSERT INTO auth_audit(id,occurred_at,user_id,event,source) VALUES (?,?,?,?,?)',[randomUUID(),new Date().toISOString(),id,'account_created','desktop:'+input.actorId])
 })
 return db.queryOne(`SELECT ${accountFields} FROM users WHERE id=?`,[id])
}
export function deleteUser(db:POSDatabase,id:string,shopId:string,actorId:string){
 if(id===actorId)throw Error('You cannot delete your own account')
 const target=db.queryOne<{id:string;role:string;is_active:number}>('SELECT id,role,is_active FROM users WHERE id=? AND shop_id=?',[id,shopId])
 if(!target||!target.is_active)throw Error('Account not found')
 if(target.role==='owner' && db.queryOne<{n:number}>("SELECT COUNT(*) AS n FROM users WHERE shop_id=? AND role='owner' AND is_active=1",[shopId])!.n<=1)throw Error('The last owner cannot be deleted')
 db.batch(run=>{
  run('UPDATE users SET is_active=0 WHERE id=? AND shop_id=?',[id,shopId])
  run('INSERT INTO auth_audit(id,occurred_at,user_id,event,source) VALUES (?,?,?,?,?)',[randomUUID(),new Date().toISOString(),id,'account_deleted','desktop:'+actorId])
 })
}

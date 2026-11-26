import { apiClient } from './apiClient'
export interface ManagedUser {id:string;userCode?:string;username:string;name:string;role:string;shopId:string;isActive:boolean;credentialResetRequired?:boolean}
export interface NewManagedUser {username:string;role:'owner'|'cashier'|'staff';shopId:string;password:string}
export const usersApi={
 list:():Promise<ManagedUser[]>=>apiClient.get('/auth/users'),
 create:(input:NewManagedUser):Promise<ManagedUser>=>apiClient.post('/auth/users',input),
 delete:(id:string):Promise<void>=>apiClient.delete('/auth/users/'+encodeURIComponent(id))
}

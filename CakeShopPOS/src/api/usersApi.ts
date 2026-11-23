import { routeBackend } from './backendRouter'
import { apiClient } from './apiClient'
export interface ManagedUser {id:string;userCode?:string;username:string;name:string;role:string;shopId:string;isActive:boolean;credentialResetRequired?:boolean}
export interface NewManagedUser {username:string;role:'owner'|'cashier'|'staff';shopId:string;password:string}
export const usersApi={
 list:():Promise<ManagedUser[]>=>routeBackend(bridge=>bridge.listUsers(),()=>apiClient.get('/auth/users')),
 create:(input:NewManagedUser):Promise<ManagedUser>=>routeBackend(bridge=>bridge.createUser(input),()=>apiClient.post('/auth/users',input)),
 delete:(id:string):Promise<void>=>routeBackend(bridge=>bridge.deleteUser(id),()=>apiClient.delete('/auth/users/'+encodeURIComponent(id)))
}

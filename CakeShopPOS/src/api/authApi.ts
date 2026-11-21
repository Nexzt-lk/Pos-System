import { apiClient } from './apiClient'
export interface AuthResponseDto { success:boolean; user?:{id:string;username?:string;name:string;role:string;shopId?:string;shop_id?:string};message?:string }
export const authApi={login:(data:{username:string;password:string}):Promise<AuthResponseDto>=>apiClient.post('/auth/login',data)}

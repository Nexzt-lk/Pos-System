import { apiClient } from './apiClient'
export interface CashSessionDto {
  id:string;shopId:string;sessionDate:string;terminalId:string;cashierId?:string|null;cashierName?:string|null
  openingFloat:number;notes?:string|null;createdAt:string;syncStatus:string
}
export interface CreateCashSessionRequest {openingFloat:number;terminalId?:string;notes?:string}
export const cashSessionsApi = {
  // The API answers 204 (no body) when no opening float has been entered today.
  getToday: async (terminalId?: string): Promise<CashSessionDto | null> =>
    (await apiClient.get<CashSessionDto | ''>('/cash-sessions/today', {params:{terminalId}})) || null,
  create: (data: CreateCashSessionRequest): Promise<CashSessionDto> => apiClient.post<CashSessionDto>('/cash-sessions', data),
  getRecent: (limit?: number): Promise<CashSessionDto[]> => apiClient.get<CashSessionDto[]>('/cash-sessions/recent', {params:{limit}})
}
export default cashSessionsApi

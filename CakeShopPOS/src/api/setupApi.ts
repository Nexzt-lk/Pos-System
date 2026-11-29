import { apiClient } from './apiClient'

export interface SetupRequest {
  shopName: string
  address?: string
  phone?: string
  username: string
  password: string
  confirmPassword: string
}

// First-run setup: open only while the shop has no owner who can sign in.
export const setupApi = {
  status: async (): Promise<boolean> => (await apiClient.get<{ needsSetup: boolean }>('/setup/status')).needsSetup,
  complete: (data: SetupRequest): Promise<void> => apiClient.post<void>('/setup', data)
}

import { apiClient } from '../api/apiClient'

import type { ShopDto, UpdateShopRequest } from '../../shared/shop'
export type { ShopDto, UpdateShopRequest } from '../../shared/shop'

export const shopsApi = {
  getCurrent: async (): Promise<ShopDto> => {
    const shop = await apiClient.get<ShopDto>('/shops/current')
    if (!shop?.id) throw new Error('Shop is not configured')
    return shop
  },
  updateCurrent: (data: UpdateShopRequest): Promise<ShopDto> => apiClient.put<ShopDto>('/shops/current', data)
}

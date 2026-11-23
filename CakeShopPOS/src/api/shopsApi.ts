import { routeBackend } from './backendRouter'
import { apiClient } from '../api/apiClient'

import type { ShopDto, UpdateShopRequest } from '../../shared/shop'
export type { ShopDto, UpdateShopRequest } from '../../shared/shop'

export const shopsApi = {
  getCurrent: (): Promise<ShopDto> => routeBackend(
    async bridge => {
      const shop = await bridge.getCurrentShop()
      if (!shop?.id) throw new Error('Shop is not configured')
      return shop
    },
    () => apiClient.get<ShopDto>('/shops/current')
  ),
  updateCurrent: (data: UpdateShopRequest): Promise<ShopDto> => routeBackend(
    bridge => bridge.updateCurrentShop(data),
    () => apiClient.put<ShopDto>('/shops/current', data)
  )
}

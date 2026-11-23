import { createCatalogProduct } from '../db/repositories/catalogCommands'
import { getShop, updateShop } from '../db/repositories/shopRepo'
import { saveInventoryOperation } from '../db/repositories/inventoryOperations'
import { createLocalBackup, listLocalBackups } from '../services/localBackup'
import { app } from 'electron'
import { imageService } from '../services/imageService'
import { secureHandler } from '../services/secureIpc'
import { getDatabase } from '../db/database'
import { productRepo } from '../db/repositories/productRepo'
import { categoryRepo } from '../db/repositories/categoryRepo'
import { orderRepo } from '../db/repositories/orderRepo'
import { inventoryRepo } from '../db/repositories/inventoryRepo'
import { connectCloudBackup, disconnectCloudBackup } from '../services/cloudBackupAuth'
import { expenseRepo } from '../db/repositories/expenseRepo'
import { suppliersRepo } from '../db/repositories/suppliersRepo'
import { cashSessionRepo } from '../db/repositories/cashSessionRepo'
import { printService } from '../services/printService'
import { syncService } from '../services/syncService'
import { authenticate } from '../services/authService'
import { createUser, deleteUser, listUsers } from '../services/userManagement'

export function registerIpc() {
  secureHandler('auth:logout', () => ({success:true}))
  secureHandler('db:list-users', async (_, {shopId}) => listUsers(await getDatabase(),shopId))
  secureHandler('db:create-user', async (_, input) => createUser(await getDatabase(),input))
  secureHandler('db:delete-user', async (_, {id,shopId,actorId}) => deleteUser(await getDatabase(),id,shopId,actorId))
  secureHandler('db:get-products', async (_, {shopId,includeInactive}) => await productRepo.getByShopId(shopId,includeInactive))
  secureHandler('db:get-product-by-barcode', async (_, { shopId, barcode }) => await productRepo.getByBarcode(shopId, barcode))
  secureHandler('db:create-product', async (_, request) => {
    const result=createCatalogProduct(await getDatabase(),request)
    syncService.triggerSync()
    return result
  })
  secureHandler('db:upsert-product', async (_, product) => {
    const res = await productRepo.upsert(product)
    syncService.triggerSync()
    return res
  })
  secureHandler('db:get-categories', async (_, shopId: string) => await categoryRepo.getByShopId(shopId))
  secureHandler('db:upsert-category', async (_, category) => {
    const res = await categoryRepo.upsert(category)
    syncService.triggerSync()
    return res
  })
  secureHandler('db:get-shop-current', async (_, {shopId}) => getShop(await getDatabase(),shopId))
  secureHandler('db:update-shop-current', async (_, input) => {
    const result=updateShop(await getDatabase(),input.shopId,input)
    syncService.triggerSync()
    return result
  })

  secureHandler('db:get-next-order-no', async (_, { shopId, branchCode, terminalId }) =>
    await orderRepo.getNextOrderNumber(shopId, branchCode, terminalId)
  )
  secureHandler('db:create-order', async (_, orderData) => {
    const res = await orderRepo.createOrderTransaction(orderData)
    syncService.triggerSync()
    return res
  })
  secureHandler('db:get-daily-summary', async (_, { shopId, dateStr }) => await orderRepo.getDailySummary(shopId, dateStr))
  secureHandler('db:get-orders', async (_, params: { shopId?: string; limit?: number; dateStr?: string } = {}) =>
    await orderRepo.getByShop(params.shopId, params.limit, params.dateStr)
  )
  secureHandler('db:get-analytics', async (_, params) => await orderRepo.getAnalytics(params))

  secureHandler('db:get-low-stock', async (_, shopId: string) => await inventoryRepo.getLowStock(shopId))
  secureHandler('db:record-stock-movement', async (_, movement) => {
    const res = await inventoryRepo.recordMovement(movement)
    syncService.triggerSync()
    return res
  })
  secureHandler('db:save-inventory-operation', async (_, request) => {
    const result = saveInventoryOperation(await getDatabase(), request)
    syncService.triggerSync()
    return result
  })
  secureHandler('db:get-stock-purchases', async (_, params) => await inventoryRepo.getStockPurchases(params))

  secureHandler('backup:run', async () => createLocalBackup(await getDatabase()))
  secureHandler('backup:list', async () => listLocalBackups(await getDatabase()))

  // Suppliers Management IPC Handlers
  secureHandler('db:get-suppliers', async (_, {shopId}) => await suppliersRepo.getAll(shopId))
  secureHandler('db:create-supplier', async (_, data) => {
    const res = await suppliersRepo.create(data)
    syncService.triggerSync()
    return res
  })
  secureHandler('db:update-supplier', async (_, { id, data }) => {
    const res = await suppliersRepo.update(id, data)
    syncService.triggerSync()
    return res
  })
  secureHandler('db:delete-supplier', async (_, {id, shopId}) => {
    const res = await suppliersRepo.delete(id, shopId)
    syncService.triggerSync()
    return res
  })

  // Expenses Management IPC Handlers
  secureHandler('db:get-expenses', async (_, params) => await expenseRepo.getAll(params))
  secureHandler('db:get-expense-by-id', async (_, {id, shopId}) => await expenseRepo.getById(id, shopId))
  secureHandler('db:create-expense', async (_, expenseData) => {
    const res = await expenseRepo.create(expenseData)
    syncService.triggerSync()
    return res
  })
  secureHandler('db:update-expense', async (_, { id, data }) => {
    const res = await expenseRepo.update(id, data)
    syncService.triggerSync()
    return res
  })
  secureHandler('db:delete-expense', async (_, {id, shopId}) => {
    await expenseRepo.delete(id, shopId)
    syncService.triggerSync()
    return { success: true }
  })
  secureHandler('db:get-expense-summary', async (_, params) => await expenseRepo.getSummary(params))

  // Cash Session (Opening Float) IPC Handlers
  secureHandler('db:get-today-cash-session', async (_, {terminalId,shopId}) =>
    await cashSessionRepo.getTodaySession(terminalId || 'T1',shopId)
  )
  secureHandler('db:get-cash-session-by-date', async (_, { date, terminalId, shopId }) =>
    await cashSessionRepo.getByDate(date, terminalId || 'T1',shopId)
  )
  secureHandler('db:create-cash-session', async (_, data) => {
    const res = await cashSessionRepo.create(data)
    syncService.triggerSync()
    return res
  })
  secureHandler('db:get-recent-cash-sessions', async (_, {limit,shopId}) =>
    await cashSessionRepo.getRecent(limit || 30,shopId)
  )

  secureHandler('auth:login-email', (_, input) => authenticate(input))

  secureHandler('printer:print-receipt', (_, { data, printerName }: any) => printService.printReceipt(data, printerName))
  secureHandler('printer:print-expense-voucher', (_, { data, printerName }: any) => printService.printExpenseVoucher(data, printerName))

  secureHandler('image:select-dialog', () => imageService.selectImageDialog())
  secureHandler('image:save', (_, sourcePath) => imageService.saveProductImage(sourcePath))
  secureHandler('image:save-base64', (_, { base64Data, prefix }) => imageService.saveBase64Image(base64Data, prefix))

  secureHandler('sync:pending-count', async () => await syncService.getPendingCount())
  secureHandler('sync:status', async () => syncService.getStatus())
  secureHandler('backup:connect', async (_, {email,password}) => {const result=await connectCloudBackup(email,password);await syncService.invalidateCheckpoint();return result})
  secureHandler('backup:disconnect', async () => {const result=await disconnectCloudBackup();await syncService.invalidateCheckpoint();return result})
  secureHandler('sync:trigger', async () => {
    return await syncService.processSyncQueue()
  })
  secureHandler('app:get-api-url', () => 'http://127.0.0.1:5292')
  secureHandler('app:get-version', () => app.getVersion())
}

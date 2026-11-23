import type { ShopDto, UpdateShopRequest } from '../shared/shop'
import type { ProductRecord, ProductWrite, ProductCreateInput } from '../shared/catalog'
import type { InventoryOperationRequest, InventoryOperationResult } from '../shared/inventory'
import type { CloudBackupStatus } from './services/backupCoordinator'
import type { BackupResult } from '../shared/backup'
import type { SupplierDto, SupplierInput } from '../shared/suppliers'
import { contextBridge, ipcRenderer } from 'electron'

// Custom APIs for renderer
export interface ElectronAPI {
  getCloudBackupStatus: () => Promise<CloudBackupStatus>
  connectCloudBackup: (data: {email:string;password:string}) => Promise<{success:boolean}>
  disconnectCloudBackup: () => Promise<{success:boolean}>
  runBackup: () => Promise<BackupResult>
  listBackups: () => Promise<string[]>
  // Database Operations
  getCurrentShop: () => Promise<ShopDto>
  updateCurrentShop: (data: UpdateShopRequest) => Promise<ShopDto>
  getNextOrderNumber: (data: any) => Promise<string>
  createOrder: (data: any) => Promise<any>
  getOrders: (data: any) => Promise<any[]>
  getAnalytics: (data: any) => Promise<any>
  loginEmail: (data: {email: string; password: string}) => Promise<any>
  logout: () => Promise<void>
  getProducts: (shopId?: string, includeInactive?: boolean) => Promise<ProductRecord[]>
  getProductByBarcode: (params: { shopId?: string; barcode: string }) => Promise<ProductRecord | undefined>
  createProduct: (product: ProductCreateInput) => Promise<ProductRecord>
  upsertProduct: (product: ProductWrite) => Promise<ProductRecord>
  getCategories: (shopId?: string) => Promise<any[]>
  upsertCategory: (category: any) => Promise<void>
  
  // Suppliers Management
  getSuppliers: () => Promise<SupplierDto[]>
  createSupplier: (data: SupplierInput) => Promise<SupplierDto>
  updateSupplier: (id: string, data: SupplierInput) => Promise<SupplierDto>
  deleteSupplier: (id: string) => Promise<boolean>

  // Stock Movement & Purchases
  getStockPurchases: (params?: any) => Promise<any[]>
  saveInventoryOperation: (request: InventoryOperationRequest) => Promise<InventoryOperationResult>
  recordStockMovement: (movement: any) => Promise<any>

  // Expenses Management
  getExpenses: (params?: any) => Promise<any[]>
  getExpenseById: (id: string) => Promise<any>
  createExpense: (expense: any) => Promise<any>
  updateExpense: (id: string, expense: any) => Promise<any>
  deleteExpense: (id: string) => Promise<{ success: boolean }>
  getExpenseSummary: (params?: any) => Promise<any>
  printExpenseVoucher: (data: any, printerName?: string) => Promise<{ success: boolean; message?: string; printerUsed?: string }>

  // Cash Session (Opening Float)
  getTodayCashSession: (terminalId?: string) => Promise<any | null>
  getCashSessionByDate: (date: string, terminalId?: string) => Promise<any | null>
  createCashSession: (data: { openingFloat: number; shopId?: string; cashierId?: string; cashierName?: string; terminalId?: string; notes?: string }) => Promise<any>
  getRecentCashSessions: (limit?: number) => Promise<any[]>

  listUsers: () => Promise<any[]>
  createUser: (input: {username:string;role:'owner'|'cashier'|'staff';password:string;shopId:string}) => Promise<any>
  deleteUser: (id:string) => Promise<void>

  // Hardware & Printing
  printReceipt: (receiptData: any, printerName?: string) => Promise<{ success: boolean; message?: string; printerUsed?: string }>
  
  // Image Storage (AppData)
  saveProductImage: (sourceFilePath: string) => Promise<{ success: boolean; relativePath?: string; error?: string }>
  saveBase64Image: (base64Data: string, prefix?: string) => Promise<{ success: boolean; relativePath?: string; error?: string }>
  selectImageDialog: () => Promise<string | null>
  
  // Sync & Cloud
  getPendingSyncCount: () => Promise<number>
  triggerSync: () => Promise<{ success: boolean; count?: number; error?: string }>
  
  // Local .NET API Info
  getApiUrl: () => Promise<string>
  getAppVersion: () => Promise<string>
}

const electronAPI: ElectronAPI = {
  getCloudBackupStatus: () => ipcRenderer.invoke('sync:status'),
  connectCloudBackup: data => ipcRenderer.invoke('backup:connect',data),
  disconnectCloudBackup: () => ipcRenderer.invoke('backup:disconnect'),
  runBackup: () => ipcRenderer.invoke('backup:run'),
  listBackups: () => ipcRenderer.invoke('backup:list'),
  getCurrentShop: () => ipcRenderer.invoke('db:get-shop-current'),
  updateCurrentShop: data => ipcRenderer.invoke('db:update-shop-current',data),
  getNextOrderNumber: (data) => ipcRenderer.invoke('db:get-next-order-no', data),
  createOrder: (data) => ipcRenderer.invoke('db:create-order', data),
  getOrders: (data) => ipcRenderer.invoke('db:get-orders', data),
  getAnalytics: (data) => ipcRenderer.invoke('db:get-analytics', data),
  loginEmail: (data) => ipcRenderer.invoke('auth:login-email', data),
  logout: () => ipcRenderer.invoke('auth:logout'),
  getProducts: (shopId, includeInactive = false) => ipcRenderer.invoke('db:get-products', {shopId,includeInactive}),
  getProductByBarcode: (params) => ipcRenderer.invoke('db:get-product-by-barcode', params),
  createProduct: product => ipcRenderer.invoke('db:create-product',product),
  upsertProduct: (product) => ipcRenderer.invoke('db:upsert-product', product),
  getCategories: (shopId) => ipcRenderer.invoke('db:get-categories', shopId),
  upsertCategory: (category) => ipcRenderer.invoke('db:upsert-category', category),

  // Suppliers
  getSuppliers: () => ipcRenderer.invoke('db:get-suppliers'),
  createSupplier: (data) => ipcRenderer.invoke('db:create-supplier', data),
  updateSupplier: (id, data) => ipcRenderer.invoke('db:update-supplier', { id, data }),
  deleteSupplier: (id) => ipcRenderer.invoke('db:delete-supplier', id),

  // Stock Movements & Purchases
  getStockPurchases: (params) => ipcRenderer.invoke('db:get-stock-purchases', params),
  saveInventoryOperation: (request) => ipcRenderer.invoke('db:save-inventory-operation', request),
  recordStockMovement: (movement) => ipcRenderer.invoke('db:record-stock-movement', movement),

  // Expenses
  getExpenses: (params) => ipcRenderer.invoke('db:get-expenses', params),
  getExpenseById: (id) => ipcRenderer.invoke('db:get-expense-by-id', id),
  createExpense: (expense) => ipcRenderer.invoke('db:create-expense', expense),
  updateExpense: (id, expense) => ipcRenderer.invoke('db:update-expense', { id, data: expense }),
  deleteExpense: (id) => ipcRenderer.invoke('db:delete-expense', id),
  getExpenseSummary: (params) => ipcRenderer.invoke('db:get-expense-summary', params),
  printExpenseVoucher: (data, printerName) => ipcRenderer.invoke('printer:print-expense-voucher', { data, printerName }),

  // Cash Sessions
  getTodayCashSession: (terminalId) => ipcRenderer.invoke('db:get-today-cash-session', terminalId),
  getCashSessionByDate: (date, terminalId) => ipcRenderer.invoke('db:get-cash-session-by-date', { date, terminalId }),
  createCashSession: (data) => ipcRenderer.invoke('db:create-cash-session', data),
  getRecentCashSessions: (limit) => ipcRenderer.invoke('db:get-recent-cash-sessions', limit),

  listUsers: () => ipcRenderer.invoke('db:list-users'),
  createUser: (input) => ipcRenderer.invoke('db:create-user', input),
  deleteUser: (id) => ipcRenderer.invoke('db:delete-user', {id}),
  printReceipt: (receiptData, printerName) => ipcRenderer.invoke('printer:print-receipt', { data: receiptData, printerName }),
  saveProductImage: (sourceFilePath) => ipcRenderer.invoke('image:save', sourceFilePath),
  saveBase64Image: (base64Data, prefix) => ipcRenderer.invoke('image:save-base64', { base64Data, prefix }),
  selectImageDialog: () => ipcRenderer.invoke('image:select-dialog'),
  getPendingSyncCount: () => ipcRenderer.invoke('sync:pending-count'),
  triggerSync: () => ipcRenderer.invoke('sync:trigger'),
  getApiUrl: () => ipcRenderer.invoke('app:get-api-url'),
  getAppVersion: () => ipcRenderer.invoke('app:get-version')
}

// Use `contextBridge` to expose Electron APIs safely
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electronAPI', electronAPI)
  } catch (error) {
    console.error('Failed to expose electronAPI:', error)
  }
}

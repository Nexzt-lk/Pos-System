import { startLocalBackups, stopLocalBackups } from './services/localBackupScheduler'
import { registerIpc } from './ipc/registerIpc'
import { app, BrowserWindow, Menu, dialog } from 'electron'
import path from 'path'
import { getDatabase } from './db/database'
import { setupImageProtocol } from './services/imageService'
import { syncService } from './services/syncService'
import fs from 'fs'

let mainWindow: BrowserWindow | null = null

// Completely disable Electron default application menu bar to prevent F10 / Alt from capturing focus
Menu.setApplicationMenu(null)

// Both development and packaged windows share one database owner.
{
  const gotTheLock = app.requestSingleInstanceLock()
  if (!gotTheLock) {
    app.quit()
  } else {
    app.on('second-instance', () => {
      if (mainWindow) {
        if (mainWindow.isMinimized()) mainWindow.restore()
        mainWindow.focus()
      }
    })
  }
}

const createWindow = async () => {

  const preloadPath = fs.existsSync(path.join(__dirname, '../preload/preload.js'))
    ? path.join(__dirname, '../preload/preload.js')
    : path.join(__dirname, '../preload/index.js')

  const iconPath = fs.existsSync(path.join(process.resourcesPath || '', 'icon.ico'))
    ? path.join(process.resourcesPath || '', 'icon.ico')
    : fs.existsSync(path.join(__dirname, '../../build/icon.ico'))
    ? path.join(__dirname, '../../build/icon.ico')
    : path.join(__dirname, '../../build/icon.png')

  mainWindow = new BrowserWindow({
    width: 1366,
    height: 768,
    minWidth: 1024,
    minHeight: 600,
    backgroundColor: '#f8fafc',
    autoHideMenuBar: true,
    title: 'Nexzt POS',
    icon: iconPath,
    webPreferences: {
      preload: preloadPath,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  // Ensure window menu is stripped so F10 doesn't focus menu bar on Windows
  mainWindow.setMenu(null)
  if (mainWindow.removeMenu) {
    mainWindow.removeMenu()
  }

  mainWindow.webContents.setWindowOpenHandler(() => ({action:'deny'}))
  mainWindow.webContents.on('will-navigate', event => event.preventDefault())
  mainWindow.webContents.session.setPermissionRequestHandler((_contents,_permission,callback)=>callback(false))
  mainWindow.maximize()

  const devServerUrl = process.env['ELECTRON_RENDERER_URL'] || process.env.VITE_DEV_SERVER_URL
  if (devServerUrl) {
    console.log(`[Electron] Loading Live Dev Server URL: ${devServerUrl}`)
    mainWindow.loadURL(devServerUrl)
  } else {
    console.log(`[Electron] Loading Production Bundled File: ${path.join(__dirname, '../renderer/index.html')}`)
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

  startLocalBackups()
  syncService.startBackgroundSync()
}

app.whenReady().then(async () => {
  setupImageProtocol()

  // Initialize SQLite database
  await getDatabase()

  // Register IPC Handlers
  registerIpc()

  await createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
}).catch(error => { dialog.showErrorBox('POS could not start', error instanceof Error ? error.message : 'Database startup failed'); app.quit() })

app.on('window-all-closed', () => {
  stopLocalBackups()
  syncService.stopBackgroundSync()
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

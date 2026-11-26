import { registerIpc } from './ipc/registerIpc'
import { app, BrowserWindow, Menu, dialog } from 'electron'
import path from 'path'
import fs from 'fs'
import { setupImageProtocol } from './services/imageService'
import { API_ORIGIN, startApi, stopApi } from './services/apiHost'

let mainWindow: BrowserWindow | null = null

// Completely disable Electron default application menu bar to prevent F10 / Alt from capturing focus
Menu.setApplicationMenu(null)

// One window per computer. The POS service (.NET API) is the only program that opens the database.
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

const loadingPage = 'data:text/html;charset=utf-8,' + encodeURIComponent(
  '<body style="margin:0;display:grid;place-items:center;height:100vh;font-family:Segoe UI,sans-serif;background:#f8fafc;color:#334155">' +
  '<div style="text-align:center"><h2>Nexzt POS</h2><p>Starting the POS service…</p></div></body>')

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
  await mainWindow.loadURL(loadingPage)
}

// Development uses the Vite server (it proxies /api to the service); a packaged app uses the screens the
// service itself serves, so the login cookie and every request share one origin.
const screensUrl = () => process.env['ELECTRON_RENDERER_URL'] || process.env.VITE_DEV_SERVER_URL || API_ORIGIN + '/'

app.whenReady().then(async () => {
  if (!gotTheLock) return
  setupImageProtocol()
  registerIpc()
  await createWindow()
  await startApi()
  console.log(`[Electron] Loading screens from ${screensUrl()}`)
  await mainWindow?.loadURL(screensUrl())

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow().then(() => mainWindow?.loadURL(screensUrl()))
  })
}).catch(async error => {
  dialog.showErrorBox('POS could not start', error instanceof Error ? error.message : 'The POS service failed to start')
  await stopApi()
  app.quit()
})

let stopping = false
app.on('before-quit', event => {
  if (stopping) return
  stopping = true
  event.preventDefault()
  void stopApi().finally(() => app.quit())
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

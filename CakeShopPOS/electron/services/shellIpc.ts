import { ipcMain, BrowserWindow, IpcMainInvokeEvent } from 'electron'
import { validateIpcPayload } from './ipcValidation'

// Only features that need this computer (printer, image files, app info) go through the desktop shell. No
// data or database access is reachable from here; the screens get all data from the API.
export function shellHandler(channel: string, handler: (event: IpcMainInvokeEvent, input: any) => unknown) {
  ipcMain.handle(channel, async (event, input: unknown) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    if (!window || event.senderFrame !== event.sender.mainFrame) throw new Error('Untrusted IPC sender')
    const url = event.senderFrame.url
    // Our own pages only: the API-served screens or the local development server.
    if (url !== window.webContents.getURL() || !/^http:\/\/(localhost|127\.0\.0\.1):\d+\//.test(url)) throw new Error('Untrusted IPC origin')
    if (channel.startsWith('printer:') || channel.startsWith('image:')) {
      if (JSON.stringify(input ?? null).length > (channel === 'image:save-base64' ? 14_700_000 : 1_000_000)) throw new Error('Request is too large')
      validateIpcPayload(channel, input)
    }
    return handler(event, input)
  })
}

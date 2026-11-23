import { BrowserWindow } from 'electron'

import type { ReceiptPrintData, ExpenseVoucherPrintData } from '../../shared/printing'
export type { ReceiptPrintData, ExpenseVoucherPrintData } from '../../shared/printing'
import { receiptHtml, expenseVoucherHtml } from './printTemplates'

export const printService = {
  printReceipt: async (data: ReceiptPrintData, preferredPrinter?: string): Promise<{ success: boolean; message?: string; printerUsed?: string }> => {
    try {
      console.log(`[PrintService] Initiating thermal print for order #${data.orderNo}...`)

      const html = receiptHtml(data)

      // 2. Create Hidden Offscreen Window
      const printWin = new BrowserWindow({
        width: 320,
        height: 600,
        show: false,
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true, sandbox: true, javascript: false
        }
      })

      printWin.webContents.setWindowOpenHandler(() => ({action:'deny'}))
      printWin.webContents.on('will-navigate',event=>event.preventDefault())
      await printWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`)

      // 3. Detect System Printer
      const systemPrinters = await printWin.webContents.getPrintersAsync()
      let deviceName = preferredPrinter

      if (!deviceName) {
        // Look for thermal printer match: xp, pos, receipt, thermal
        const thermalMatch = systemPrinters.find(p => /xp|pos|thermal|receipt|bixolon|epson/i.test(p.name))
        if (thermalMatch) {
          deviceName = thermalMatch.name
        } else {
          const defaultPrinter = systemPrinters.find(p => p.isDefault)
          if (defaultPrinter) {
            deviceName = defaultPrinter.name
          }
        }
      }

      console.log(`[PrintService] Selected target printer: "${deviceName || 'System Default'}" (Total printers found: ${systemPrinters.length})`)

      return new Promise((resolve) => {
        printWin.webContents.print(
          {
            silent: true,
            printBackground: true,
            deviceName: deviceName || undefined,
            margins: { marginType: 'none' }
          },
          (success, failureReason) => {
            try {
              if (!printWin.isDestroyed()) printWin.close()
            } catch (_) {}

            if (success) {
              console.log(`[PrintService] ✅ Successfully printed receipt to: ${deviceName || 'Default'}`)
              resolve({ success: true, printerUsed: deviceName || 'Default' })
            } else {
              console.warn(`[PrintService] ⚠️ Print completed with notice:`, failureReason)
              resolve({ success: false, message: failureReason || 'Printer error', printerUsed: deviceName })
            }
          }
        )
      })
    } catch (err: any) {
      console.error('[PrintService] Error executing print:', err)
      return { success: false, message: err.message }
    }
  },

  printExpenseVoucher: async (
    data: ExpenseVoucherPrintData,
    preferredPrinter?: string
  ): Promise<{ success: boolean; message?: string; printerUsed?: string }> => {
    try {
      console.log(`[PrintService] Printing petty cash voucher #${data.voucherNo}...`)

      const html = expenseVoucherHtml(data)

      const printWin = new BrowserWindow({
        show: false,
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true, sandbox: true, javascript: false
        }
      })

      printWin.webContents.setWindowOpenHandler(() => ({action:'deny'}))
      printWin.webContents.on('will-navigate',event=>event.preventDefault())
      await printWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`)

      const printers = await printWin.webContents.getPrintersAsync()
      let deviceName = ''

      if (preferredPrinter && preferredPrinter !== 'default') {
        const found = printers.find(
          (p) => p.name.toLowerCase() === preferredPrinter.toLowerCase() || p.displayName?.toLowerCase() === preferredPrinter.toLowerCase()
        )
        if (found) deviceName = found.name
      }

      if (!deviceName) {
        const defaultPrinter = printers.find((p) => p.isDefault)
        if (defaultPrinter) deviceName = defaultPrinter.name
      }

      return new Promise((resolve) => {
        printWin.webContents.print(
          {
            silent: true,
            printBackground: true,
            deviceName: deviceName || undefined,
            margins: { marginType: 'none' }
          },
          (success, failureReason) => {
            try {
              printWin.close()
            } catch (_) {}

            if (success) {
              resolve({ success: true, printerUsed: deviceName || 'Default' })
            } else {
              resolve({ success: false, message: failureReason || 'Printer error', printerUsed: deviceName })
            }
          }
        )
      })
    } catch (err: any) {
      console.error('[PrintService] Error printing expense voucher:', err)
      return { success: false, message: err.message }
    }
  }
}

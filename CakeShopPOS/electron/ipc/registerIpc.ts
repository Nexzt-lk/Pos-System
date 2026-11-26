import { app } from 'electron'
import { imageService } from '../services/imageService'
import { shellHandler } from '../services/shellIpc'
import { printService } from '../services/printService'
import { API_ORIGIN } from '../services/apiHost'

// The desktop shell only offers what the browser cannot: local printers, image files and app info.
export function registerIpc() {
  shellHandler('printer:print-receipt', (_, { data, printerName }: any) => printService.printReceipt(data, printerName))
  shellHandler('printer:print-expense-voucher', (_, { data, printerName }: any) => printService.printExpenseVoucher(data, printerName))

  shellHandler('image:select-dialog', () => imageService.selectImageDialog())
  shellHandler('image:save', (_, sourcePath) => imageService.saveProductImage(sourcePath))
  shellHandler('image:save-base64', (_, { base64Data, prefix }) => imageService.saveBase64Image(base64Data, prefix))

  shellHandler('app:get-api-url', () => API_ORIGIN)
  shellHandler('app:get-version', () => app.getVersion())
}

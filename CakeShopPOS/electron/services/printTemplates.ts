import type { ReceiptPrintData, ExpenseVoucherPrintData } from '../../shared/printing'
export function escapePrintText(value:unknown):string {
  return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!))
}
function safeStrings<T extends object>(value:T):T {
  return Object.fromEntries(Object.entries(value).map(([key,entry])=>[key,typeof entry==='string'?escapePrintText(entry):entry])) as T
}
export function receiptHtml(input:ReceiptPrintData):string {
  if(!input||!Array.isArray(input.items)||input.items.length>200)throw new Error('Invalid receipt')
  const data={...safeStrings(input),items:input.items.map(safeStrings)}
      // Format line items: Name on line 1, Qty x Price and Total on line 2
      const itemsHtml = (data.items || []).map((item) => {
        const qty = item.quantity
        const unitPrice = Number(item.unitPrice) || 0
        const subtotal = Number(item.subtotal) || 0
        return `
          <div class="item-block">
            <div class="item-title bold">${item.name}</div>
            <div class="item-sub-row">
              <span class="item-calc">${qty} &times; Rs. ${unitPrice.toFixed(2)}</span>
              <span class="item-subtotal bold">Rs. ${subtotal.toFixed(2)}</span>
            </div>
          </div>
        `
      }).join('')

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
          <title>Receipt ${data.orderNo}</title>
          <style>
            @page {
              margin: 0;
              size: 80mm auto;
            }
            * {
              box-sizing: border-box;
            }
            body {
              margin: 0;
              padding: 4px 6px 14px 6px;
              font-family: 'Courier New', Courier, 'Noto Sans Sinhala', monospace, sans-serif;
              font-size: 13px;
              line-height: 1.35;
              color: #000;
              background: #fff;
              width: 76mm;
            }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .bold { font-weight: bold; }
            .title {
              font-size: 18px;
              font-weight: 900;
              letter-spacing: 0.5px;
              margin-bottom: 3px;
            }
            .subtitle {
              font-size: 12px;
              color: #222;
              margin-bottom: 2px;
            }
            .divider {
              border-bottom: 1px dashed #000;
              margin: 6px 0;
            }
            .double-divider {
              border-bottom: 2px solid #000;
              margin: 6px 0;
            }
            .row {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              margin-bottom: 3px;
            }
            .item-block {
              margin-bottom: 6px;
              padding-bottom: 2px;
            }
            .item-title {
              font-size: 13px;
              word-break: break-word;
              line-height: 1.3;
            }
            .item-sub-row {
              display: flex;
              justify-content: space-between;
              font-size: 12px;
              color: #111;
              padding-left: 6px;
              margin-top: 1px;
            }
            .item-calc {
              color: #222;
            }
            .item-subtotal {
              font-size: 13px;
              text-align: right;
            }
            .total-banner {
              display: flex;
              justify-content: space-between;
              font-size: 17px;
              font-weight: 900;
              padding: 3px 0;
            }
            .footer {
              text-align: center;
              font-size: 11px;
              margin-top: 10px;
              line-height: 1.4;
            }
            .footer-note {
              font-weight: bold;
              font-size: 12px;
              margin-bottom: 4px;
            }
            .branding {
              margin-top: 10px;
              padding-top: 6px;
              border-top: 1px solid #000;
              font-size: 12px;
              font-weight: 900;
              letter-spacing: 0.5px;
              text-transform: uppercase;
            }
          </style>
        </head>
        <body>
          <div class="text-center">
            <div class="title">${(data.shopName || 'POS').toUpperCase()}</div>
            ${data.branchName ? `<div class="subtitle">${data.branchName}</div>` : ''}
            ${data.address ? `<div class="subtitle">${data.address}</div>` : ''}
            ${data.phone ? `<div class="subtitle">Tel: ${data.phone}</div>` : ''}
          </div>

          <div class="divider"></div>

          <div class="row">
            <span>Receipt #:</span>
            <span class="bold">${data.orderNo}</span>
          </div>
          <div class="row">
            <span>Date:</span>
            <span>${data.dateTime}</span>
          </div>
          ${data.cashierName ? `<div class="row"><span>Cashier:</span><span class="bold">${data.cashierName}</span></div>` : ''}

          <div class="divider"></div>
          <div class="row bold" style="font-size: 11px; text-transform: uppercase;">
            <span>PRODUCT / QTY &times; PRICE</span>
            <span>TOTAL (LKR)</span>
          </div>
          <div class="divider"></div>

          ${itemsHtml}

          <div class="divider"></div>

          <div class="row">
            <span>Subtotal:</span>
            <span>Rs. ${Number(data.subtotal).toFixed(2)}</span>
          </div>

          ${Number(data.discountAmount) > 0 ? `
            <div class="row">
              <span>Discount:</span>
              <span>-Rs. ${Number(data.discountAmount).toFixed(2)}</span>
            </div>
          ` : ''}

          ${Number(data.taxAmount) > 0 ? `
            <div class="row">
              <span>Tax:</span>
              <span>Rs. ${Number(data.taxAmount).toFixed(2)}</span>
            </div>
          ` : ''}

          <div class="double-divider"></div>

          <div class="total-banner">
            <span>NET TOTAL:</span>
            <span>Rs. ${Number(data.totalAmount).toFixed(2)}</span>
          </div>

          <div class="double-divider"></div>

          <div class="row">
            <span>Payment (${data.paymentMethod || 'CASH'}):</span>
            <span class="bold">Rs. ${Number(data.totalAmount).toFixed(2)}</span>
          </div>

          ${Number(data.cashGiven) > 0 ? `
            <div class="row">
              <span>Cash Tendered:</span>
              <span>Rs. ${Number(data.cashGiven).toFixed(2)}</span>
            </div>
          ` : ''}

          ${Number(data.changeGiven) > 0 ? `
            <div class="row bold">
              <span>Change Returned:</span>
              <span>Rs. ${Number(data.changeGiven).toFixed(2)}</span>
            </div>
          ` : ''}

          <div class="divider"></div>

          <div class="footer">
            <div class="footer-note">${data.footerNote || 'Thank you for visiting Wasana Cake! 🎂'}</div>
            <div>Please retain this receipt for warranty / queries.</div>
            <div class="branding">Software By Nexzt.lk</div>
          </div>
        </body>
        </html>
      `

  return html
}
export function expenseVoucherHtml(input:ExpenseVoucherPrintData):string {
  const data=safeStrings(input)
      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
          <title>Expense Voucher ${data.voucherNo}</title>
          <style>
            @page {
              margin: 0;
              size: 80mm auto;
            }
            * {
              box-sizing: border-box;
            }
            body {
              margin: 0;
              padding: 6px 8px 16px 8px;
              font-family: 'Courier New', Courier, 'Noto Sans Sinhala', monospace, sans-serif;
              font-size: 13px;
              line-height: 1.35;
              color: #000;
              background: #fff;
              width: 76mm;
            }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .bold { font-weight: bold; }
            .title {
              font-size: 16px;
              font-weight: 900;
              letter-spacing: 0.5px;
              margin-bottom: 2px;
            }
            .badge-voucher {
              display: inline-block;
              border: 1.5px solid #000;
              padding: 2px 8px;
              font-size: 12px;
              font-weight: 900;
              letter-spacing: 1px;
              margin: 5px 0;
            }
            .divider {
              border-bottom: 1px dashed #000;
              margin: 6px 0;
            }
            .double-divider {
              border-bottom: 2px solid #000;
              margin: 6px 0;
            }
            .row {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              margin-bottom: 4px;
            }
            .amount-box {
              border: 1.5px solid #000;
              padding: 6px 8px;
              margin: 8px 0;
              text-align: center;
            }
            .amount-title {
              font-size: 11px;
              font-weight: bold;
              text-transform: uppercase;
            }
            .amount-val {
              font-size: 18px;
              font-weight: 900;
              margin-top: 2px;
            }
            .sign-area {
              margin-top: 20px;
              padding-top: 4px;
            }
            .sign-line {
              border-bottom: 1px solid #000;
              height: 22px;
              margin-bottom: 3px;
            }
            .footer {
              text-align: center;
              font-size: 11px;
              margin-top: 12px;
              color: #333;
            }
          </style>
        </head>
        <body>
          <div class="text-center">
            <div class="title">${data.shopName || 'POS'}</div>
            ${data.branchName ? `<div style="font-size: 11px;">${data.branchName}</div>` : ''}
            ${data.address ? `<div style="font-size: 10px; color: #222;">${data.address}</div>` : ''}
            ${data.phone ? `<div style="font-size: 10px; color: #222;">Tel: ${data.phone}</div>` : ''}
            <div><span class="badge-voucher">PETTY CASH VOUCHER</span></div>
          </div>

          <div class="divider"></div>

          <div class="row">
            <span>Voucher No:</span>
            <span class="bold">#${data.voucherNo}</span>
          </div>
          <div class="row">
            <span>Date & Time:</span>
            <span>${data.dateTime}</span>
          </div>
          <div class="row">
            <span>Category:</span>
            <span class="bold">${data.category}</span>
          </div>
          <div class="row">
            <span>Paid By / Staff:</span>
            <span>${data.addedBy || 'Counter Cashier'}</span>
          </div>

          <div class="divider"></div>

          <div style="font-size: 11px; font-weight: bold; margin-bottom: 2px;">EXPENSE PURPOSE / DESCRIPTION:</div>
          <div style="font-size: 13px; font-weight: 600; padding: 4px 0; word-break: break-word;">
            ${data.description}
          </div>

          <div class="amount-box">
            <div class="amount-title">PAID AMOUNT (LKR)</div>
            <div class="amount-val">Rs. ${Number(data.amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <div style="font-size: 10px; color: #333; margin-top: 2px;">Paid From: Counter Cash Drawer</div>
          </div>

          <div class="sign-area">
            <div class="row" style="align-items: flex-end;">
              <div style="width: 46%;">
                <div class="sign-line"></div>
                <div style="font-size: 10px; text-align: center;">Cashier Signature</div>
              </div>
              <div style="width: 46%;">
                <div class="sign-line"></div>
                <div style="font-size: 10px; text-align: center;">Recipient / Approved</div>
              </div>
            </div>
          </div>

          <div class="footer">
            <div>${data.footerNote || 'Wasana Cake Katugastota · POS Cash Drawer Outflow'}</div>
            <div style="font-size: 9px; color: #666; margin-top: 3px;">Printed: ${new Date().toLocaleTimeString()}</div>
          </div>
        </body>
        </html>
      `

  return html
}

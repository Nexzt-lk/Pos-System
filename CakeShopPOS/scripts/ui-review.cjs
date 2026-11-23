
const fs = require('node:fs'), path = require('node:path')
const root = path.resolve(__dirname, '..')
const output = path.join(require('node:os').tmpdir(), 'nexzt-ui-review')
if (!process.versions.electron) {
  ;(async () => {
    const { createServer } = await import('vite')
    const react = (await import('@vitejs/plugin-react')).default
    const server = await createServer({configFile: false, root, plugins: [react(), {name: 'review-entry', configureServer(server) {
      server.middlewares.use('/__ui_review', async (_req,res) => {
        res.setHeader('Content-Type', 'text/html')
        res.end(await server.transformIndexHtml('/__ui_review', '<html><head></head><body><div id="root"></div><script type="module" src="/tests/ui/review.tsx"></script></body></html>'))
      })
    }}], server: {host: '127.0.0.1', port: 5199, strictPort: true, hmr: {port: 5199}}})
    await server.listen()
    const port = server.httpServer.address().port
    const env = {...process.env, REVIEW_URL: 'http://127.0.0.1:'+port+'/__ui_review'}
    delete env.ELECTRON_RUN_AS_NODE
    const child = require('node:child_process').spawn(require('electron'), [__filename], {env, stdio: 'inherit', windowsHide: true})
    child.on('exit', async code => {await server.close(); process.exitCode = code || 0})
  })().catch(error => {console.error(error);process.exitCode=1})
} else {
  const {app,BrowserWindow,session} = require('electron')
  fs.mkdirSync(output,{recursive:true})
  app.setPath('userData',path.join(output,'electron-profile'))
  const errors=[], warnings=[], checks=[]
  app.whenReady().then(async () => {
    session.defaultSession.webRequest.onBeforeRequest((details,callback) => callback({cancel: !details.url.startsWith(new URL(process.env.REVIEW_URL).origin) && !details.url.startsWith(new URL(process.env.REVIEW_URL).origin.replace('http:', 'ws:')) && !/^(data:|blob:|devtools:)/.test(details.url)}))
    const win = new BrowserWindow({show:false,width:1440,height:1000,webPreferences:{offscreen:true,backgroundThrottling:false,contextIsolation:true,nodeIntegration:false,sandbox:true}})
    win.webContents.on('console-message',(_e,level,text) => {if(text.startsWith("Warning:")) warnings.push(text); else if(level===3) errors.push(text)})
    const run = code => win.webContents.executeJavaScript(code)
    const wait = async condition => {for(let i=0;i<80;i++){if(await run(condition)) return;await new Promise(r=>setTimeout(r,100))}throw Error('Timed out: '+condition)}
    const click = async text => { await run(`(() => { const scope = document.querySelector('[role="dialog"]') || document; const button = [...scope.querySelectorAll("button")].find(b => b.textContent.includes(${JSON.stringify(text)})); if (!button) throw Error("Button missing"); button.click() })()`); await new Promise(r => setTimeout(r, 250)) }
    const shot = async name => {await new Promise(r=>setTimeout(r,400)); fs.writeFileSync(path.join(output,name+'.png'),(await win.webContents.capturePage()).toPNG())}
    try {
      await win.loadURL(process.env.REVIEW_URL)
      await win.webContents.insertCSS('* { animation-duration: 0s !important; transition-duration: 0s !important; }')
      await wait('!!window.review?.reports?.analytics && !window.review.reports.loading')
      await wait('document.body.textContent.includes("Sales & Revenue Analytics")'); await shot('reports')
      for(const type of ['revenue','expenses','profit','inventory','orders','cash']) {
        await run('window.review.reports.setDetailModal('+JSON.stringify(type)+')')
        await wait('document.body.textContent.includes("Export")')
        await shot('detail-'+type)
        await click('CSV')
        await run('window.review.reports.setDetailModal(null)')
        await new Promise(r=>setTimeout(r,100))
        checks.push('Detail '+type+' opened, exported and closed')
      }
      await run('window.review.reports.setShowReportGen(true)')
      await wait('document.body.textContent.includes("Official Report Generator")')
      for(const title of ['Executive P&L','Sales & Invoices','Operating Expenses','Inventory & Stock','Item Sales & Profit']) {
        await click(title);await click('Export CSV')
      }
      await new Promise(r=>setTimeout(r,3200));await shot('generator'); if(await run('document.body.textContent.includes("+94 81 249 2000")')) throw Error('Hardcoded shop contact leaked'); await click('Print Report')
      checks.push('All five generated report previews and exports; print handler')
      await run('window.review.setPage("inventory")')
      await wait('window.review.inventory?.tracked.length > 0')
      await shot('inventory')
      await click('Restock')
      await wait('document.body.textContent.includes("Target Product")')
      await shot('stock-entry')
      await run('window.review.inventory.form.setFieldsValue({quantity: 2, stock_value: 400})')
      await click('Next: Supplier')
      await wait('document.body.textContent.includes("Confirm & Update Stock")')
      await shot('stock-purchase')
      await click('Confirm & Update Stock')
      await wait('window.review.saves.length === 1')
      checks.push('Existing stock receipt advanced and submitted once to fixture transport')
      await run('window.review.inventory.handleOpenMovementModal()')
      await wait('document.body.textContent.includes("Target Product")')
      await run('window.review.inventory.setEntryMode("NEW")')
      await shot('new-product')
      await click('Next: Supplier'); await wait('document.querySelectorAll(".ant-form-item-explain-error").length > 0');
      checks.push('New product required-field validation');
      await run('window.review.inventory.form.setFieldsValue({new_name: "Test Vanilla Cake", new_category_id: "cakes", new_price: 300, new_cost_price: 150, new_quantity: 10})');
      await click('Next: Supplier');await wait('window.review.inventory.modalStep === 1');await click('Confirm & Update Stock');await wait('window.review.saves.length === 2');checks.push('New product opening stock submitted once to fixture transport');
      await run('window.review.inventory.handleOpenMovementModal(); window.review.inventory.setEntryMode("NEW")'); await wait('window.review.inventory.modalStep === 0')
      await win.setSize(1024,768);await shot('new-product-1024')
      const downloads = await run('window.review.downloads'); if(downloads.length !== 11 || new Set(downloads).size !== 11) throw Error('Expected 11 distinct CSV exports: '+JSON.stringify(downloads));
      if(errors.length) throw Error('Renderer errors: '+errors.join('\n'))
      fs.writeFileSync(path.join(output,'results.json'),JSON.stringify({checks,errors,warnings,downloads:await run('window.review.downloads'),printCalls:await run('window.review.printCalls')},null,2))
      console.log(JSON.stringify({checks,output},null,2));app.exit(0)
    } catch(error) {console.error(error);console.error(errors);await shot('failure');fs.writeFileSync(path.join(output,'failure.txt'),String(error)+'\n'+errors.join('\n'));app.exit(1)}
  })
}

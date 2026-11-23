import { app, dialog, protocol, net } from 'electron'
import path from 'path'
import fs from 'fs'
import { randomUUID } from 'crypto'
import { pathToFileURL } from 'url'
import { resolveImage, imageExtension } from './imagePaths'
import { atomicWrite } from '../db/atomicFile'
const selected=new Map<string,number>()
export const setupImageProtocol=()=>{
  protocol.handle('app-images',request=>{
    const encoded=request.url.replace(/^app-images:\/\/\/?/,'')
    const roots=[path.join(app.getPath('userData'),'images'),path.join(process.resourcesPath||'','images'),path.join(app.getAppPath(),'public','images')]
    for(const root of roots){const target=resolveImage(root,encoded);if(target&&fs.existsSync(target))return net.fetch(pathToFileURL(target).href)}
    return new Response('Not Found',{status:404})
  })
}
function save(bytes:Buffer){
  const ext=imageExtension(bytes),relativePath='products/'+randomUUID()+ext
  atomicWrite(path.join(app.getPath('userData'),'images',relativePath),bytes)
  return {success:true,relativePath}
}
export const imageService={
  selectImageDialog:async():Promise<string|null>=>{
    const result=await dialog.showOpenDialog({properties:['openFile'],filters:[{name:'Images',extensions:['jpg','jpeg','png','webp']}]})
    if(result.canceled||!result.filePaths.length)return null
    const file=fs.realpathSync(result.filePaths[0]);selected.set(file,Date.now()+60_000);return file
  },
  saveProductImage:(sourcePath:string)=>{
    if(typeof sourcePath!=='string')throw new Error('Select an image first')
    const file=fs.realpathSync(sourcePath),expiry=selected.get(file)
    selected.delete(file)
    if(!expiry||expiry<Date.now())throw new Error('Select the image using the file dialog first')
    if(fs.statSync(file).size>10*1024*1024)throw new Error('Image exceeds 10 MB')
    return save(fs.readFileSync(file))
  },
  saveBase64Image:(data:string,_prefix='product')=>{
    if(typeof data!=='string'||data.length>14*1024*1024)throw new Error('Invalid image')
    const match=data.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/)
    if(!match)throw new Error('Only PNG, JPEG and WebP images are supported')
    return save(Buffer.from(match[2],'base64'))
  }
}

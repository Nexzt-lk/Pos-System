import path from 'path'
import fs from 'fs'
const extensions=new Set(['.jpg','.jpeg','.png','.webp'])
export function resolveImage(root:string,encoded:string):string|null {
  let decoded:string
  try{decoded=decodeURIComponent(encoded)}catch{return null}
  if(decoded.includes('\0')||decoded.includes('\\')||decoded.includes(':')||decoded.split('/').includes('..')||path.isAbsolute(decoded))return null
  if(!extensions.has(path.extname(decoded).toLowerCase()))return null
  const base=path.resolve(root),target=path.resolve(base,decoded)
  const relative=path.relative(base,target)
  if(!relative||relative.startsWith('..')||path.isAbsolute(relative))return null
  if(fs.existsSync(target)){
    const real=fs.realpathSync(target),realBase=fs.realpathSync(base),rel=path.relative(realBase,real)
    if(!rel||rel.startsWith('..')||path.isAbsolute(rel)||!fs.statSync(real).isFile())return null
    return real
  }
  return target
}
export function imageExtension(bytes:Buffer):string {
  if(bytes.length<12||bytes.length>10*1024*1024)throw new Error('Image size must be below 10 MB')
  if(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return '.png'
  if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return '.jpg'
  if(bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP')return '.webp'
  throw new Error('Only PNG, JPEG and WebP images are supported')
}

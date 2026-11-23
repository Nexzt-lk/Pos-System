import fs from 'fs'
import path from 'path'
import { createHash } from 'crypto'
import type { Readable } from 'stream'
import axios from 'axios'
import { cloudBackupSession } from './cloudBackupAuth'
async function checksum(stream:Readable):Promise<string> {
  const hash=createHash('sha256')
  try {for await(const chunk of stream)hash.update(chunk);return hash.digest('hex')} finally {stream.destroy()}
}
export async function uploadBackupFile(filePath:string,sessionProvider=cloudBackupSession,http=axios):Promise<void> {
  const metadata=JSON.parse(fs.readFileSync(filePath+'.json','utf8')) as {format:number;size:number;sha256:string}
  if(metadata.format!==1||metadata.size!==fs.statSync(filePath).size||metadata.sha256!==await checksum(fs.createReadStream(filePath))) throw new Error('Local backup checksum failed; cloud upload stopped')
  const session=await sessionProvider()
  const prefix=session.userId+'/'+path.basename(filePath)
  for(const suffix of ['', '.json']) {
    const file=filePath+suffix,url=session.url+'/storage/v1/object/pos-backups/'+prefix+suffix
    const headers={apikey:session.key,Authorization:'Bearer '+session.token}
    const stream=fs.createReadStream(file)
    try {
      await http.post(url,stream,{headers:{...headers,'Content-Type':suffix?'application/json':'application/octet-stream','Content-Length':fs.statSync(file).size,'x-upsert':'false'},
        timeout:120000,signal:AbortSignal.timeout(120000),maxRedirects:0,maxBodyLength:Infinity})
    } catch(failure) {
      // A previous attempt may have stored the database before its response or sidecar failed.
      // Verify the existing bytes before treating an immutable-object conflict as success.
      const duplicate=axios.isAxiosError(failure)&&(failure.response?.status===409||failure.response?.data?.error==='Duplicate')
      if(!duplicate)throw new Error('Cloud backup upload failed. The local backup is safe; check connectivity, account permissions and bucket limits.')
      try {
        const remote=await http.get(url,{headers,responseType:'stream',timeout:120000,signal:AbortSignal.timeout(120000),maxRedirects:0})
        if(await checksum(remote.data)!==await checksum(fs.createReadStream(file)))throw new Error('Checksum differs')
      } catch {throw new Error('Existing cloud backup could not be verified. No cloud object was overwritten.')}
    } finally {stream.destroy()}
  }
}

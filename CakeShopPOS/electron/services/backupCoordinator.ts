export interface CloudBackupStatus {
  enabled:boolean
  running:boolean
  pendingCount:number
  lastSucceededAt:string|null
  error:string|null
}
export interface BackupCheckpoint {revision:string;timestamp:string}
export interface BackupDependencies {
  enabled:()=>boolean
  revision:()=>Promise<string>
  checkpoint:()=>Promise<BackupCheckpoint|null>
  saveCheckpoint:(value:BackupCheckpoint)=>Promise<void>
  snapshot:()=>Promise<string>
  upload:(file:string)=>Promise<void>
}
export function createBackupCoordinator(deps:BackupDependencies) {
  let active:Promise<{success:boolean;count:number;error?:string}>|undefined
  let error:string|null=null
  async function status():Promise<CloudBackupStatus> {
    const saved=await deps.checkpoint()
    return {enabled:deps.enabled(),running:!!active,pendingCount:saved?.revision===await deps.revision()?0:1,lastSucceededAt:saved?.timestamp??null,error}
  }
  async function execute(force:boolean) {
    if(!deps.enabled())return {success:false,count:0,error:'Cloud backups are temporarily disconnected'}
    try {
      error=null
      const revision=await deps.revision(),saved=await deps.checkpoint()
      if(!force&&saved?.revision===revision)return {success:true,count:0}
      const file=await deps.snapshot()
      await deps.upload(file)
      await deps.saveCheckpoint({revision,timestamp:new Date().toISOString()})
      return {success:true,count:1}
    } catch(failure) {
      error=failure instanceof Error?failure.message:'Cloud backup failed'
      return {success:false,count:0,error}
    }
  }
  return {status,run:(force=false)=>{
    if(active)return active
    active=execute(force).finally(()=>{active=undefined})
    return active
  }}
}

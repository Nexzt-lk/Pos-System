// Cloud backup is not enabled yet. The POS runs fully offline on its local database; cloud backup and
// sync will be added later as a separate, optional service that never blocks local work.
export interface CloudBackupStatus {enabled:boolean;running?:boolean;error?:string|null;pendingCount?:number}
export function useCloudBackup() {
  return {status:null as CloudBackupStatus|null,error:null as string|null,refresh:async()=>{}}
}

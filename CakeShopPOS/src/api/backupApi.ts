import { apiClient } from './apiClient'
import { routeBackend } from './backendRouter'
import type { BackupResult } from '../../shared/backup'
export type BackupResultDto = BackupResult
export const backupApi = {
  runBackup: (): Promise<BackupResult> => routeBackend(bridge => bridge.runBackup(), async () => {
    const saved = await apiClient.post<{filePath:string;sizeBytes:number;createdAt:string;failedDestinations:string[]}>('/backup/run')
    return {success:saved.failedDestinations.length===0,filePath:saved.filePath,fileSizeBytes:saved.sizeBytes,timestamp:saved.createdAt,error:saved.failedDestinations.join('; ')||undefined}
  }),
  listBackups: (): Promise<string[]> => routeBackend(bridge => bridge.listBackups(), async () => (await apiClient.get<{fileName:string}[]>('/backup/list')).map(file=>file.fileName))
}
export default backupApi

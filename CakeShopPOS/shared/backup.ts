export interface BackupResult {
  success: boolean
  filePath?: string
  fileSizeBytes?: number
  timestamp?: string
  error?: string
}

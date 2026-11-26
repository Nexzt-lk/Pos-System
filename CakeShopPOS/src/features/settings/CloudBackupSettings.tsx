import { Alert } from 'antd'
export function CloudBackupSettings() {
  return <Alert type="info" showIcon message="Cloud backup is not enabled yet"
    description="The POS works fully offline and saves everything on this computer. Use Backup to keep local backup files. Cloud backup and sync will be added in a future update." />
}

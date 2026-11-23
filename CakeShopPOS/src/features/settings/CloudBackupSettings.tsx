import { useState } from 'react'
import { Alert, Button, Form, Input, message, Space } from 'antd'
import { useCloudBackup } from '../../hooks/useCloudBackup'
import { useAppStore } from '../../store/appStore'
export function CloudBackupSettings() {
  const {status,error,refresh}=useCloudBackup()
  const owner=useAppStore(state=>state.currentUser?.role==='owner')
  const [busy,setBusy]=useState(false)
  const [form]=Form.useForm<{email:string;password:string}>()
  async function run(action:()=>Promise<unknown>) {
    if(busy)return
    setBusy(true)
    try {await action();await refresh()} catch(failure){message.error(failure instanceof Error?failure.message:'Cloud backup failed')}
    finally{setBusy(false)}
  }
  if(!window.electronAPI)return <Alert type="info" message="Use the desktop POS to configure its cloud backup account." />
  return <Space direction="vertical" style={{width:'100%'}}>
    <p>The POS saves locally. Supabase receives database backup files only.</p>
    <Alert type={status?.enabled?'info':'warning'} message={status?.enabled?'Cloud backup enabled':'Cloud backups are disconnected'} />
    {(error||status?.error)&&<Alert type="error" message={error||status?.error} />}
    <p>Last successful upload: {status?.lastSucceededAt?new Date(status.lastSucceededAt).toLocaleString():'None recorded'}</p>
    <p>{status?.pendingCount?'Local changes await backup.':'No new local changes detected.'}</p>
    {owner&&<>
      <Form form={form} layout="vertical" onFinish={values=>run(async()=>{
        await window.electronAPI!.connectCloudBackup(values)
        form.resetFields(['password'])
        message.success('Cloud backup account connected')
      })}>
        <Form.Item name="email" label="Cloud backup account email" rules={[{required:true,type:'email'}]}><Input autoComplete="username" disabled={!status?.enabled||busy} /></Form.Item>
        <Form.Item name="password" label="Cloud backup account password" rules={[{required:true}]}><Input.Password autoComplete="current-password" disabled={!status?.enabled||busy} /></Form.Item>
        <Button htmlType="submit" loading={busy} disabled={!status?.enabled}>Connect account</Button>
      </Form>
      <Space wrap>
        <Button type="primary" loading={busy||status?.running} disabled={!status?.enabled} onClick={()=>run(async()=>{
          const result=await window.electronAPI!.triggerSync()
          if(!result.success)throw new Error(result.error||'Backup upload failed')
          message.success('Database backup uploaded')
        })}>Upload backup now</Button>
        <Button disabled={busy||status?.running} onClick={()=>run(async()=>{await window.electronAPI!.disconnectCloudBackup();message.success('Cloud backup account disconnected')})}>Disconnect account</Button>
      </Space>
    </>}
  </Space>
}

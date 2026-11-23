import React, { useEffect, useState } from 'react'
import { Button, Form, Input, Modal, Popconfirm, Select, message } from 'antd'
import { Search, ShieldCheck, UserPlus, Users } from 'lucide-react'
import { useAppStore } from '../../store/appStore'
import { usersApi, type ManagedUser, type NewManagedUser } from '../../api/usersApi'

export const UserManagementPage: React.FC = () => {
  const shop = useAppStore(s=>s.currentShop)
  const actor = useAppStore(s=>s.currentUser)
  const [users,setUsers] = useState<ManagedUser[]>([])
  const [search,setSearch] = useState('')
  const [error,setError] = useState('')
  const [loading,setLoading] = useState(false)
  const [saving,setSaving] = useState(false)
  const [createOpen,setCreateOpen] = useState(false)
  const [form] = Form.useForm<NewManagedUser>()
  const load = async () => {
    setLoading(true)
    try { setUsers(await usersApi.list());setError('') }
    catch(e) { setError(e instanceof Error?e.message:'Could not load accounts') }
    finally { setLoading(false) }
  }
  useEffect(()=>{void load()},[shop?.id])
  const create = async (values:NewManagedUser) => {
    if(!shop?.id)return
    setSaving(true)
    try { await usersApi.create({...values,shopId:shop.id});setCreateOpen(false);form.resetFields();await load();message.success('User created') }
    catch(e) { message.error(e instanceof Error?e.message:'Could not create user') }
    finally { setSaving(false) }
  }
  const shown=users.filter(u=>u.username?.toLowerCase().includes(search.toLowerCase()))
  const remove=async(id:string)=>{try{await usersApi.delete(id);await load();message.success('Account removed')}catch(e){message.error(e instanceof Error?e.message:'Could not remove account')}}
  return <div style={{padding:'24px 28px',height:'100%',overflowY:'auto',background:'#f8fafc'}}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:22}}>
      <div><h1 style={{display:'flex',alignItems:'center',gap:10,margin:0,fontSize:24,color:'#0f172a'}}><Users size={25} color="#16a34a"/> User Management</h1>
        <p style={{color:'#64748b',fontSize:13,margin:'5px 0 0'}}>Staff accounts for {shop?.name||'this branch'}</p></div>
      <Button type="primary" icon={<UserPlus size={16}/>} onClick={()=>setCreateOpen(true)}>Add User</Button>
    </div>
    <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:14,marginBottom:20}}>
      {([['Total Users',users.length,<Users size={18}/>],['Active Accounts',users.filter(u=>u.isActive).length,<ShieldCheck size={18}/>],['Pending Resets',users.filter(u=>u.credentialResetRequired).length,<UserPlus size={18}/>]] as const).map(([label,count,icon])=><div key={label} style={{background:'#fff',border:'1px solid #e2e8f0',borderRadius:12,padding:'16px 18px'}}><div style={{color:'#64748b',fontSize:12,display:'flex',gap:8,alignItems:'center'}}>{icon}{label}</div><div style={{fontSize:24,fontWeight:700,marginTop:7}}>{count}</div></div>)}
    </div>
    <div style={{background:'#fff',border:'1px solid #e2e8f0',borderRadius:12,overflow:'hidden'}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'16px 18px',borderBottom:'1px solid #e2e8f0'}}><strong>Staff Accounts</strong><Input prefix={<Search size={15}/>} placeholder="Search username" value={search} onChange={e=>setSearch(e.target.value)} style={{maxWidth:260}}/></div>
      {error&&<div role="alert" style={{padding:18,color:'#b91c1c'}}>{error} <Button onClick={()=>void load()}>Retry</Button></div>}
      <div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',minWidth:760,textAlign:'left',fontFamily:'Poppins, Noto Sans Sinhala, sans-serif',fontSize:13,fontWeight:500}}><thead style={{background:'#f8fafc',color:'#64748b',fontSize:12}}><tr>{['User ID','Username','Role','Branch','Status','Actions'].map(x=><th key={x} style={{padding:'12px 18px'}}>{x}</th>)}</tr></thead><tbody>{shown.map(u=><tr key={u.id} style={{borderTop:'1px solid #e2e8f0'}}><td style={{padding:'12px 18px',fontWeight:700}}>{u.userCode || '-'}</td><td style={{padding:'12px 18px'}}>{u.username||u.name}</td><td>{u.role}</td><td>{shop?.name||u.shopId}</td><td>{u.credentialResetRequired?'Reset required':u.isActive?'Active':'Inactive'}</td><td>{u.isActive&&u.id!==actor?.id&&<Popconfirm title="Remove this account?" description="The user will no longer be able to sign in." onConfirm={()=>void remove(u.id)}><Button danger size="small">Delete</Button></Popconfirm>}</td></tr>)}</tbody></table></div>
      {!loading&&!error&&!shown.length&&<div style={{textAlign:'center',padding:45,color:'#64748b'}}>No accounts found</div>}
      {loading&&<div style={{padding:18,color:'#64748b'}}>Loading accounts...</div>}
    </div>
    <Modal title="Add User" open={createOpen} onCancel={()=>{setCreateOpen(false);form.resetFields()}} onOk={()=>form.submit()} okText="Create User" confirmLoading={saving} destroyOnClose>
      <Form form={form} layout="vertical" onFinish={create} autoComplete="off">
        <Form.Item label="Username" name="username" rules={[{required:true,pattern:/^[a-zA-Z][a-zA-Z0-9._-]{2,31}$/,message:'Use 3-32 letters, numbers, dots, underscores or hyphens'}]}><Input autoComplete="off"/></Form.Item>
        <Form.Item label="Role" name="role" rules={[{required:true}]}><Select options={[{value:'owner',label:'Owner'},{value:'cashier',label:'Cashier'},{value:'staff',label:'Staff'}]}/></Form.Item>
        <Form.Item label="Password" name="password" rules={[{required:true,min:6}]}><Input.Password autoComplete="new-password"/></Form.Item>
      </Form>
    </Modal>
  </div>
}

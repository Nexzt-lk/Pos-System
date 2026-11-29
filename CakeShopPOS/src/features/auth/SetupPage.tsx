import React, { useState } from 'react'
import { Button, Form, Input, message } from 'antd'
import { Store, UserRound } from 'lucide-react'
import { setupApi, SetupRequest } from '../../api/setupApi'
import { authApi } from '../../api/authApi'
import { useAppStore } from '../../store/appStore'
import nexztStackedLogo from '../../assets/nexzt-logo-stacked.png'

// Shown once, on a new computer: the owner enters the shop's details and creates their own login, then is
// signed in. The server refuses this once an owner who can sign in exists.
export const SetupPage: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [form] = Form.useForm<SetupRequest>()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const setUser = useAppStore((s) => s.setUser)
  const setShop = useAppStore((s) => s.setShop)

  const submit = async (values: SetupRequest) => {
    setSaving(true)
    setError(null)
    try {
      const username = values.username.trim().toLowerCase()
      await setupApi.complete({ ...values, username })
      const result = await authApi.login({ username, password: values.password })
      if (!result.success || !result.user) throw new Error(result.message || 'Setup finished. Please sign in.')
      const shopId = result.user.shop_id || result.user.shopId
      const current = useAppStore.getState().currentShop
      if (shopId && current) setShop({ ...current, id: shopId, name: values.shopName.trim() })
      message.success('Shop set up. Welcome!')
      onDone()
      setUser({ ...result.user, shop_id: shopId, shopId } as any)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Setup failed. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const section = (icon: React.ReactNode, title: string) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '6px 0 12px', fontWeight: 700, fontSize: 15, color: '#0f172a' }}>
      {icon}<span>{title}</span>
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#f1f5f9', padding: 24, boxSizing: 'border-box' }}>
      <div style={{ width: '100%', maxWidth: 520, background: '#ffffff', borderRadius: 20, padding: '28px 32px', boxShadow: '0 20px 50px -12px rgba(15,23,42,0.25)' }}>
        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <img src={nexztStackedLogo} alt="Nexzt POS" style={{ height: 60, objectFit: 'contain' }} />
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: '10px 0 4px', color: '#0f172a' }}>Set up your shop</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: 14 }}>This appears only once, on a new computer.</p>
        </div>

        {error && (
          <div role="alert" style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', borderRadius: 10, padding: '10px 12px', marginBottom: 14, fontSize: 14 }}>
            {error}
          </div>
        )}

        <Form form={form} layout="vertical" onFinish={submit} requiredMark={false} size="large" disabled={saving}>
          {section(<Store size={18} color="#059669" />, 'Shop details (printed on receipts)')}
          <Form.Item name="shopName" label="Shop name" rules={[{ required: true, whitespace: true, message: 'Enter the shop name' }, { max: 200 }]}>
            <Input placeholder="e.g. Sweet Corner Bakery" autoFocus />
          </Form.Item>
          <Form.Item name="address" label="Address (optional)" rules={[{ max: 1000 }]}>
            <Input placeholder="e.g. 12 Main Street, Kandy" />
          </Form.Item>
          <Form.Item name="phone" label="Phone (optional)" rules={[{ max: 50 }]}>
            <Input placeholder="e.g. 077 123 4567" />
          </Form.Item>

          {section(<UserRound size={18} color="#059669" />, 'Owner login')}
          <Form.Item
            name="username"
            label="Username"
            extra="3 to 32 characters: start with a letter; letters, numbers, dot, dash or underscore."
            rules={[
              { required: true, message: 'Choose a username' },
              { pattern: /^\s*[A-Za-z][A-Za-z0-9._-]{2,31}\s*$/, message: 'Start with a letter; 3 to 32 letters, numbers, dot, dash or underscore' }
            ]}
          >
            <Input placeholder="e.g. owner" autoComplete="username" />
          </Form.Item>
          <Form.Item name="password" label="Password" rules={[{ required: true, message: 'Choose a password' }, { min: 6, message: 'At least 6 characters' }, { max: 1024 }]}>
            <Input.Password autoComplete="new-password" />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            label="Confirm password"
            dependencies={['password']}
            rules={[
              { required: true, message: 'Type the password again' },
              ({ getFieldValue }) => ({
                validator: (_, value) => !value || value === getFieldValue('password')
                  ? Promise.resolve()
                  : Promise.reject(new Error('The two passwords do not match'))
              })
            ]}
          >
            <Input.Password autoComplete="new-password" />
          </Form.Item>

          <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 14px' }}>
            Keep this password safe. The owner adds cashier accounts later in User Management.
          </p>
          <Button type="primary" htmlType="submit" block loading={saving} style={{ height: 48, fontSize: 16, fontWeight: 700 }}>
            Finish setup and sign in
          </Button>
        </Form>
      </div>
    </div>
  )
}

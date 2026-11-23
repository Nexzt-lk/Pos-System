import { CloudBackupSettings } from './CloudBackupSettings'
import React, { useState } from 'react'
import { Settings, Store, Wifi, Database, ShieldCheck } from 'lucide-react'
import { message } from 'antd'
import { useAppStore } from '../../store/appStore'
import { backupApi } from '../../api/backupApi'

interface SettingCardProps {
  icon: React.ReactNode
  iconBg: string
  iconColor: string
  iconBorder: string
  title: string
  subtitle?: string
  children: React.ReactNode
}

const SettingCard: React.FC<SettingCardProps> = ({ icon, iconBg, iconColor, iconBorder, title, subtitle, children }) => (
  <div style={{
    background: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: 14,
    padding: '22px 24px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between'
  }}>
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <div style={{
          width: 38,
          height: 38,
          borderRadius: 12,
          background: iconBg,
          border: `1px solid ${iconBorder}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: iconColor,
          flexShrink: 0,
          boxShadow: '0 2px 5px rgba(0, 0, 0, 0.03)'
        }}>
          {icon}
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a' }}>{title}</div>
          {subtitle && <div style={{ fontSize: 11.5, color: '#64748b', fontWeight: 500, marginTop: 1 }}>{subtitle}</div>}
        </div>
      </div>
      {children}
    </div>
  </div>
)

const SettingRow: React.FC<{ label: string; value?: string; children?: React.ReactNode }> = ({ label, value, children }) => (
  <div style={{ marginBottom: 14 }}>
    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>
      {label}
    </label>
    {children || (
      <div style={{
        padding: '10px 14px',
        background: '#f8fafc',
        borderRadius: 10,
        border: '1px solid #e2e8f0',
        fontSize: 13,
        fontWeight: 600,
        color: '#1e293b'
      }}>
        {value || '—'}
      </div>
    )}
  </div>
)

export const SettingsPage: React.FC = () => {
  const currentShop = useAppStore((state) => state.currentShop)
  const currentTerminalId = useAppStore((state) => state.currentTerminalId)
  const setTerminalId = useAppStore((state) => state.setTerminalId)
  const [isBackingUp, setIsBackingUp] = useState(false)
  const handleBackupNow = async () => {
    setIsBackingUp(true)
    try {
      const res = await backupApi.runBackup()
      if (res && res.success) {
        message.success(`SQLite database backup created! Location: ${res.filePath}`)
      } else {
        message.warning(`Backup notice: ${res?.error || 'Completed'}`)
      }
    } catch (err: any) {
      console.error('Backup error:', err)
      message.error(err.message || 'Database backup failed')
    } finally {
      setIsBackingUp(false)
    }
  }

  return (
    <div className="page-container" style={{ overflowY: 'auto' }}>
      {/* Unified Header */}
      <div className="page-header" style={{ alignItems: 'center', flexWrap: 'wrap', gap: 14, flexShrink: 0 }}>
        <div style={{ minWidth: 260, flex: '1 1 auto' }}>
          <div className="page-title" style={{ fontSize: 20 }}>
            <div style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
              color: '#475569',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid #cbd5e1',
              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)'
            }}>
              <Settings size={20} />
            </div>
            <span>Settings</span>
            <span style={{
              fontSize: 11,
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: 99,
              background: '#ecfdf5',
              color: '#059669',
              border: '1px solid #a7f3d0',
              marginLeft: 4
            }}>
              v1.0.0 Active
            </span>
          </div>
          <div className="page-subtitle" style={{ marginTop: 4 }}>
            Configure branch identity and database backups · <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{currentShop?.name || 'Main Branch'}</span>
          </div>
        </div>
      </div>

      {/* Settings Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 16, flexShrink: 0, paddingBottom: 24 }}>
        {/* Branch Info */}
        <SettingCard
          icon={<Store size={19} />}
          iconBg="linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)"
          iconColor="#16a34a"
          iconBorder="#bbf7d0"
          title="Active Branch Configuration"
          subtitle="Read-only branch identity settings"
        >
          <SettingRow label="Branch Name" value={currentShop?.name} />
          <SettingRow label="Shop ID" value={currentShop?.shop_code || "—"} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <SettingRow label="Branch Code">
              <div style={{
                padding: '9px 12px',
                background: '#f0fdf4',
                borderRadius: 10,
                border: '1.5px solid #bbf7d0',
                fontSize: 13.5,
                fontWeight: 800,
                color: '#15803d',
                fontFamily: 'monospace',
                letterSpacing: '0.05em'
              }}>
                {currentShop?.branch_code || 'MAIN'}
              </div>
            </SettingRow>
            <SettingRow label="Terminal ID">
              <select
                value={currentTerminalId}
                onChange={(e) => setTerminalId(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 10,
                  border: '1.5px solid #cbd5e1',
                  background: '#ffffff',
                  fontSize: 13,
                  fontWeight: 700,
                  color: '#0f172a',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="T1">T1 — Counter 1</option>
                <option value="T2">T2 — Counter 2</option>
                <option value="T3">T3 — Counter 3</option>
              </select>
            </SettingRow>
          </div>
          <SettingRow label="Address">
            <div style={{
              fontSize: 12.5,
              color: '#475569',
              fontWeight: 500,
              lineHeight: 1.6,
              background: '#f8fafc',
              padding: '10px 14px',
              borderRadius: 10,
              border: '1px solid #e2e8f0'
            }}>
              {currentShop?.address || 'Branch Address'}<br />
              <span style={{ fontWeight: 600, color: '#1e293b' }}>Tel: {currentShop?.phone || '—'}</span>
            </div>
          </SettingRow>
        </SettingCard>

        {/* Database & Backup Safety */}
        <SettingCard
          icon={<Database size={19} />}
          iconBg="linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)"
          iconColor="#059669"
          iconBorder="#a7f3d0"
          title="SQLite Database & Automated Backups"
          subtitle="Local AppData database storage & immediate safety snapshots"
        >
          <p style={{ fontSize: 12.5, color: '#64748b', lineHeight: 1.6, marginBottom: 14 }}>
            The desktop keeps data locally. Backups run after startup and every six hours while the app is open. You can also create a backup now.
          </p>
          <div style={{
            background: '#f8fafc',
            borderRadius: 10,
            border: '1px solid #e2e8f0',
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            marginBottom: 16
          }}>
            <ShieldCheck size={20} color="#16a34a" />
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Backup Engine</div>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#15803d' }}>Scheduled + On Demand</div>
            </div>
            <span style={{
              marginLeft: 'auto',
              fontSize: 11,
              fontWeight: 700,
              padding: '3px 8px',
              borderRadius: 99,
              background: '#ecfdf5',
              color: '#059669',
              border: '1px solid #a7f3d0'
            }}>
              Local backups
            </span>
          </div>
          <button
            disabled={isBackingUp}
            onClick={handleBackupNow}
            style={{
              width: '100%',
              height: 42,
              borderRadius: 10,
              background: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)',
              color: '#ffffff',
              border: 'none',
              fontSize: 13,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              cursor: isBackingUp ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 12px rgba(22, 163, 74, 0.25)',
              transition: 'all 0.15s ease',
              whiteSpace: 'nowrap'
            }}
            onMouseEnter={(e) => {
              if (!isBackingUp) {
                e.currentTarget.style.transform = 'translateY(-1px)'
                e.currentTarget.style.boxShadow = '0 6px 16px rgba(22, 163, 74, 0.35)'
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'none'
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(22, 163, 74, 0.25)'
            }}
          >
            <Database size={16} />
            {isBackingUp ? 'Creating SQLite Backup...' : 'Create Database Backup Now'}
          </button>
        </SettingCard>

        <SettingCard icon={<Wifi size={19}/>} iconBg="#f0f9ff" iconColor="#0284c7" iconBorder="#bae6fd"
          title="Supabase database backups" subtitle="Local POS with optional online recovery copies">
          <CloudBackupSettings />
        </SettingCard>

      </div>
    </div>
  )
}

export default SettingsPage

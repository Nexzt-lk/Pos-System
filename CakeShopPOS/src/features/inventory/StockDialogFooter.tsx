import type { InventoryFormValues } from './inventoryForm'
import type { FormInstance } from 'antd'
import {
  ArrowLeft,
  ArrowRight,
  Check
} from 'lucide-react'
import type React from 'react'

interface Props {
  modalStep: 0 | 1
  isSaving: boolean
  setModalStep: React.Dispatch<React.SetStateAction<0 | 1>>
  setIsModalOpen: React.Dispatch<React.SetStateAction<boolean>>
  handleNextStep: () => Promise<void>
  form: FormInstance<InventoryFormValues>
}

export function StockDialogFooter({ modalStep, isSaving, setModalStep, setIsModalOpen, handleNextStep, form }: Props) {
  return (<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, borderTop: '1px solid #e2e8f0' }}>
    <div>
      {modalStep === 1 ? (
        <button
          type="button"
          disabled={isSaving}
          onClick={() => setModalStep(0)}
          style={{
            height: 42,
            padding: '0 20px',
            borderRadius: 10,
            border: '1.5px solid #cbd5e1',
            background: '#ffffff',
            color: '#334155',
            fontWeight: 700,
            fontSize: 13,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#94a3b8'; e.currentTarget.style.background = '#f8fafc' }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.background = '#ffffff' }}
        >
          <ArrowLeft size={16} />
          <span>Back to Quantities</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => {
            setIsModalOpen(false)
            setModalStep(0)
          }}
          style={{
            height: 42,
            padding: '0 20px',
            borderRadius: 10,
            border: '1.5px solid #cbd5e1',
            background: '#ffffff',
            color: '#64748b',
            fontWeight: 600,
            fontSize: 13,
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#94a3b8'; e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.color = '#334155' }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.background = '#ffffff'; e.currentTarget.style.color = '#64748b' }}
        >
          Cancel
        </button>
      )}
    </div>

    <div>
      {modalStep === 0 ? (
        <button
          type="button"
          onClick={handleNextStep}
          style={{
            height: 42,
            padding: '0 24px',
            borderRadius: 10,
            border: 'none',
            background: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)',
            color: '#ffffff',
            fontWeight: 800,
            fontSize: 13.5,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: '0 4px 14px rgba(22, 163, 74, 0.28)',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.92'; e.currentTarget.style.transform = 'translateY(-1px)' }}
          onMouseLeave={(e) => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.transform = 'none' }}
        >
          <span>Next: Supplier & Cost Details</span>
          <ArrowRight size={16} />
        </button>
      ) : (
        <button
          type="button"
          disabled={isSaving}
          onClick={() => form.submit()}
          style={{
            height: 42,
            padding: '0 26px',
            borderRadius: 10,
            border: 'none',
            background: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)',
            color: '#ffffff',
            fontWeight: 800,
            fontSize: 13.5,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: '0 4px 14px rgba(22, 163, 74, 0.3)',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.92'; e.currentTarget.style.transform = 'translateY(-1px)' }}
          onMouseLeave={(e) => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.transform = 'none' }}
        >
          <Check size={17} />
          <span>Confirm & Update Stock</span>
        </button>
      )}
    </div>
  </div>)
}

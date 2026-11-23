import {
  Check
} from 'lucide-react'
import type React from 'react'

interface Props {
  setModalStep: React.Dispatch<React.SetStateAction<0 | 1>>
  modalStep: 0 | 1
  handleNextStep: () => Promise<void>
}

export function StockStepNavigation({ setModalStep, modalStep, handleNextStep }: Props) {
  return (<div style={{
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 12,
    marginBottom: 18,
    padding: 4,
    background: '#e2e8f0',
    borderRadius: 12
  }}>
    <div
      onClick={() => setModalStep(0)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '10px 16px',
        borderRadius: 10,
        background: modalStep === 0 ? '#ffffff' : 'transparent',
        boxShadow: modalStep === 0 ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
        cursor: 'pointer',
        transition: 'all 0.2s ease'
      }}
    >
      <div style={{
        width: 28,
        height: 28,
        borderRadius: 8,
        background: modalStep === 0 ? 'var(--primary)' : '#16a34a',
        color: '#ffffff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 800,
        fontSize: 12
      }}>
        {modalStep > 0 ? <Check size={16} /> : '1'}
      </div>
      <div>
        <div style={{ fontSize: 13, fontWeight: 800, color: modalStep === 0 ? '#0f172a' : '#475569' }}>
          1. Product & Quantities
        </div>
        <div style={{ fontSize: 11, color: '#64748b' }}>
          Item selection, weights, prices & live stock preview
        </div>
      </div>
    </div>

    <div
      onClick={() => {
        if (modalStep === 0) handleNextStep()
      }}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '10px 16px',
        borderRadius: 10,
        background: modalStep === 1 ? '#ffffff' : 'transparent',
        boxShadow: modalStep === 1 ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
        cursor: 'pointer',
        transition: 'all 0.2s ease'
      }}
    >
      <div style={{
        width: 28,
        height: 28,
        borderRadius: 8,
        background: modalStep === 1 ? 'var(--primary)' : '#cbd5e1',
        color: modalStep === 1 ? '#ffffff' : '#64748b',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 800,
        fontSize: 12
      }}>
        2
      </div>
      <div>
        <div style={{ fontSize: 13, fontWeight: 800, color: modalStep === 1 ? '#0f172a' : '#94a3b8' }}>
          2. Supplier & Cost Details
        </div>
        <div style={{ fontSize: 11, color: modalStep === 1 ? '#64748b' : '#94a3b8' }}>
          Supplier, invoice #, auto/manual total cost & expense
        </div>
      </div>
    </div>
  </div>)
}

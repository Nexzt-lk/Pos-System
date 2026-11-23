import {
  Package2,
  PlusCircle,
  Truck
} from 'lucide-react'

interface Props {
  modalStep: 0 | 1
  entryMode: "EXISTING" | "NEW"
}
export function StockDialogTitle({ modalStep, entryMode }: Props) {
  return (modalStep === 1 ? (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingBottom: 6 }}>
      <div style={{
        width: 42,
        height: 42,
        borderRadius: 12,
        background: 'linear-gradient(135deg, rgba(22, 163, 74, 0.12) 0%, rgba(22, 163, 74, 0.04) 100%)',
        border: '1.5px solid rgba(22, 163, 74, 0.25)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#15803d',
        flexShrink: 0
      }}>
        <Truck size={22} />
      </div>
      <div>
        <div style={{ fontSize: 17, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
          Step 2: Supplier & Purchase Expense
        </div>
        <div style={{ fontSize: 12, color: '#64748b', fontWeight: 500, marginTop: 1 }}>
          Select supplier, verify auto-calculated or manual stock cost, and record store expense
        </div>
      </div>
    </div>
  ) : (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingBottom: 6 }}>
      <div style={{
        width: 42,
        height: 42,
        borderRadius: 12,
        background: entryMode === 'NEW'
          ? 'linear-gradient(135deg, rgba(21, 128, 61, 0.12) 0%, rgba(21, 128, 61, 0.04) 100%)'
          : 'linear-gradient(135deg, rgba(15, 23, 42, 0.08) 0%, rgba(15, 23, 42, 0.02) 100%)',
        border: `1.5px solid ${entryMode === 'NEW' ? 'rgba(21, 128, 61, 0.25)' : 'rgba(15, 23, 42, 0.15)'}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: entryMode === 'NEW' ? '#15803d' : '#0f172a',
        flexShrink: 0
      }}>
        {entryMode === 'NEW' ? <PlusCircle size={22} /> : <Package2 size={22} />}
      </div>
      <div>
        <div style={{ fontSize: 17, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
          {entryMode === 'NEW' ? 'Receive & Register New Cake Item' : 'Inventory Stock Update'}
        </div>
        <div style={{ fontSize: 12, color: '#64748b', fontWeight: 500, marginTop: 1 }}>
          {entryMode === 'NEW' ? 'Add new item to catalog and receive initial stock balance' : 'Step 1: Set quantities, weights, money amounts, or pricing'}
        </div>
      </div>
    </div>
  ))
}

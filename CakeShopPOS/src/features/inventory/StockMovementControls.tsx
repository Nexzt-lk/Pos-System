import type { InventoryFormValues } from './inventoryForm'
import type { FormInstance } from 'antd'
import { Segmented } from 'antd'
import {
  Banknote,
  Scale
} from 'lucide-react'
import type React from 'react'
import type { Product } from '../../types/product'

interface Props {
  movementEntryMode: "weight" | "amount"
  setMovementEntryMode: React.Dispatch<React.SetStateAction<"weight" | "amount">>
  form: FormInstance<InventoryFormValues>
  priceBasis: "selling" | "cost"
  selectedProd: Product | undefined
  normalizedChange: number
  isWeight: boolean
}

export function StockMovementControls({ movementEntryMode, setMovementEntryMode, form, priceBasis, selectedProd, normalizedChange, isWeight }: Props) {
  return (<div style={{ marginBottom: 14 }}>
    <Segmented
      block
      size="middle"
      value={movementEntryMode}
      onChange={(val) => {
        const newMode = val as 'weight' | 'amount'
        setMovementEntryMode(newMode)
        if (newMode === 'amount') {
          const curVal = form.getFieldValue('stock_value')
          if (!curVal || Number(curVal) <= 0) {
            const effPrice = priceBasis === 'cost' && (form.getFieldValue('cost_price') || selectedProd?.cost_price)
              ? Number(form.getFieldValue('cost_price') || selectedProd?.cost_price)
              : Number(form.getFieldValue('price') || selectedProd?.price)
            const val = Math.round(normalizedChange * effPrice * 100) / 100
            if (val > 0) form.setFieldsValue({ stock_value: val })
          }
        }
      }}
      options={[
        {
          label: (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontWeight: 700, padding: '3px 0' }}>
              <Scale size={15} />
              <span>{isWeight ? 'By Weight' : 'By Qty'}</span>
            </div>
          ),
          value: 'weight'
        },
        {
          label: (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontWeight: 700, color: '#15803d', padding: '3px 0' }}>
              <Banknote size={15} />
              <span>By Cash</span>
            </div>
          ),
          value: 'amount'
        }
      ]}
    />
  </div>)
}

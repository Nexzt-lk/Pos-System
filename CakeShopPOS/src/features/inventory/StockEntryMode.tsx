import type { InventoryFormValues } from './inventoryForm'
import type { Category } from '../../types/product'
import type { FormInstance } from 'antd'
import { Segmented } from 'antd'
import {
  Package,
  PlusCircle
} from 'lucide-react'
import type React from 'react'

interface Props {
  entryMode: "EXISTING" | "NEW"
  setEntryMode: React.Dispatch<React.SetStateAction<"EXISTING" | "NEW">>
  categories: Category[]
  form: FormInstance<InventoryFormValues>
}

export function StockEntryMode({ entryMode, setEntryMode, categories, form }: Props) {
  return (<div style={{ marginBottom: 16 }}>
    <Segmented
      block
      size="large"
      value={entryMode}
      onChange={(val) => {
        const mode = val as 'EXISTING' | 'NEW'
        setEntryMode(mode)
        if (mode === 'NEW') {
          const initCat = categories[0]
          form.setFieldsValue({
            new_unit: 'pcs',
            new_category_id: initCat?.id || undefined,
            new_barcode: undefined,
            new_quantity: 10,
            new_price: 0,
            new_cost_price: 0,
            new_note: 'Initial stock receipt'
          })
        } else {
          form.setFieldsValue({
            type: 'IN',
            quantity: 1
          })
        }
      }}
      options={[
        {
          label: (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '4px 0', fontWeight: 700, fontSize: 13.5 }}>
              <Package size={17} />
              <span>Existing Item Restock</span>
            </div>
          ),
          value: 'EXISTING'
        },
        {
          label: (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '4px 0', fontWeight: 700, fontSize: 13.5 }}>
              <PlusCircle size={17} />
              <span>+ New Item Registration</span>
            </div>
          ),
          value: 'NEW'
        }
      ]}
    />
  </div>)
}

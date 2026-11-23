import { Form, Select } from 'antd'
import {
  Package
} from 'lucide-react'
import { formatProductTitle, formatStockQty } from '../../lib/formatters'
import { getAutoMatchedProductImage, getProductImageSrc } from '../../lib/imageHelper'
import type { Product } from '../../types/product'

interface Props {
  selectedProd: Product | undefined
  handleProductSelectInMovementModal: (productId: string) => void
  tracked: Product[]
}

export function StockProductSelection({ selectedProd, handleProductSelectInMovementModal, tracked }: Props) {
  return (<div className="form-section" style={{ margin: 0 }}>
    <div className="form-section-header">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{
          width: 28,
          height: 28,
          borderRadius: 8,
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#0f172a'
        }}>
          <Package size={15} />
        </div>
        <span className="form-section-title" style={{ color: '#0f172a', fontSize: 12.5 }}>
          1. Target Product
        </span>
      </div>
    </div>

    <Form.Item
      name="product_id"
      label={<span style={{ fontWeight: 700, fontSize: 12.5, color: '#334155' }}>Select Item from Catalog</span>}
      rules={[{ required: true, message: 'Please select a product' }]}
      style={{ marginBottom: selectedProd ? 12 : 0 }}
    >
      <Select
        placeholder="Choose or search product by name, barcode..."
        showSearch
        size="large"
        style={{ borderRadius: 8, width: '100%' }}
        onChange={handleProductSelectInMovementModal}
        optionFilterProp="children"
        filterOption={(input, option) =>
          (option?.label ?? '').toString().toLowerCase().includes(input.toLowerCase())
        }
        options={tracked.map((p) => ({
          value: p.id,
          label: `${p.name} (Code: ${p.item_code || p.barcode || '—'} · Current: ${formatStockQty(p.current_stock, p.unit)})`
        }))}
      />
    </Form.Item>

    {/* Selected Product Preview Card */}
    {selectedProd && (
      <div style={{
        display: 'flex',
        gap: 12,
        padding: '12px 14px',
        background: '#f8fafc',
        border: '1px solid #e2e8f0',
        borderRadius: 12,
        alignItems: 'center'
      }}>
        <div style={{
          width: 50,
          height: 50,
          borderRadius: 10,
          overflow: 'hidden',
          background: '#ffffff',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '1px solid #e2e8f0'
        }}>
          <img
            src={getProductImageSrc(selectedProd.image_path || selectedProd.imagePath, selectedProd.name, selectedProd.category_name) || getAutoMatchedProductImage(selectedProd.name)}
            alt={selectedProd.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            onError={(e) => {
              const imgPath = selectedProd.image_path || selectedProd.imagePath
              const clean = imgPath?.replace(/^\/+/, '') || ''
              const cached = typeof window !== 'undefined' ? localStorage.getItem(`pos_img_${clean}`) : null
              if (cached && (e.target as HTMLImageElement).src !== cached) {
                (e.target as HTMLImageElement).src = cached
              } else {
                (e.target as HTMLElement).style.display = 'none'
              }
            }}
          />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontWeight: 800,
            fontSize: 13.5,
            color: '#0f172a',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}>
            {formatProductTitle(selectedProd.name)}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3, flexWrap: 'wrap' }}>
            {(selectedProd.item_code || selectedProd.barcode) && (
              <span style={{ fontSize: 10.5, fontFamily: 'monospace', background: '#ffffff', border: '1px solid #cbd5e1', padding: '1px 6px', borderRadius: 4, color: '#475569' }}>
                {selectedProd.item_code || selectedProd.barcode}
              </span>
            )}
            <span style={{ fontSize: 11, color: '#64748b' }}>
              Unit: <strong>{selectedProd.unit || 'pcs'}</strong>
            </span>
          </div>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0, background: '#ffffff', padding: '6px 12px', borderRadius: 8, border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            Current Stock
          </div>
          <div style={{
            fontSize: 14,
            fontWeight: 900,
            color: (selectedProd.current_stock ?? 0) <= 0 ? '#dc2626' : (selectedProd.current_stock ?? 0) < 5 ? '#d97706' : '#15803d'
          }}>
            {formatStockQty(selectedProd.current_stock, selectedProd.unit)}
          </div>
        </div>
      </div>
    )}
  </div>)
}

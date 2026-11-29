import { Form,Input,InputNumber,message,Modal,Select,Switch } from 'antd'
import {
Edit3,
Plus,
Sparkles
} from 'lucide-react'
import { ProductImagePicker } from './ProductImagePicker'
import type { useProductsPage } from './useProductsPage'
type Props = Pick<ReturnType<typeof useProductsPage>, 'categories' | 'saving' | 'isSaving' | 'isModalOpen' | 'setIsModalOpen' | 'editingProduct' | 'form' | 'handleClearBarcode' | 'handleSaveProduct'>
export function ProductEditorDialog({ categories, saving, isSaving, isModalOpen, setIsModalOpen, editingProduct, form, handleClearBarcode, handleSaveProduct }: Props) {
  return (<Modal
        open={isModalOpen}
        confirmLoading={isSaving}
        closable={!isSaving}
        maskClosable={!isSaving}
        onCancel={() => { if (!saving.current) setIsModalOpen(false) }}
        onOk={() => form.submit()}
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 4 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                background: '#f1f5f9',
                color: '#334155',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid #e2e8f0'
              }}
            >
              {editingProduct ? <Edit3 size={16} /> : <Plus size={16} />}
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {editingProduct ? `SKU: ${editingProduct.barcode || editingProduct.name}` : 'Enter product details for POS catalog'}
              </div>
            </div>
          </div>
        }
        okText={editingProduct ? 'Save Changes' : 'Create Product'}
        okButtonProps={{
          style: {
            background: 'var(--primary)',
            borderColor: 'var(--primary)',
            fontWeight: 600,
            height: 38,
            borderRadius: 8
          }
        }}
        cancelButtonProps={{
          style: {
            height: 38,
            borderRadius: 8,
            fontWeight: 500
          }
        }}
        centered
        width={560}
      >
        <Form
          form={form}
          layout="vertical"
          disabled={isSaving}
          onFinish={handleSaveProduct}
          style={{ paddingTop: 8 }}
        >
          {/* Product Name */}
          <Form.Item
            name="name"
            label={<span style={{ fontWeight: 600, fontSize: 12.5, color: '#334155' }}>Product Name</span>}
            rules={[
              { required: true, message: 'Please enter product name' },
              { whitespace: true, message: 'Product name cannot be blank spaces' },
              { min: 2, message: 'Product name must be at least 2 characters' },
              { max: 100, message: 'Product name cannot exceed 100 characters' }
            ]}
            style={{ marginBottom: 12 }}
          >
            <Input placeholder="e.g. Chocolate Fudge Gateau 1kg" size="large" style={{ borderRadius: 8 }} />
          </Form.Item>

          {/* Category & Unit */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 12, marginBottom: 12 }}>
            <Form.Item
              name="category_id"
              label={<span style={{ fontWeight: 600, fontSize: 12.5, color: '#334155' }}>Category</span>}
              rules={[{ required: true, message: 'Please select a category' }]}
              style={{ marginBottom: 0 }}
            >
              <Select
                placeholder="Select category"
                size="large"
                style={{ borderRadius: 8 }}
                options={categories.map((c) => ({
                  value: c.id,
                  label: (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          background: c.color || '#6366f1',
                          display: 'inline-block'
                        }}
                      />
                      <span style={{ fontWeight: 600 }}>{c.name}</span>
                      {(c.code_prefix || c.codePrefix) && (
                        <span style={{ fontSize: 11, color: '#94a3b8', marginLeft: 'auto', fontFamily: 'monospace' }}>
                          ({c.code_prefix || c.codePrefix})
                        </span>
                      )}
                    </div>
                  )
                }))}
              />
            </Form.Item>

            <Form.Item
              name="unit"
              label={<span style={{ fontWeight: 600, fontSize: 12.5, color: '#334155' }}>Unit</span>}
              initialValue="pcs"
              rules={[{ required: true, message: 'Please select a unit' }]}
              style={{ marginBottom: 0 }}
            >
              <Select size="large" style={{ borderRadius: 8 }}>
                <Select.Option value="pcs">pcs (Pieces)</Select.Option>
                <Select.Option value="kg">kg (Kilograms)</Select.Option>
                <Select.Option value="g">g (Grams)</Select.Option>
                <Select.Option value="slice">slice (Portion)</Select.Option>
                <Select.Option value="box">box (Pack)</Select.Option>
              </Select>
            </Form.Item>
          </div>

          {/* Pricing Row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <Form.Item
              name="price"
              label={
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: 12.5, color: '#334155' }}>Selling Price (Rs.)</span>
                </div>
              }
              rules={[
                { required: true, message: 'Please enter selling price' },
                {
                  validator: (_, val) => {
                    if (val === undefined || val === null || val === '') {
                      return Promise.reject(new Error('Selling price is required'))
                    }
                    if (Number(val) <= 0) {
                      return Promise.reject(new Error('Selling price must be greater than 0'))
                    }
                    if (Number(val) > 10000000) {
                      return Promise.reject(new Error('Selling price exceeds maximum limit'))
                    }
                    return Promise.resolve()
                  }
                }
              ]}
              style={{ marginBottom: 0 }}
            >
              <InputNumber<number>
                min={0.01}
                step={10}
                placeholder="e.g. 3800"
                size="large"
                style={{ width: '100%', borderRadius: 8, fontWeight: 600 }}
              />
            </Form.Item>

            <Form.Item
              name="cost_price"
              label={<span style={{ fontWeight: 600, fontSize: 12.5, color: '#334155' }}>Cost Price (Rs. - Optional)</span>}
              rules={[
                {
                  validator: (_, val) => {
                    if (val !== undefined && val !== null && val !== '') {
                      if (Number(val) < 0) {
                        return Promise.reject(new Error('Cost price cannot be negative'))
                      }
                      if (Number(val) > 10000000) {
                        return Promise.reject(new Error('Cost price exceeds maximum limit'))
                      }
                    }
                    return Promise.resolve()
                  }
                }
              ]}
              style={{ marginBottom: 0 }}
            >
              <InputNumber<number>
                min={0}
                step={10}
                placeholder="e.g. 2200"
                size="large"
                style={{ width: '100%', borderRadius: 8 }}
              />
            </Form.Item>
          </div>

          {/* Owner discount: applied automatically at the counter; cashiers cannot give more */}
          <Form.Item
            name="discount_percent"
            label={<span style={{ fontWeight: 600, fontSize: 12.5, color: '#334155' }}>Discount % (applied at the counter, 0 = none)</span>}
            extra={<span style={{ fontSize: 12 }}>Cashiers can give this discount and no more. Only the owner can change it.</span>}
            rules={[{
              validator: (_, val) => (val === undefined || val === null || val === '' || (Number(val) >= 0 && Number(val) <= 100))
                ? Promise.resolve()
                : Promise.reject(new Error('Discount must be between 0 and 100%'))
            }]}
            style={{ marginBottom: 12 }}
          >
            <InputNumber<number>
              min={0}
              max={100}
              step={5}
              precision={2}
              addonAfter="%"
              placeholder="e.g. 10"
              size="large"
              style={{ width: '100%', borderRadius: 8 }}
            />
          </Form.Item>

          {/* Barcode & Auto Code */}
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginBottom: 14 }}>
            <Form.Item
              name="barcode"
              label={<span style={{ fontWeight: 600, fontSize: 12.5, color: '#334155' }}>Barcode (optional)</span>}
              rules={[
                {
                  validator: (_, val) => {
                    if (val && typeof val === 'string' && val.trim().length > 0) {
                      if (val.trim().length < 2) {
                        return Promise.reject(new Error('Barcode must be at least 2 characters'))
                      }
                      if (val.trim().length > 50) {
                        return Promise.reject(new Error('Barcode cannot exceed 50 characters'))
                      }
                      if (!/^[a-zA-Z0-9_\-\.\/]+$/.test(val.trim())) {
                        return Promise.reject(new Error('Barcode can only contain letters, numbers, hyphens, or dots'))
                      }
                    }
                    return Promise.resolve()
                  }
                }
              ]}
              style={{ flex: 1, marginBottom: 0 }}
            >
              <Input
                placeholder="Optional barcode; item code is assigned on save"
                size="large"
                style={{ borderRadius: 10, fontFamily: 'monospace', fontWeight: 600 }}
                allowClear
              />
            </Form.Item>

            <button
              type="button"
              onClick={handleClearBarcode}
              title="Clear optional barcode; SKU is assigned on save"
              style={{
                height: 40,
                padding: '0 14px',
                borderRadius: 10,
                border: '1.5px solid #e2e8f0',
                background: '#f8fafc',
                color: '#334155',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                flexShrink: 0,
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#f1f5f9'
                e.currentTarget.style.borderColor = '#cbd5e1'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#f8fafc'
                e.currentTarget.style.borderColor = '#e2e8f0'
              }}
            >
              <Sparkles size={13} style={{ color: '#db2777' }} />
              <span>Clear Barcode</span>
            </button>
          </div>

          {/* Product Image Selection & Custom Upload */}
          <Form.Item
            noStyle
            shouldUpdate={(prev, cur) =>
              prev.name !== cur.name ||
              prev.category_id !== cur.category_id ||
              prev.image_path !== cur.image_path
            }
          >
            {({ getFieldValue, setFieldsValue }) => {
              const currentName = getFieldValue('name') || ''
              const currentCatId = getFieldValue('category_id')
              const selectedCat = categories.find((c) => c.id === currentCatId)
              const currentImagePath = getFieldValue('image_path')

              return (
                <>
                  <ProductImagePicker
                    value={currentImagePath}
                    onChange={(newPath) => {
                      form.setFieldsValue({ image_path: newPath })
                      setFieldsValue({ image_path: newPath })
                    }}
                    productName={currentName}
                    categoryName={selectedCat?.name}
                  />
                  <Form.Item name="image_path" noStyle>
                    <Input type="hidden" />
                  </Form.Item>
                </>
              )
            }}
          </Form.Item>

          {/* Inventory Tracking Toggle */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 14px',
              borderRadius: 8,
              background: '#f8fafc',
              border: '1px solid #e2e8f0'
            }}
          >
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                Track Inventory
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                Enable stock deduction upon sale and low-stock alerts
              </div>
            </div>
            <Form.Item name="track_inventory" valuePropName="checked" noStyle>
              <Switch />
            </Form.Item>
          </div>

          {/* Initial stock if inventory tracked */}
          {!editingProduct && (
            <Form.Item
              noStyle
              shouldUpdate={(prev, cur) => prev.track_inventory !== cur.track_inventory || prev.unit !== cur.unit || prev.initial_stock !== cur.initial_stock}
            >
              {({ getFieldValue }) => {
                if (!getFieldValue('track_inventory')) return null
                const curUnit = getFieldValue('unit') || 'pcs'
                const isWeight = curUnit === 'kg' || curUnit === 'g'

                return (
                  <div style={{ marginTop: 12 }}>
                    {isWeight ? (
                      <div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                          <Form.Item
                            name="initial_stock_kg"
                            label={<span style={{ fontWeight: 600, fontSize: 12.5, color: '#334155' }}>Weight (Kilograms / kg)</span>}
                            initialValue={1}
                            rules={[
                              {
                                validator: (_, val) => {
                                  if (val !== undefined && val !== null && val !== '') {
                                    if (Number(val) < 0) return Promise.reject(new Error('kg cannot be negative'))
                                    if (Number(val) > 10000) return Promise.reject(new Error('kg too large'))
                                  }
                                  return Promise.resolve()
                                }
                              }
                            ]}
                            style={{ marginBottom: 0 }}
                          >
                            <InputNumber<number>
                              min={0}
                              step={1}
                              placeholder="0"
                              size="large"
                              addonAfter="kg"
                              style={{ width: '100%', borderRadius: 8, fontWeight: 700 }}
                              onChange={(val) => {
                                const k = Number(val) || 0
                                const g = Number(form.getFieldValue('initial_stock_g')) || 0
                                const isBaseGram = curUnit === 'g'
                                form.setFieldsValue({ initial_stock: isBaseGram ? (k * 1000 + g) : (k + g / 1000) })
                              }}
                            />
                          </Form.Item>

                          <Form.Item
                            name="initial_stock_g"
                            label={<span style={{ fontWeight: 600, fontSize: 12.5, color: '#334155' }}>Weight (Grams / g)</span>}
                            initialValue={0}
                            rules={[
                              {
                                validator: (_, val) => {
                                  if (val !== undefined && val !== null && val !== '') {
                                    if (Number(val) < 0) return Promise.reject(new Error('g cannot be negative'))
                                    if (Number(val) >= 1000) return Promise.reject(new Error('g must be < 1000'))
                                  }
                                  return Promise.resolve()
                                }
                              }
                            ]}
                            style={{ marginBottom: 0 }}
                          >
                            <InputNumber<number>
                              min={0}
                              max={999}
                              step={50}
                              placeholder="0"
                              size="large"
                              addonAfter="g"
                              style={{ width: '100%', borderRadius: 8, fontWeight: 700 }}
                              onChange={(val) => {
                                const g = Number(val) || 0
                                const k = Number(form.getFieldValue('initial_stock_kg')) || 0
                                const isBaseGram = curUnit === 'g'
                                form.setFieldsValue({ initial_stock: isBaseGram ? (k * 1000 + g) : (k + g / 1000) })
                              }}
                            />
                          </Form.Item>
                        </div>

                        <Form.Item name="initial_stock" hidden initialValue={curUnit === 'g' ? 1000 : 1}>
                          <Input />
                        </Form.Item>

                        {/* Quick Presets for weight */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>Quick Presets:</span>
                          {[
                            { label: '250g', kg: 0, g: 250 },
                            { label: '500g', kg: 0, g: 500 },
                            { label: '1 kg', kg: 1, g: 0 },
                            { label: '1.5 kg', kg: 1, g: 500 },
                            { label: '2 kg', kg: 2, g: 0 },
                            { label: '5 kg', kg: 5, g: 0 },
                            { label: '10 kg', kg: 10, g: 0 },
                            { label: '25 kg', kg: 25, g: 0 }
                          ].map((p) => (
                            <span
                              key={p.label}
                              className="form-quick-chip"
                              onClick={() => {
                                form.setFieldsValue({
                                  initial_stock_kg: p.kg,
                                  initial_stock_g: p.g,
                                  initial_stock: curUnit === 'g' ? (p.kg * 1000 + p.g) : (p.kg + p.g / 1000)
                                })
                              }}
                            >
                              {p.label}
                            </span>
                          ))}
                        </div>

                        {/* Quick By Money Value Calculation for Initial Stock */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                          <span style={{ fontSize: 11, fontWeight: 700, color: '#15803d' }}>By Money Amount:</span>
                          {[1000, 2000, 2500, 5000, 7500, 10000, 20000].map((amt) => (
                            <span
                              key={amt}
                              className="form-quick-chip"
                              style={{ background: '#f0fdf4', borderColor: '#bbf7d0', color: '#15803d', fontWeight: 700 }}
                              onClick={() => {
                                const effectivePrice = Number(form.getFieldValue('price')) || Number(form.getFieldValue('cost_price')) || 0
                                if (effectivePrice <= 0) {
                                  message.info('Please enter selling price first to calculate stock by money amount')
                                  return
                                }
                                const isBaseGram = curUnit === 'g'
                                if (isBaseGram) {
                                  const totalG = Math.round(amt / effectivePrice)
                                  form.setFieldsValue({
                                    initial_stock_kg: Math.floor(totalG / 1000),
                                    initial_stock_g: Math.round(totalG % 1000),
                                    initial_stock: totalG
                                  })
                                } else {
                                  const totalKg = amt / effectivePrice
                                  const totalG = Math.round(totalKg * 1000)
                                  form.setFieldsValue({
                                    initial_stock_kg: Math.floor(totalG / 1000),
                                    initial_stock_g: Math.round(totalG % 1000),
                                    initial_stock: Math.round(totalKg * 1000) / 1000
                                  })
                                }
                              }}
                            >
                              Rs. {amt >= 1000 ? `${amt / 1000}k` : amt}
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <>
                        <Form.Item
                          name="initial_stock"
                          label={<span style={{ fontWeight: 600, fontSize: 12.5, color: '#334155' }}>Initial Stock on Hand ({curUnit})</span>}
                          initialValue={10}
                          rules={[
                            { required: true, message: 'Please enter initial stock quantity' },
                            {
                              validator: (_, val) => {
                                if (val === undefined || val === null || val === '') {
                                  return Promise.reject(new Error('Initial stock quantity is required'))
                                }
                                if (Number(val) < 0) {
                                  return Promise.reject(new Error('Initial stock cannot be negative'))
                                }
                                if (Number(val) > 1000000) {
                                  return Promise.reject(new Error('Initial stock quantity is too large'))
                                }
                                return Promise.resolve()
                              }
                            }
                          ]}
                          style={{ marginBottom: 6 }}
                        >
                          <InputNumber<number>
                            min={0}
                            step={1}
                            size="large"
                            style={{ width: '100%', borderRadius: 8, fontWeight: 600 }}
                          />
                        </Form.Item>

                        {/* Quick Presets */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>Quick Presets:</span>
                          {[5, 10, 20, 50, 100].map((q) => (
                            <span
                              key={q}
                              className="form-quick-chip"
                              onClick={() => form.setFieldsValue({ initial_stock: q })}
                            >
                              {q} pcs
                            </span>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )
              }}
            </Form.Item>
          )}
        </Form>
      </Modal>)
}

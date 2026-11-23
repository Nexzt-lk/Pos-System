import { Form, Input, Modal } from 'antd'
import {
  Layers
} from 'lucide-react'
import { ProductImagePicker } from '../products/ProductImagePicker'
import { ExistingStockEntryForm } from './ExistingStockEntryForm'
import { NewStockQuantityForm } from './NewStockQuantityForm'
import { StockDialogFooter } from './StockDialogFooter'
import { StockDialogTitle } from './StockDialogTitle'
import { StockEntryMode } from './StockEntryMode'
import { StockNewProductDetails } from './StockNewProductDetails'
import { NewProductPricingFields } from './NewProductPricingFields'
import { StockPurchaseForm } from './StockPurchaseForm'
import { StockStepNavigation } from './StockStepNavigation'
import type { useInventoryPage } from './useInventoryPage'
type Props = Pick<ReturnType<typeof useInventoryPage>, 'categories' | 'suppliers' | 'saving' | 'isSaving' | 'isModalOpen' | 'setIsModalOpen' | 'entryMode' | 'setEntryMode' | 'setNewProductWeightMode' | 'movementEntryMode' | 'setMovementEntryMode' | 'priceBasis' | 'setPriceBasis' | 'newProductEntryMode' | 'setNewProductEntryMode' | 'modalStep' | 'setModalStep' | 'setIsAddSupplierModalOpen' | 'form' | 'handleProductSelectInMovementModal' | 'handleMoneyAmountChange' | 'updateStockValueFromWeights' | 'updateStockValueFromQty' | 'handleNewProductMoneyAmountChange' | 'handleClearNewBarcode' | 'handleNextStep' | 'handleSaveMovement' | 'tracked'>
export function StockEntryDialog({ categories, suppliers, saving, isSaving, isModalOpen, setIsModalOpen, entryMode, setEntryMode, setNewProductWeightMode, movementEntryMode, setMovementEntryMode, priceBasis, setPriceBasis, newProductEntryMode, setNewProductEntryMode, modalStep, setModalStep, setIsAddSupplierModalOpen, form, handleProductSelectInMovementModal, handleMoneyAmountChange, updateStockValueFromWeights, updateStockValueFromQty, handleNewProductMoneyAmountChange, handleClearNewBarcode, handleNextStep, handleSaveMovement, tracked }: Props) {
  return (<Modal
    open={isModalOpen}
    closable={!isSaving}
    maskClosable={!isSaving}
    onCancel={() => {
      if (saving.current) return
      setIsModalOpen(false)
      setModalStep(0)
    }}
    title={
      <StockDialogTitle {...{ modalStep, entryMode }} />
    }
    footer={
      <StockDialogFooter {...{ modalStep, isSaving, setModalStep, setIsModalOpen, handleNextStep, form }} />
    }
    style={{ top: 20, maxWidth: '96vw', paddingBottom: 20 }}
    styles={{
      body: {
        maxHeight: 'calc(88vh - 90px)',
        overflowY: 'auto',
        overflowX: 'hidden',
        padding: '20px 24px',
        background: '#f8fafc'
      }
    }}
    width="min(1040px, 96vw)"
  >
    {/* Step Indicator Header */}
    <StockStepNavigation {...{ setModalStep, modalStep, handleNextStep }} />

    {/* Mode Switcher - Only in Step 0 */}
    {modalStep === 0 && (
      <StockEntryMode {...{ entryMode, setEntryMode, categories, form }} />
    )}

    <Form form={form} disabled={isSaving} layout="vertical" onFinish={handleSaveMovement} style={{ paddingTop: 4 }}>
      {/* ══════════════════════════════════════════════════════════════ */}
      {/* STEP 1: ITEM & QUANTITY DETAILS */}
      {/* ══════════════════════════════════════════════════════════════ */}
      <div style={{ display: modalStep === 0 ? 'block' : 'none' }}>
        {entryMode === 'EXISTING' ? (
          <ExistingStockEntryForm {...{ tracked, handleProductSelectInMovementModal, movementEntryMode, setMovementEntryMode, form, priceBasis, handleMoneyAmountChange, setPriceBasis, updateStockValueFromWeights, updateStockValueFromQty }} />
        ) : (
          /* NEW ITEM 2-COLUMN LAYOUT */
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
            gap: 16,
            alignItems: 'start'
          }}>
            {/* Left Column: Product Information, SKU, Pricing */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <StockNewProductDetails {...{ categories, setNewProductWeightMode, handleClearNewBarcode }} />

              {/* Pricing section for New Item */}
              <NewProductPricingFields />

              {/* Product Image Selection & Custom Upload */}
              <Form.Item
                noStyle
                shouldUpdate={(prev, cur) =>
                  prev.new_name !== cur.new_name ||
                  prev.new_category_id !== cur.new_category_id ||
                  prev.new_image_path !== cur.new_image_path
                }
              >
                {({ getFieldValue, setFieldsValue }) => {
                  const currentName = getFieldValue('new_name') || ''
                  const currentCatId = getFieldValue('new_category_id')
                  const selectedCat = categories.find((c) => c.id === currentCatId)
                  const currentImagePath = getFieldValue('new_image_path')

                  return (
                    <>
                      <ProductImagePicker
                        value={currentImagePath}
                        onChange={(newPath) => {
                          form.setFieldsValue({ new_image_path: newPath })
                          setFieldsValue({ new_image_path: newPath })
                        }}
                        productName={currentName}
                        categoryName={selectedCat?.name}
                      />
                      <Form.Item name="new_image_path" noStyle>
                        <Input type="hidden" />
                      </Form.Item>
                    </>
                  )
                }}
              </Form.Item>
            </div>

            {/* Right Column: Initial Stock & Inward Batch */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-section" style={{ margin: 0, height: '100%', display: 'flex', flexDirection: 'column' }}>
                <div className="form-section-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                      width: 28,
                      height: 28,
                      borderRadius: 8,
                      background: '#f0fdf4',
                      border: '1px solid #bbf7d0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#16a34a'
                    }}>
                      <Layers size={15} />
                    </div>
                    <span className="form-section-title" style={{ color: '#0f172a', fontSize: 12.5 }}>
                      3. Initial Stock & Inward Batch
                    </span>
                  </div>
                </div>

                <NewStockQuantityForm {...{ newProductEntryMode, setNewProductEntryMode, handleNewProductMoneyAmountChange, form }} />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* STEP 2: SUPPLIER, TOTAL STOCK VALUE & STORE EXPENSE DETAILS */}
      {/* ══════════════════════════════════════════════════════════════ */}
      <div style={{ display: modalStep === 1 ? 'block' : 'none' }}>
        <StockPurchaseForm {...{ entryMode, tracked, setIsAddSupplierModalOpen, suppliers }} />
      </div>
    </Form>
  </Modal>)
}

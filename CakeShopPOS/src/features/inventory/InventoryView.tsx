import { Segmented } from 'antd'
import {
AlertOctagon,
AlertTriangle,
Barcode,
CheckCircle2,
ChevronLeft,
ChevronRight,
Package,
Package2,
PlusCircle,
Truck
} from 'lucide-react'
import { RefreshButton } from '../../components/RefreshButton'
import { formatCurrency,formatProductTitle,formatStockQty } from '../../lib/formatters'
import { getProductImageSrc } from '../../lib/imageHelper'
import { AddSupplierModal } from './AddSupplierModal'
import { StockEntryDialog } from './StockEntryDialog'
import { InventoryFilters } from './InventoryFilters'
import { StockPurchasesLedger } from './StockPurchasesLedger'
import type { useInventoryPage } from './useInventoryPage'

export function InventoryView(props: ReturnType<typeof useInventoryPage>) {
  const { currentShop, categories, suppliers, stockPurchases, isLoading, loadData, setSuppliers, searchQuery, setSearchQuery, selectedCategory, setSelectedCategory, stockFilter, setStockFilter, sortBy, setSortBy, saving, isSaving, isModalOpen, setIsModalOpen, entryMode, setEntryMode, setNewProductWeightMode, movementEntryMode, setMovementEntryMode, priceBasis, setPriceBasis, newProductEntryMode, setNewProductEntryMode, activeInventoryTab, setActiveInventoryTab, modalStep, setModalStep, isAddSupplierModalOpen, setIsAddSupplierModalOpen, form, handleOpenMovementModal, handleProductSelectInMovementModal, handleMoneyAmountChange, updateStockValueFromWeights, updateStockValueFromQty, handleNewProductMoneyAmountChange, handleClearNewBarcode, handleNextStep, handleSaveMovement, tracked, inStockCount, lowStockCount, outOfStockCount, categoryCounts, filteredProducts, currentPage, setCurrentPage, ITEMS_PER_PAGE, paginatedProducts, totalPages } = props
  return (
    <div className="page-container" style={{ padding: '18px 24px', gap: 16 }}>
      {/* ── Page Header ── */}
      <div className="page-header" style={{ alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
        <div style={{ minWidth: 260, flex: '1 1 auto' }}>
          <div className="page-title" style={{ fontSize: 20 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                color: '#15803d',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 6px rgba(21, 128, 61, 0.12)',
                border: '1px solid #bbf7d0'
              }}
            >
              <Package size={20} />
            </div>
            <span>Stock & Inventory Ledger</span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#15803d',
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                padding: '2px 8px',
                borderRadius: 99,
                marginLeft: 4
              }}
            >
              {tracked.length} Items Tracked
            </span>
          </div>
          <div className="page-subtitle" style={{ marginTop: 4 }}>
            Monitor real-time on-hand stock quantities, stock arrivals, wastage, and inventory levels ·{' '}
            <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{currentShop?.name || 'Main Branch'}</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0, flexWrap: 'nowrap' }}>
          <Segmented
            value={activeInventoryTab}
            onChange={(val) => setActiveInventoryTab(val as 'inventory' | 'purchases')}
            options={[
              {
                label: (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, padding: '3px 8px' }}>
                    <Package size={15} />
                    <span>On-Hand Stock</span>
                  </div>
                ),
                value: 'inventory'
              },
              {
                label: (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, padding: '3px 8px' }}>
                    <Truck size={15} />
                    <span>Stock Purchases & GRN ({stockPurchases.length})</span>
                  </div>
                ),
                value: 'purchases'
              }
            ]}
          />

          <RefreshButton onClick={loadData} isLoading={isLoading} />

          <button
            onClick={() => handleOpenMovementModal()}
            style={{
              height: 38,
              padding: '0 18px',
              borderRadius: 10,
              fontSize: 13,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              border: 'none',
              background: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)',
              color: '#ffffff',
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(22, 163, 74, 0.3)',
              transition: 'all 0.15s ease',
              whiteSpace: 'nowrap',
              flexShrink: 0
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.opacity = '0.92'
              e.currentTarget.style.transform = 'translateY(-1px)'
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(22, 163, 74, 0.4)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = '1'
              e.currentTarget.style.transform = 'none'
              e.currentTarget.style.boxShadow = '0 2px 8px rgba(22, 163, 74, 0.3)'
            }}
          >
            <PlusCircle size={16} style={{ flexShrink: 0 }} />
            <span style={{ whiteSpace: 'nowrap' }}>Record Stock Movement</span>
          </button>
        </div>
      </div>

      {activeInventoryTab === 'purchases' ? (
        <StockPurchasesLedger
          purchases={stockPurchases}
          suppliers={suppliers}
          isLoading={isLoading}
          onRefresh={loadData}
        />
      ) : (
        <>
          {/* ── KPI Strip ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, flexShrink: 0 }}>
        {/* Total Tracked */}
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 14,
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Tracked Items
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#0f172a', marginTop: 2 }}>
              {tracked.length}
            </div>
            <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 500, marginTop: 1 }}>
              Active stock SKUs
            </div>
          </div>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#0f172a'
            }}
          >
            <Package2 size={22} />
          </div>
        </div>

        {/* In Good Stock */}
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 14,
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#166534', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Healthy Stock
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#15803d', marginTop: 2 }}>
              {inStockCount}
            </div>
            <div style={{ fontSize: 11, color: '#16a34a', fontWeight: 600, marginTop: 1 }}>
              Over 5 units available
            </div>
          </div>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#16a34a'
            }}
          >
            <CheckCircle2 size={22} />
          </div>
        </div>

        {/* Low Stock Items */}
        <div
          style={{
            background: lowStockCount > 0 ? '#fffbeb' : '#ffffff',
            border: lowStockCount > 0 ? '1.5px solid #fde68a' : '1px solid #e2e8f0',
            borderRadius: 14,
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#92400e', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Low Stock Alert
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#b45309', marginTop: 2 }}>
              {lowStockCount}
            </div>
            <div style={{ fontSize: 11, color: '#d97706', fontWeight: 600, marginTop: 1 }}>
              Re-stock recommended
            </div>
          </div>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: '#fef3c7',
              border: '1px solid #fde68a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#d97706'
            }}
          >
            <AlertTriangle size={22} />
          </div>
        </div>

        {/* Out of Stock */}
        <div
          style={{
            background: outOfStockCount > 0 ? '#fef2f2' : '#ffffff',
            border: outOfStockCount > 0 ? '1.5px solid #fca5a5' : '1px solid #e2e8f0',
            borderRadius: 14,
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#991b1b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Out of Stock
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#dc2626', marginTop: 2 }}>
              {outOfStockCount}
            </div>
            <div style={{ fontSize: 11, color: '#ef4444', fontWeight: 600, marginTop: 1 }}>
              0 units on shelf
            </div>
          </div>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: '#fee2e2',
              border: '1px solid #fca5a5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#dc2626'
            }}
          >
            <AlertOctagon size={22} />
          </div>
        </div>
      </div>

      {/* ── Search & Filter Controls ── */}
      <InventoryFilters
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        stockFilter={stockFilter}
        setStockFilter={setStockFilter}
        sortBy={sortBy}
        setSortBy={setSortBy}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        categories={categories}
        categoryCounts={categoryCounts}
        trackedCount={tracked.length}
        inStockCount={inStockCount}
        lowStockCount={lowStockCount}
        outOfStockCount={outOfStockCount}
      />

      {/* ── Inventory Table ── */}
      <div
        className="data-table"
        style={{
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          borderRadius: 14,
          border: '1px solid var(--border)',
          background: '#ffffff'
        }}
      >
        <div style={{ overflowX: 'auto', flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div className="table-wrap" style={{ flex: 1, overflowY: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
              <thead style={{ position: 'sticky', top: 0, zIndex: 10, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  <th style={{ padding: '13px 18px', width: '30%', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Product Name
                  </th>
                  <th style={{ padding: '13px 16px', width: '16%', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Category
                  </th>
                  <th style={{ padding: '13px 16px', width: '14%', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Item Code / Barcode
                  </th>
                  <th style={{ padding: '13px 16px', width: '14%', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Selling Price
                  </th>
                  <th style={{ padding: '13px 16px', width: '12%', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Cost Price
                  </th>
                  <th style={{ padding: '13px 16px', width: '14%', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Stock
                  </th>
                  <th style={{ padding: '13px 18px', textAlign: 'right', width: '12%', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Update Stock
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedProducts.map((product) => {
                  const stockNum = product.current_stock ?? 0
                  const isLow = stockNum <= 5 && stockNum > 0
                  const isOut = stockNum <= 0
                  const catColor = product.category_color || '#16a34a'

                  return (
                    <tr
                      key={product.id}
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        transition: 'background 0.12s ease'
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = '#ffffff')}
                    >
                      {/* Product Name + Icon */}
                      <td style={{ padding: '12px 18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div
                            style={{
                              width: 40,
                              height: 40,
                              borderRadius: 10,
                              background: `${catColor}15`,
                              border: `1px solid ${catColor}30`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: catColor,
                              fontWeight: 800,
                              fontSize: 14,
                              flexShrink: 0,
                              overflow: 'hidden',
                              position: 'relative'
                            }}
                          >
                            <img
                              src={getProductImageSrc(product.image_path, product.name, product.category_name)}
                              alt={product.name}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              onError={(e) => {
                                const imgPath = product.image_path
                                const clean = imgPath?.replace(/^\/+/, '') || ''
                                const cached = typeof window !== 'undefined' ? localStorage.getItem(`pos_img_${clean}`) : null
                                if (cached && e.currentTarget.src !== cached) {
                                  e.currentTarget.src = cached
                                } else {
                                  e.currentTarget.style.display = 'none'
                                }
                              }}
                            />
                            <Package size={18} style={{ position: 'absolute', zIndex: 0, opacity: 0.7 }} />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                color: '#0f172a',
                                fontWeight: 700,
                                fontSize: 14,
                                lineHeight: 1.3
                              }}
                            >
                              {formatProductTitle(product.name)}
                            </div>
                            <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>{product.product_code || product.productCode}</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 3 }}>
                              <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>
                                Unit: <strong style={{ color: '#0f172a' }}>{product.unit}</strong>
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td style={{ padding: '12px 16px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '3px 10px',
                            borderRadius: 9999,
                            background: '#f1f5f9',
                            border: '1px solid #e2e8f0',
                            color: '#475569',
                            fontSize: 12,
                            fontWeight: 700
                          }}
                        >
                          {product.category_name || 'General'}
                        </span>
                      </td>

                      {/* Barcode / SKU */}
                      <td style={{ padding: '12px 16px' }}>
                        {(product.item_code || product.barcode) ? (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 6, padding: '2px 8px' }}>
                            <Barcode size={13} style={{ color: '#64748b' }} />
                            <span
                              style={{
                                fontFamily: 'ui-monospace, monospace',
                                color: '#334155',
                                fontWeight: 600,
                                fontSize: 12
                              }}
                            >
                              {product.item_code || product.barcode}
                            </span>
                          </div>
                        ) : (
                          <span style={{ color: '#cbd5e1', fontSize: 12 }}>—</span>
                        )}
                      </td>

                      {/* Selling Price */}
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontWeight: 800, color: '#0f172a', fontSize: 14 }}>
                          {formatCurrency(product.price)}
                        </div>
                      </td>

                      {/* Cost Price */}
                      <td style={{ padding: '12px 16px' }}>
                        {product.cost_price ? (
                          <span style={{ color: '#475569', fontWeight: 600, fontSize: 13 }}>
                            {formatCurrency(product.cost_price)}
                          </span>
                        ) : (
                          <span style={{ color: '#cbd5e1', fontSize: 12 }}>—</span>
                        )}
                      </td>

                      {/* On-Hand Stock */}
                      <td style={{ padding: '12px 16px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '4px 10px',
                            borderRadius: 99,
                            fontSize: 11.5,
                            fontWeight: 700,
                            background: isOut ? '#fef2f2' : isLow ? '#fffbeb' : '#f0fdf4',
                            color: isOut ? '#991b1b' : isLow ? '#92400e' : '#166534',
                            border: `1px solid ${isOut ? '#fecaca' : isLow ? '#fde68a' : '#bbf7d0'}`
                          }}
                        >
                          {isOut ? 'Out of Stock' : formatStockQty(product.current_stock, product.unit)}
                        </span>
                      </td>

                      {/* Quick Action */}
                      <td style={{ padding: '10px 18px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => handleOpenMovementModal(product)}
                            title="Record Stock Movement / Update Stock"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '6px 12px',
                              borderRadius: 8,
                              border: '1px solid #0f172a',
                              background: '#ffffff',
                              color: '#0f172a',
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                              boxShadow: '0 1px 2px rgba(15, 23, 42, 0.08)',
                              whiteSpace: 'nowrap'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = '#0f172a'
                              e.currentTarget.style.color = '#ffffff'
                              e.currentTarget.style.borderColor = '#0f172a'
                              e.currentTarget.style.boxShadow = '0 3px 8px rgba(15, 23, 42, 0.25)'
                              e.currentTarget.style.transform = 'translateY(-1px)'
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = '#ffffff'
                              e.currentTarget.style.color = '#0f172a'
                              e.currentTarget.style.borderColor = '#0f172a'
                              e.currentTarget.style.boxShadow = '0 1px 2px rgba(15, 23, 42, 0.08)'
                              e.currentTarget.style.transform = 'none'
                            }}
                          >
                            <PlusCircle size={14} />
                            <span>+ Restock</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}

                {filteredProducts.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ padding: '60px 20px', textAlign: 'center' }}>
                      <div
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: 16,
                          background: '#f1f5f9',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          margin: '0 auto 12px',
                          color: '#94a3b8'
                        }}
                      >
                        <Package2 size={28} />
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
                        No Inventory Records Found
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4, maxWidth: 360, margin: '4px auto 16px' }}>
                        {searchQuery
                          ? `No inventory items matching "${searchQuery}".`
                          : 'No tracked items found for this selection.'}
                      </div>
                      {searchQuery && (
                        <button
                          onClick={() => {
                            setSearchQuery('')
                            setSelectedCategory('all')
                            setStockFilter('all')
                          }}
                          style={{
                            padding: '7px 18px',
                            borderRadius: 8,
                            border: '1px solid #bbf7d0',
                            background: '#f0fdf4',
                            color: '#16a34a',
                            fontWeight: 700,
                            fontSize: 12.5,
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = '#16a34a'
                            e.currentTarget.style.color = '#ffffff'
                            e.currentTarget.style.borderColor = '#16a34a'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = '#f0fdf4'
                            e.currentTarget.style.color = '#16a34a'
                            e.currentTarget.style.borderColor = '#bbf7d0'
                          }}
                        >
                          Clear All Filters
                        </button>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          
          {totalPages > 1 && (
            <div style={{ padding: '12px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #e2e8f0', background: '#f8fafc', borderBottomLeftRadius: 14, borderBottomRightRadius: 14 }}>
              <span style={{ fontSize: 13, color: '#64748b', fontWeight: 600 }}>
                Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, filteredProducts.length)} of {filteredProducts.length} items
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(p => p - 1)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '6px 14px',
                    borderRadius: 8,
                    border: '1px solid',
                    borderColor: currentPage === 1 ? '#e2e8f0' : '#cbd5e1',
                    background: currentPage === 1 ? '#f1f5f9' : '#ffffff',
                    color: currentPage === 1 ? '#94a3b8' : '#334155',
                    fontWeight: 600,
                    fontSize: 12.5,
                    cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                    transition: 'all 0.15s ease',
                    boxShadow: currentPage === 1 ? 'none' : '0 1px 2px rgba(0,0,0,0.03)'
                  }}
                  onMouseEnter={(e) => {
                    if (currentPage !== 1) {
                      e.currentTarget.style.borderColor = '#94a3b8'
                      e.currentTarget.style.background = '#f8fafc'
                      e.currentTarget.style.color = '#0f172a'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (currentPage !== 1) {
                      e.currentTarget.style.borderColor = '#cbd5e1'
                      e.currentTarget.style.background = '#ffffff'
                      e.currentTarget.style.color = '#334155'
                    }
                  }}
                >
                  <ChevronLeft size={15} />
                  <span>Previous</span>
                </button>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(p => p + 1)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '6px 14px',
                    borderRadius: 8,
                    border: '1px solid',
                    borderColor: currentPage === totalPages ? '#e2e8f0' : '#cbd5e1',
                    background: currentPage === totalPages ? '#f1f5f9' : '#ffffff',
                    color: currentPage === totalPages ? '#94a3b8' : '#334155',
                    fontWeight: 600,
                    fontSize: 12.5,
                    cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                    transition: 'all 0.15s ease',
                    boxShadow: currentPage === totalPages ? 'none' : '0 1px 2px rgba(0,0,0,0.03)'
                  }}
                  onMouseEnter={(e) => {
                    if (currentPage !== totalPages) {
                      e.currentTarget.style.borderColor = '#94a3b8'
                      e.currentTarget.style.background = '#f8fafc'
                      e.currentTarget.style.color = '#0f172a'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (currentPage !== totalPages) {
                      e.currentTarget.style.borderColor = '#cbd5e1'
                      e.currentTarget.style.background = '#ffffff'
                      e.currentTarget.style.color = '#334155'
                    }
                  }}
                >
                  <span>Next</span>
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
        </>
      )}

      {/* ── Movement Modal ── */}
      <StockEntryDialog {...{ categories, suppliers, saving, isSaving, isModalOpen, setIsModalOpen, entryMode, setEntryMode, setNewProductWeightMode, movementEntryMode, setMovementEntryMode, priceBasis, setPriceBasis, newProductEntryMode, setNewProductEntryMode, modalStep, setModalStep, setIsAddSupplierModalOpen, form, handleProductSelectInMovementModal, handleMoneyAmountChange, updateStockValueFromWeights, updateStockValueFromQty, handleNewProductMoneyAmountChange, handleClearNewBarcode, handleNextStep, handleSaveMovement, tracked }} />

      {/* Add Supplier Modal */}
      <AddSupplierModal
        open={isAddSupplierModalOpen}
        onClose={() => setIsAddSupplierModalOpen(false)}
        onSuccess={(newSup) => {
          setSuppliers((prev) => [...prev, newSup])
          form.setFieldsValue({
            supplier_id: newSup.id,
            supplier_name: newSup.name
          })
        }}
      />
    </div>
  )
}

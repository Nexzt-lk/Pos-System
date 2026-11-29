import { Popconfirm } from 'antd'
import {
AlertTriangle,
Barcode,
Cake,
CheckCircle2,
Edit3,
Layers,
Package2,
Plus,
Trash2
} from 'lucide-react'
import { RefreshButton } from '../../components/RefreshButton'
import { formatCurrency,formatProductTitle } from '../../lib/formatters'
import { getProductImageSrc } from '../../lib/imageHelper'
import { InventoryFilters } from '../inventory/InventoryFilters'
import { ProductCardItem } from './ProductCardItem'
import { ProductEditorDialog } from './ProductEditorDialog'
import type { useProductsPage } from './useProductsPage'

export function ProductsView(props: ReturnType<typeof useProductsPage>) {
  const { canEdit, currentShop, products, categories, isLoading, error, loadData, saving, isSaving, searchQuery, setSearchQuery, selectedCategory, setSelectedCategory, stockFilter, setStockFilter, sortBy, setSortBy, viewMode, isModalOpen, setIsModalOpen, editingProduct, form, handleOpenModal, handleClearBarcode, handleSaveProduct, handleDeleteProduct, totalCount, inStockCount, lowStockProducts, lowStockCount, outOfStockCount, filteredProducts, categoryCounts } = props
  return (
    <div className="page-container" style={{ padding: '18px 24px', gap: 16 }}>
      {error && <div role="alert" style={{padding:12,color:"#991b1b",background:"#fef2f2"}}>Could not refresh the catalog: {error}. Use Refresh to retry.</div>}
      {/* ── Page Header ── */}
      <div className="page-header" style={{ alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
        <div style={{ minWidth: 260, flex: '1 1 auto' }}>
          <div className="page-title" style={{ fontSize: 20 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)',
                color: '#15803d',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 6px rgba(22, 163, 74, 0.12)',
                border: '1px solid #86efac'
              }}
            >
              <Cake size={20} />
            </div>
            <span>Product Catalog & Pricing</span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: 'var(--primary-dark)',
                background: 'var(--primary-bg)',
                border: '1px solid var(--primary-muted)',
                padding: '2px 8px',
                borderRadius: 99,
                marginLeft: 4
              }}
            >
              {products.length} Products
            </span>
          </div>
          <div className="page-subtitle" style={{ marginTop: 4 }}>
            Manage cake items, prices, barcodes, and units · <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{currentShop?.name || 'Main Branch'}</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0, flexWrap: 'nowrap' }}>
          <RefreshButton onClick={loadData} isLoading={isLoading} />

          {canEdit && <button
            onClick={() => handleOpenModal()}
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
            <Plus size={16} strokeWidth={2.5} style={{ flexShrink: 0 }} />
            <span style={{ whiteSpace: 'nowrap' }}>Add New Product</span>
          </button>}
        </div>
      </div>

      {/* ── KPI Strip ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, flexShrink: 0 }}>
        {/* Total Products */}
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
            <div style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Total Products
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#0f172a', marginTop: 2 }}>
              {totalCount}
            </div>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, marginTop: 1 }}>
              Catalog items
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

        {/* In Stock */}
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
              In Good Stock
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#15803d', marginTop: 2 }}>
              {inStockCount}
            </div>
            <div style={{ fontSize: 11, color: '#16a34a', fontWeight: 600, marginTop: 1 }}>
              Ready for sales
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

        {/* Low Stock Alerts */}
        <div
          style={{
            background: '#ffffff',
            border: lowStockCount > 0 ? '1px solid #fecaca' : '1px solid #e2e8f0',
            borderRadius: 14,
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#b91c1c', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Low Stock Warning
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#dc2626', marginTop: 2 }}>
              {lowStockCount}
            </div>
            <div style={{ fontSize: 11, color: '#ef4444', fontWeight: 600, marginTop: 1 }}>
              {lowStockCount ? lowStockProducts.slice(0, 2).map(p => p.name).join(', ') + (lowStockCount > 2 ? ` +${lowStockCount - 2} more` : '') : 'No low stock items'}
            </div>
          </div>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: '#fef2f2',
              border: '1px solid #fecaca',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#dc2626'
            }}
          >
            <AlertTriangle size={22} />
          </div>
        </div>

        {/* Categories */}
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
            <div style={{ fontSize: 11, fontWeight: 700, color: '#6b21a8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Categories
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#7e22ce', marginTop: 2 }}>
              {categories.length}
            </div>
            <div style={{ fontSize: 11, color: '#9333ea', fontWeight: 600, marginTop: 1 }}>
              Menu groups
            </div>
          </div>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: '#faf5ff',
              border: '1px solid #e9d5ff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#9333ea'
            }}
          >
            <Layers size={22} />
          </div>
        </div>
      </div>

      {/* ── Search & Filter Bar ── */}
      <InventoryFilters
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        searchPlaceholder="Search product name, code, barcode, category..."
        stockFilter={stockFilter}
        setStockFilter={setStockFilter}
        sortBy={sortBy}
        setSortBy={setSortBy}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        categories={categories}
        categoryCounts={categoryCounts}
        trackedCount={products.length}
        inStockCount={inStockCount}
        lowStockCount={lowStockCount}
        outOfStockCount={outOfStockCount}
      />

      {/* ── Main Catalog View (Cards Grid or Table) ── */}
      {viewMode === 'cards' ? (
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            paddingRight: 2
          }}
        >
          {filteredProducts.length === 0 ? (
            <div
              style={{
                height: '100%',
                minHeight: 320,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#ffffff',
                borderRadius: 14,
                border: '1px solid var(--border)',
                padding: 40,
                boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
              }}
            >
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
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
                No Products Found
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4, maxWidth: 360, margin: '4px auto 16px', textAlign: 'center' }}>
                {searchQuery
                  ? `No items matching "${searchQuery}". Try searching with a different term.`
                  : 'No products found matching the current filters. Click "Add New Product" to create one.'}
              </div>
              {searchQuery && (
                <button
                  onClick={() => {
                    setSearchQuery('')
                    setSelectedCategory('all')
                    setStockFilter('all')
                  }}
                  style={{
                    padding: '7px 16px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: '#ffffff',
                    color: 'var(--primary)',
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: 'pointer'
                  }}
                >
                  Clear All Filters
                </button>
              )}
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                gap: 16,
                paddingBottom: 24
              }}
            >
              {filteredProducts.map((product) => (
                <ProductCardItem
                  key={product.id}
                  product={product}
                  canEdit={canEdit}
                  onEdit={handleOpenModal}
                  onDelete={handleDeleteProduct}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        /* ── Products Table ── */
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
                    <th style={{ padding: '13px 18px', width: '32%', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Product Name
                    </th>
                    <th style={{ padding: '13px 16px', width: '18%', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Category
                    </th>
                    <th style={{ padding: '13px 16px', width: '16%', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Item Code / Barcode
                    </th>
                    <th style={{ padding: '13px 16px', width: '14%', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Selling Price
                    </th>
                    <th style={{ padding: '13px 16px', width: '10%', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Cost Price
                    </th>
                    <th style={{ padding: '13px 18px', textAlign: 'right', width: '10%', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Quick Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((product) => {
                    const isTracked = Boolean(product.track_inventory)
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
                                src={getProductImageSrc(product.image_path, product.name, product.category_name) || undefined}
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
                              <Cake size={18} style={{ position: 'absolute', zIndex: 0, opacity: 0.7 }} />
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div
                                style={{
                                  color: '#334155',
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
                                {!isTracked && (
                                  <span style={{ fontSize: 10, background: '#f1f5f9', color: '#64748b', padding: '1px 6px', borderRadius: 4, fontWeight: 700 }}>
                                    Service Item
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Category */}
                        <td style={{ padding: '12px 16px' }}>
                          <span
                            style={{
                              color: '#475569',
                              background: '#f1f5f9',
                              border: '1px solid #e2e8f0',
                              borderRadius: 9999,
                              padding: '3px 10px',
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
                          <div style={{ fontWeight: 800, color: '#334155', fontSize: 14 }}>
                            {formatCurrency(product.price)}
                          </div>
                        </td>

                        {/* Cost Price */}
                        <td style={{ padding: '12px 16px' }}>
                          {product.cost_price ? (
                            <div>
                              <span style={{ color: '#334155', fontWeight: 600, fontSize: 13 }}>
                                {formatCurrency(product.cost_price)}
                              </span>
                            </div>
                          ) : (
                            <span style={{ color: '#cbd5e1', fontSize: 12 }}>—</span>
                          )}
                        </td>



                        {/* Quick Action */}
                        <td style={{ padding: '12px 18px', textAlign: 'right' }}>
                          {canEdit && <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                            <button
                              onClick={() => handleOpenModal(product)}
                              title="Edit Product Details"
                              style={{
                                width: 32,
                                height: 32,
                                borderRadius: 8,
                                border: '1px solid #bbf7d0',
                                background: '#f0fdf4',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#15803d',
                                transition: 'all 0.15s ease'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.background = '#dcfce7'
                                e.currentTarget.style.transform = 'translateY(-1px)'
                                e.currentTarget.style.boxShadow = '0 2px 6px rgba(21, 128, 61, 0.2)'
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.background = '#f0fdf4'
                                e.currentTarget.style.transform = 'none'
                                e.currentTarget.style.boxShadow = 'none'
                              }}
                            >
                              <Edit3 size={15} />
                            </button>

                            <Popconfirm
                              title="Remove Product"
                              description={`Are you sure you want to remove "${product.name}" from the active catalog?`}
                              onConfirm={() => handleDeleteProduct(product)}
                              okText="Yes, Remove"
                              cancelText="Cancel"
                              okButtonProps={{ danger: true, style: { fontWeight: 700 } }}
                            >
                              <button
                                title="Delete Product"
                                style={{
                                  width: 32,
                                  height: 32,
                                  borderRadius: 8,
                                  border: '1px solid #fecaca',
                                  background: '#fef2f2',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  color: '#dc2626',
                                  transition: 'all 0.15s ease'
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.background = '#fee2e2'
                                  e.currentTarget.style.transform = 'translateY(-1px)'
                                  e.currentTarget.style.boxShadow = '0 2px 6px rgba(220, 38, 38, 0.2)'
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.background = '#fef2f2'
                                  e.currentTarget.style.transform = 'none'
                                  e.currentTarget.style.boxShadow = 'none'
                                }}
                              >
                                <Trash2 size={15} />
                              </button>
                            </Popconfirm>
                          </div>}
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
                          No Products Found
                        </div>
                        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4, maxWidth: 360, margin: '4px auto 16px' }}>
                          {searchQuery
                            ? `No items matching "${searchQuery}". Try searching with a different term.`
                            : 'No products in this category yet. Click "Add New Product" to create one.'}
                        </div>
                        {searchQuery && (
                          <button
                            onClick={() => {
                              setSearchQuery('')
                              setSelectedCategory('all')
                              setStockFilter('all')
                            }}
                            style={{
                              padding: '7px 16px',
                              borderRadius: 8,
                              border: '1px solid var(--border)',
                              background: '#ffffff',
                              color: 'var(--primary)',
                              fontWeight: 700,
                              fontSize: 12,
                              cursor: 'pointer'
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
          </div>
        </div>
      )}

      {/* ── Add / Edit Product Modal ── */}
      <ProductEditorDialog {...{ categories, saving, isSaving, isModalOpen, setIsModalOpen, editingProduct, form, handleClearBarcode, handleSaveProduct }} />
    </div>
  )
}

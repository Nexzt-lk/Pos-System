import {
  Filter,
  Search
} from 'lucide-react'
import type React from 'react'

interface Props {
  itemSearch: string
  setItemSearch: React.Dispatch<React.SetStateAction<string>>
  uniqueCategories: string[]
  itemCategoryFilter: string
  setItemCategoryFilter: React.Dispatch<React.SetStateAction<string>>
  setItemSortKey: React.Dispatch<React.SetStateAction<"revenue" | "qty" | "profit" | "margin">>
  itemSortKey: "revenue" | "qty" | "profit" | "margin"
}

export function ReportItemFilters({ itemSearch, setItemSearch, uniqueCategories, itemCategoryFilter, setItemCategoryFilter, setItemSortKey, itemSortKey }: Props) {
  return (<div style={{
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 16,
    padding: '10px 14px',
    background: '#f8fafc',
    borderRadius: 8,
    border: '1px solid #e2e8f0'
  }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 260 }}>
      {/* Search Input */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        background: '#ffffff',
        padding: '6px 12px',
        borderRadius: 6,
        border: '1px solid #cbd5e1',
        flex: 1,
        maxWidth: 320
      }}>
        <Search size={14} color="#64748b" />
        <input
          type="text"
          placeholder="Search item name or code..."
          value={itemSearch}
          onChange={(e) => setItemSearch(e.target.value)}
          style={{
            border: 'none',
            background: 'transparent',
            outline: 'none',
            fontSize: 12,
            width: '100%',
            color: '#0f172a'
          }}
        />
        {itemSearch && (
          <button
            onClick={() => setItemSearch('')}
            style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 11, color: '#94a3b8' }}
          >
            ✕
          </button>
        )}
      </div>

      {/* Category Filter */}
      {uniqueCategories.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Filter size={13} color="#64748b" />
          <select
            value={itemCategoryFilter}
            onChange={(e) => setItemCategoryFilter(e.target.value)}
            style={{
              padding: '6px 10px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#0f172a',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <option value="ALL">All Categories</option>
            {uniqueCategories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      )}
    </div>

    {/* Sort By Pills */}
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>Sort:</span>
      {[
        { key: 'revenue', label: 'Revenue' },
        { key: 'qty', label: 'Units Sold' },
        { key: 'profit', label: 'Profit' },
        { key: 'margin', label: 'Margin %' }
      ].map((s) => (
        <button
          key={s.key}
          onClick={() => setItemSortKey(s.key as 'revenue' | 'qty' | 'profit' | 'margin')}
          style={{
            padding: '4px 12px',
            borderRadius: 6,
            border: '1px solid',
            borderColor: itemSortKey === s.key ? '#0f172a' : '#cbd5e1',
            background: itemSortKey === s.key ? '#0f172a' : '#ffffff',
            color: itemSortKey === s.key ? '#ffffff' : '#64748b',
            fontSize: 11,
            fontWeight: itemSortKey === s.key ? 700 : 600,
            cursor: 'pointer',
            boxShadow: itemSortKey === s.key ? '0 1px 2px rgba(15,23,42,0.2)' : 'none',
            transition: 'all 0.15s ease'
          }}
        >
          {s.label}
        </button>
      ))}
    </div>
  </div>)
}

import { Alert, Button } from 'antd'
import {
  BarChart3,
  Calendar,
  CalendarDays,
  CalendarRange,
  Clock
} from 'lucide-react'
import { AnalyticsDetailModal } from './AnalyticsDetailModal'
import type { PeriodType } from './analyticsTypes'
import { ReportCashDrawerCard } from './ReportCashDrawerCard'
import { ReportCategoryBreakdown } from './ReportCategoryBreakdown'
import { ReportDateNavigator } from './ReportDateNavigator'
import { ReportExpenseCard } from './ReportExpenseCard'
import { ReportGeneratorModal } from './ReportGeneratorModal'
import { ReportInventoryValueCard } from './ReportInventoryValueCard'
import { ReportItemFilters } from './ReportItemFilters'
import { ReportItemHighlights } from './ReportItemHighlights'
import { ReportItemTable } from './ReportItemTable'
import { ReportOrderCountCard } from './ReportOrderCountCard'
import { ReportOrderTable } from './ReportOrderTable'
import { ReportPaymentBreakdown } from './ReportPaymentBreakdown'
import { ReportProfitCard } from './ReportProfitCard'
import { ReportActions } from './ReportActions'
import { ReportRevenueCard } from './ReportRevenueCard'
import { ReportTableTabs } from './ReportTableTabs'
import { ReportTimelinePanel } from './ReportTimelinePanel'
import { ReportTopProducts } from './ReportTopProducts'
import type { useReportsPage } from './useReportsPage'

export function ReportsView(props: ReturnType<typeof useReportsPage>) {
  const { error, PAYMENT_COLORS, PAYMENT_ICONS, CATEGORY_PALETTE, currentShop, period, setPeriod, customStartDate, setCustomStartDate, customEndDate, setCustomEndDate, chartMode, setChartMode, tableTab, setTableTab, itemSearch, setItemSearch, itemCategoryFilter, setItemCategoryFilter, itemSortKey, setItemSortKey, detailModal, setDetailModal, showReportGen, setShowReportGen, analytics, loading, loadAnalytics, handlePrevPeriod, handleNextPeriod, handleSetToday, periodDisplayLabel, handleExportProductsCSV, handleExportOrdersCSV, handleExportTimelineCSV, handleExportSummaryCSV, handleExportCSV, filteredAndSortedItems, uniqueCategories, itemSummary, isCurrentDayFuture } = props
  if (error) return <div className="page-container"><Alert type="error" message="Report unavailable" description={error} /><Button onClick={loadAnalytics}>Retry</Button></div>
  if (!analytics) return <div className="page-container">Loading reports...</div>

  return (
    <div className="page-container" style={{ overflowY: 'auto', padding: '18px 24px', gap: 24 }}>
      <div className="page-header" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 18, flexShrink: 0 }}>
        {/* Title & Branch */}
        <div style={{ minWidth: 260, flex: '1 1 auto' }}>
          <div className="page-title" style={{ fontSize: 20 }}>
            <BarChart3 size={20} color="#15803d" />
            <span>Sales & Revenue Analytics</span>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#15803d', background: '#f0fdf4', padding: '2px 8px', borderRadius: 99 }}>{periodDisplayLabel}</span>
          </div>
          <div className="page-subtitle">Performance Insights, Item Breakdown, and Store Activity - {currentShop?.name || 'Current shop'}</div>
        </div>

        {/* Period Selector Tabs (Daily, Weekly, Monthly, Custom) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', flexShrink: 0 }}>
          <div style={{
            display: 'inline-flex',
            background: '#f1f5f9',
            padding: 3,
            borderRadius: 8,
            border: '1px solid #e2e8f0'
          }}>
            {[
              { key: 'daily', label: 'Daily', icon: <Clock size={13} /> },
              { key: 'weekly', label: 'Weekly', icon: <CalendarDays size={13} /> },
              { key: 'monthly', label: 'Monthly', icon: <Calendar size={13} /> },
              { key: 'custom', label: 'Custom', icon: <CalendarRange size={13} /> }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setPeriod(tab.key as PeriodType)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 12px',
                  borderRadius: 6,
                  border: period === tab.key ? '1px solid #e2e8f0' : '1px solid transparent',
                  fontSize: 12,
                  fontWeight: period === tab.key ? 700 : 500,
                  cursor: 'pointer',
                  background: period === tab.key ? '#ffffff' : 'transparent',
                  color: period === tab.key ? '#0f172a' : '#64748b',
                  boxShadow: period === tab.key ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Quick Date Navigator */}
          {period !== 'custom' ? (
            <ReportDateNavigator {...{ handlePrevPeriod, periodDisplayLabel, handleNextPeriod, isCurrentDayFuture, period, handleSetToday }} />
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                style={{
                  padding: '5px 8px',
                  borderRadius: 6,
                  border: '1px solid #e2e8f0',
                  fontSize: 12,
                  fontWeight: 600,
                  background: '#ffffff',
                  color: '#0f172a'
                }}
              />
              <span style={{ fontSize: 12, color: '#94a3b8' }}>to</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                style={{
                  padding: '5px 8px',
                  borderRadius: 6,
                  border: '1px solid #e2e8f0',
                  fontSize: 12,
                  fontWeight: 600,
                  background: '#ffffff',
                  color: '#0f172a'
                }}
              />
            </div>
          )}

          {/* Action Buttons */}
          <ReportActions {...{ loadAnalytics, loading, setShowReportGen, tableTab, handleExportCSV, handleExportProductsCSV, handleExportOrdersCSV, handleExportTimelineCSV, handleExportSummaryCSV }} />
        </div>
      </div>

      {/* ───── VIEW MODE 1: STORE SALES & ITEM-WISE PERFORMANCE ───── */}
      {/* Interactive Clickable KPI Cards Grid - Clean, Cohesive, Minimalist Styling */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
        gap: 14
      }}>
        {/* Card 1: Total Revenue */}
        <ReportRevenueCard {...{ setDetailModal, analytics }} />

        {/* Card 2: Operating Expenses */}
        <ReportExpenseCard {...{ setDetailModal, analytics }} />

        {/* Card 3: Net Profit */}
        <ReportProfitCard {...{ setDetailModal, analytics }} />

        {/* Card 4: Inventory Valuation */}
        <ReportInventoryValueCard {...{ setDetailModal, analytics }} />

        {/* Card 5: Total Orders */}
        <ReportOrderCountCard {...{ setDetailModal, analytics }} />

        {/* Card 6: Cash in Register */}
        <ReportCashDrawerCard {...{ setDetailModal, analytics }} />
      </div>

      {/* Main Interactive Chart Section */}
      <ReportTimelinePanel {...{ period, setChartMode, chartMode, analytics }} />

      {/* Secondary Visual Breakdowns Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: 16
      }}>
        {/* Payment Methods Breakdown */}
        <ReportPaymentBreakdown {...{ analytics, PAYMENT_COLORS, PAYMENT_ICONS }} />

        {/* Top Selling Products */}
        <ReportTopProducts {...{ analytics }} />

        {/* Category Breakdown */}
        <ReportCategoryBreakdown {...{ analytics, CATEGORY_PALETTE }} />
      </div>

      {/* Detailed Chronological Breakdown & Recent Transactions */}
      <div style={{
        background: '#ffffff',
        borderRadius: 12,
        border: '1px solid #e2e8f0',
        padding: 20,
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.04)',
        marginBottom: 20
      }}>
        {/* Tabs */}
        <ReportTableTabs {...{ setTableTab, tableTab, filteredAndSortedItems, analytics, periodDisplayLabel }} />

        {/* Tab 1: Item-Wise Sales & Profit Performance Breakdown Table */}
        {tableTab === 'items' && (
          <div>
            {/* Quick Item Performance Highlights */}
            <ReportItemHighlights {...{ itemSummary }} />

            {/* Interactive Search & Filter Controls */}
            <ReportItemFilters {...{ itemSearch, setItemSearch, uniqueCategories, itemCategoryFilter, setItemCategoryFilter, setItemSortKey, itemSortKey }} />

            {/* Item Performance Table */}
            <ReportItemTable {...{ filteredAndSortedItems }} />
          </div>
        )}

        {/* Tab 2: Individual Completed Orders Log */}
        {tableTab === 'orders' && (
          <ReportOrderTable {...{ analytics, PAYMENT_ICONS }} />
        )}
      </div>
      {/* Interactive Detail Drill-down Modal */}
      {detailModal && (
        <AnalyticsDetailModal
          type={detailModal}
          onClose={() => setDetailModal(null)}
          analytics={analytics}
          shopName={currentShop?.name}
          periodLabel={periodDisplayLabel}
        />
      )}

      {/* Professional Executive Report Generator Modal */}
      {showReportGen && (
        <ReportGeneratorModal
          onClose={() => setShowReportGen(false)}
          analytics={analytics}
          currentShop={currentShop}
          currentPeriodLabel={periodDisplayLabel}
        />
      )}
    </div>
  )
}

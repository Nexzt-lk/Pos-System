import {
  Crown,
  DollarSign,
  Package,
  TrendingDown,
  TrendingUp
} from 'lucide-react'
import type { ReportKind } from "./ReportGeneratorModal"
export const reportTypes = [
  {
    key: 'pnl' as ReportKind,
    title: 'Executive P&L Statement',
    sinhala: 'සමස්ත ලාභ-අලාභ වාර්තාව',
    desc: 'Revenue, COGS, operating expenses & net margins',
    icon: <Crown size={16} />
  },
  {
    key: 'sales' as ReportKind,
    title: 'Sales & Invoices Report',
    sinhala: 'දෛනික විකුණුම් වාර්තාව',
    desc: 'Bills log, payments, discounts & ticket averages',
    icon: <DollarSign size={16} />
  },
  {
    key: 'expenses' as ReportKind,
    title: 'Operating Expenses Report',
    sinhala: 'දෛනික වියදම් විස්තර වාර්තාව',
    desc: 'Vouchers categorized by rent, utilities, wages, etc.',
    icon: <TrendingDown size={16} />
  },
  {
    key: 'inventory' as ReportKind,
    title: 'Inventory & Stock Audit',
    sinhala: 'තොග හා අඩු තොග වාර්තාව',
    desc: 'Locked capital, critical low stock & damaged loss',
    icon: <Package size={16} />
  },
  {
    key: 'products' as ReportKind,
    title: 'Item Sales & Profit Contribution',
    sinhala: 'භාණ්ඩ අනුව ලාභ වාර්තාව',
    desc: 'Product unit sales, revenue share & gross margins',
    icon: <TrendingUp size={16} />
  }
]

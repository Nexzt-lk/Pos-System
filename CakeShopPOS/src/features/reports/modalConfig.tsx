import {
  DollarSign,
  Package,
  Receipt,
  TrendingDown,
  TrendingUp,
  Wallet
} from 'lucide-react'
export const modalConfig = {
  revenue: {
    title: 'Daily Sales & Income Breakdown',
    sinhalaTitle: 'දෛනික ආදායම් හා විකුණුම් විස්තරය',
    icon: <DollarSign size={20} color="#16a34a" />,
    color: '#15803d',
    bgColor: '#f0fdf4',
    borderColor: '#bbf7d0',
    pillBg: '#f0fdf4',
    pillColor: '#166534',
    pillBorder: '#bbf7d0'
  },
  expenses: {
    title: 'Daily Operating Expenses Audit',
    sinhalaTitle: 'දෛනික මෙහෙයුම් වියදම් විගණනය',
    icon: <TrendingDown size={20} color="#dc2626" />,
    color: '#dc2626',
    bgColor: '#fef2f2',
    borderColor: '#fecaca',
    pillBg: '#fef2f2',
    pillColor: '#991b1b',
    pillBorder: '#fecaca'
  },
  profit: {
    title: 'Executive Profit & Loss (P&L) Statement',
    sinhalaTitle: 'විධායක ලාභ-අලාභ (P&L) වාර්තාව',
    icon: <TrendingUp size={20} color="#059669" />,
    color: '#059669',
    bgColor: '#ecfdf5',
    borderColor: '#a7f3d0',
    pillBg: '#ecfdf5',
    pillColor: '#065f46',
    pillBorder: '#a7f3d0'
  },
  inventory: {
    title: 'Inventory Capital & Low Stock Audit',
    sinhalaTitle: 'තොග වටිනාකම හා අඩු තොග විගණනය',
    icon: <Package size={20} color="#0f172a" />,
    color: '#0f172a',
    bgColor: '#f8fafc',
    borderColor: '#e2e8f0',
    pillBg: '#f1f5f9',
    pillColor: '#334155',
    pillBorder: '#e2e8f0'
  },
  orders: {
    title: 'Customer Bills & Order Volume Log',
    sinhalaTitle: 'මුළු බිල්පත් හා පාරිභෝගික වාර්තාව',
    icon: <Receipt size={20} color="#0f172a" />,
    color: '#0f172a',
    bgColor: '#f8fafc',
    borderColor: '#e2e8f0',
    pillBg: '#f1f5f9',
    pillColor: '#334155',
    pillBorder: '#e2e8f0'
  },
  cash: {
    title: 'Counter Cash Reconciliation & Drawer Audit',
    sinhalaTitle: 'මුදල් ලාච්චුවේ ශේෂය හා ගිණුම් විගණනය',
    icon: <Wallet size={20} color="#d97706" />,
    color: '#d97706',
    bgColor: '#fffbeb',
    borderColor: '#fde68a',
    pillBg: '#fffbeb',
    pillColor: '#92400e',
    pillBorder: '#fde68a'
  }
}

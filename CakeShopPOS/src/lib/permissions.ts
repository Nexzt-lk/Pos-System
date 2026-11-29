// One place for what each role may open in the screens. It mirrors the API's rules
// (CakeShopAPI/CakeShop.API/Security/ShopScopeFilter.cs), so a tab is only shown when the API will serve it.
// New accounts are owner, cashier or staff; 'manager' exists only on older accounts, and the API still honours it.
export type Role = 'owner' | 'manager' | 'cashier' | 'staff'

export type Tab = 'pos' | 'orders' | 'products' | 'inventory' | 'reports' | 'expenses' | 'users' | 'settings'

const TABS: Record<Role, readonly Tab[]> = {
  owner: ['pos', 'orders', 'products', 'inventory', 'reports', 'expenses', 'users', 'settings'],
  manager: ['pos', 'orders', 'products', 'inventory', 'reports', 'expenses'],
  cashier: ['pos', 'orders', 'products'],
  staff: ['pos', 'orders', 'products']
}

const toRole = (role?: string | null): Role =>
  role === 'owner' || role === 'manager' || role === 'staff' ? role : 'cashier'

export const allowedTabs = (role?: string | null): readonly Tab[] => TABS[toRole(role)]

export const canOpenTab = (role: string | null | undefined, tab: string): boolean =>
  allowedTabs(role).includes(tab as Tab)

// Owners and managers may give any discount, including one on the whole order. Everyone else gets only
// the discount the owner set on each product, applied automatically in the cart.
export const canGiveAnyDiscount = (role?: string | null): boolean => {
  const r = toRole(role)
  return r === 'owner' || r === 'manager'
}

// Adding, editing and removing products needs owner or manager in the API.
export const canManageCatalog = (role?: string | null): boolean => {
  const r = toRole(role)
  return r === 'owner' || r === 'manager'
}

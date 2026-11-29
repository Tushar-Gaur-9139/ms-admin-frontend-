export const navigation = [
  { section: 'Workspace', items: ['Overview', 'Orders', 'Products'] },
  { section: 'Management', items: ['Inventory', 'Customers', 'Roles', 'Users', 'Reports', 'Settings'] },
]

export const pagePaths = {
  Overview: '/',
  Orders: '/orders',
  Products: '/products',
  Inventory: '/inventory',
  Customers: '/customers',
  Roles: '/roles',
  Users: '/users',
  Reports: '/reports',
  Settings: '/settings',
}

export const pagePermissions = {
  Overview: 'overview.view',
  Orders: 'orders.view',
  Products: 'products.view',
  Inventory: 'inventory.view',
  Customers: 'customers.view',
  Reports: 'reports.view',
  Settings: 'settings.view',
}

export const inventoryPages = [
  { id: 'companies', label: 'Companies', path: '/inventory/companies' },
  { id: 'products', label: 'Products', path: '/inventory/products' },
  { id: 'models', label: 'Models', path: '/inventory/models' },
  { id: 'stock', label: 'Spare Parts', path: '/inventory/stock' },
]

export const orderPages = [
  { id: 'new', label: 'New Order', path: '/orders/new' },
  { id: 'cart', label: 'Cart', path: '/orders/cart' },
  { id: 'details', label: 'Order Details', path: '/orders/details' },
]

export function orderPageFromPath(pathname) {
  const path = pathname.toLowerCase().replace(/\/+$/, '')
  return orderPages.find(page => page.path === path)
}

export function inventoryPageFromPath(pathname) {
  const path = pathname.replace(/\/+$/, '')
  return inventoryPages.find(page => page.path === path)
}

export function pageFromPath(pathname) {
  if (orderPageFromPath(pathname)) return 'Orders'
  if (inventoryPageFromPath(pathname)) return 'Inventory'
  return Object.entries(pagePaths).find(([, path]) => path === pathname)?.[0] ?? null
}

export function canManageRoles(user) {
  return ['admin', 'super_admin'].includes(user?.role)
}

export function canViewPage(user, page) {
  if (page === 'Roles' || page === 'Users') {
    return canManageRoles(user)
  }

  return Boolean(user.permissions?.includes(pagePermissions[page]))
}

export const metrics = [
  { label: 'Total sales', value: '—', note: 'Waiting for store data' },
  { label: 'Orders', value: '—', note: 'Waiting for store data' },
  { label: 'Products', value: '—', note: 'Waiting for catalogue data' },
  { label: 'Low stock items', value: '—', note: 'Waiting for inventory data' },
]

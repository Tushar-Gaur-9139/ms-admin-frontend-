import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import GuestOnly from './components/auth/GuestOnly'
import RequireAuth from './components/auth/RequireAuth'
import RequirePermission from './components/auth/RequirePermission'
import AuthScreen from './components/auth/AuthScreen'
import Dashboard from './components/dashboard/Dashboard'
import useAdminTheme from './components/dashboard/useAdminTheme'
import Overview from './components/dashboard/Overview'
import ComingSoon from './components/dashboard/ComingSoon'
import RoleManagement from './modules/roles/RoleManagement'
import UserManagement from './modules/users/UserManagement'
import CustomerManagement from './modules/customers/CustomerManagement'
import ReportManagement from './modules/reports/ReportManagement'
import BrandManagement from './modules/products/BrandManagement'
import InventoryManagement from './modules/inventory/InventoryManagement'
import NewOrder from './modules/orders/NewOrder'
import OrderDetails from './modules/orders/OrderDetails'
import OrderCart from './modules/orders/OrderCart'
import { inventoryPageFromPath, inventoryPages, orderPageFromPath, orderPages, pageFromPath } from './lib/adminConfig'

function App() {
  const { pathname } = useLocation()
  const [theme, setTheme] = useAdminTheme()

  useEffect(() => {
    const path = pathname.toLowerCase().replace(/\/+$/, '') || '/'
    const authPages = { '/login': 'Sign in', '/reset-password': 'Reset password' }
    const page = authPages[path] ?? inventoryPageFromPath(path)?.label ?? orderPageFromPath(path)?.label ?? pageFromPath(path)
    const brand = 'M.S. Enterprises Admin'
    document.title = page ? `${page} | ${brand}` : brand
  }, [pathname])

  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<AuthScreen />} />
        <Route path="/reset-password" element={<AuthScreen initialMode="reset" />} />
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<Dashboard theme={theme} setTheme={setTheme} />}>
          <Route element={<RequirePermission page="Overview" />}>
            <Route index element={<Overview />} />
          </Route>
          <Route element={<RequirePermission page="Orders" />}>
            <Route path="/orders" element={<Navigate replace to="/orders/details" />} />
            {orderPages.map(({ id, path }) => (
              <Route key={id} path={path} element={id === 'new' ? <NewOrder /> : id === 'cart' ? <OrderCart /> : <OrderDetails />} />
            ))}
          </Route>
          <Route element={<RequirePermission page="Products" />}>
            <Route path="products" element={<BrandManagement />} />
          </Route>
          <Route element={<RequirePermission page="Inventory" />}>
            <Route path="/inventory" element={<Navigate replace to="/inventory/products" />} />
            <Route path="/inventory/categories" element={<Navigate replace to="/inventory/products" />} />
            <Route path="/inventory/product-mapping" element={<Navigate replace to="/inventory/products" />} />
            <Route path="/inventory/parts" element={<Navigate replace to="/inventory/stock" />} />
            {inventoryPages.map(({ id, path }) => (
              <Route key={id} path={path} element={<InventoryManagement key={id} section={id} />} />
            ))}
          </Route>
          <Route element={<RequirePermission page="Customers" />}>
            <Route path="customers" element={<CustomerManagement />} />
          </Route>
          <Route element={<RequirePermission page="Roles" />}>
            <Route path="roles" element={<RoleManagement />} />
          </Route>
          <Route element={<RequirePermission page="Users" />}>
            <Route path="users" element={<UserManagement />} />
          </Route>
          <Route element={<RequirePermission page="Reports" />}>
            <Route path="reports" element={<ReportManagement />} />
          </Route>
          <Route element={<RequirePermission page="Settings" />}>
            <Route path="settings" element={<ComingSoon page="Settings" />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate replace to="/" />} />
    </Routes>
  )
}

export default App

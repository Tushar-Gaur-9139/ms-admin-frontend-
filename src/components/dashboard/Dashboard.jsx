import { useEffect, useRef, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import DashboardHeader from './DashboardHeader'
import PageHeading from './PageHeading'
import { useAuth } from '../../context/AuthContext'
import { canViewPage, inventoryPageFromPath, orderPageFromPath, pageFromPath, pagePaths } from '../../lib/adminConfig'
import useOrderCart from '../../modules/orders/useOrderCart'
import './dashboard-shell.css'

function Dashboard({ theme, setTheme }) {
  const { user, authError, signOut } = useAuth()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const menuButton = useRef(null)
  const customerStorageKey = `ms-order-customer-${user.id}`
  const [orderCustomer, setOrderCustomer] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(customerStorageKey))
    } catch {
      return null
    }
  })
  const canViewOrders = canViewPage(user, 'Orders')
  const cart = useOrderCart(canViewOrders ? orderCustomer?.id : null)
  const activePage = pageFromPath(pathname) ?? 'Overview'
  const inventoryPage = inventoryPageFromPath(pathname)
  const orderPage = orderPageFromPath(pathname)
  const subpage = inventoryPage ?? orderPage
  const needsCustomer = orderPage?.id === 'new' && canViewOrders && !orderCustomer

  useEffect(() => {
    if (!orderCustomer) {
      sessionStorage.removeItem(customerStorageKey)
      return
    }
    const { id, name, business_name } = orderCustomer
    sessionStorage.setItem(customerStorageKey, JSON.stringify({ id, name, business_name }))
  }, [customerStorageKey, orderCustomer])

  useEffect(() => {
    if (!menuOpen) return
    const drawer = document.getElementById('admin-sidebar')
    const trigger = menuButton.current
    const desktop = window.matchMedia('(min-width: 701px)')
    const visibleLinks = () => [...drawer.querySelectorAll('a[href], button:not(:disabled)')]
      .filter(element => element.getClientRects().length)
    visibleLinks()[0]?.focus()

    function handleKey(event) {
      if (document.querySelector('dialog[open]')) return
      if (event.key === 'Escape') setMenuOpen(false)
      if (event.key !== 'Tab') return
      const links = visibleLinks()
      const edge = event.shiftKey ? links[0] : links.at(-1)
      if (document.activeElement !== edge && drawer.contains(document.activeElement)) return
      event.preventDefault()
      const next = event.shiftKey ? links.at(-1) : links[0]
      next?.focus()
    }

    document.addEventListener('keydown', handleKey)
    function closeOnDesktop(event) {
      if (event.matches) setMenuOpen(false)
    }
    desktop.addEventListener('change', closeOnDesktop)
    return () => {
      document.removeEventListener('keydown', handleKey)
      desktop.removeEventListener('change', closeOnDesktop)
      if (drawer.contains(document.activeElement) || document.activeElement === document.body) trigger?.focus()
    }
  }, [menuOpen])

  if (needsCustomer && canViewPage(user, 'Customers')) {
    return <Navigate replace to={pagePaths.Customers} state={{ selectOrderCustomer: true }} />
  }

  return (
    <div className={`admin-layout premium-shell${collapsed ? ' sidebar-collapsed' : ''}`}>
      <Sidebar
        closeMenu={() => setMenuOpen(false)}
        menuOpen={menuOpen}
        onLogout={signOut}
        user={user}
      />
      <div className="main-content">
        <DashboardHeader
          activePage={activePage}
          subpage={subpage?.label}
          menuOpen={menuOpen}
          menuButton={menuButton}
          collapsed={collapsed}
          onOpenMenu={() => setMenuOpen(true)}
          onToggleSidebar={() => setCollapsed(current => !current)}
          onLogout={signOut}
          theme={theme}
          setTheme={setTheme}
          user={user}
          orderCustomer={orderCustomer}
          cartCount={canViewOrders ? cart.lines.reduce((sum, line) => sum + line.quantity, 0) : null}
          onClearOrderCustomer={() => setOrderCustomer(null)}
        />
        <main className="page-content">
          {authError && <p className="dashboard-error" role="alert">{authError}</p>}
          {inventoryPage?.id !== 'stock' && canViewPage(user, activePage) && <PageHeading activePage={activePage} title={subpage?.label} user={user} />}
          {needsCustomer
            ? <p role="alert">You need access to Customers to select a customer and start an order.</p>
            : <Outlet context={{ orderCustomer, setOrderCustomer, cart }} />}
        </main>
        <footer className="admin-footer">
          <img src="/favicon.svg" alt="" width="24" height="24" />
          <span>M.S. Enterprises · Admin Portal</span>
        </footer>
      </div>
    </div>
  )
}

export default Dashboard

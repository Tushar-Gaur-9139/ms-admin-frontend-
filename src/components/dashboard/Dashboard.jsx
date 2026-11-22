import { useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import DashboardHeader from './DashboardHeader'
import PageHeading from './PageHeading'
import { useAuth } from '../../context/AuthContext'
import { canViewPage, inventoryPageFromPath, orderPageFromPath, pageFromPath, pagePaths } from '../../lib/adminConfig'

function Dashboard() {
  const { user, authError, signOut } = useAuth()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [orderCustomer, setOrderCustomer] = useState(null)
  const activePage = pageFromPath(pathname) ?? 'Overview'
  const inventoryPage = inventoryPageFromPath(pathname)
  const orderPage = orderPageFromPath(pathname)
  const subpage = inventoryPage ?? orderPage
  const needsCustomer = orderPage?.id === 'new' && canViewPage(user, 'Orders') && !orderCustomer

  if (needsCustomer && canViewPage(user, 'Customers')) {
    return <Navigate replace to={pagePaths.Customers} state={{ selectOrderCustomer: true }} />
  }

  return (
    <div className="admin-layout">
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
          onOpenMenu={() => setMenuOpen(true)}
          user={user}
          orderCustomer={orderCustomer}
          onClearOrderCustomer={() => setOrderCustomer(null)}
        />
        <main className="page-content">
          {authError && <p className="dashboard-error" role="alert">{authError}</p>}
          {inventoryPage?.id !== 'parts' && canViewPage(user, activePage) && <PageHeading activePage={activePage} title={subpage?.label} user={user} />}
          {needsCustomer
            ? <p role="alert">You need access to Customers to select a customer and start an order.</p>
            : <Outlet context={{ orderCustomer, setOrderCustomer }} />}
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

import { ShoppingCart, X } from 'lucide-react'
import Brand from '../Brand'

function DashboardHeader({ activePage, menuOpen, onOpenMenu, subpage, user, orderCustomer, onClearOrderCustomer }) {
  const customerName = orderCustomer?.business_name || orderCustomer?.name
  return (
    <header className="topbar">
      <button aria-expanded={menuOpen} aria-label="Open navigation" className="mobile-menu-button" onClick={onOpenMenu} type="button">☰</button>
      <Brand compact />
      <div className="breadcrumbs">
        <span>Admin</span><span aria-hidden="true">/</span>
        {subpage ? <><span>{activePage}</span><span aria-hidden="true">/</span><strong>{subpage}</strong></> : <strong>{activePage}</strong>}
      </div>
      <div className="topbar-right">
        {orderCustomer && (
          <div className="topbar-order-customer">
            <ShoppingCart size={15} aria-hidden="true" />
            <span title={customerName}>Order for <strong>{customerName}</strong></span>
            <button type="button" className="active-order-clear-btn" onClick={onClearOrderCustomer} aria-label="Clear order customer">
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        )}
        <div className="topbar-avatar" title={user.role_name ?? user.role}>{user.name?.slice(0, 1).toUpperCase()}</div>
      </div>
    </header>
  )
}

export default DashboardHeader

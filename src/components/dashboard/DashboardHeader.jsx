import { Bell, CheckCheck, CircleCheck, CircleAlert, Info, MessageSquare, TriangleAlert, ChevronRight, Menu, PanelLeft, Search, ShoppingCart, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { canManageRoles, canViewPage } from '../../lib/adminConfig'
import { API_NOTIFICATION_EVENT, getInquiries, handleInquiry } from '../../lib/api'
import FormDialog from '../dialogs/FormDialog'
import CommandPalette from './CommandPalette'
import ProfileDropdown from './ProfileDropdown'

const activityStyles = {
  success: { Icon: CircleCheck, title: 'Completed successfully' },
  error: { Icon: CircleAlert, title: 'Something went wrong' },
  warning: { Icon: TriangleAlert, title: 'Needs your attention' },
  info: { Icon: Info, title: 'Workspace update' },
}

export default function DashboardHeader({ activePage, menuOpen, onOpenMenu, menuButton, collapsed, onToggleSidebar, subpage, user, orderCustomer, cartCount, onClearOrderCustomer, onLogout, theme, setTheme }) {
  const [overlay, setOverlay] = useState(null)
  const closeProfile = useCallback(() => setOverlay(current => current === 'profile' ? null : current), [])
  const [notifications, setNotifications] = useState([])
  const [lastReadId, setLastReadId] = useState(0)
  const notificationId = useRef(0)
  const allowed = canManageRoles(user) || canViewPage(user, 'Customers')
  const [inbox, setInbox] = useState({})
  const inquiries = allowed && inbox.owner === user.id ? inbox.items : []
  const [revision, refresh] = useState(0)
  useEffect(() => {
    if (!allowed) return
    const controller = new AbortController()
    let timer
    async function poll() {
      try {
        const items = await getInquiries(controller.signal)
        if (!controller.signal.aborted) setInbox({ owner: user.id, items })
      } catch (error) {
        if (controller.signal.aborted) return
        setInbox(previous => error.status === 403 || error.status === 401
          ? { failed: true } : { ...previous, failed: true })
      }
      if (!controller.signal.aborted) timer = setTimeout(poll, 30000)
    }
    poll()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [allowed, user.id, revision])

  async function resolveInquiry(id) {
    try {
      await handleInquiry(id)
      refresh(value => value + 1)
    } catch {
      // The shared API feedback component displays the error.
    }
  }

  const unread = inquiries.length + ( overlay === 'notifications' ? 0 : notifications.filter(entry => entry.id > lastReadId).length)
  const customerName = orderCustomer?.business_name || orderCustomer?.name

  useEffect(() => {
    function handleKey(event) {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        setOverlay(current => current === 'search' ? null : 'search')
      }
    }
    function recordActivity(event) {
      const { icon, message, notificationKey } = event.detail
      if (icon === 'resolved') {
        setNotifications(current => {
          const remaining = current.filter(previous => previous.icon !== 'error' || previous.notificationKey !== notificationKey)
          return remaining.length === current.length ? current : remaining
        })
        return
      }
      const entry = { icon, message, notificationKey, createdAt: new Date().toISOString(), id: ++notificationId.current }
      setNotifications(current => [
        entry,
        ...current.filter(previous => previous.icon !== 'error'
          || (notificationKey ? previous.notificationKey !== notificationKey
            : icon !== 'error' || previous.notificationKey || previous.message !== message)),
      ].slice(0, 12))
    }
    window.addEventListener('keydown', handleKey)
    window.addEventListener(API_NOTIFICATION_EVENT, recordActivity)
    return () => {
      window.removeEventListener('keydown', handleKey)
      window.removeEventListener(API_NOTIFICATION_EVENT, recordActivity)
    }
  }, [])

  return (
    <>
      <header className="topbar premium-topbar">
        <button ref={menuButton} aria-expanded={menuOpen} aria-controls="admin-sidebar" aria-label="Open navigation" className="mobile-menu-button" onClick={onOpenMenu} type="button"><Menu size={18} aria-hidden="true" /></button>
        <button aria-expanded={!collapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className="shell-icon-button shell-sidebar-toggle" onClick={onToggleSidebar} type="button"><PanelLeft size={18} aria-hidden="true" /></button>
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <span>{subpage ? activePage : 'Workspace'}</span><ChevronRight size={13} aria-hidden="true" /><strong>{subpage || activePage}</strong>
        </nav>
        <div className="topbar-right">
          {orderCustomer && (
            <div className="topbar-order-customer">
              <ShoppingCart size={15} aria-hidden="true" />
              <span title={customerName}>Order for <strong>{customerName}</strong></span>
              <button type="button" className="active-order-clear-btn" onClick={onClearOrderCustomer} aria-label="Clear order customer"><X size={15} aria-hidden="true" /></button>
            </div>
          )}
          <button className="shell-search-button" type="button" onClick={() => setOverlay('search')} aria-label="Search workspace" aria-keyshortcuts="Control+K Meta+K">
            <Search size={17} aria-hidden="true" /><span>Search</span><kbd>{/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</kbd>
          </button>
          {cartCount !== null && <Link to="/orders/cart" className="shell-icon-button shell-cart-button" aria-label={`Open cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}>
            <ShoppingCart size={18} aria-hidden="true" />
            <span className="shell-cart-count" aria-live="polite">{cartCount > 99 ? '99+' : cartCount}</span>
          </Link>}
          <button className="shell-icon-button" type="button" onClick={() => setOverlay('notifications')} aria-label={unread ? 'Notifications, ' + unread + ' unread' : 'Notifications'}>
            <Bell size={18} aria-hidden="true" />{unread > 0 && <span className="shell-unread" aria-hidden="true" />}
          </button>
          <ProfileDropdown user={user} theme={theme} setTheme={setTheme} open={overlay === 'profile'} onToggle={() => setOverlay(current => current === 'profile' ? null : 'profile')} onClose={closeProfile} onLogout={onLogout} />
        </div>
      </header>
      {overlay === 'search' && <CommandPalette user={user} onClose={() => setOverlay(null)} />}
      {overlay === 'notifications' && (
        <FormDialog title="Notifications" subtitle="Contact inquiries and recent workspace activity" className="shell-notification-dialog" onClose={() => { setLastReadId(notificationId.current); setOverlay(null) }}>
          <div className="admin-dialog-body shell-notification-body" style={{ maxHeight: '70vh', overflowY: 'auto', overscrollBehavior: 'contain' }}>
            {allowed && inbox.failed && <p className="shell-inbox-error" role="alert"><TriangleAlert size={18} aria-hidden="true" />Could not refresh contact inquiries.</p>}
            {inquiries.length > 0 && <section>
              <h3 className="shell-activity-heading"><MessageSquare size={16} aria-hidden="true" />Contact inquiries <span>{inquiries.length}</span></h3>
              {inquiries.map(item => <article key={item.id} className="shell-inquiry-card">
                <strong>{item.purpose} - {item.name}</strong>
                <div><a href={'mailto:' + item.email}>{item.email}</a></div>
                {item.phone && <div><a href={'tel:' + item.phone}>{item.phone}</a></div>}
                <small>{item.created_at}</small>
                <p style={{ whiteSpace: 'pre-wrap' }}>{item.query}</p>
                <button type="button" className="admin-button" onClick={() => resolveInquiry(item.id)}>Mark handled</button>
              </article>)}
            </section>}
            {notifications.length ? <section>
              <h3 className="shell-activity-heading">Recent activity <span>{notifications.length}</span></h3>
              <ul className="shell-notifications">{notifications.map(entry => {
                const kind = Object.hasOwn(activityStyles, entry.icon) ? entry.icon : 'info'
                const { Icon, title } = activityStyles[kind]
                return <li key={entry.id} className={`shell-activity-card shell-activity-${kind}`}>
                  <span className="shell-activity-icon"><Icon size={20} aria-hidden="true" /></span>
                  <div className="shell-activity-content"><div className="shell-activity-meta"><strong>{title}</strong>{entry.id > lastReadId && <span className="shell-activity-new">New</span>}</div>
                    <p>{entry.message}</p><time dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</time>
                  </div>
                </li>
              })}</ul>
            </section> : !inquiries.length && <div className="shell-notification-empty"><span><CheckCheck size={28} aria-hidden="true" /></span><h3>You're all caught up</h3><p>New inquiries and workspace updates will appear here.</p></div>}
          </div>
          {!!notifications.length && <div className="admin-dialog-footer">
            <button type="button" className="admin-button" onClick={() => setNotifications([])}>Clear activity</button>
          </div>}
        </FormDialog>
      )}
    </>
  )
}

import { useId, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import Brand from '../Brand'
import { BarChart3, Boxes, ChevronDown, Home, LayoutGrid, LogOut, Package, Settings, ShieldCheck, ShoppingCart, SlidersHorizontal, UsersRound } from 'lucide-react'
import { canViewPage, inventoryPages, navigation, orderPages, pageFromPath, pagePaths } from '../../lib/adminConfig'

const sectionIcons = { Workspace: LayoutGrid, Management: SlidersHorizontal }

const navigationIcons = {
  Overview: Home,
  Inventory: Boxes,
  Orders: ShoppingCart,
  Products: Package,
  Customers: UsersRound,
  Roles: ShieldCheck,
  Users: UsersRound,
  Reports: BarChart3,
  Settings,
}

const subpages = { Inventory: inventoryPages, Orders: orderPages }

function SidebarDisclosure({ label, icon: Icon, current, group = false, children }) {
  const { pathname } = useLocation()
  const [toggle, setToggle] = useState(null)
  const submenuId = useId()
  const expanded = toggle?.path === pathname ? toggle.expanded : current

  return (
    <div>
      <button
        aria-controls={submenuId}
        aria-expanded={expanded}
        className={`nav-item nav-disclosure${group ? ' nav-section-toggle' : ''}${current ? ' nav-disclosure-current' : ''}`}
        onClick={() => setToggle({ path: pathname, expanded: !expanded })}
        type="button"
      >
        <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
        {label}
        <ChevronDown size={14} className="nav-disclosure-chevron" aria-hidden="true" />
      </button>
      <ul className={group ? 'nav-section-items' : 'nav-submenu'} hidden={!expanded} id={submenuId}>
        {children}
      </ul>
    </div>
  )
}

function Sidebar({ onLogout, user, menuOpen, closeMenu }) {
  const { pathname } = useLocation()
  const activePage = pageFromPath(pathname)
  const sections = navigation
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => canViewPage(user, item)),
    }))
    .filter((section) => section.items.length > 0)

  return (
    <>
      {menuOpen && <button aria-label="Close navigation" className="mobile-nav-backdrop" onClick={closeMenu} type="button" />}
      <aside id="admin-sidebar" className={`sidebar${menuOpen ? ' sidebar-open' : ''}`}>
        <Brand />
        <nav aria-label="Admin navigation">
          {sections.map(({ section, items }) => (
            <div className="nav-section" key={section}>
              <SidebarDisclosure label={section} icon={sectionIcons[section]} current={items.includes(activePage)} group>
                {items.map(item => {
                  const pages = subpages[item]
                  if (pages) return (
                    <li key={item}>
                      <SidebarDisclosure label={item} icon={navigationIcons[item]} current={activePage === item}>
                        {pages.map(({ id, label, path }) => (
                          <li key={id}>
                            <NavLink className={({ isActive }) => `nav-item nav-subitem${isActive ? ' active' : ''}`} end onClick={closeMenu} to={path}>
                              {label}
                            </NavLink>
                          </li>
                        ))}
                      </SidebarDisclosure>
                    </li>
                  )
                  const Icon = navigationIcons[item]
                  const path = pagePaths[item]
                  return (
                    <li key={item}>
                      <NavLink className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`} end={path === '/'} onClick={closeMenu} to={path}>
                        <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
                        {item}
                      </NavLink>
                    </li>
                  )
                })}
              </SidebarDisclosure>
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="user-avatar">{user.name?.slice(0, 1).toUpperCase()}</div>
          <div className="user-details">
            <strong>{user.name}</strong>
            <span>{user.role_name ?? user.role}</span>
          </div>
          <button aria-label="Sign out" className="logout-button" onClick={onLogout} title="Sign out" type="button"><LogOut size={15} aria-hidden="true" /></button>
        </div>
      </aside>
    </>
  )
}

export default Sidebar

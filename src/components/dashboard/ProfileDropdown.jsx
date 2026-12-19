import { Check, LogOut, Monitor, Moon, Sun } from 'lucide-react'
import { useEffect, useRef } from 'react'

const modes = [
  { value: 'system', label: 'System', description: 'Follow your device', Icon: Monitor },
  { value: 'light', label: 'Light', description: 'A brighter workspace', Icon: Sun },
  { value: 'dark', label: 'Dark', description: 'Easy on the eyes', Icon: Moon },
]

export default function ProfileDropdown({ user, theme, setTheme, open, onToggle, onClose, onLogout }) {
  const container = useRef(null)
  const trigger = useRef(null)
  const menu = useRef(null)

  useEffect(() => {
    if (!open) return
    menu.current?.querySelector('[aria-checked="true"]')?.focus()
    function dismiss(event) {
      if (!container.current?.contains(event.target)) onClose()
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [open, onClose])

  function closeAndFocus() {
    onClose()
    trigger.current?.focus()
  }

  function handleKey(event) {
    if (event.key === 'Escape') {
      event.preventDefault()
      closeAndFocus()
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const items = [...menu.current.querySelectorAll('button')]
    const index = items.indexOf(document.activeElement)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
      : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
    items[next]?.focus()
  }

  return <div className="shell-profile" ref={container}>
    <button ref={trigger} type="button" className="topbar-avatar shell-profile-button"
      onClick={onToggle} aria-label="Profile and appearance" aria-haspopup="menu"
      aria-expanded={open} aria-controls={open ? 'admin-profile-menu' : undefined}
      onKeyDown={event => { if (!open && ['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); onToggle() } }}>
      {user.name?.slice(0, 1).toUpperCase()}
    </button>
    {open && <div className="shell-profile-dropdown" ref={menu} onKeyDown={handleKey}>
      <div className="shell-profile-summary"><span className="shell-profile-initial" aria-hidden="true">{user.name?.slice(0, 1).toUpperCase()}</span><div><strong>{user.name}</strong><span>{user.role_name ?? user.role}</span></div></div>
      <p className="shell-profile-label" id="admin-appearance-label">Appearance</p>
      <div role="menu" id="admin-profile-menu" aria-label="Profile and appearance">
        <div role="group" aria-labelledby="admin-appearance-label">
          {modes.map(({ value, label, description, Icon }) => <button type="button" role="menuitemradio" aria-checked={theme === value} key={value}
            className="shell-profile-option" onClick={() => { setTheme(value); closeAndFocus() }}>
            <Icon size={19} aria-hidden="true" /><span><strong>{label}</strong><small>{description}</small></span>
            {theme === value && <Check size={17} aria-hidden="true" />}
          </button>)}
        </div>
        <div className="shell-profile-footer"><button type="button" role="menuitem" className="shell-profile-option" onClick={() => { onClose(); onLogout() }}><LogOut size={18} aria-hidden="true" /><strong>Sign out</strong></button></div>
      </div>
    </div>}
  </div>
}

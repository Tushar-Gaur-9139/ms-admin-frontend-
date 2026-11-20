import { useEffect, useId, useRef, useState } from 'react'
import { EllipsisVertical } from 'lucide-react'
import './row-action-menu.css'

export default function RowActionMenu({ label, actions }) {
  const id = useId()
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const closeTimer = useRef(null)
  const [expanded, setExpanded] = useState(false)

  useEffect(() => () => window.clearTimeout(closeTimer.current), [])
  useEffect(() => {
    if (!expanded) return
    function dismissOnMove(event) {
      const menu = menuRef.current
      if (menu?.matches(':popover-open') && !menu.contains(event.target instanceof Node ? event.target : null)) menu.hidePopover()
    }
    window.addEventListener('resize', dismissOnMove)
    window.addEventListener('scroll', dismissOnMove, true)
    return () => {
      window.removeEventListener('resize', dismissOnMove)
      window.removeEventListener('scroll', dismissOnMove, true)
    }
  }, [expanded])

  const choices = actions.filter(Boolean)
  if (!choices.length) return null

  function keepOpen() {
    window.clearTimeout(closeTimer.current)
  }

  function closeAfterHover(event) {
    if (event.pointerType !== 'mouse') return
    keepOpen()
    closeTimer.current = window.setTimeout(() => {
      const menu = menuRef.current
      if (menu?.matches(':popover-open') && !menu.contains(document.activeElement)) menu.hidePopover()
    }, 180)
  }

  function closeMenu(restoreFocus = false) {
    keepOpen()
    if (restoreFocus) triggerRef.current?.focus()
    menuRef.current?.hidePopover()
  }

  function openMenu(focusFirst = false) {
    keepOpen()
    const menu = menuRef.current
    if (!menu.matches(':popover-open')) {
      const anchor = triggerRef.current.getBoundingClientRect()
      menu.showPopover()
      const gap = 6
      const left = Math.max(8, Math.min(anchor.right - menu.offsetWidth, document.documentElement.clientWidth - menu.offsetWidth - 8))
      const below = anchor.bottom + gap
      const top = below + menu.offsetHeight <= window.innerHeight - 8 ? below : Math.max(8, anchor.top - gap - menu.offsetHeight)
      Object.assign(menu.style, { left: `${left}px`, top: `${top}px` })
    }
    if (focusFirst) menu.querySelector('button:not(:disabled)')?.focus()
  }

  function handleMenuKeys(event) {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      closeMenu(true)
      return
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
    const items = [...menuRef.current.querySelectorAll('button:not(:disabled)')]
    if (!items.length) return
    event.preventDefault()
    const index = items.indexOf(document.activeElement)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
      : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
    items[next].focus()
  }

  return (
    <>
      <button ref={triggerRef} type="button" className="role-icon-button row-action-trigger" aria-label={label} aria-haspopup="menu" aria-controls={id} aria-expanded={expanded}
        onPointerEnter={event => { if (event.pointerType === 'mouse') openMenu() }}
        onPointerLeave={closeAfterHover}
        onClick={event => openMenu(event.detail === 0)}
        onKeyDown={event => {
          if (event.key === 'ArrowDown') {
            event.preventDefault()
            openMenu(true)
          }
        }}
      ><EllipsisVertical size={18} aria-hidden="true" /></button>
      <div id={id} ref={menuRef} popover="auto" className="row-action-menu" role="menu" aria-label={label}
        onToggle={event => setExpanded(event.currentTarget.matches(':popover-open'))}
        onPointerEnter={keepOpen}
        onPointerLeave={closeAfterHover}
        onKeyDown={handleMenuKeys}
      >
        {choices.map(({ label: actionLabel, icon: Icon, onSelect, disabled, danger }) => (
          <button key={actionLabel} type="button" role="menuitem" className={danger ? 'row-action-danger' : undefined} disabled={disabled} onClick={() => {
            closeMenu(true)
            onSelect()
          }}>
            {Icon && <Icon size={16} aria-hidden="true" />} {actionLabel}
          </button>
        ))}
      </div>
    </>
  )
}

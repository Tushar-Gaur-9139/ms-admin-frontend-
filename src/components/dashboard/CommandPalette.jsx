import { ArrowUpRight, Search } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import FormDialog from '../dialogs/FormDialog'
import { canViewPage, inventoryPages, orderPages, pagePaths } from '../../lib/adminConfig'

export default function CommandPalette({ user, onClose }) {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [index, setIndex] = useState(0)
  const destinations = Object.entries(pagePaths).flatMap(([label, path]) => {
    if (!canViewPage(user, label)) return []
    if (label === 'Orders') return orderPages
    if (label === 'Inventory') return inventoryPages.map(page => ({ ...page, label: 'Inventory / ' + page.label }))
    return [{ label, path }]
  }).filter(page => page.label.toLowerCase().includes(search.trim().toLowerCase()))

  function select(page) {
    onClose()
    navigate(page.path)
  }

  return (
    <FormDialog title="Search workspace" compact onClose={onClose} onSubmit={event => {
      event.preventDefault()
      if (destinations[index]) select(destinations[index])
    }}>
      <div className="admin-dialog-body">
        <label className="premium-command-search">
          <Search size={18} aria-hidden="true" />
          <input className="form-control" aria-label="Search pages" placeholder="Find a page…" value={search} onChange={event => { setSearch(event.target.value); setIndex(0) }} onKeyDown={event => {
            if (!destinations.length || !['ArrowUp', 'ArrowDown'].includes(event.key)) return
            event.preventDefault()
            setIndex(current => (current + (event.key === 'ArrowDown' ? 1 : -1) + destinations.length) % destinations.length)
          }} />
        </label>
        <ul className="premium-command-results" aria-label="Matching pages">
          {destinations.map((page, position) => <li key={page.path}>
            <button type="button" className={position === index ? 'command-current' : ''} onClick={() => select(page)}>
              {page.label}<ArrowUpRight size={15} aria-hidden="true" />
            </button>
          </li>)}
        </ul>
        {!destinations.length && <p>No matching pages.</p>}
      </div>
    </FormDialog>
  )
}

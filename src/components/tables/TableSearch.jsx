import { Search } from 'lucide-react'

export default function TableSearch({ label, placeholder = label, value, onChange }) {
  return (
    <label className="admin-control admin-table-search">
      <Search size={16} aria-hidden="true" />
      <input type="search" aria-label={label} placeholder={placeholder} value={value} onChange={event => onChange(event.target.value)} />
    </label>
  )
}

import { Columns3 } from 'lucide-react'

export default function TableColumns({ columns, visible, onChange }) {
  return (
    <details className="premium-column-menu">
      <summary><Columns3 size={16} aria-hidden="true" /> Columns</summary>
      <div>
        {Object.entries(columns).map(([key, label]) => (
          <label key={key}><input type="checkbox" checked={visible[key]} onChange={event => onChange(key, event.target.checked)} /> {label}</label>
        ))}
      </div>
    </details>
  )
}

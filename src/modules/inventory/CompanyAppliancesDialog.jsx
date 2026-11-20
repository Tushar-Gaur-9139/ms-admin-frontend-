import { useState } from 'react'
import FormDialog from '../../components/dialogs/FormDialog'
import { brandManagementApi } from '../../lib/api'

export default function CompanyAppliancesDialog({ company, applianceTypes, onClose, onSave }) {
  const [selectedIds, setSelectedIds] = useState(() => new Set(company.appliance_types?.map(type => type.id)))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function toggleType(id) {
    setSelectedIds(current => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const result = await brandManagementApi.updateBrand(company.id, { appliance_type_ids: [...selectedIds] })
      onSave(result.brand)
    } catch (failure) {
      setError(Object.values(failure.errors ?? {}).flat()[0] || failure.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormDialog title={`Map products to ${company.name}`} subtitle="Select products from the global catalog." compact saving={saving} onClose={onClose} onSubmit={save}>
      <div className="admin-dialog-body">
        <div className="appliance-checklist">
          {applianceTypes.map(type => (
            <label className={`appliance-check-item${selectedIds.has(type.id) ? ' checked' : ''}`} key={type.id}>
              <input type="checkbox" checked={selectedIds.has(type.id)} disabled={saving} onChange={() => toggleType(type.id)} />
              {type.name}
            </label>
          ))}
        </div>
        {error && <p className="field-error" role="alert">{error}</p>}
      </div>
      <div className="admin-dialog-footer">
        <button type="button" className="admin-button" disabled={saving} onClick={onClose}>Cancel</button>
        <button type="submit" className="admin-button admin-button-primary" disabled={saving}>{saving ? 'Saving...' : 'Save mapping'}</button>
      </div>
    </FormDialog>
  )
}

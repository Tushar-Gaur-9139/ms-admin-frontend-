import RowActionMenu from '../../components/tables/RowActionMenu'
import TablePagination from '../../components/tables/TablePagination'
import TablePageSizeSelect from '../../components/tables/TablePageSizeSelect'
import useTablePagination from '../../components/tables/useTablePagination'
import PageDataLoading from '../../components/feedback/PageDataLoading'
import { ArrowUpRight, Pencil, Plus, Trash2 } from 'lucide-react'
import FormDialog from '../../components/dialogs/FormDialog'
import { confirmAction } from '../../lib/confirmAction'
import { useState, useEffect, useCallback, useRef } from 'react'
import { brandLogoSrc, brandManagementApi } from '../../lib/api'
import CompanyLogoField from './CompanyLogoField'

// ─── QC Badge ───────────────────────────────────────────────────────────────
function BrandCard({ brand, onEdit, onDelete, onViewModels, isSelected }) {
  const logo = brandLogoSrc(brand.logo_url)
  return (
    <article className={`brand-card${isSelected ? ' brand-card-selected' : ''}`}>
      <header className="brand-card-header">
        {logo && <img key={logo} src={logo} alt="" className="company-logo-thumbnail" loading="lazy" onError={event => { event.currentTarget.hidden = true }} />}
        <div className="brand-card-info">
          <h3>{brand.name}</h3>
          <span className="brand-short-code">{brand.short_code}</span>
        </div>
        <span className={`status-pill ${brand.is_active ? 'status-pill-active' : 'status-pill-inactive'}`}>{brand.is_active ? 'Active' : 'Inactive'}</span>
      </header>

      <dl className="brand-card-stats">
        <div><dt>Models</dt><dd>{brand.appliance_models_count ?? 0}</dd></div>
        <div><dt>Spare parts</dt><dd>{brand.spare_parts_count ?? 0}</dd></div>
      </dl>

      {!!brand.appliance_types?.length && (
        <ul className="brand-appliance-tags" aria-label="Appliance types">
          {brand.appliance_types.map(type => <li key={type.id}>{type.name}</li>)}
        </ul>
      )}

      <footer className="brand-card-actions">
        <button type="button" className="brand-model-button" aria-haspopup="dialog" onClick={() => onViewModels(brand)}>
          View models <ArrowUpRight size={15} aria-hidden="true" />
        </button>
        <RowActionMenu label={`Actions for ${brand.name}`} actions={[
          onEdit && { label: 'Edit company', icon: Pencil, onSelect: () => onEdit(brand) },
          onDelete && { label: 'Delete company', icon: Trash2, danger: true, onSelect: () => onDelete(brand) },
        ]} />
      </footer>
    </article>
  )
}

function ModelRow({ model, onEdit, onDelete }) {
  return (
    <tr>
      <td><code className="model-code">{model.model_number}</code></td>
      <td>{model.model_name || <span className="text-muted">—</span>}</td>
      <td>{model.appliance_type ? <span className="appliance-tag">{model.appliance_type.name}</span> : '—'}</td>
      <td>{model.series_year || '—'}</td>
      <td>{model.serial_prefix ? <code>{model.serial_prefix}</code> : '—'}</td>
      <td>
        {model.serial_range_start && model.serial_range_end
          ? <code style={{ fontSize: 11 }}>{model.serial_range_start} – {model.serial_range_end}</code>
          : '—'}
      </td>
      <td>
        <span className={`status-pill ${model.is_active ? 'status-pill-active' : 'status-pill-inactive'}`}>
          {model.is_active ? 'Active' : 'Inactive'}
        </span>
      </td>
      <td>
        <div style={{ display: 'flex', gap: 6 }}>
          <RowActionMenu label={`Actions for ${model.model_number}`} actions={[
            onEdit && { label: 'Edit model', icon: Pencil, onSelect: () => onEdit(model) },
            onDelete && { label: 'Delete model', icon: Trash2, danger: true, onSelect: () => onDelete(model) },
          ]} />
        </div>
      </td>
    </tr>
  )
}

// ─── Brand Modal ─────────────────────────────────────────────────────────────
function BrandModal({ brand, onClose, onSave }) {
  const isEdit = !!brand?.id
  const [form, setForm] = useState({
    name: brand?.name || '',
    short_code: brand?.short_code || '',
    description: brand?.description || '',
    logo_url: brand?.logo_url || '',
    is_active: brand?.is_active ?? true,
    sort_order: brand?.sort_order ?? 0,
  })
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [logo, setLogo] = useState(null)
  const [customShortCode, setCustomShortCode] = useState(false)

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }))

  const autoShortCode = (name) => {
    return name.replace(/[^A-Za-z]/g, '').substring(0, 4).toUpperCase()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    try {
      let res
      if (isEdit) {
        res = await brandManagementApi.updateBrand(brand.id, form, logo)
      } else {
        res = await brandManagementApi.createBrand(form, logo)
      }
      onSave(res.brand)
    } catch (err) {
      setErrors(Object.keys(err.errors ?? {}).length ? err.errors : { form: [err.message] })
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormDialog title={isEdit ? 'Edit company' : 'Add company'} saving={saving} onClose={onClose} onSubmit={handleSubmit}>
      <div className="admin-dialog-body">
        {errors.form?.[0] && <p className="role-feedback role-feedback-error" role="alert">{errors.form[0]}</p>}
        <fieldset className="company-form-section">
          <legend>Company details</legend>
          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="company-name">Company name <span className="req">*</span></label>
              <input
                id="company-name"
                autoComplete="organization"
                value={form.name}
                onChange={e => {
                  set('name', e.target.value)
                  if (!isEdit && !customShortCode) set('short_code', autoShortCode(e.target.value))
                }}
                className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                placeholder="e.g. Samsung"
                required
              />
              {errors.name && <span className="field-error">{errors.name[0]}</span>}
            </div>
            <div className="form-group">
              <label htmlFor="company-short-code">Short code <span className="req">*</span></label>
              <input
                value={form.short_code}
                id="company-short-code"
                onChange={e => {
                  setCustomShortCode(true)
                  set('short_code', e.target.value.toUpperCase().substring(0, 10))
                }}
                className={`form-control ${errors.short_code ? 'is-invalid' : ''}`}
                placeholder="e.g. SAM"
                required maxLength={10}
                style={{ textTransform: 'uppercase', letterSpacing: 2 }}
              />
              {errors.short_code && <span className="field-error">{errors.short_code[0]}</span>}
              <small className="form-hint">Used in SKU: ME-{form.short_code || 'XXX'}-0001</small>
            </div>
          </div>
  
          <div className="form-group">
            <label htmlFor="company-description">Description</label>
            <textarea
              id="company-description"
              value={form.description}
              onChange={e => set('description', e.target.value)}
              className="form-control"
              rows={2}
              placeholder="Company description"
            />
          </div>
  
          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="company-sort-order">Sort order</label>
              <input
                type="number" id="company-sort-order" min={0} value={form.sort_order}
                onChange={e => set('sort_order', parseInt(e.target.value) || 0)}
                className="form-control"
              />
            </div>
            <div className="form-group">
              <span>Status</span>
              <div className="toggle-row">
                <input
                  type="checkbox" id="brand-active"
                  checked={form.is_active}
                  onChange={e => set('is_active', e.target.checked)}
                />
                <label htmlFor="brand-active" className="toggle-label">
                  {form.is_active ? 'Active' : 'Inactive'}
                </label>
              </div>
            </div>
          </div>
        </fieldset>

        <CompanyLogoField
          file={logo}
          url={form.logo_url}
          disabled={saving}
          serverError={errors.logo?.[0] || errors.logo_url?.[0]}
          onFileChange={file => {
            setLogo(file)
            setErrors(current => ({ ...current, logo: undefined }))
          }}
          onRemoveSavedLogo={() => set('logo_url', '')}
        />
  
      </div>
      <div className="admin-dialog-footer">
        <button type="button" className="admin-button" onClick={onClose} disabled={saving}>Cancel</button>
        <button type="submit" className="admin-button admin-button-primary" disabled={saving}>
          {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create company'}
        </button>
      </div>
    </FormDialog>
  )
}

// ─── Model Modal ─────────────────────────────────────────────────────────────
function ModelModal({ model, brand, applianceTypes, onClose, onSave }) {
  const isEdit = !!model?.id
  const [form, setForm] = useState({
    appliance_type_id: model?.appliance_type_id || applianceTypes[0]?.id || '',
    model_number: model?.model_number || '',
    model_name: model?.model_name || '',
    series_year: model?.series_year || '',
    serial_prefix: model?.serial_prefix || '',
    serial_range_start: model?.serial_range_start || '',
    serial_range_end: model?.serial_range_end || '',
    is_active: model?.is_active ?? true,
  })
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    try {
      let res
      if (isEdit) {
        res = await brandManagementApi.updateModel(model.id, form)
      } else {
        res = await brandManagementApi.createModel(brand.id, form)
      }
      onSave(res.model)
    } catch (err) {
      if (err?.errors) setErrors(err.errors)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormDialog title={isEdit ? 'Edit model' : `Add model for ${brand?.name}`} saving={saving} onClose={onClose} onSubmit={handleSubmit}>
      <div className="admin-dialog-body">
        <div className="form-row-2">
          <div className="form-group">
            <label>Appliance Type <span className="req">*</span></label>
            <select
              value={form.appliance_type_id}
              onChange={e => set('appliance_type_id', parseInt(e.target.value))}
              className="form-control" required
            >
              <option value="">Select appliance</option>
              {applianceTypes.map(at => (
                <option key={at.id} value={at.id}>{at.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Model Number <span className="req">*</span></label>
            <input
              value={form.model_number}
              onChange={e => set('model_number', e.target.value)}
              className={`form-control ${errors.model_number ? 'is-invalid' : ''}`}
              placeholder="e.g. AR12NV"
              required
            />
            {errors.model_number && <span className="field-error">{errors.model_number[0]}</span>}
          </div>
        </div>
  
        <div className="form-row-2">
          <div className="form-group">
            <label>Model Name</label>
            <input
              value={form.model_name}
              onChange={e => set('model_name', e.target.value)}
              className="form-control"
              placeholder="e.g. WindFree 12000BTU"
            />
          </div>
          <div className="form-group">
            <label>Series / Year</label>
            <input
              value={form.series_year}
              onChange={e => set('series_year', e.target.value)}
              className="form-control"
              placeholder="e.g. 2022-2024"
            />
          </div>
        </div>
  
        <div className="form-group">
          <label>Serial Number Prefix</label>
          <input
            value={form.serial_prefix}
            onChange={e => set('serial_prefix', e.target.value)}
            className="form-control"
            placeholder="e.g. 08AR"
          />
        </div>
  
        <div className="form-row-2">
          <div className="form-group">
            <label>Serial Range Start</label>
            <input
              value={form.serial_range_start}
              onChange={e => set('serial_range_start', e.target.value)}
              className="form-control" placeholder="e.g. 08AR100000"
            />
          </div>
          <div className="form-group">
            <label>Serial Range End</label>
            <input
              value={form.serial_range_end}
              onChange={e => set('serial_range_end', e.target.value)}
              className="form-control" placeholder="e.g. 08AR999999"
            />
          </div>
        </div>
  
        <div className="form-group">
          <div className="toggle-row">
            <input
              type="checkbox" id="model-active"
              checked={form.is_active}
              onChange={e => set('is_active', e.target.checked)}
            />
            <label htmlFor="model-active" className="toggle-label">
              {form.is_active ? 'Active' : 'Inactive'}
            </label>
          </div>
        </div>
      </div>
      <div className="admin-dialog-footer">
        <button type="button" className="admin-button" onClick={onClose} disabled={saving}>Cancel</button>
        <button type="submit" className="admin-button admin-button-primary" disabled={saving}>
          {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Add model'}
        </button>
      </div>
    </FormDialog>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────
function DeleteModelDialog({ model, onClose, onDeleted }) {
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  async function deleteModel(event) {
    event.preventDefault()
    setDeleting(true)
    setError('')
    try {
      await brandManagementApi.deleteModel(model.id)
      onDeleted(model)
    } catch (failure) {
      setError(failure.message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <FormDialog title="Delete model?" subtitle="This permanently removes the model from the company registry." confirmation saving={deleting} onClose={onClose} onSubmit={deleteModel}>
      <div className="admin-dialog-body">
        <div className="admin-confirmation-record">
          <strong>{model.model_number}</strong>
          {model.model_name && <span>{model.model_name}</span>}
        </div>
        {error && <p className="admin-confirmation-error" role="alert">{error}</p>}
      </div>
      <div className="admin-dialog-footer">
        <button type="button" className="admin-button" data-dialog-initial-focus disabled={deleting} onClick={onClose}>Cancel</button>
        <button type="submit" className="admin-button admin-button-danger" disabled={deleting}>{deleting ? 'Deleting...' : 'Delete model'}</button>
      </div>
    </FormDialog>
  )
}

export default function BrandManagement({ embedded = false, canManage = true, modelsOnly = false } = {}) {
  const [brands, setBrands] = useState([])
  const [applianceTypes, setApplianceTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedBrand, setSelectedBrand] = useState(null)
  const [models, setModels] = useState([])
  const [modelsLoading, setModelsLoading] = useState(false)
  const [filterAppliance, setFilterAppliance] = useState('')
  const [modelsError, setModelsError] = useState('')
  const latestModelsRequest = useRef(0)
  const companiesPagination = useTablePagination(brands)
  const modelsPagination = useTablePagination(models)

  // Modals
  const [showBrandModal, setShowBrandModal] = useState(false)
  const [editingBrand, setEditingBrand] = useState(null)
  const [showModelModal, setShowModelModal] = useState(false)
  const [editingModel, setEditingModel] = useState(null)
  const [modelToDelete, setModelToDelete] = useState(null)

  // Toast
  const [toast, setToast] = useState(null)
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  const loadBrands = useCallback(async () => {
    setLoading(true)
    try {
      const res = await brandManagementApi.getBrands()
      setBrands(res.brands || [])
      setApplianceTypes(res.appliance_types || [])
    } catch {
      showToast('Failed to load brands.', 'error')
    } finally {
      setLoading(false)
    }
  }, [])

  const loadModels = useCallback(async (brand, applianceTypeId = '') => {
    const requestId = ++latestModelsRequest.current
    setModelsLoading(true)
    setModelsError('')
    try {
      const res = await brandManagementApi.getBrandModels(brand.id, applianceTypeId || null)
      if (requestId === latestModelsRequest.current) setModels(res.models || [])
    } catch (failure) {
      if (requestId === latestModelsRequest.current) setModelsError(failure.message)
    } finally {
      if (requestId === latestModelsRequest.current) setModelsLoading(false)
    }
  }, [])

  useEffect(() => { loadBrands() }, [loadBrands])

  const handleSelectBrand = (brand) => {
    setSelectedBrand(brand)
    setFilterAppliance('')
    modelsPagination.setPage(1)
    loadModels(brand)
  }

  const closeModelRegistry = () => {
    latestModelsRequest.current += 1
    setSelectedBrand(null)
    setModels([])
  }

  const handleFilterAppliance = (atId) => {
    setFilterAppliance(atId)
    modelsPagination.setPage(1)
    if (selectedBrand) loadModels(selectedBrand, atId)
  }

  const handleBrandSaved = (brand) => {
    setSelectedBrand(current => current?.id === brand.id ? brand : current)
    setBrands(prev => {
      const idx = prev.findIndex(b => b.id === brand.id)
      if (idx >= 0) { const a = [...prev]; a[idx] = brand; return a }
      return [brand, ...prev]
    })
    setShowBrandModal(false)
    setEditingBrand(null)
    showToast(editingBrand ? 'Brand updated!' : 'Brand created!')
  }

  const handleDeleteBrand = async (brand) => {
    const confirmation = await confirmAction({ title: 'Delete company?', text: brand.name, confirmButtonText: 'Delete', destructive: true })
    if (!confirmation.isConfirmed) return
    try {
      await brandManagementApi.deleteBrand(brand.id)
      setBrands(prev => prev.filter(b => b.id !== brand.id))
      if (selectedBrand?.id === brand.id) { setSelectedBrand(null); setModels([]) }
      showToast('Brand deleted.')
    } catch (err) {
      showToast(err?.message || 'Cannot delete brand.', 'error')
    }
  }

  const handleModelSaved = () => {
    setShowModelModal(false)
    setEditingModel(null)
    loadModels(selectedBrand, filterAppliance)
    loadBrands()
    showToast(editingModel ? 'Model updated!' : 'Model added!')
  }

  const handleModelDeleted = (model) => {
    setModelToDelete(null)
    setModels(prev => prev.filter(m => m.id !== model.id))
    loadBrands()
    showToast('Model deleted.')
  }

  const mappedApplianceTypes = applianceTypes.filter(type => selectedBrand?.appliance_types?.some(item => item.id === type.id))
  const modelFormTypes = editingModel?.appliance_type && !mappedApplianceTypes.some(type => type.id === editingModel.appliance_type.id)
    ? [...mappedApplianceTypes, editingModel.appliance_type]
    : mappedApplianceTypes

  const modelRegistry = selectedBrand && (
    <div className={modelsOnly ? 'model-registry-panel' : 'admin-dialog-body model-registry-panel'}>
      <div className="model-registry-header">
        <p aria-live="polite">{modelsLoading ? 'Loading models…' : modelsError ? 'Models unavailable' : `${models.length} ${models.length === 1 ? 'model' : 'models'}`}</p>
        <div className="admin-toolbar">
              <TablePageSizeSelect value={modelsPagination.pageSize} onChange={modelsPagination.changePageSize} />
          <select
            aria-label="Filter models by appliance"
            value={filterAppliance}
            onChange={e => handleFilterAppliance(e.target.value)}
            className="admin-control"
            style={{ minWidth: 160, maxWidth: 200 }}
          >
            <option value="">All Appliances</option>
            {applianceTypes.map(at => (
              <option key={at.id} value={at.id}>{at.name}</option>
            ))}
          </select>
          {canManage && <button
            type="button"
            className="admin-button admin-button-primary"
              disabled={!mappedApplianceTypes.length}
            onClick={() => { setEditingModel(null); setShowModelModal(true) }}
          >
            <Plus size={16} aria-hidden="true" /> Add model
          </button>}
        </div>
        {canManage && !mappedApplianceTypes.length && <small className="form-hint">Map products to this company under Product Mapping before adding models.</small>}
      </div>

      <div className="admin-table-viewport admin-table-frame">
        <table className="admin-data-table model-registry-table">
          <thead>
            <tr>
              <th>Model Number</th>
              <th>Model Name</th>
              <th>Appliance</th>
              <th>Series</th>
              <th>Serial Prefix</th>
              <th>Serial Range</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {modelsLoading ? (
              <tr><td colSpan={8}><PageDataLoading compact label="Loading models..." /></td></tr>
            ) : modelsError ? (
              <tr><td colSpan={8}><p role="alert">{modelsError}</p><button type="button" className="admin-button" onClick={() => loadModels(selectedBrand, filterAppliance)}>Retry</button></td></tr>
            ) : models.length === 0 ? (
              <tr><td colSpan={8} className="text-center text-muted">{filterAppliance ? 'No models for this appliance.' : 'No models registered for this company.'}</td></tr>
            ) : modelsPagination.pageItems.map(m => (
              <ModelRow
                key={m.id}
                model={m}
                onEdit={canManage ? m => { setEditingModel(m); setShowModelModal(true) } : undefined}
                onDelete={canManage ? setModelToDelete : undefined}
              />
            ))}
          </tbody>
        </table>
      </div>
      {!modelsLoading && !modelsError && <TablePagination page={modelsPagination.page} pageSize={modelsPagination.pageSize} total={modelsPagination.total} onPageChange={modelsPagination.setPage} />}
    </div>
  )

  return (
    <div className="page-wrapper">
      {/* Toast */}
      {toast && (
        <div className={`toast-notification ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>
          {toast.msg}
        </div>
      )}

      {modelsOnly ? (
        <section className="panel role-table-panel model-registry-page" aria-label="Model registry">
          <div className="admin-toolbar">
            <label htmlFor="model-company">Company</label>
            <select id="model-company" className="admin-control" value={selectedBrand?.id ?? ''} disabled={loading && !brands.length} onChange={event => {
              const company = brands.find(brand => String(brand.id) === event.target.value)
              if (company) handleSelectBrand(company)
              else closeModelRegistry()
            }}>
              <option value="">Select a company</option>
              {brands.map(brand => <option value={brand.id} key={brand.id}>{brand.name}</option>)}
            </select>
          </div>
          {loading && !brands.length ? <PageDataLoading label="Loading companies..." /> : modelRegistry ||
            <p className="role-empty">{brands.length ? 'Select a company to view its models.' : 'Add a company before registering models.'}</p>}
        </section>
      ) : (
        <>
          <div className="role-access-intro">
            <div className="role-access-intro-copy">
              <strong>{embedded ? 'Company directory' : 'Brand directory'}</strong>
            </div>
            <div className="role-access-intro-count">{brands.length} {embedded ? (brands.length === 1 ? 'company' : 'companies') : (brands.length === 1 ? 'brand' : 'brands')}</div>
            <TablePageSizeSelect value={companiesPagination.pageSize} onChange={companiesPagination.changePageSize} />
            {canManage && <button
              className="admin-button admin-button-primary"
              style={{ marginLeft: 12 }}
              onClick={() => { setEditingBrand(null); setShowBrandModal(true) }}
            >
              {embedded ? '+ Add Company' : '+ Add Brand'}
            </button>}
          </div>

          {/* Brand Cards Grid */}
          <div className="brands-grid">
            {loading && !brands.length ? (
              <PageDataLoading label={embedded ? "Loading companies..." : "Loading brands..."} />
            ) : brands.length === 0 ? (
              <div className="empty-state">
                <p>No brands yet. Add your first brand above.</p>
              </div>
            ) : companiesPagination.pageItems.map(brand => (
              <BrandCard
                key={brand.id}
                brand={brand}
                isSelected={selectedBrand?.id === brand.id}
                onEdit={canManage ? b => { setEditingBrand(b); setShowBrandModal(true) } : undefined}
                onDelete={canManage ? handleDeleteBrand : undefined}
                onViewModels={handleSelectBrand}
              />
            ))}
          </div>
          {!loading && <TablePagination page={companiesPagination.page} pageSize={companiesPagination.pageSize} total={companiesPagination.total} onPageChange={companiesPagination.setPage} />}
        </>
      )}

      {!modelsOnly && selectedBrand && (
        <FormDialog title={`${selectedBrand.name} models`} onClose={closeModelRegistry}>
          {modelRegistry}
          <div className="admin-dialog-footer">
            <button type="button" className="admin-button" onClick={closeModelRegistry}>Close</button>
          </div>
        </FormDialog>
      )}

      {modelToDelete && <DeleteModelDialog model={modelToDelete} onClose={() => setModelToDelete(null)} onDeleted={handleModelDeleted} />}

      {/* Brand Modal */}
      {showBrandModal && (
        <BrandModal
          brand={editingBrand}
          onClose={() => { setShowBrandModal(false); setEditingBrand(null) }}
          onSave={handleBrandSaved}
        />
      )}

      {/* Model Modal */}
      {showModelModal && selectedBrand && (
        <ModelModal
          model={editingModel}
          brand={selectedBrand}
          applianceTypes={modelFormTypes}
          onClose={() => { setShowModelModal(false); setEditingModel(null) }}
          onSave={handleModelSaved}
        />
      )}
    </div>
  )
}


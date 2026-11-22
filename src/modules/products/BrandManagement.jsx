import RowActionMenu from '../../components/tables/RowActionMenu'
import TablePagination from '../../components/tables/TablePagination'
import TablePageSizeSelect from '../../components/tables/TablePageSizeSelect'
import useTablePagination from '../../components/tables/useTablePagination'
import PageDataLoading from '../../components/feedback/PageDataLoading'
import { Building2, Package, Pencil, Plus, Trash2 } from 'lucide-react'
import EmptyState from '../../components/feedback/EmptyState'
import FormDialog from '../../components/dialogs/FormDialog'
import { confirmAction } from '../../lib/confirmAction'
import { useState, useEffect, useCallback, useRef } from 'react'
import { brandManagementApi, catalogImageSrc } from '../../lib/api'
import BrandCard from './BrandCard'
import CompanyLogoField, { ImageUploadField } from './CompanyLogoField'
import CatalogThumbnail from '../../components/CatalogThumbnail'

// ─── QC Badge ───────────────────────────────────────────────────────────────
function ModelRow({ model, onEdit, onDelete, showCompany }) {
  return (
    <tr>
      <td><CatalogThumbnail image={model.image_url} name={model.model_number} /></td>
      <td><code className="model-code">{model.model_number}</code></td>
      <td>{model.model_name || <span className="text-muted">—</span>}</td>
      {showCompany && <td>{model.companyName}</td>}
      <td>{model.appliance_type ? <span className="appliance-tag">{model.appliance_type.name}</span> : '—'}</td>
      <td>{model.series_year || '—'}</td>
      <td>{model.serial_number || model.serial_prefix ? <code>{model.serial_number || model.serial_prefix}</code> : '—'}</td>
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
    serial_number: model?.serial_number || '',
    purchase_price: model?.purchase_price ?? '',
    sale_price: model?.sale_price ?? '',
    serial_range_start: model?.serial_range_start || '',
    serial_range_end: model?.serial_range_end || '',
    is_active: model?.is_active ?? true,
  })
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [image, setImage] = useState(null)

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    try {
      let res
      if (isEdit) {
        res = await brandManagementApi.updateModel(model.id, form, image)
      } else {
        res = await brandManagementApi.createModel(brand.id, form, image)
      }
      onSave(res.model)
    } catch (err) {
      setErrors(err.errors ?? { form: [err.message] })
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormDialog title={isEdit ? 'Edit model' : `Add model for ${brand?.name}`} saving={saving} onClose={onClose} onSubmit={handleSubmit}>
      <div className="admin-dialog-body">
        {errors.form && <p className="field-error" role="alert">{errors.form[0]}</p>}
        <div className="form-row-2">
          <label className="form-group">
            Purchase price (₹)
            <input className="form-control" type="number" min="0" max="9999999999.99" step="0.01" value={form.purchase_price} onChange={e => set('purchase_price', e.target.value)} />
            {errors.purchase_price && <span className="field-error">{errors.purchase_price[0]}</span>}
          </label>
          <label className="form-group">
            Selling price (₹)
            <input className="form-control" type="number" min="0" max="9999999999.99" step="0.01" value={form.sale_price} onChange={e => set('sale_price', e.target.value)} />
            {errors.sale_price && <span className="field-error">{errors.sale_price[0]}</span>}
          </label>
        </div>
        <label className="form-group">
          Serial number
          <input className="form-control" maxLength={100} value={form.serial_number} onChange={e => set('serial_number', e.target.value)} />
          {errors.serial_number && <span className="field-error">{errors.serial_number[0]}</span>}
        </label>
        <ImageUploadField label="Model image" file={image} savedImage={catalogImageSrc(model?.image_url)} onFileChange={setImage} disabled={saving} serverError={errors.image?.[0]} />
        <div className="form-row-2">
          <div className="form-group">
            <label>Product <span className="req">*</span></label>
            <select
              value={form.appliance_type_id}
              onChange={e => set('appliance_type_id', parseInt(e.target.value))}
              className="form-control" required
            >
              <option value="">Select a product</option>
              {applianceTypes.map(at => (
                <option key={at.id} value={at.id}>{at.name}</option>
              ))}
            </select>
            {errors.appliance_type_id && <span className="field-error">{errors.appliance_type_id[0]}</span>}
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
  const [brandsError, setBrandsError] = useState('')
  const [selectedBrand, setSelectedBrand] = useState(null)
  const [models, setModels] = useState([])
  const [modelsLoading, setModelsLoading] = useState(false)
  const [filterAppliance, setFilterAppliance] = useState('')
  const [modelsError, setModelsError] = useState('')
  const latestModelsRequest = useRef(0)
  const companiesPagination = useTablePagination(brands)
  const visibleModels = modelsOnly ? models.filter(model =>
    (!selectedBrand || model.companyId === selectedBrand.id) &&
    (!filterAppliance || String(model.appliance_type_id) === filterAppliance)
  ) : models
  const modelsPagination = useTablePagination(visibleModels)
  const modelColumnCount = modelsOnly ? 10 : 9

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

  const loadModels = useCallback(async (companies, applianceTypeId = '') => {
    const requestId = ++latestModelsRequest.current
    setModelsLoading(true)
    setModelsError('')
    try {
      const results = await Promise.all(companies.map(async company => {
        const res = await brandManagementApi.getBrandModels(company.id, applianceTypeId || null)
        return (res.models || []).map(model => ({ ...model, companyId: company.id, companyName: company.name }))
      }))
      if (requestId === latestModelsRequest.current) setModels(results.flat())
    } catch (failure) {
      if (requestId === latestModelsRequest.current) setModelsError(failure.message)
    } finally {
      if (requestId === latestModelsRequest.current) setModelsLoading(false)
    }
  }, [])

  const loadBrands = useCallback(async () => {
    setLoading(true)
    setBrandsError('')
    if (modelsOnly) setModelsError('')
    try {
      const res = await brandManagementApi.getBrands()
      const companies = res.brands || []
      setBrands(companies)
      setApplianceTypes(res.appliance_types || [])
      if (modelsOnly) await loadModels(companies)
    } catch {
      if (modelsOnly) setModelsError('Failed to load companies.')
      else setBrandsError('Could not load the directory.')
    } finally {
      setLoading(false)
    }
  }, [loadModels, modelsOnly])

  useEffect(() => { loadBrands() }, [loadBrands])

  const handleSelectBrand = (brand) => {
    setSelectedBrand(brand)
    modelsPagination.setPage(1)
    if (!modelsOnly && brand) {
      setFilterAppliance('')
      loadModels([brand])
    }
  }

  const closeModelRegistry = () => {
    latestModelsRequest.current += 1
    setSelectedBrand(null)
    setModels([])
  }

  const handleFilterAppliance = (atId) => {
    setFilterAppliance(atId)
    modelsPagination.setPage(1)
    if (!modelsOnly && selectedBrand) loadModels([selectedBrand], atId)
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
    const confirmation = await confirmAction({
      title: 'Delete company and inventory?',
      text: `${brand.name}, its models, spare parts, and products used only by this company will be permanently deleted. Shared products will be kept.`,
      confirmButtonText: 'Delete company',
      destructive: true,
    })
    if (!confirmation.isConfirmed) return
    try {
      await brandManagementApi.deleteBrand(brand.id)
      setBrands(prev => prev.filter(b => b.id !== brand.id))
      if (selectedBrand?.id === brand.id) { setSelectedBrand(null); setModels([]) }
      showToast('Company and its inventory deleted.')
    } catch (err) {
      showToast(err?.message || 'Cannot delete company.', 'error')
    }
  }

  const handleModelSaved = () => {
    setShowModelModal(false)
    setEditingModel(null)
    if (!modelsOnly) loadModels([selectedBrand], filterAppliance)
    loadBrands()
    showToast(editingModel ? 'Model updated!' : 'Model added!')
  }

  const handleModelDeleted = (model) => {
    setModelToDelete(null)
    setModels(prev => prev.filter(m => m.id !== model.id))
    loadBrands()
    showToast('Model deleted.')
  }

  const formBrand = editingModel ? brands.find(brand => brand.id === editingModel.companyId) : selectedBrand
  const mappedApplianceTypes = applianceTypes.filter(type => selectedBrand?.appliance_types?.some(item => item.id === type.id))
  const formMappedTypes = applianceTypes.filter(type => formBrand?.appliance_types?.some(item => item.id === type.id))
  const modelFormTypes = editingModel?.appliance_type && !formMappedTypes.some(type => type.id === editingModel.appliance_type.id)
    ? [...formMappedTypes, editingModel.appliance_type]
    : formMappedTypes
  const registryLoading = modelsLoading || (modelsOnly && loading)

  const modelRegistry = (modelsOnly || selectedBrand) && (
    <div className={modelsOnly ? 'model-registry-panel' : 'admin-dialog-body model-registry-panel'}>
      <div className="model-registry-header">
        <p aria-live="polite">{registryLoading ? 'Loading models…' : modelsError ? 'Models unavailable' : `${visibleModels.length} ${visibleModels.length === 1 ? 'model' : 'models'}`}</p>
        <div className="admin-toolbar">
          {modelsOnly && (
            <select
              aria-label="Filter models by company"
              className="admin-control"
              value={selectedBrand?.id ?? ''}
              disabled={loading && !brands.length}
              onChange={event => handleSelectBrand(brands.find(brand => String(brand.id) === event.target.value) ?? null)}
            >
              <option value="">All Companies</option>
              {brands.map(brand => <option value={brand.id} key={brand.id}>{brand.name}</option>)}
            </select>
          )}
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
          <TablePageSizeSelect value={modelsPagination.pageSize} onChange={modelsPagination.changePageSize} />
          {canManage && selectedBrand && <button
            type="button"
            className="admin-button admin-button-primary"
              disabled={!mappedApplianceTypes.length}
            onClick={() => { setEditingModel(null); setShowModelModal(true) }}
          >
            <Plus size={16} aria-hidden="true" /> Add model
          </button>}
        </div>
        {canManage && selectedBrand && !mappedApplianceTypes.length && <small className="form-hint">Map products to this company under Product Mapping before adding models.</small>}
      </div>

      <div className="admin-table-viewport admin-table-frame">
        <table className="admin-data-table model-registry-table">
          <thead>
            <tr>
              <th>Image</th>
              <th>Model Number</th>
              <th>Model Name</th>
              {modelsOnly && <th>Company</th>}
              <th>Appliance</th>
              <th>Series</th>
              <th>Serial Number / Prefix</th>
              <th>Serial Range</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {registryLoading ? (
              <tr><td colSpan={modelColumnCount}><PageDataLoading compact label="Loading models..." /></td></tr>
            ) : modelsError ? (
              <tr><td colSpan={modelColumnCount}><p role="alert">{modelsError}</p><button type="button" className="admin-button" onClick={() => modelsOnly ? loadBrands() : loadModels([selectedBrand], filterAppliance)}>Retry</button></td></tr>
            ) : visibleModels.length === 0 ? (
              <tr><td colSpan={modelColumnCount}><EmptyState
                icon={Package}
                title={filterAppliance ? 'No matching models' : 'No models yet'}
                description={filterAppliance ? 'Try choosing a different appliance.' : canManage ? 'Choose a company and add a model for one of its products.' : undefined}
              /></td></tr>
            ) : modelsPagination.pageItems.map(m => (
              <ModelRow
                key={m.id}
                model={m}
                showCompany={modelsOnly}
                onEdit={canManage ? m => { setEditingModel(m); setShowModelModal(true) } : undefined}
                onDelete={canManage ? setModelToDelete : undefined}
              />
            ))}
          </tbody>
        </table>
      </div>
      {!registryLoading && !modelsError && visibleModels.length > 0 && <TablePagination page={modelsPagination.page} pageSize={modelsPagination.pageSize} total={modelsPagination.total} onPageChange={modelsPagination.setPage} />}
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
          {modelRegistry}
        </section>
      ) : (
        <>
          <div className="role-access-intro">
            <div className="role-access-intro-copy">
              <strong>{embedded ? 'Company directory' : 'Brand directory'}</strong>
            </div>
            <div className="role-access-intro-count">{brands.length} {embedded ? (brands.length === 1 ? 'company' : 'companies') : (brands.length === 1 ? 'brand' : 'brands')}</div>
            {brands.length > 0 && <TablePageSizeSelect value={companiesPagination.pageSize} onChange={companiesPagination.changePageSize} />}
            {canManage && brands.length > 0 && <button
              className="admin-button admin-button-primary"
              style={{ marginLeft: 12 }}
              onClick={() => { setEditingBrand(null); setShowBrandModal(true) }}
            >
              {embedded ? '+ Add Company' : '+ Add Brand'}
            </button>}
          </div>

          {/* Brand Cards Grid */}
          {loading && !brands.length ? (
            <PageDataLoading label={embedded ? 'Loading companies...' : 'Loading brands...'} />
          ) : brandsError ? (
            <div className="panel directory-empty-state">
              <EmptyState icon={Building2} title={brandsError}>
                <button type="button" className="admin-button" onClick={loadBrands}>Retry</button>
              </EmptyState>
            </div>
          ) : brands.length === 0 ? (
            <div className="panel directory-empty-state">
              <EmptyState icon={Building2} title={embedded ? 'No companies yet' : 'No brands yet'} description={canManage && embedded ? 'Add your first company to start organizing products and models.' : undefined}>
                {canManage && <button type="button" className="admin-button admin-button-primary" onClick={() => { setEditingBrand(null); setShowBrandModal(true) }}>
                  <Plus size={16} aria-hidden="true" /> {embedded ? 'Add Company' : 'Add Brand'}
                </button>}
              </EmptyState>
            </div>
          ) : <div className="brands-grid">
            {companiesPagination.pageItems.map(brand => (
              <BrandCard
                key={brand.id}
                brand={brand}
                isSelected={selectedBrand?.id === brand.id}
                onEdit={canManage ? b => { setEditingBrand(b); setShowBrandModal(true) } : undefined}
                onDelete={canManage ? handleDeleteBrand : undefined}
                onViewModels={handleSelectBrand}
              />
            ))}
          </div>}
          {!loading && brands.length > 0 && <TablePagination page={companiesPagination.page} pageSize={companiesPagination.pageSize} total={companiesPagination.total} onPageChange={companiesPagination.setPage} />}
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
      {showModelModal && formBrand && (
        <ModelModal
          model={editingModel}
          brand={formBrand}
          applianceTypes={modelFormTypes}
          onClose={() => { setShowModelModal(false); setEditingModel(null) }}
          onSave={handleModelSaved}
        />
      )}
    </div>
  )
}


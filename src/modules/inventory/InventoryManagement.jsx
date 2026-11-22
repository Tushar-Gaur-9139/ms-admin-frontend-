import PageDataLoading from '../../components/feedback/PageDataLoading'
import EmptyState from '../../components/feedback/EmptyState'
import ProductMapping from './ProductMapping'
import { Minus, Package, Pencil, Plus, Trash2 } from 'lucide-react'
import RowActionMenu from '../../components/tables/RowActionMenu'
import TablePagination from '../../components/tables/TablePagination'
import TablePageSizeSelect from '../../components/tables/TablePageSizeSelect'
import TableSearch from '../../components/tables/TableSearch'
import useTablePagination from '../../components/tables/useTablePagination'
import FormDialog from '../../components/dialogs/FormDialog'
import { confirmAction } from '../../lib/confirmAction'
import { useState, useEffect, useCallback, useRef } from 'react'
import { useAuth } from '../../context/AuthContext'
import { brandManagementApi, catalogImageSrc, inventoryApi } from '../../lib/api'
import { ImageUploadField } from '../products/CompanyLogoField'
import CatalogThumbnail from '../../components/CatalogThumbnail'
import BrandManagement from '../products/BrandManagement'

import InventoryCatalog from './InventoryCatalog'
import { qualityLabels } from './qualityLabels'

function PartModal({ part, brands, applianceTypes, partCategories, onClose, onSave }) {
  const isEdit = !!part?.id
  const [form, setForm] = useState({
    name: part?.name || '',
    brand_id: part?.brand?.id || '',
    appliance_type_id: part?.appliance_type?.id || '',
    part_category_id: part?.part_category?.id || '',
    description: part?.description || '',
    purchase_price: part?.purchase_price ?? '',
    b2c_price: part?.b2c_price ?? '',
    b2b_price: part?.b2b_price ?? '',
    mrp_price: part?.mrp_price ?? '',
    stock_quantity: part?.stock_quantity ?? 0,
    min_stock_alert: part?.min_stock_alert ?? 5,
    rack_location: part?.rack_location || '',
    qc_status: part?.qc_status || 'original_oem',
    is_active: part?.is_active ?? true,
    is_featured: part?.is_featured ?? false,
    image_url: part?.image_url || '',
    compatible_model_ids: part?.compatible_models?.map(m => m.id) || [],
    serial_notes: part?.compatible_models?.[0]?.pivot?.serial_notes ?? '',
  })
  const [availableModels, setAvailableModels] = useState([])
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [modelError, setModelError] = useState('')

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }))

  // Load models when brand+appliance selected
  useEffect(() => {
    let active = true
    if (form.brand_id && form.appliance_type_id) {
      brandManagementApi.getBrandModels(form.brand_id, form.appliance_type_id)
        .then(res => { if (active) setAvailableModels(res.models || []) })
        .catch(() => { if (active) setModelError('Could not load models. Reopen the form to retry.') })
    }
    return () => { active = false }
  }, [form.brand_id, form.appliance_type_id])

  const company = brands.find(brand => brand.id === Number(form.brand_id))
  const companyTypes = company?.appliance_types ?? []
  const availableTypes = applianceTypes.filter(type => companyTypes.some(companyType => companyType.id === type.id)
    || type.id === part?.appliance_type?.id && company?.id === part?.brand?.id)

  function changeClassification(key, value) {
    setAvailableModels([])
    setModelError('')
    setForm(current => ({
      ...current,
      [key]: value,
      ...(key === 'brand_id' ? { appliance_type_id: '' } : {}),
      part_category_id: '',
      compatible_model_ids: [],
      serial_notes: '',
    }))
  }

  const filteredCategories = form.appliance_type_id
    ? partCategories.filter(c => !c.appliance_type_id || c.appliance_type_id === parseInt(form.appliance_type_id))
    : partCategories

  const toggleModel = (id) => {
    setForm(f => ({
      ...f,
      compatible_model_ids: f.compatible_model_ids.includes(id)
        ? f.compatible_model_ids.filter(x => x !== id)
        : [...f.compatible_model_ids, id],
    }))
  }

  // Auto-suggest B2B when B2C changes
  const handleB2cChange = (val) => {
    set('b2c_price', val)
    if (!isEdit && val && !form.b2b_price) {
      set('b2b_price', (parseFloat(val) * 0.80).toFixed(2))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    try {
      let res
      const payload = {
        ...form,
        purchase_price: form.purchase_price === '' ? 0 : form.purchase_price,
        stock_quantity: form.stock_quantity === '' ? 0 : form.stock_quantity,
        min_stock_alert: form.min_stock_alert === '' ? 5 : form.min_stock_alert,
      }
      if (isEdit) {
        const originalModels = part.compatible_models ?? []
        const notesChanged = form.serial_notes !== (originalModels[0]?.pivot?.serial_notes ?? '')
        if (Number(form.appliance_type_id) === part.appliance_type?.id
          && Number(form.part_category_id) === (part.part_category?.id ?? 0)) {
          delete payload.part_category_id
        }
        if (!notesChanged) delete payload.serial_notes
        if (!notesChanged && originalModels.length === form.compatible_model_ids.length
          && originalModels.every(model => form.compatible_model_ids.includes(model.id))) {
          delete payload.compatible_model_ids
        }
        res = await inventoryApi.updatePart(part.id, payload)
      } else {
        res = await inventoryApi.createPart(payload)
      }
      onSave(res.part)
    } catch (err) {
      if (err?.errors) setErrors(err.errors)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormDialog title={isEdit ? 'Edit spare part' : 'Add spare part'} saving={saving} onClose={onClose} onSubmit={handleSubmit}>
      <div className="admin-dialog-body">
  
        {/* Section 1 — Classification */}
        <div className="form-section">
          <div className="form-section-title">Classification</div>
          <div className="form-row-3">
            <div className="form-group">
              <label>Company <span className="req">*</span></label>
              <select value={form.brand_id} onChange={e => changeClassification('brand_id', e.target.value)} className="form-control" required>
                <option value="">Select company</option>
                {part?.brand && !brands.some(brand => brand.id === part.brand.id) && <option value={part.brand.id}>{part.brand.name}</option>}
                {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Appliance Type <span className="req">*</span></label>
              <select value={form.appliance_type_id} onChange={e => changeClassification('appliance_type_id', e.target.value)} className="form-control" disabled={!form.brand_id} required>
                <option value="">Select appliance</option>
                {part?.appliance_type && Number(form.brand_id) === part.brand?.id && !availableTypes.some(type => type.id === part.appliance_type.id) && <option value={part.appliance_type.id}>{part.appliance_type.name}</option>}
                {availableTypes.map(at => <option key={at.id} value={at.id}>{at.icon} {at.name}</option>)}
              </select>
              {!!form.brand_id && !availableTypes.length && !isEdit && <small className="form-hint">Map products to this company under Product Mapping.</small>}
            </div>
            <div className="form-group">
              <label>Part Category</label>
              <select value={form.part_category_id} onChange={e => set('part_category_id', e.target.value)} className="form-control">
                <option value="">Select category</option>
                {part?.part_category && Number(form.part_category_id) === part.part_category.id && !filteredCategories.some(category => category.id === part.part_category.id) && <option value={part.part_category.id}>{part.part_category.name}</option>}
                {filteredCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
        </div>
  
        {/* Section 2 — Identity */}
        <div className="form-section">
          <div className="form-section-title">Identity</div>
          <div className="form-group">
            <label>Part Name <span className="req">*</span></label>
            <input
              value={form.name}
              onChange={e => set('name', e.target.value)}
              className={`form-control ${errors.name ? 'is-invalid' : ''}`}
              placeholder="e.g. Samsung Inverter AC PCB (12000-18000 BTU)"
              required
            />
            {errors.name && <span className="field-error">{errors.name[0]}</span>}
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea
              value={form.description}
              onChange={e => set('description', e.target.value)}
              className="form-control"
              rows={2}
              placeholder="Part description, compatibility notes..."
            />
          </div>
        </div>
  
        {/* Section 3 — Pricing */}
        <div className="form-section">
          <div className="form-section-title">Pricing</div>
          <div className="form-row-4">
            <div className="form-group">
              <label>Purchase / Cost Price</label>
              <div className="input-prefix-wrap">
                <span className="input-prefix">₹</span>
                <input type="number" step="0.01" min="0" value={form.purchase_price}
                  onChange={e => set('purchase_price', e.target.value)}
                  className="form-control" placeholder="0.00" />
              </div>
            </div>
            <div className="form-group">
              <label>B2C Retail Price <span className="req">*</span></label>
              <div className="input-prefix-wrap">
                <span className="input-prefix">₹</span>
                <input type="number" step="0.01" min="0" value={form.b2c_price}
                  onChange={e => handleB2cChange(e.target.value)}
                  className={`form-control ${errors.b2c_price ? 'is-invalid' : ''}`}
                  placeholder="0.00" required />
              </div>
              {errors.b2c_price && <span className="field-error">{errors.b2c_price[0]}</span>}
            </div>
            <div className="form-group">
              <label>B2B Wholesale Price <span className="req">*</span></label>
              <div className="input-prefix-wrap">
                <span className="input-prefix">₹</span>
                <input type="number" step="0.01" min="0" value={form.b2b_price}
                  onChange={e => set('b2b_price', e.target.value)}
                  className={`form-control ${errors.b2b_price ? 'is-invalid' : ''}`}
                  placeholder="0.00" required />
              </div>
              {errors.b2b_price && <span className="field-error">{errors.b2b_price[0]}</span>}
              {form.b2c_price && form.b2b_price && (
                <small className="form-hint">
                  {((1 - form.b2b_price / form.b2c_price) * 100).toFixed(0)}% below B2C
                </small>
              )}
            </div>
            <div className="form-group">
              <label>MRP / Strike Price</label>
              <div className="input-prefix-wrap">
                <span className="input-prefix">₹</span>
                <input type="number" step="0.01" min="0" value={form.mrp_price}
                  onChange={e => set('mrp_price', e.target.value)}
                  className="form-control" placeholder="0.00" />
              </div>
            </div>
          </div>
        </div>
  
        {/* Section 4 — Stock */}
        <div className="form-section">
          <div className="form-section-title">Stock</div>
          <div className="form-row-3">
            <div className="form-group">
              <label>Stock Quantity</label>
              <input type="number" min="0" value={form.stock_quantity}
                onChange={e => set('stock_quantity', parseInt(e.target.value) || 0)}
                className="form-control" />
            </div>
            <div className="form-group">
              <label>Low-Stock Alert Threshold</label>
              <input type="number" min="0" value={form.min_stock_alert}
                onChange={e => set('min_stock_alert', parseInt(e.target.value) || 0)}
                className="form-control" />
            </div>
            <div className="form-group">
              <label>Rack / Bin Location</label>
              <input value={form.rack_location}
                onChange={e => set('rack_location', e.target.value)}
                className="form-control" placeholder="e.g. R2-B4" />
            </div>
          </div>
        </div>
  
        {/* Section 5 — Model Compatibility */}
        <div className="form-section">
          <div className="form-section-title">Model Compatibility</div>
          {modelError && <p className="field-error" role="alert">{modelError}</p>}
          {!form.brand_id || !form.appliance_type_id ? (
            <p className="form-hint">Select Brand and Appliance Type above to load compatible models.</p>
          ) : availableModels.length === 0 ? (
              <p className="form-hint">No models found for this company and appliance type. Add models under Inventory → Models.</p>
          ) : (
            <div className="model-compat-grid">
              {availableModels.map(m => (
                <label key={m.id} className={`model-compat-item ${form.compatible_model_ids.includes(m.id) ? 'checked' : ''}`}>
                  <input
                    type="checkbox"
                    checked={form.compatible_model_ids.includes(m.id)}
                    onChange={() => toggleModel(m.id)}
                  />
                  <div>
                    <code>{m.model_number}</code>
                    {m.model_name && <small style={{ display: 'block', color: '#666' }}>{m.model_name}</small>}
                  </div>
                </label>
              ))}
            </div>
          )}
          {form.compatible_model_ids.length > 0 && (
            <div className="form-group" style={{ marginTop: 10 }}>
              <label>Serial Notes (optional)</label>
              <input
                value={form.serial_notes}
                onChange={e => set('serial_notes', e.target.value)}
                className="form-control"
                placeholder="e.g. Only for 2022+ serial range"
              />
            </div>
          )}
        </div>
  
        {/* Section 6 — Details */}
        <div className="form-section">
          <div className="form-section-title">Details & QC</div>
          <div className="form-row-2">
            <div className="form-group">
              <label>QC Status</label>
              <div className="qc-radio-group">
                {Object.entries(qualityLabels).map(([val, { label, cls }]) => (
                  <label key={val} className={`qc-radio-item ${form.qc_status === val ? 'selected' : ''}`}>
                    <input
                      type="radio" name="qc_status" value={val}
                      checked={form.qc_status === val}
                      onChange={() => set('qc_status', val)}
                    />
                    <span className={`qc-pill ${cls}`}>{label}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label>Image URL</label>
              <input
                value={form.image_url}
                onChange={e => set('image_url', e.target.value)}
                className="form-control"
                placeholder="https://..."
              />
            </div>
          </div>
          <div className="form-row-2">
            <div className="toggle-row">
              <input type="checkbox" id="part-active" checked={form.is_active} onChange={e => set('is_active', e.target.checked)} />
              <label htmlFor="part-active" className="toggle-label">{form.is_active ? 'Active' : 'Inactive'}</label>
            </div>
            <div className="toggle-row">
              <input type="checkbox" id="part-featured" checked={form.is_featured} onChange={e => set('is_featured', e.target.checked)} />
              <label htmlFor="part-featured" className="toggle-label">Featured</label>
            </div>
          </div>
        </div>
  
      </div>
      <div className="admin-dialog-footer">
        {Object.values(errors).flat()[0] && <span role="alert" className="field-error">{Object.values(errors).flat()[0]}</span>}
        <button type="button" className="admin-button" onClick={onClose} disabled={saving}>Cancel</button>
        <button type="submit" className="admin-button admin-button-primary" disabled={saving}>
          {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create spare part'}
        </button>
      </div>
    </FormDialog>
  )
}

// ─── Quick Stock Modal ─────────────────────────────────────────────────────────
function StockModal({ part, onClose, onSave }) {
  const currentStock = Number(part.stock_quantity ?? 0)
  const [quantity, setQuantity] = useState(String(currentStock))
  const [type, setType] = useState('replenishment')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const nextStock = Number(quantity)
  const validQuantity = quantity !== '' && Number.isSafeInteger(nextStock) && nextStock >= 0
  const change = nextStock - currentStock

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validQuantity || saving) return
    setSaving(true)
    setError('')
    try {
      const res = await inventoryApi.updateStock(part.id, nextStock, type, note)
      onSave(res)
    } catch (failure) {
      setError(failure.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormDialog title="Adjust stock" subtitle={part.name} compact saving={saving} onClose={onClose} onSubmit={handleSubmit}>
      <div className="admin-dialog-body stock-adjust-body">
        {error && <p className="role-feedback role-feedback-error" role="alert">{error}</p>}
        <div className="stock-adjust-quantities">
          <div className="stock-adjust-current">
            <span>Current stock</span>
            <strong>{currentStock} <small>{currentStock === 1 ? 'unit' : 'units'}</small></strong>
            <code>{part.sku}</code>
          </div>
          <div className="stock-adjust-next">
            <label htmlFor="stock-adjust-quantity">New stock</label>
            <div className="stock-adjust-stepper">
              <button type="button" aria-label="Decrease stock by one" disabled={saving || !validQuantity || nextStock === 0} onClick={() => setQuantity(String(nextStock - 1))}><Minus size={16} aria-hidden="true" /></button>
              <input id="stock-adjust-quantity" type="number" inputMode="numeric" min="0" step="1" required value={quantity} disabled={saving} onChange={event => setQuantity(event.target.value)} />
              <button type="button" aria-label="Increase stock by one" disabled={saving || !validQuantity || nextStock === Number.MAX_SAFE_INTEGER} onClick={() => setQuantity(String(nextStock + 1))}><Plus size={16} aria-hidden="true" /></button>
            </div>
            <small className="stock-adjust-change" data-direction={validQuantity && change !== 0 ? (change > 0 ? 'increase' : 'decrease') : undefined} aria-live="polite">
              {validQuantity ? (change === 0 ? 'No change' : `${change > 0 ? '+' : '−'}${Math.abs(change)} ${Math.abs(change) === 1 ? 'unit' : 'units'}`) : 'Enter a whole number of 0 or more'}
            </small>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="stock-adjust-type">Adjustment type</label>
          <select id="stock-adjust-type" value={type} onChange={e => setType(e.target.value)} className="form-control" disabled={saving}>
            <option value="replenishment">Replenishment</option>
            <option value="sale_adjustment">Sale adjustment</option>
            <option value="correction">Manual correction</option>
          </select>
        </div>
  
        <div className="form-group">
          <label htmlFor="stock-adjust-note">Note (optional)</label>
          <textarea id="stock-adjust-note" rows={2} maxLength={200} value={note} onChange={e => setNote(e.target.value)} className="form-control" disabled={saving} placeholder="Reason for the adjustment" />
        </div>
      </div>
      <div className="admin-dialog-footer">
        <button type="button" className="admin-button" onClick={onClose} disabled={saving}>Cancel</button>
        <button type="submit" className="admin-button admin-button-primary" disabled={saving || !validQuantity}>
          {saving ? 'Updating...' : 'Update stock'}
        </button>
      </div>
    </FormDialog>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────
function ClassificationPanel({ applianceTypes, brands, canManage, onSave }) {
  const [kind, setKind] = useState('')
  const [name, setName] = useState('')
  const [typeId, setTypeId] = useState('')
  const [companyId, setCompanyId] = useState('')
  const [existingProductId, setExistingProductId] = useState('')
  const [image, setImage] = useState(null)
  const savedImage = applianceTypes.find(product => String(product.id) === (existingProductId || typeId))?.image_url
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [actionError, setActionError] = useState('')
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()
  const companiesByProduct = new Map()
  for (const brand of brands) {
    for (const product of brand.appliance_types ?? []) {
      const companies = companiesByProduct.get(product.id) ?? []
      companiesByProduct.set(product.id, [...companies, brand.name])
    }
  }
  const matchingProducts = applianceTypes.filter(product => product.name.toLowerCase().includes(query)
    || companiesByProduct.get(product.id)?.some(company => company.toLowerCase().includes(query)))
  const pagination = useTablePagination(matchingProducts)
  const columnCount = canManage ? 4 : 3

  function openForm(nextKind, product) {
    setName(nextKind === 'edit product' ? product.name : '')
    setTypeId(product ? String(product.id) : '')
    setCompanyId('')
    setExistingProductId('')
    setImage(null)
    setError('')
    setKind(nextKind)
  }

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      if (kind === 'appliance type') {
        const brand_id = Number(companyId)
        if (existingProductId) {
          await inventoryApi.createApplianceType({ existing_product_id: Number(existingProductId), brand_id })
        } else {
          await inventoryApi.createApplianceType({ name: name.trim(), brand_id }, image)
        }
      } else {
        await inventoryApi.updateApplianceType(typeId, { name: name.trim() }, image)
      }
      setKind('')
      onSave()
    } catch (err) {
      setError(Object.values(err.errors ?? {}).flat()[0] || err.message)
    } finally {
      setSaving(false)
    }
  }

  async function deleteProduct(product) {
    const result = await confirmAction({ title: 'Delete product?', text: product.name, confirmButtonText: 'Delete product', destructive: true })
    if (!result.isConfirmed) return
    setDeleting(true)
    setActionError('')
    try {
      await inventoryApi.deleteApplianceType(product.id)
      await onSave()
    } catch (failure) {
      setActionError(failure.message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <section className="panel role-table-panel">
      <header className="role-table-toolbar">
        <div className="role-table-heading"><div>
          <h2>Product catalog</h2>
          <p>{applianceTypes.length} {applianceTypes.length === 1 ? 'product' : 'products'}</p>
        </div></div>
        <div className="admin-toolbar role-table-actions">
          <TableSearch label="Search products or companies" value={search} onChange={value => { setSearch(value); pagination.setPage(1) }} />
          <TablePageSizeSelect value={pagination.pageSize} onChange={pagination.changePageSize} />
          {canManage && <>
            <button type="button" className="admin-button admin-button-primary" onClick={() => openForm('appliance type')}><Plus size={16} aria-hidden="true" /> Add product</button>
          </>}
        </div>
      </header>
      {actionError && <p className="role-feedback role-feedback-error" role="alert">{actionError}</p>}
      <div className="admin-table-viewport admin-table-frame">
        <table className="admin-data-table">
          <thead><tr><th scope="col">Image</th><th scope="col">Product</th><th scope="col">Companies</th>{canManage && <th scope="col">Actions</th>}</tr></thead>
          <tbody>
            {pagination.pageItems.map(type => (
              <tr key={type.id}>
                <td><CatalogThumbnail image={type.image_url} name={type.name} /></td>
                <th scope="row"><span className="role-table-name">{type.name}</span></th>
                <td>{companiesByProduct.get(type.id)?.join(', ') || 'Unassigned'}</td>
                {canManage && <td><RowActionMenu label={`Actions for ${type.name}`} actions={[
                  { label: 'Edit product', icon: Pencil, onSelect: () => openForm('edit product', type) },
                  { label: 'Delete product', icon: Trash2, danger: true, disabled: deleting, onSelect: () => deleteProduct(type) },
                ]} /></td>}
              </tr>
            ))}
            {!matchingProducts.length && <tr><td colSpan={columnCount}><EmptyState
              icon={Package}
              title={query ? 'No matching products' : 'No products yet'}
              description={query ? 'Try a different product or company name.' : canManage ? 'Add a product and link it to a company.' : undefined}
            /></td></tr>}
          </tbody>
        </table>
      </div>
      {matchingProducts.length > 0 && <TablePagination page={pagination.page} pageSize={pagination.pageSize} total={pagination.total} onPageChange={pagination.setPage} />}
      {kind && (
        <FormDialog title={kind === 'appliance type' ? 'Add product' : 'Edit product'} saving={saving} onClose={() => setKind('')} onSubmit={save}>
          <div className="admin-dialog-body">
            {kind === 'appliance type' && <label className="form-group">
              Company
              <select className="form-control" value={companyId} onChange={event => setCompanyId(event.target.value)} required>
                <option value="">Select a company</option>
                {brands.map(brand => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
              </select>
              {!brands.length && <small className="form-hint">Add an active company before creating a product.</small>}
            </label>}
            {kind === 'appliance type' && <label className="form-group">
              Product
              <select className="form-control" value={existingProductId} onChange={event => setExistingProductId(event.target.value)}>
                <option value="">Create a new product</option>
                {applianceTypes.map(type => <option key={type.id} value={type.id}>{type.name}</option>)}
              </select>
            </label>}
            {!existingProductId && <><label className="form-group">
              Name
              <input className="form-control" value={name} onChange={event => setName(event.target.value)} maxLength={100} required />
            </label>
            <ImageUploadField label="Product image" file={image} savedImage={catalogImageSrc(savedImage)} onFileChange={setImage} disabled={saving} />
            </>}
            {existingProductId && savedImage && <img className="company-logo-preview" src={catalogImageSrc(savedImage)} alt="Product image preview" />}
            {error && <p className="field-error" role="alert">{error}</p>}
          </div>
          <div className="admin-dialog-footer">
            <button type="button" className="admin-button" disabled={saving} onClick={() => setKind('')}>Cancel</button>
            <button type="submit" className="admin-button admin-button-primary" disabled={saving || (!existingProductId && !name.trim()) || (kind === 'appliance type' && !companyId)}>{saving ? 'Saving…' : 'Save'}</button>
          </div>
        </FormDialog>
      )}
    </section>
  )
}

export default function InventoryManagement({ section }) {
  const { user } = useAuth()
  const canManage = ['admin', 'super_admin'].includes(user?.role)
  if (section === 'companies') return <BrandManagement embedded canManage={canManage} />
  if (section === 'mapping') return <ProductMapping canManage={canManage} />
  if (section === 'models') return <BrandManagement embedded modelsOnly canManage={canManage} />
  return <InventoryRecords canManage={canManage} showCategories={section === 'categories'} />
}

function InventoryRecords({ canManage, showCategories }) {
  const [data, setData] = useState({ parts: [], stats: { total_parts: 0, low_stock_count: 0, out_of_stock: 0 } })
  const [brands, setBrands] = useState([])
  const [applianceTypes, setApplianceTypes] = useState([])
  const [partCategories, setPartCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const [total, setTotal] = useState(0)
  const latestLoad = useRef(0)

  // Filters
  const [search, setSearch] = useState('')
  const [filterBrand, setFilterBrand] = useState('')
  const [filterAppliance, setFilterAppliance] = useState('')
  const [filterQc, setFilterQc] = useState('')
  const [filterStock, setFilterStock] = useState('') // 'low' | 'out' | ''

  // Modals
  const [showPartModal, setShowPartModal] = useState(false)
  const [editingPart, setEditingPart] = useState(null)
  const [showStockModal, setShowStockModal] = useState(false)
  const [stockPart, setStockPart] = useState(null)

  const [toast, setToast] = useState(null)
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  const loadParts = useCallback(async function loadPage(pg = 1) {
    const requestId = ++latestLoad.current
    setLoading(true)
    try {
      const params = { page: pg, per_page: pageSize }
      if (search) params.search = search
      if (filterBrand) params.brand_id = filterBrand
      if (filterAppliance) params.appliance_type_id = filterAppliance
      if (filterQc) params.qc_status = filterQc
      if (filterStock === 'low') params.low_stock = true
      if (filterStock === 'out') params.out_of_stock = true

      const res = await inventoryApi.getParts(params)
      if (requestId !== latestLoad.current) return
      if (pg > res.last_page) {
        await loadPage(res.last_page)
        return
      }
      setData({ parts: res.parts || [], stats: res.stats || {} })
      setBrands(res.brands || [])
      setApplianceTypes(res.appliance_types || [])
      setPartCategories(res.part_categories || [])
      setPage(res.current_page || 1)
      setTotal(res.total || 0)
    } catch {
      if (requestId === latestLoad.current) showToast('Failed to load inventory.', 'error')
    } finally {
      if (requestId === latestLoad.current) setLoading(false)
    }
  }, [search, filterBrand, filterAppliance, filterQc, filterStock, pageSize])

  useEffect(() => { loadParts(1) }, [loadParts])

  const handlePartSaved = () => {
    setShowPartModal(false)
    setEditingPart(null)
    loadParts(page)
    showToast(editingPart ? 'Part updated!' : 'Part created!')
  }

  const handleStockSaved = () => {
    setShowStockModal(false)
    setStockPart(null)
    loadParts(page)
    showToast('Stock updated!')
  }

  const openEdit = async (part) => {
    try {
      const response = await inventoryApi.getPart(part.id)
      setEditingPart(response.part)
      setShowPartModal(true)
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const handleDelete = async (part) => {
    const confirmation = await confirmAction({ title: 'Delete spare part?', text: part.name, confirmButtonText: 'Delete', destructive: true })
    if (!confirmation.isConfirmed) return
    try {
      await inventoryApi.deletePart(part.id)
      loadParts(page)
      showToast('Spare part deleted.')
    } catch (err) {
      showToast(err?.message || 'Cannot delete.', 'error')
    }
  }

  const handleExportCsv = () => {
    const rows = [
      ['SKU', 'Name', 'Brand', 'Appliance', 'Category', 'B2C Price', 'B2B Price', 'MRP', 'Stock', 'Min Alert', 'Rack', 'QC', 'Active'],
      ...data.parts.map(p => [
        p.sku, p.name, p.brand?.name, p.appliance_type?.name, p.part_category?.name,
        p.b2c_price, p.b2b_price, p.mrp_price || '', p.stock_quantity, p.min_stock_alert,
        p.rack_location || '', p.qc_label, p.is_active ? 'Yes' : 'No',
      ]),
    ]
    const csvContent = '\uFEFF' + rows.map(r => r.map(c => `"${String(c ?? '').replaceAll('"', '""')}"`).join(',')).join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `ms-inventory-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
    showToast('CSV exported!')
  }

  return (
    <div className="page-wrapper">
      {/* Toast */}
      {toast && (
        <div className={`toast-notification ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>
          {toast.msg}
        </div>
      )}

      {showCategories ? (
        loading && !applianceTypes.length
          ? <PageDataLoading label="Loading appliance types..." />
          : <ClassificationPanel applianceTypes={applianceTypes} brands={brands} canManage={canManage} onSave={() => loadParts(page)} />
      ) : (
        <InventoryCatalog
          data={data}
          loading={loading}
          canManage={canManage}
          filters={{
            search, brand: filterBrand, appliance: filterAppliance, quality: filterQc, stock: filterStock,
            change: {
              search: setSearch, brand: setFilterBrand, appliance: setFilterAppliance, quality: setFilterQc, stock: setFilterStock,
              reset: () => {
                setSearch('')
                setFilterBrand('')
                setFilterAppliance('')
                setFilterQc('')
                setFilterStock('')
              },
            },
          }}
          brands={brands}
          applianceTypes={applianceTypes}
          pagination={{ page, pageSize, total, onPageChange: loadParts, onPageSizeChange: setPageSize }}
          onAdd={() => { setEditingPart(null); setShowPartModal(true) }}
          onEdit={openEdit}
          onAdjust={part => { setStockPart(part); setShowStockModal(true) }}
          onDelete={handleDelete}
          onExport={handleExportCsv}
        />
      )}
      {/* Part Modal */}
      {showPartModal && (
        <PartModal
          part={editingPart}
          brands={brands}
          applianceTypes={applianceTypes}
          partCategories={partCategories}
          onClose={() => { setShowPartModal(false); setEditingPart(null) }}
          onSave={handlePartSaved}
        />
      )}

      {/* Stock Modal */}
      {showStockModal && stockPart && (
        <StockModal
          part={stockPart}
          onClose={() => { setShowStockModal(false); setStockPart(null) }}
          onSave={handleStockSaved}
        />
      )}
    </div>
  )
}


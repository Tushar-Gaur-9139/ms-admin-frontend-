import { useCallback, useRef, useState } from 'react'
import { ArrowDownToLine, Image, Minus, Package, Pencil, Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import CatalogThumbnail from '../../components/CatalogThumbnail'
import FormDialog from '../../components/dialogs/FormDialog'
import EmptyState from '../../components/feedback/EmptyState'
import RowActionMenu from '../../components/tables/RowActionMenu'
import TablePageSizeSelect from '../../components/tables/TablePageSizeSelect'
import TablePagination from '../../components/tables/TablePagination'
import TableSearch from '../../components/tables/TableSearch'
import { brandManagementApi, catalogImageSrc, inventoryApi } from '../../lib/api'
import { confirmAction } from '../../lib/confirmAction'
import { ImageUploadField } from '../products/CompanyLogoField'
import CatalogLoadState from './CatalogLoadState'
import useCatalogData from './useCatalogData'

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })
const quantityLimit = 4294967295

async function loadOptions() {
  const [catalog, registry] = await Promise.all([inventoryApi.getProducts(), brandManagementApi.getModels()])
  return { ...catalog, models: registry.models }
}

function PartForm({ item, options, onClose, onSaved }) {
  const [form, setForm] = useState({
    brand_id: item?.brand_id ?? '',
    product_id: item?.product_id ?? '',
    model_id: item?.model_id ?? '',
    name: item?.name ?? '',
    sku: item?.sku ?? '',
    img: item?.img ?? null,
    buy_price: item?.buy_price ?? '0.00',
    sell_price: item?.sell_price ?? '0.00',
    quantity: '0',
    alert_quantity: item?.alert_quantity ?? '',
    status: item?.status ?? true,
  })
  const [image, setImage] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const products = options.products.filter(product => String(product.brand_id) === String(form.brand_id))
  const models = options.models.filter(model => String(model.product_id) === String(form.product_id))

  function change(fields) {
    setForm(current => ({ ...current, ...fields }))
  }

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    const fields = {
      model_id: Number(form.model_id),
      name: form.name.trim(),
      sku: form.sku.trim() || null,
      img: form.img,
      buy_price: form.buy_price,
      sell_price: form.sell_price,
      status: form.status,
      alert_quantity: form.alert_quantity === '' ? null : Number(form.alert_quantity),
    }
    try {
      if (item) await inventoryApi.updatePart(item.id, fields, image)
      else await inventoryApi.createPart({ ...fields, quantity: Number(form.quantity) }, image)
      onSaved()
    } catch (failure) {
      setError(Object.values(failure.errors ?? {}).flat()[0] || failure.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormDialog title={item ? 'Edit spare part' : 'Add spare part'} saving={saving} onClose={onClose} onSubmit={save}>
      <div className="admin-dialog-body">
        <div className="form-row-2">
          <label className="form-group">Company
            <select className="form-control" value={form.brand_id} required onChange={event => change({ brand_id: event.target.value, product_id: '', model_id: '' })}>
              <option value="">Select a company</option>
              {options.brands.map(brand => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
            </select>
          </label>
          <label className="form-group">Product
            <select className="form-control" value={form.product_id} required disabled={!form.brand_id} onChange={event => change({ product_id: event.target.value, model_id: '' })}>
              <option value="">Select a product</option>
              {products.map(product => <option key={product.id} value={product.id}>{product.name}</option>)}
            </select>
          </label>
        </div>
        <label className="form-group">Model
          <select className="form-control" value={form.model_id} required disabled={!form.product_id} onChange={event => change({ model_id: event.target.value })}>
            <option value="">Select a model</option>
            {models.map(model => <option key={model.id} value={model.id}>{model.model_number}</option>)}
          </select>
          {form.product_id && !models.length && <small className="form-hint">Add a model for this product first.</small>}
        </label>
        <div className="form-row-2">
          <label className="form-group">Part name
            <input className="form-control" required maxLength={200} value={form.name} onChange={event => change({ name: event.target.value })} />
          </label>
          <label className="form-group">SKU
            <input className="form-control" maxLength={100} value={form.sku} onChange={event => change({ sku: event.target.value })} />
          </label>
        </div>
        <div className="form-row-2">
          <label className="form-group">Buy price (₹)
            <input className="form-control" type="number" required min="0" max="99999999.99" step="0.01" value={form.buy_price} onChange={event => change({ buy_price: event.target.value })} />
          </label>
          <label className="form-group">Sell price (₹)
            <input className="form-control" type="number" required min="0" max="99999999.99" step="0.01" value={form.sell_price} onChange={event => change({ sell_price: event.target.value })} />
          </label>
        </div>
        {!item && <label className="form-group">Opening quantity
          <input className="form-control" type="number" required min="0" max={quantityLimit} step="1" value={form.quantity} onChange={event => change({ quantity: event.target.value })} />
        </label>}
        <label className="form-group">Low-stock alert quantity
          <input className="form-control" type="number" min="0" max={quantityLimit} step="1" value={form.alert_quantity} onChange={event => change({ alert_quantity: event.target.value })} />
          <small className="form-hint">Alerts at this quantity or below. Leave blank to disable.</small>
        </label>
        <label className="toggle-row"><input type="checkbox" checked={form.status} onChange={event => change({ status: event.target.checked })} /> Active</label>
        <ImageUploadField label="Part image" file={image} savedImage={catalogImageSrc(form.img)} onFileChange={setImage} onRemoveSavedImage={() => change({ img: null })} disabled={saving} />
        {error && <p className="field-error" role="alert">{error}</p>}
      </div>
      <div className="admin-dialog-footer">
        <button type="button" className="admin-button" disabled={saving} onClick={onClose}>Cancel</button>
        <button type="submit" className="admin-button admin-button-primary" disabled={saving || !form.model_id || !form.name.trim()}>{saving ? 'Saving…' : 'Save spare part'}</button>
      </div>
    </FormDialog>
  )
}

function StockForm({ item, onClose, onSaved }) {
  const [quantity, setQuantity] = useState(String(item.quantity))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await inventoryApi.updateStock(item.id, Number(quantity), item.quantity)
      onSaved()
    } catch (failure) {
      setError(failure.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormDialog title="Adjust stock" subtitle={item.name} saving={saving} onClose={onClose} onSubmit={save}>
      <div className="admin-dialog-body">
        <p>Current quantity {item.quantity}</p>
        <label className="form-group">New quantity
          <input className="form-control" type="number" required min="0" max={quantityLimit} step="1" value={quantity} onChange={event => setQuantity(event.target.value)} />
        </label>
        {error && <p className="field-error" role="alert">{error}</p>}
      </div>
      <div className="admin-dialog-footer">
        <button type="button" className="admin-button" disabled={saving} onClick={onClose}>Cancel</button>
        <button type="submit" className="admin-button admin-button-primary" disabled={saving || !quantity || Number(quantity) === item.quantity}>{saving ? 'Saving…' : 'Update stock'}</button>
      </div>
    </FormDialog>
  )
}

function StockMovementForm({ item, type, onClose, onSaved, onConflict }) {
  const isIssue = type === 'issue'
  const title = isIssue ? 'Issue to job' : 'Stock in'
  const [quantity, setQuantity] = useState('1')
  const [reference, setReference] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const request = useRef(null)

  async function save(event) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    try {
      const payload = { type, quantity: Number(quantity), job_reference: isIssue ? reference.trim() : null }
      const signature = JSON.stringify(payload)
      if (request.current?.signature !== signature) {
        request.current = { signature, id: crypto.randomUUID() }
      }
      await inventoryApi.recordMovement(item.id, { ...payload, request_id: request.current.id })
      onSaved()
    } catch (failure) {
      setError(Object.values(failure.errors ?? {}).flat()[0] || failure.message)
      if (failure.status === 409) onConflict()
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormDialog title={title} subtitle={item.name} saving={saving} onClose={onClose} onSubmit={save}>
      <div className="admin-dialog-body">
        <p>Available quantity {item.quantity}</p>
        {isIssue && <label className="form-group">Job reference
          <input className="form-control" required maxLength={100} value={reference} disabled={saving} onChange={event => setReference(event.target.value)} />
        </label>}
        <label className="form-group">{isIssue ? 'Pieces to issue' : 'Pieces received'}
          <input className="form-control" type="number" required min="1" max={quantityLimit} step="1" value={quantity} disabled={saving} onChange={event => setQuantity(event.target.value)} />
        </label>
        {error && <p className="field-error" role="alert">{error}</p>}
      </div>
      <div className="admin-dialog-footer">
        <button type="button" className="admin-button" disabled={saving} onClick={onClose}>Cancel</button>
        <button type="submit" className="admin-button admin-button-primary" disabled={saving || !quantity || (isIssue && !reference.trim())}>{saving ? 'Saving…' : title}</button>
      </div>
    </FormDialog>
  )
}

function exportPage(items) {
  const rows = [
    ['SKU', 'Part', 'Company', 'Product', 'Model', 'Buy price', 'Sell price', 'Quantity', 'Active'],
    ...items.map(item => [item.sku, item.name, item.brand?.name, item.product?.name, item.model?.model_number, item.buy_price, item.sell_price, item.quantity, item.status ? 'Yes' : 'No']),
  ]
  const csv = rows.map(row => row.map(value => {
    const cell = String(value ?? '')
    const safe = /^[\s]*[=+@-]|^[\t\r\n]/.test(cell) ? "'" + cell : cell
    return '"' + safe.replaceAll('"', '""') + '"'
  }).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'spare-parts.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function InventoryCatalog({ canManage }) {
  const [search, setSearch] = useState('')
  const [brand, setBrand] = useState('')
  const [product, setProduct] = useState('')
  const [stock, setStock] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const [form, setForm] = useState(null)
  const [stockItem, setStockItem] = useState(null)
  const [movement, setMovement] = useState(null)
  const [actionError, setActionError] = useState('')
  const [savingStatus, setSavingStatus] = useState(null)
  const [savingHero, setSavingHero] = useState(false)
  const statusRequest = useRef(false)
  async function selectHero(item) {
    if (savingHero) return
    setSavingHero(true)
    setActionError('')
    try {
      await inventoryApi.setHero(item.id)
      records.reload()
    } catch (failure) {
      setActionError(failure.message || 'Could not update the website hero.')
    } finally {
      setSavingHero(false)
    }
  }
  const options = useCatalogData(loadOptions)
  const loadItems = useCallback(() => inventoryApi.getParts({ search: search.trim(), brand_id: brand, product_id: product, stock, page, per_page: pageSize }), [brand, page, pageSize, product, search, stock])
  const records = useCatalogData(loadItems)
  const items = records.data?.items.data ?? []
  const products = options.data?.products.filter(item => !brand || String(item.brand_id) === brand) ?? []
  const filtered = Boolean(search.trim() || brand || product || stock)

  async function toggleStatus(item) {
    if (statusRequest.current) return
    statusRequest.current = true
    setSavingStatus(item.id)
    setActionError('')
    try {
      await inventoryApi.updatePart(item.id, { status: !item.status })
      records.reload()
    } catch (failure) {
      setActionError(failure.message)
    } finally {
      statusRequest.current = false
      setSavingStatus(null)
    }
  }

  async function deletePart(item) {
    const confirmation = await confirmAction({ title: 'Delete spare part?', text: item.name, confirmButtonText: 'Delete spare part', destructive: true })
    if (!confirmation.isConfirmed) return
    setActionError('')
    try {
      await inventoryApi.deletePart(item.id)
      if (items.length === 1 && page > 1) setPage(page - 1)
      else records.reload()
    } catch (failure) {
      setActionError(failure.message)
    }
  }

  return (
    <section className="panel role-table-panel">
      <header className="role-table-toolbar">
        <div className="role-table-heading"><div><h2>Spare Parts</h2>
          {!records.loading && records.data && <p>{records.data.stats.total_items} parts · {records.data.stats.out_of_stock} out of stock</p>}
        </div></div>
        <div className="admin-toolbar role-table-actions">
          <button type="button" className="admin-button" disabled={records.loading || !!records.error || !items.length} onClick={() => exportPage(items)}><ArrowDownToLine size={16} aria-hidden="true" /> Export page</button>
          {canManage && <button type="button" className="admin-button admin-button-primary" disabled={options.loading || !!options.error} onClick={() => setForm({})}><Plus size={16} aria-hidden="true" /> Add spare part</button>}
        </div>
      </header>
      <div className="admin-toolbar role-table-toolbar">
        <TableSearch label="Search by name, SKU or model" value={search} onChange={value => { setSearch(value); setPage(1) }} />
        <select className="admin-control" aria-label="Filter by company" value={brand} onChange={event => { setBrand(event.target.value); setProduct(''); setPage(1) }}>
          <option value="">All companies</option>
          {options.data?.brands.map(company => <option key={company.id} value={company.id}>{company.name}</option>)}
        </select>
        <select className="admin-control" aria-label="Filter by product" value={product} onChange={event => { setProduct(event.target.value); setPage(1) }}>
          <option value="">All products</option>
          {products.map(product => <option key={product.id} value={product.id}>{product.name}</option>)}
        </select>
        <select className="admin-control" aria-label="Filter by stock" value={stock} onChange={event => { setStock(event.target.value); setPage(1) }}>
          <option value="">All stock</option><option value="in">In stock</option><option value="out">Out of stock</option>
        </select>
        <TablePageSizeSelect value={pageSize} onChange={value => { setPageSize(value); setPage(1) }} />
      </div>
      {actionError && <p className="role-feedback role-feedback-error" role="alert">{actionError}</p>}
      {options.error && <p className="role-feedback role-feedback-error" role="alert">{options.error} <button type="button" className="admin-button" onClick={options.reload}>Retry loading catalog options</button></p>}
      <CatalogLoadState loading={records.loading} error={records.error} retry={records.reload} label="Loading spare parts…">
        <div className="admin-table-viewport admin-table-frame">
          <table className="admin-data-table stock-table" aria-label="Spare parts">
            <thead><tr><th scope="col">Image</th><th scope="col">Part / SKU</th><th scope="col">Company</th><th scope="col">Product</th><th scope="col">Model</th><th scope="col">Buy price</th><th scope="col">Sell price</th><th scope="col">Quantity</th><th scope="col">Status</th>{canManage && <th scope="col">Actions</th>}</tr></thead>
            <tbody>
              {items.map(item => <tr key={item.id}>
                <td><CatalogThumbnail image={item.img} name={item.name} /></td>
                <th scope="row"><span className="role-table-name">{item.name}</span>{String(records.data?.hero_item_id) === String(item.id) && <span className="premium-badge premium-badge-success">Website hero</span>}{item.sku && <span className="role-table-slug">{item.sku}</span>}</th>
                <td data-label="Company">{item.brand?.name}</td><td data-label="Product">{item.product?.name}</td><td data-label="Model">{item.model?.model_number}</td>
                <td data-label="Buy price">{currency.format(item.buy_price)}</td><td data-label="Sell price">{currency.format(item.sell_price)}</td>
                <td data-label="Quantity">{item.quantity}{item.status && item.alert_quantity != null && item.quantity <= item.alert_quantity && <span className="role-table-slug">Low stock</span>}</td>
                <td data-label="Status">{canManage ? <button
                  type="button"
                  role="switch"
                  aria-checked={item.status}
                  aria-label={`Website visibility for ${item.name}`}
                  title={item.status ? 'Active — visible on website. Click to hide.' : 'Inactive — hidden from website. Click to show.'}
                  className="inventory-status-switch"
                  disabled={savingStatus !== null}
                  onClick={() => toggleStatus(item)}
                ><span className="inventory-status-track" aria-hidden="true"><span /></span><span>{savingStatus === item.id ? 'Saving…' : item.status ? 'Active' : 'Inactive'}</span></button> : <span className={'status-pill ' + (item.status ? 'status-pill-active' : 'status-pill-inactive')}>{item.status ? 'Active' : 'Inactive'}</span>}</td>
                {canManage && <td><RowActionMenu label={'Actions for ' + item.name} actions={[
                  { label: String(records.data?.hero_item_id) === String(item.id) ? 'Current website hero' : 'Set as website hero', icon: Image, disabled: savingHero || !item.status || !item.img || String(records.data?.hero_item_id) === String(item.id), onSelect: () => selectHero(item) },
                  { label: 'Edit spare part', icon: Pencil, disabled: options.loading || !!options.error, onSelect: () => setForm({ item }) },
                  { label: 'Adjust stock', icon: SlidersHorizontal, onSelect: () => setStockItem(item) },
                  { label: 'Stock in', icon: Plus, onSelect: () => setMovement({ item, type: 'stock_in' }) },
                  { label: 'Issue to job', icon: Minus, disabled: !item.status || item.quantity === 0, onSelect: () => setMovement({ item, type: 'issue' }) },
                  { label: 'Delete spare part', icon: Trash2, danger: true, onSelect: () => deletePart(item) },
                ]} /></td>}
              </tr>)}
              {!items.length && <tr><td colSpan={canManage ? 10 : 9}><EmptyState icon={Package} title={filtered ? 'No matching spare parts' : 'No spare parts yet'} /></td></tr>}
            </tbody>
          </table>
        </div>
        <TablePagination page={page} pageSize={pageSize} total={records.data?.items.total ?? 0} onPageChange={setPage} />
      </CatalogLoadState>
      {form && options.data && <PartForm item={form.item} options={options.data} onClose={() => setForm(null)} onSaved={() => { setForm(null); records.reload() }} />}
      {stockItem && <StockForm item={stockItem} onClose={() => { setStockItem(null); records.reload() }} onSaved={() => { setStockItem(null); records.reload() }} />}
      {movement && <StockMovementForm
        item={items.find(item => item.id === movement.item.id) ?? movement.item}
        type={movement.type}
        onClose={() => setMovement(null)}
        onSaved={() => { setMovement(null); records.reload() }}
        onConflict={records.reload}
      />}
    </section>
  )
}

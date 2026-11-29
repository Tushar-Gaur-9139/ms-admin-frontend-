import { Package, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import CatalogThumbnail from '../../components/CatalogThumbnail'
import FormDialog from '../../components/dialogs/FormDialog'
import EmptyState from '../../components/feedback/EmptyState'
import RowActionMenu from '../../components/tables/RowActionMenu'
import TablePageSizeSelect from '../../components/tables/TablePageSizeSelect'
import TablePagination from '../../components/tables/TablePagination'
import TableSearch from '../../components/tables/TableSearch'
import useTablePagination from '../../components/tables/useTablePagination'
import { brandManagementApi, inventoryApi } from '../../lib/api'
import { confirmAction } from '../../lib/confirmAction'
import CatalogLoadState from './CatalogLoadState'
import useCatalogData from './useCatalogData'

async function loadRegistry() {
  const [registry, catalog] = await Promise.all([brandManagementApi.getModels(), inventoryApi.getProducts()])
  return { ...catalog, models: registry.models }
}

function ModelForm({ model, products, brands, company, onClose, onSaved }) {
  const [companyId, setCompanyId] = useState(String(model?.brand_id ?? company?.id ?? ''))
  const [productId, setProductId] = useState(model?.product_id ?? '')
  const [number, setNumber] = useState(model?.model_number ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const available = products.filter(product => String(product.brand_id) === companyId)

  async function save(event) {
    event.preventDefault()
    const product = available.find(item => String(item.id) === String(productId))
    if (!product) return
    setSaving(true)
    setError('')
    try {
      const fields = { product_id: product.id, model_number: number.trim() }
      if (model) await brandManagementApi.updateModel(model.id, fields)
      else await brandManagementApi.createModel(product.brand_id, fields)
      onSaved()
    } catch (failure) {
      setError(Object.values(failure.errors ?? {}).flat()[0] || failure.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormDialog title={model ? 'Edit model' : 'Add model'} saving={saving} onClose={onClose} onSubmit={save}>
      <div className="admin-dialog-body">
        <label className="form-group">
          Company
          <select className="form-control" required value={companyId} disabled={saving || !!model || !!company} onChange={event => {
            setCompanyId(event.target.value)
            setProductId('')
            setError('')
          }}>
            <option value="">Select a company</option>
            {brands.map(brand => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
          </select>
        </label>
        <label className="form-group">
          Product
          <select className="form-control" required value={productId} disabled={saving || !available.length} onChange={event => setProductId(event.target.value)}>
            <option value="">{companyId ? 'Select a product' : 'Select a company first'}</option>
            {available.map(product => <option key={product.id} value={product.id}>{product.name}</option>)}
          </select>
          {companyId && !available.length && <small className="form-hint">This company has no products yet.</small>}
        </label>
        <label className="form-group">
          Model number
          <input className="form-control" required maxLength={100} value={number} disabled={saving || !companyId} onChange={event => setNumber(event.target.value)} />
        </label>
        {error && <p className="field-error" role="alert">{error}</p>}
      </div>
      <div className="admin-dialog-footer">
        <button type="button" className="admin-button" disabled={saving} onClick={onClose}>Cancel</button>
        <button type="submit" className="admin-button admin-button-primary" disabled={saving || !productId || !number.trim()}>{saving ? 'Saving…' : 'Save model'}</button>
      </div>
    </FormDialog>
  )
}

export default function ModelRegistry({ company, canManage, onChanged }) {
  const { data, loading, error, reload } = useCatalogData(loadRegistry)
  const [search, setSearch] = useState('')
  const [brandId, setBrandId] = useState('')
  const [productId, setProductId] = useState('')
  const [modelId, setModelId] = useState('')
  const [form, setForm] = useState(null)
  const [actionError, setActionError] = useState('')
  const allProducts = data?.products ?? []
  const allModels = data?.models ?? []
  const products = company ? allProducts.filter(product => product.brand_id === company.id) : allProducts
  const filterProducts = brandId ? products.filter(product => String(product.brand_id) === brandId) : products
  const query = search.trim().toLowerCase()
  const modelOptions = allModels.filter(model =>
    (!company || model.brand_id === company.id) &&
    (!brandId || String(model.brand_id) === brandId) &&
    (!productId || String(model.product_id) === productId),
  )
  const selectedModelId = modelOptions.some(model => String(model.id) === modelId) ? modelId : ''
  const matches = modelOptions.filter(model =>
    (!selectedModelId || String(model.id) === selectedModelId) &&
    model.model_number.toLowerCase().includes(query),
  )
  const pagination = useTablePagination(matches)
  const hasFilters = Boolean(search || brandId || productId || selectedModelId)

  function resetFilters() {
    setSearch('')
    setBrandId('')
    setProductId('')
    setModelId('')
    pagination.setPage(1)
  }

  function refresh() {
    reload()
    onChanged?.()
  }

  async function deleteModel(model) {
    const result = await confirmAction({ title: 'Delete model?', text: model.model_number, confirmButtonText: 'Delete model', destructive: true })
    if (!result.isConfirmed) return
    setActionError('')
    try {
      await brandManagementApi.deleteModel(model.id)
      setModelId(current => current === String(model.id) ? '' : current)
      refresh()
    } catch (failure) {
      setActionError(failure.message)
    }
  }

  return (
    <section className="panel role-table-panel" aria-label="Models">
      <header className="role-table-toolbar">
        <div className="role-table-heading"><div>
          {!company && <h2>Models</h2>}
          {!loading && !error && <p aria-live="polite">{pagination.total} {pagination.total === 1 ? 'model' : 'models'}</p>}
        </div></div>
        <div className="admin-toolbar role-table-actions">
          <TableSearch label="Search model numbers" value={search} onChange={value => { setSearch(value); pagination.setPage(1) }} />
          {!company && <select className="admin-control" aria-label="Filter by brand" value={brandId} onChange={event => { setBrandId(event.target.value); setProductId(''); setModelId(''); pagination.setPage(1) }}>
            <option value="">All brands</option>
            {data?.brands.map(brand => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
          </select>}
          <select className="admin-control" aria-label="Filter by product" value={productId} onChange={event => { setProductId(event.target.value); setModelId(''); pagination.setPage(1) }}>
            <option value="">All products</option>
            {filterProducts.map(product => <option key={product.id} value={product.id}>{product.name}</option>)}
          </select>
          <select className="admin-control" aria-label="Filter by model" value={selectedModelId} onChange={event => { setModelId(event.target.value); pagination.setPage(1) }}>
            <option value="">All models</option>
            {modelOptions.map(model => (
              <option key={model.id} value={model.id}>
                {[model.model_number, !productId && model.product?.name, !productId && !brandId && !company && model.brand?.name].filter(Boolean).join(' · ')}
              </option>
            ))}
          </select>
          <button type="button" className="admin-button" aria-label="Reset filters" title="Reset filters" disabled={!hasFilters} onClick={resetFilters}>
            <RotateCcw size={16} aria-hidden="true" />
          </button>
          <TablePageSizeSelect value={pagination.pageSize} onChange={pagination.changePageSize} />
          {canManage && <button type="button" className="admin-button admin-button-primary" disabled={loading || !!error || !products.length} onClick={() => setForm({})}><Plus size={16} aria-hidden="true" /> Add model</button>}
        </div>
      </header>
      {actionError && <p className="role-feedback role-feedback-error" role="alert">{actionError}</p>}
      <CatalogLoadState loading={loading} error={error} retry={reload} label="Loading models…">
        <div className="admin-table-viewport admin-table-frame">
          <table className="admin-data-table" aria-label="Model registry">
            <thead><tr><th scope="col">Model number</th><th scope="col">Product</th>{!company && <th scope="col">Company</th>}{canManage && <th scope="col">Actions</th>}</tr></thead>
            <tbody>
              {pagination.pageItems.map(model => <tr key={model.id}>
                <th scope="row"><code>{model.model_number}</code></th>
                <td>
                  <div className="model-registry-product">
                    <CatalogThumbnail image={model.product?.img} name={model.product?.name} />
                    <span>{model.product?.name}</span>
                  </div>
                </td>
                {!company && <td>{model.brand?.name}</td>}
                {canManage && <td><RowActionMenu label={`Actions for ${model.model_number}`} actions={[
                  { label: 'Edit model', icon: Pencil, onSelect: () => setForm({ model }) },
                  { label: 'Delete model', icon: Trash2, danger: true, onSelect: () => deleteModel(model) },
                ]} /></td>}
              </tr>)}
              {!matches.length && <tr><td colSpan={2 + Number(!company) + Number(canManage)}><EmptyState icon={Package} title={query || brandId || productId || selectedModelId ? 'No matching models' : 'No models yet'} description={canManage && !products.length ? 'Add a product before creating a model.' : undefined} /></td></tr>}
            </tbody>
          </table>
        </div>
        <TablePagination page={pagination.page} pageSize={pagination.pageSize} total={pagination.total} onPageChange={pagination.setPage} />
      </CatalogLoadState>
      {form && <ModelForm model={form.model} products={products} brands={data?.brands ?? []} company={company} onClose={() => setForm(null)} onSaved={() => { setForm(null); refresh() }} />}
    </section>
  )
}

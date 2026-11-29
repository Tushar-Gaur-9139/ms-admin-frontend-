import { Package, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import CatalogThumbnail from '../../components/CatalogThumbnail'
import FormDialog from '../../components/dialogs/FormDialog'
import EmptyState from '../../components/feedback/EmptyState'
import { Badge, Skeleton } from '../../components/ui/Primitives'
import RowActionMenu from '../../components/tables/RowActionMenu'
import TablePageSizeSelect from '../../components/tables/TablePageSizeSelect'
import TablePagination from '../../components/tables/TablePagination'
import TableSearch from '../../components/tables/TableSearch'
import TableColumns from '../../components/tables/TableColumns'
import useTablePagination from '../../components/tables/useTablePagination'
import { catalogImageSrc, inventoryApi } from '../../lib/api'
import { confirmAction } from '../../lib/confirmAction'
import { ImageUploadField } from '../products/CompanyLogoField'
import useCatalogData from './useCatalogData'

export default function ProductsPanel({ canManage }) {
  const { data, loading, error: loadError, reload } = useCatalogData(inventoryApi.getProducts)
  const products = data?.products ?? []
  const brands = data?.brands ?? []
  const [actionError, setActionError] = useState('')
  const [search, setSearch] = useState('')
  const [companyId, setCompanyId] = useState('')
  const [visible, setVisible] = useState({ image: true, type: true, company: true })
  const [form, setForm] = useState(null)
  const [image, setImage] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [formError, setFormError] = useState('')
  const query = search.trim().toLowerCase()
  const matchingProducts = products.filter(product =>
    (!companyId || String(product.brand_id) === companyId) &&
    [product.name, product.type, product.brand?.name].some(value => value?.toLowerCase().includes(query)),
  )
  const pagination = useTablePagination(matchingProducts)

  function resetFilters() {
    setSearch('')
    setCompanyId('')
    pagination.setPage(1)
  }

  function openForm(product) {
    setForm({
      id: product?.id,
      brand_id: product?.brand_id ?? '',
      name: product?.name ?? '',
      type: product?.type ?? '',
      img: product?.img ?? null,
    })
    setImage(null)
    setFormError('')
  }

  function changeField(key, value) {
    setForm(current => ({ ...current, [key]: value }))
  }

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    const fields = { name: form.name.trim(), type: form.type.trim(), img: form.img }
    try {
      if (form.id) {
        await inventoryApi.updateProduct(form.id, fields, image)
      } else {
        await inventoryApi.createProduct({ ...fields, brand_id: form.brand_id }, image)
      }
      setForm(null)
      reload()
    } catch (failure) {
      setFormError(Object.values(failure.errors ?? {}).flat()[0] || failure.message)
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
      await inventoryApi.deleteProduct(product.id)
      reload()
    } catch (failure) {
      setActionError(failure.message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <section className="panel role-table-panel" aria-label="Product catalog">
      <header className="role-table-toolbar">
        <div className="role-table-heading"><div>
          {!loading && !loadError && <p aria-live="polite">{pagination.total} {pagination.total === 1 ? 'product' : 'products'}</p>}
        </div></div>
        <div className="admin-toolbar role-table-actions">
          <TableSearch label="Search products, types or companies" value={search} onChange={value => { setSearch(value); pagination.setPage(1) }} />
          <select className="admin-control" aria-label="Filter products by company" value={companyId} onChange={event => { setCompanyId(event.target.value); pagination.setPage(1) }}>
            <option value="">All companies</option>
            {brands.map(brand => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
          </select>
          <button type="button" className="admin-button" aria-label="Reset filters" title="Reset filters" disabled={!search && !companyId} onClick={resetFilters}>
            <RotateCcw size={16} aria-hidden="true" />
          </button>
          <TablePageSizeSelect value={pagination.pageSize} onChange={pagination.changePageSize} />
          <TableColumns columns={{ image: 'Image', type: 'Type', company: 'Company' }} visible={visible} onChange={(key, checked) => setVisible(current => ({ ...current, [key]: checked }))} />
          {canManage && <button type="button" className="admin-button admin-button-primary" disabled={loading || !!loadError} onClick={() => openForm()}>
            <Plus size={16} aria-hidden="true" /> Add product
          </button>}
        </div>
      </header>
      {actionError && <p className="role-feedback role-feedback-error" role="alert">{actionError}</p>}
      {loading ? <div className="order-company-skeleton" role="status" aria-label="Loading products">
        {[0, 1, 2, 3].map(index => <Skeleton key={index} />)}
      </div> : loadError ? (
        <EmptyState icon={Package} title={loadError}>
          <button type="button" className="admin-button" onClick={reload}>Retry</button>
        </EmptyState>
      ) : (
        <>
          <div className="admin-table-viewport admin-table-frame premium-table-viewport">
            <table className="admin-data-table premium-products-table" aria-label="Products">
              <thead><tr>{visible.image && <th scope="col">Image</th>}<th scope="col">Product</th>{visible.type && <th scope="col">Type</th>}{visible.company && <th scope="col">Company</th>}{canManage && <th scope="col">Actions</th>}</tr></thead>
              <tbody>
                {pagination.pageItems.map(product => (
                  <tr key={product.id}>
                    {visible.image && <td><CatalogThumbnail image={product.img} name={product.name} /></td>}
                    <th scope="row"><span className="role-table-name">{product.name}</span></th>
                    {visible.type && <td><Badge>{product.type}</Badge></td>}
                    {visible.company && <td>{product.brand?.name}</td>}
                    {canManage && <td><RowActionMenu label={`Actions for ${product.name}`} actions={[
                      { label: 'Edit product', icon: Pencil, onSelect: () => openForm(product) },
                      { label: 'Delete product', icon: Trash2, danger: true, disabled: deleting, onSelect: () => deleteProduct(product) },
                    ]} /></td>}
                  </tr>
                ))}
                {!matchingProducts.length && <tr><td colSpan={1 + Number(canManage) + Object.values(visible).filter(Boolean).length}><EmptyState
                  icon={Package}
                  title={query || companyId ? 'No matching products' : 'No products yet'}
                /></td></tr>}
              </tbody>
            </table>
          </div>
          {matchingProducts.length > 0 && <TablePagination page={pagination.page} pageSize={pagination.pageSize} total={pagination.total} onPageChange={pagination.setPage} />}
        </>
      )}
      {form && (
        <FormDialog title={form.id ? 'Edit product' : 'Add product'} saving={saving} onClose={() => setForm(null)} onSubmit={save}>
          <div className="admin-dialog-body">
            <label className="form-group">
              Company
              <select className="form-control" value={form.brand_id} onChange={event => changeField('brand_id', event.target.value)} disabled={!!form.id} required>
                <option value="">Select a company</option>
                {brands.map(brand => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
              </select>
              {!brands.length && <small className="form-hint">Add a company before creating a product.</small>}
            </label>
            <label className="form-group">
              Name
              <input className="form-control" value={form.name} onChange={event => changeField('name', event.target.value)} maxLength={150} required />
            </label>
            <label className="form-group">
              Type
              <input className="form-control" value={form.type} onChange={event => changeField('type', event.target.value)} placeholder="e.g. AC" maxLength={50} required />
            </label>
            <ImageUploadField label="Product image" file={image} savedImage={catalogImageSrc(form.img)} onFileChange={setImage} onRemoveSavedImage={() => changeField('img', null)} disabled={saving} />
            {formError && <p className="field-error" role="alert">{formError}</p>}
          </div>
          <div className="admin-dialog-footer">
            <button type="button" className="admin-button" disabled={saving} onClick={() => setForm(null)}>Cancel</button>
            <button type="submit" className="admin-button admin-button-primary" disabled={saving || !form.name.trim() || !form.type.trim() || !form.brand_id}>{saving ? 'Saving…' : 'Save'}</button>
          </div>
        </FormDialog>
      )}
    </section>
  )
}

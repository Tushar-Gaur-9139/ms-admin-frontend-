import { ArrowUpRight, Building2, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import FormDialog from '../../components/dialogs/FormDialog'
import EmptyState from '../../components/feedback/EmptyState'
import RowActionMenu from '../../components/tables/RowActionMenu'
import TablePageSizeSelect from '../../components/tables/TablePageSizeSelect'
import TablePagination from '../../components/tables/TablePagination'
import TableSearch from '../../components/tables/TableSearch'
import useTablePagination from '../../components/tables/useTablePagination'
import { useAuth } from '../../context/AuthContext'
import { brandLogoSrc, brandManagementApi } from '../../lib/api'
import { confirmAction } from '../../lib/confirmAction'
import CatalogLoadState from '../inventory/CatalogLoadState'
import useCatalogData from '../inventory/useCatalogData'
import ModelRegistry from '../inventory/ModelRegistry'
import CompanyLogoField from './CompanyLogoField'

function CompanyForm({ company, onClose, onSaved }) {
  const [name, setName] = useState(company?.name ?? '')
  const [description, setDescription] = useState(company?.description ?? '')
  const [logo, setLogo] = useState(company?.logo ?? '')
  const [file, setFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    try {
      const data = { name: name.trim(), description: description.trim() || null, logo: logo || null }
      if (company) await brandManagementApi.updateBrand(company.id, data, file)
      else await brandManagementApi.createBrand(data, file)
      onSaved()
    } catch (failure) {
      setErrors(failure.errors ?? { form: [failure.message] })
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormDialog title={company ? 'Edit company' : 'Add company'} saving={saving} onClose={onClose} onSubmit={save}>
      <div className="admin-dialog-body">
        <label className="form-group">
          Company name
          <input className="form-control" autoComplete="organization" required maxLength={150} value={name} onChange={event => setName(event.target.value)} />
          {errors.name && <span className="field-error" role="alert">{errors.name[0]}</span>}
        </label>
        <label className="form-group">
          Description
          <textarea className="form-control" rows={3} maxLength={65535} value={description} onChange={event => setDescription(event.target.value)} />
          {errors.description && <span className="field-error" role="alert">{errors.description[0]}</span>}
        </label>
        <CompanyLogoField file={file} url={logo} disabled={saving} serverError={errors.logo?.[0]} onFileChange={setFile} onRemoveSavedLogo={() => setLogo('')} />
        {errors.form && <p className="field-error" role="alert">{errors.form[0]}</p>}
      </div>
      <div className="admin-dialog-footer">
        <button type="button" className="admin-button" disabled={saving} onClick={onClose}>Cancel</button>
        <button type="submit" className="admin-button admin-button-primary" disabled={saving || !name.trim()}>{saving ? 'Saving…' : 'Save company'}</button>
      </div>
    </FormDialog>
  )
}

export default function BrandManagement({ embedded = false }) {
  const { user } = useAuth()
  const canManage = ['admin', 'super_admin'].includes(user?.role)
  const { data, loading, error, reload } = useCatalogData(brandManagementApi.getBrands)
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(null)
  const [companyModels, setCompanyModels] = useState(null)
  const [actionError, setActionError] = useState('')
  const companies = data?.brands ?? []
  const query = search.trim().toLowerCase()
  const matches = companies.filter(company => company.name.toLowerCase().includes(query))
  const pagination = useTablePagination(matches)
  const title = embedded ? 'Companies' : 'Brand directory'

  async function deleteCompany(company) {
    const confirmation = await confirmAction({
      title: 'Delete company and inventory?',
      text: `${company.name} and its products, models, and spare parts will be removed from the catalog.`,
      confirmButtonText: 'Delete company',
      destructive: true,
    })
    if (!confirmation.isConfirmed) return
    setActionError('')
    try {
      await brandManagementApi.deleteBrand(company.id)
      reload()
    } catch (failure) {
      setActionError(failure.message)
    }
  }

  return (
    <section className="panel role-table-panel">
      <header className="role-table-toolbar">
        <div className="role-table-heading"><div>
          {!embedded && <h2>{title}</h2>}
          {!loading && !error && <p aria-live="polite">{pagination.total} {pagination.total === 1 ? 'company' : 'companies'}</p>}
        </div></div>
        <div className="admin-toolbar role-table-actions">
          <TableSearch label="Search companies" value={search} onChange={value => { setSearch(value); pagination.setPage(1) }} />
          <TablePageSizeSelect value={pagination.pageSize} onChange={pagination.changePageSize} />
          {canManage && <button type="button" className="admin-button admin-button-primary" onClick={() => setForm({})}><Plus size={16} aria-hidden="true" /> Add company</button>}
        </div>
      </header>
      {actionError && <p role="alert" className="role-feedback role-feedback-error">{actionError}</p>}
      <CatalogLoadState loading={loading} error={error} retry={reload} label="Loading companies…">
        <div className="admin-table-viewport admin-table-frame premium-table-viewport">
          <table className="admin-data-table company-directory-table" aria-label={title}>
            <thead><tr><th scope="col">Company</th><th scope="col">Products</th><th scope="col" className="company-directory-count">Models</th><th scope="col" className="company-directory-count">Spare parts</th><th scope="col" className="company-directory-actions">Actions</th></tr></thead>
            <tbody>
              {pagination.pageItems.map(company => {
                const logo = brandLogoSrc(company.logo)
                return (
                  <tr key={company.id}>
                    <th scope="row">
                      <div className="company-directory-identity">
                        <span className="company-directory-logo" aria-hidden="true">
                          <Building2 size={18} />
                          {logo && <img key={logo} className="company-logo-thumbnail" src={logo} alt="" loading="lazy" onError={event => { event.currentTarget.hidden = true }} />}
                        </span>
                        <span className="role-table-name">{company.name}</span>
                      </div>
                    </th>
                    <td>{company.products.map(product => product.name).join(', ') || 'No products'}</td>
                    <td className="company-directory-count">{company.models_count}</td>
                    <td className="company-directory-count">{company.items_count}</td>
                    <td className="company-directory-actions"><div className="company-directory-action-group">
                      <RowActionMenu label={`Actions for ${company.name}`} actions={[
                        { label: 'View models', icon: ArrowUpRight, onSelect: () => setCompanyModels(company) },
                        canManage && { label: 'Edit company', icon: Pencil, onSelect: () => setForm({ company }) },
                        canManage && { label: 'Delete company', icon: Trash2, danger: true, onSelect: () => deleteCompany(company) },
                      ]} />
                    </div></td>
                  </tr>
                )
              })}
              {!matches.length && <tr><td colSpan={5}><EmptyState icon={Building2} title={query ? 'No matching companies' : 'No companies yet'} /></td></tr>}
            </tbody>
          </table>
        </div>
        <TablePagination page={pagination.page} pageSize={pagination.pageSize} total={pagination.total} onPageChange={pagination.setPage} />
      </CatalogLoadState>
      {form && <CompanyForm company={form.company} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload() }} />}
      {companyModels && (
        <FormDialog title={`${companyModels.name} models`} onClose={() => setCompanyModels(null)}>
          <div className="admin-dialog-body"><ModelRegistry company={companyModels} canManage={canManage} onChanged={reload} /></div>
          <div className="admin-dialog-footer"><button type="button" className="admin-button" onClick={() => setCompanyModels(null)}>Close</button></div>
        </FormDialog>
      )}
    </section>
  )
}


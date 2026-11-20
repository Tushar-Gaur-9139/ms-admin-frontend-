import { useEffect, useState } from 'react'
import { ListChecks, Pencil, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageDataLoading from '../../components/feedback/PageDataLoading'
import RowActionMenu from '../../components/tables/RowActionMenu'
import TableSearch from '../../components/tables/TableSearch'
import TablePagination from '../../components/tables/TablePagination'
import TablePageSizeSelect from '../../components/tables/TablePageSizeSelect'
import useTablePagination from '../../components/tables/useTablePagination'
import { brandManagementApi } from '../../lib/api'
import { confirmAction } from '../../lib/confirmAction'
import CompanyAppliancesDialog from './CompanyAppliancesDialog'

export default function ProductMapping({ canManage }) {
  const [companies, setCompanies] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [editingCompany, setEditingCompany] = useState(null)
  const [clearing, setClearing] = useState(false)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    let active = true
    brandManagementApi.getBrands()
      .then(result => {
        if (!active) return
        setCompanies(result.brands ?? [])
        setProducts(result.appliance_types ?? [])
      })
      .catch(failure => { if (active) setError(failure.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const query = search.trim().toLowerCase()
  const visibleCompanies = companies.filter(company => [company.name, company.short_code].join(' ').toLowerCase().includes(query))
  const pagination = useTablePagination(visibleCompanies)

  function updateCompany(updated) {
    setCompanies(current => current.map(company => company.id === updated.id ? updated : company))
  }

  async function deleteMapping(company) {
    const result = await confirmAction({
      title: 'Delete product mapping?',
      text: `This removes all product links for ${company.name}. The company and its global products are kept.`,
      confirmButtonText: 'Delete mapping',
      destructive: true,
    })
    if (!result.isConfirmed) return

    setActionError('')
    setClearing(true)
    try {
      const response = await brandManagementApi.updateBrand(company.id, { appliance_type_ids: [] })
      updateCompany(response.brand)
    } catch (failure) {
      setActionError(failure.message)
    } finally {
      setClearing(false)
    }
  }

  return (
    <section className="panel role-table-panel">
      <header className="role-table-toolbar">
        <div className="role-table-heading"><div>
          <h2>Company products</h2>
          <p>Link products from the global catalog to each company.</p>
        </div></div>
        <div className="admin-toolbar role-table-actions">
          <TableSearch label="Search companies" value={search} onChange={value => { setSearch(value); pagination.setPage(1) }} />
          <TablePageSizeSelect value={pagination.pageSize} onChange={pagination.changePageSize} />
        </div>
      </header>

      {loading ? <PageDataLoading label="Loading company mappings..." /> : error ? <p role="alert" className="role-feedback role-feedback-error">{error}</p> : (
        <>
          {canManage && !products.length && <p>Add a global product on the <Link to="/inventory/categories">Products</Link> page to start mapping.</p>}
          {actionError && <p role="alert" className="role-feedback role-feedback-error">{actionError}</p>}
          <div className="admin-table-viewport admin-table-frame">
            <table className="admin-data-table">
              <thead><tr><th scope="col">Company</th><th scope="col">Mapped products</th>{canManage && <th scope="col">Actions</th>}</tr></thead>
              <tbody>
                {pagination.pageItems.map(company => {
                  const hasMapping = company.appliance_types?.length > 0
                  return (
                    <tr key={company.id}>
                      <th scope="row"><span className="role-table-name">{company.name}</span><span className="role-table-slug">{company.short_code}</span></th>
                      <td>{hasMapping ? company.appliance_types.map(type => type.name).join(', ') : 'No products mapped'}</td>
                      {canManage && <td><RowActionMenu label={`Actions for ${company.name}`} actions={[
                        { label: hasMapping ? 'Edit mapping' : 'Map products', icon: hasMapping ? Pencil : ListChecks, disabled: !products.length || clearing, onSelect: () => setEditingCompany(company) },
                        hasMapping && { label: 'Delete mapping', icon: Trash2, danger: true, disabled: clearing, onSelect: () => deleteMapping(company) },
                      ]} /></td>}
                    </tr>
                  )
                })}
                {!visibleCompanies.length && <tr><td colSpan={canManage ? 3 : 2}>{query ? 'No matching companies.' : 'Add a company before mapping products.'}</td></tr>}
              </tbody>
            </table>
          </div>
          <TablePagination page={pagination.page} pageSize={pagination.pageSize} total={pagination.total} onPageChange={pagination.setPage} />
        </>
      )}

      {editingCompany && <CompanyAppliancesDialog company={editingCompany} applianceTypes={products} onClose={() => setEditingCompany(null)} onSave={updated => {
        updateCompany(updated)
        setEditingCompany(null)
      }} />}
    </section>
  )
}

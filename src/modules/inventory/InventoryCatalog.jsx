import RowActionMenu from '../../components/tables/RowActionMenu'
import PageDataLoading from '../../components/feedback/PageDataLoading'
import TableSearch from '../../components/tables/TableSearch'
import { useState } from 'react'
import { ArrowDownToLine, Eye, Package, Pencil, Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import MetricCard from '../../components/dashboard/MetricCard'
import TablePagination from '../../components/tables/TablePagination'
import TablePageSizeSelect from '../../components/tables/TablePageSizeSelect'
import { qualityLabels } from './qualityLabels'
import './inventory.css'

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 })

const summary = [
  { label: 'Spare parts', key: 'total_parts' },
  { label: 'Low stock', key: 'low_stock_count', tone: 'warning' },
  { label: 'Out of stock', key: 'out_of_stock', tone: 'danger' },
]

function CatalogRow({ part, canManage, onEdit, onAdjust, onDelete }) {
  const [expanded, setExpanded] = useState(false)
  const models = part.compatible_models?.map(model => model.model_number) ?? []
  const out = part.stock_quantity === 0
  const low = !out && part.stock_quantity <= part.min_stock_alert
  const stockLabel = out ? 'Out of stock' : low ? 'Low stock' : 'In stock'

  return (
    <>
      <tr className="catalog-part-row">
        <td className="catalog-identity">
          <div className="catalog-part-title">{part.name}</div>
          <div className="catalog-part-meta"><code>{part.sku}</code>{part.is_featured && <span>Featured</span>}{!part.is_active && <span>Inactive</span>}</div>
          <div className="catalog-mobile-fit">{[part.brand?.name, part.appliance_type?.name].filter(Boolean).join(' · ')}</div>
        </td>
        <td className="catalog-fit"><strong>{part.brand?.name || '—'}</strong><small>{[part.appliance_type?.name, part.part_category?.name].filter(Boolean).join(' · ')}</small></td>
        <td className="catalog-models">{models.length ? <><code title={models.join(', ')}>{models[0]}</code>{models.length > 1 && <span className="catalog-model-count">+{models.length - 1}</span>}</> : '—'}</td>
        <td className="catalog-price"><strong>{currency.format(part.b2c_price)}</strong><small>{currency.format(part.b2b_price)} wholesale</small></td>
        <td className="catalog-stock">
          <span className={`catalog-stock-label ${out ? 'rose' : low ? 'amber' : 'green'}`}>{stockLabel}</span>
          <small>{part.stock_quantity} units</small>
        </td>
        <td className="catalog-row-actions">
          <RowActionMenu label={`Actions for ${part.name}`} actions={[
            { label: expanded ? 'Hide details' : 'View details', icon: Eye, onSelect: () => setExpanded(current => !current) },
            canManage && { label: 'Edit part', icon: Pencil, onSelect: () => onEdit(part) },
            canManage && { label: 'Adjust stock', icon: SlidersHorizontal, onSelect: () => onAdjust(part) },
            canManage && { label: 'Delete part', icon: Trash2, danger: true, onSelect: () => onDelete(part) },
          ]} />
        </td>
      </tr>
      {expanded && <tr className="catalog-detail-row"><td colSpan={6}>
        <div className="catalog-details">
          <dl>
            <div><dt>Company and appliance</dt><dd>{[part.brand?.name, part.appliance_type?.name, part.part_category?.name].filter(Boolean).join(' · ') || '—'}</dd></div>
            <div><dt>Compatible models</dt><dd>{models.join(', ') || '—'}</dd></div>
            <div className="catalog-detail-prices"><dt>Retail / wholesale</dt><dd>{currency.format(part.b2c_price)} / {currency.format(part.b2b_price)}</dd></div>
            <div><dt>Rack</dt><dd>{part.rack_location || '—'}</dd></div>
            <div><dt>Quality</dt><dd>{qualityLabels[part.qc_status]?.label || '—'}</dd></div>
          </dl>
        </div>
      </td></tr>}
    </>
  )
}

export default function InventoryCatalog({ data, loading, canManage, filters, brands, applianceTypes, pagination, onAdd, onEdit, onAdjust, onDelete, onExport }) {
  const { search, brand, appliance, quality, stock, change } = filters
  const filtered = Boolean(search || brand || appliance || quality || stock)

  return (
    <div className="inventory-catalog">
      <header className="catalog-header">
        <div><h1>Stock</h1><p>Manage stock, pricing and model compatibility.</p></div>
        <div className="catalog-actions">
          <button type="button" className="admin-button" onClick={onExport} disabled={!data.parts.length}><ArrowDownToLine size={16} /> Export CSV</button>
          {canManage && <button type="button" className="admin-button admin-button-primary" onClick={onAdd}><Plus size={18} /> Add spare part</button>}
        </div>
      </header>
      <div className="catalog-summary">
        {summary.map(({ label, key, tone }) => <MetricCard key={key} label={label} value={data.stats[key] ?? 0} tone={tone} />)}
      </div>
      <section className="catalog-panel" aria-label="Spare parts catalog">
        <div className="admin-toolbar catalog-toolbar">
          <TableSearch label="Search spare parts" placeholder="Search name, SKU or rack" value={search} onChange={change.search} />
          <select className="admin-control" aria-label="Company" value={brand} onChange={event => change.brand(event.target.value)}>
            <option value="">All companies</option>
            {brands.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
          </select>
          <select className="admin-control" aria-label="Appliance" value={appliance} onChange={event => change.appliance(event.target.value)}>
            <option value="">All appliances</option>
            {applianceTypes.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
          </select>
          <select className="admin-control" aria-label="Stock" value={stock} onChange={event => change.stock(event.target.value)}>
            <option value="">All stock</option><option value="low">Low stock</option><option value="out">Out of stock</option>
          </select>
          <select className="admin-control" aria-label="Quality" value={quality} onChange={event => change.quality(event.target.value)}>
            <option value="">All quality grades</option>
            {Object.entries(qualityLabels).map(([value, { label }]) => <option value={value} key={value}>{label}</option>)}
          </select>
          <TablePageSizeSelect value={pagination.pageSize} onChange={pagination.onPageSizeChange} />
        </div>
        {loading ? <PageDataLoading label="Loading spare parts..." /> : data.parts.length ? (
          <table className="admin-data-table catalog-table">
            <thead><tr><th scope="col">Part</th><th scope="col" className="catalog-fit">Company &amp; appliance</th><th scope="col" className="catalog-models">Models</th><th scope="col" className="catalog-price">Price</th><th scope="col" className="catalog-stock">Stock</th><th scope="col" className="catalog-row-actions">Actions</th></tr></thead>
            <tbody>{data.parts.map(part => <CatalogRow key={part.id} part={part} canManage={canManage} onEdit={onEdit} onAdjust={onAdjust} onDelete={onDelete} />)}</tbody>
          </table>
        ) : <div className="catalog-empty"><Package size={28} /><strong>{filtered ? 'No matching spare parts' : 'No spare parts yet'}</strong>{filtered && <button type="button" className="admin-button" onClick={change.reset}>Clear filters</button>}</div>}
        <footer className="catalog-footer">
          <TablePagination page={pagination.page} pageSize={pagination.pageSize} total={pagination.total} onPageChange={pagination.onPageChange} />
        </footer>
      </section>
    </div>
  )
}

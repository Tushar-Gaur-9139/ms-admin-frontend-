import { ArrowUpRight, Pencil, Trash2 } from 'lucide-react'
import RowActionMenu from '../../components/tables/RowActionMenu'
import { brandLogoSrc } from '../../lib/api'

export default function BrandCard({ brand, onEdit, onDelete, onViewModels, onViewProducts, isSelected }) {
  const logo = brandLogoSrc(brand.logo_url)
  return (
    <article className={`brand-card${isSelected ? ' brand-card-selected' : ''}${onViewProducts ? ' brand-card-clickable' : ''}`}>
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

      {onViewModels && <footer className="brand-card-actions">
        <button type="button" className="brand-model-button" aria-haspopup="dialog" onClick={() => onViewModels(brand)}>
          View models <ArrowUpRight size={15} aria-hidden="true" />
        </button>
        <RowActionMenu label={`Actions for ${brand.name}`} actions={[
          onEdit && { label: 'Edit company', icon: Pencil, onSelect: () => onEdit(brand) },
          onDelete && { label: 'Delete company', icon: Trash2, danger: true, onSelect: () => onDelete(brand) },
        ]} />
      </footer>}
      {onViewProducts && (
        <footer className="brand-card-actions">
          <button type="button" className="brand-model-button brand-card-open" aria-label={`View products for ${brand.name}`} onClick={() => onViewProducts(brand)}>
            View products <ArrowUpRight size={15} aria-hidden="true" />
          </button>
        </footer>
      )}
    </article>
  )
}

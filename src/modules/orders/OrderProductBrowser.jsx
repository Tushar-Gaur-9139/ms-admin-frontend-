import { ArrowRight, Grid2X2, List, Package, RotateCcw, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import EmptyState from '../../components/feedback/EmptyState'
import { Badge, Button, Card, Skeleton } from '../../components/ui/Primitives'
import { brandManagementApi } from '../../lib/api'
import OrderImage from './OrderImage'
import { orderCurrency, summarizeModels } from './orderCatalog'

const stockFilters = [
  { id: 'all', label: 'All stock' },
  { id: 'in', label: 'In stock' },
  { id: 'low', label: 'Low stock' },
  { id: 'out', label: 'Out of stock' },
]

function ProductCard({ product, summary, onSelect, index, view }) {
  const badges = summary && !summary.error && (
    <div className="order-product-badges">
      <Badge tone={summary.stock.tone}><span className="order-stock-dot" aria-hidden="true" />{summary.stock.label}</Badge>
      <Badge>{summary.modelCount} {summary.modelCount === 1 ? 'model' : 'models'}</Badge>
    </div>
  )

  return (
    <Card className="order-product-card order-browse-card" style={{ '--card-delay': `${Math.min(index, 7) * 20}ms` }}>
      <div className="order-browse-media">
        <OrderImage item={product} />
        {view === 'grid' && badges}
      </div>
      <div className="order-product-card-body">
        <div className="order-product-card-heading">
          <div><h3 title={product.name}>{product.name}</h3>{product.type && <p title={product.type}>{product.type}</p>}</div>
          {view === 'list' && badges}
        </div>
        <div className="order-product-meta">
          {summary ? (
            summary.error ? <span>Availability unavailable</span> : <>
              {summary.minPrice !== null && <strong>{orderCurrency.format(summary.minPrice)}{summary.minPrice !== summary.maxPrice && ' – ' + orderCurrency.format(summary.maxPrice)}</strong>}
            </>
          ) : <Skeleton className="order-product-meta-loading" />}
        </div>
        <button type="button" className="order-product-card-action" aria-label={`View models for ${product.name}`} onClick={() => onSelect(product)}>
          View models <ArrowRight size={17} aria-hidden="true" />
        </button>
      </div>
    </Card>
  )
}

export default function OrderProductBrowser({ company, onSelect }) {
  const [search, setSearch] = useState('')
  const [stock, setStock] = useState('all')
  const [sort, setSort] = useState('name')
  const [view, setView] = useState('grid')
  const [summaries, setSummaries] = useState({})
  const [attempt, setAttempt] = useState(0)
  const [entering, setEntering] = useState(true)

  useEffect(() => {
    const timer = window.setTimeout(() => setEntering(false), 340)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    let active = true
    let cursor = 0
    const controller = new AbortController()
    const pending = company.products

    async function loadAvailability() {
      while (active && cursor < pending.length) {
        const product = pending[cursor++]
        try {
          const result = await brandManagementApi.getBrandModels(company.id, product.id, { forOrder: true, background: true, signal: controller.signal })
          if (active) setSummaries(current => ({ ...current, [product.id]: summarizeModels(result.models) }))
        } catch {
          if (active) setSummaries(current => ({ ...current, [product.id]: { error: true } }))
        }
      }
    }

    for (let worker = 0; worker < Math.min(4, pending.length); worker++) loadAvailability()
    return () => { active = false; controller.abort() }
  }, [company, attempt])

  const query = search.trim().toLowerCase()
  const matches = company.products.filter(product =>
    [product.name, product.type].some(value => value?.toLowerCase().includes(query)) &&
    (stock === 'all' || summaries[product.id]?.stock?.key === stock),
  ).sort((first, second) => {
    if (sort === 'price') {
      const price = (summaries[first.id]?.minPrice ?? Infinity) - (summaries[second.id]?.minPrice ?? Infinity)
      if (price) return price
    }
    return first.name.localeCompare(second.name) * (sort === 'reverse' ? -1 : 1)
  })
  const hasLoading = company.products.some(product => !summaries[product.id])
  const hasErrors = Object.values(summaries).some(summary => summary.error)

  return (
    <>
      <div className="order-catalog-toolbar">
        <label className="order-catalog-search"><Search size={18} aria-hidden="true" />
          <input className="admin-control" aria-label="Search products" placeholder="Search name or type…" value={search} onChange={event => setSearch(event.target.value)} />
        </label>
        <div className="order-stock-filters" role="group" aria-label="Stock filters">
          {stockFilters.map(filter => <button type="button" key={filter.id} className="order-filter-chip" aria-pressed={stock === filter.id} onClick={() => setStock(filter.id)}>{filter.label}</button>)}
        </div>
        <select aria-label="Sort products" className="admin-control" value={sort} onChange={event => setSort(event.target.value)}>
          <option value="name">Name A–Z</option><option value="reverse">Name Z–A</option><option value="price">Lowest price</option>
        </select>
        <div className="order-view-toggle" role="group" aria-label="Product layout">
          <Button aria-label="Grid view" aria-pressed={view === 'grid'} onClick={() => setView('grid')}><Grid2X2 size={16} aria-hidden="true" /></Button>
          <Button aria-label="List view" aria-pressed={view === 'list'} onClick={() => setView('list')}><List size={17} aria-hidden="true" /></Button>
        </div>
      </div>
      {hasErrors && <div className="order-availability-message"><span>Some product availability could not be loaded.</span><Button onClick={() => setAttempt(value => value + 1)}><RotateCcw size={15} aria-hidden="true" /> Retry</Button></div>}
      {matches.length ? (
        <div className={`order-product-grid${view === 'list' ? ' order-product-list' : ''}${entering ? ' order-product-grid-enter' : ''}`}>
          {matches.map((product, index) => <ProductCard key={product.id} product={product} index={index} summary={summaries[product.id]} onSelect={onSelect} view={view} />)}
        </div>
      ) : stock !== 'all' && hasLoading ? (
        <div className="order-product-grid" role="status" aria-label="Loading product availability">
          {[0, 1, 2].map(index => <Skeleton key={index} className="order-product-skeleton" />)}
        </div>
      ) : (
        <EmptyState icon={Package} title={company.products.length ? 'No matching products' : 'No products for this company'} description={company.products.length ? 'Try a different search or stock filter.' : undefined}>
          {!!company.products.length && <Button onClick={() => { setSearch(''); setStock('all') }}>Clear filters</Button>}
        </EmptyState>
      )}
    </>
  )
}

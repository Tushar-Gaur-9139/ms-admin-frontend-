import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import PageDataLoading from '../../components/feedback/PageDataLoading'
import { brandManagementApi } from '../../lib/api'
import BrandCard from '../products/BrandCard'
import OrderModels from './OrderModels'
import CatalogThumbnail from '../../components/CatalogThumbnail'

export default function NewOrder() {
  const [companies, setCompanies] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [company, setCompany] = useState(null)
  const [product, setProduct] = useState(null)
  const [cart, setCart] = useState([])

  useEffect(() => {
    let active = true
    brandManagementApi.getBrands().then(response => {
      if (active) setCompanies(response.brands.filter(brand => brand.is_active))
    }).catch(failure => {
      if (active) setError(failure.message || 'Could not load companies.')
    })
    return () => { active = false }
  }, [attempt])

  if (company && product) {
    return <OrderModels key={product.id} company={company} product={product} cart={cart} setCart={setCart} onBack={() => setProduct(null)} />
  }

  if (company) {
    const products = (company.appliance_types ?? []).filter(item => item.is_active)
    return (
      <section aria-labelledby="order-company-products">
        <div className="admin-toolbar order-company-toolbar">
          <button type="button" className="admin-button" onClick={() => setCompany(null)}>
            <ArrowLeft size={16} aria-hidden="true" /> All companies
          </button>
          <h2 id="order-company-products">{company.name} products</h2>
        </div>
        {products.length ? (
          <div className="brands-grid">
            {products.map(product => (
              <article className="brand-card brand-card-clickable" key={product.id}>
                <CatalogThumbnail key={product.image_url} image={product.image_url} name={product.name} />
                <header className="brand-card-header">
                  <div className="brand-card-info"><h3>{product.name}</h3></div>
                </header>
                <button type="button" className="brand-model-button brand-card-open" aria-label={`View models for ${product.name}`} onClick={() => setProduct(product)}>View models</button>
              </article>
            ))}
          </div>
        ) : (
          <div className="panel empty-state"><p>No products are mapped to this company.</p></div>
        )}
      </section>
    )
  }

  return (
    <section aria-label="Companies">
      {error ? (
        <div className="panel empty-state">
          <p role="alert">{error}</p>
          <button type="button" className="admin-button" onClick={() => { setError(''); setAttempt(value => value + 1) }}>Retry</button>
        </div>
      ) : companies === null ? (
        <PageDataLoading label="Loading companies..." />
      ) : companies.length ? (
        <div className="brands-grid">
          {companies.map(company => <BrandCard key={company.id} brand={company} onViewProducts={setCompany} />)}
        </div>
      ) : (
        <div className="panel empty-state"><p>No companies found.</p></div>
      )}
    </section>
  )
}

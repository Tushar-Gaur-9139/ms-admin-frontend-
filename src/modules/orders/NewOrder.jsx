import { ArrowLeft, ArrowRight, Building2, CheckCircle2, Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import EmptyState from '../../components/feedback/EmptyState'
import { Button, Skeleton, Toast } from '../../components/ui/Primitives'
import { brandLogoSrc, brandManagementApi } from '../../lib/api'
import useCatalogData from '../inventory/useCatalogData'
import OrderModels from './OrderModels'
import CheckoutButton from './CheckoutButton'
import OrderProductBrowser from './OrderProductBrowser'
import OrderReviewTable from './OrderReviewTable'
import OrderStepper from './OrderStepper'
import OrderSummary from './OrderSummary'
import './order-product-cards.css'

function CompanyPicker({ onSelect }) {
  const { data, loading, error, reload } = useCatalogData(brandManagementApi.getBrands)
  const [query, setQuery] = useState('')
  const companies = (data?.brands ?? []).filter(company => company.name.toLowerCase().includes(query.trim().toLowerCase()))

  if (loading) return <div className="order-company-skeleton premium-card" role="status" aria-label="Loading companies">
    {[0, 1, 2, 3].map(index => <Skeleton key={index} />)}
  </div>
  if (error) return <EmptyState icon={Building2} title="Could not load companies" description={error}><Button onClick={reload}>Retry</Button></EmptyState>

  return (
    <section className="order-company-picker premium-card" aria-label="Choose a company">
      <label className="order-catalog-search"><Search size={18} aria-hidden="true" />
        <input className="admin-control" aria-label="Search companies" placeholder="Search companies…" value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      {companies.length ? (
        <div className="admin-table-viewport premium-table-viewport">
          <table className="admin-data-table" aria-label="Order companies">
            <thead><tr><th scope="col">Company</th><th scope="col">Products</th><th scope="col">Actions</th></tr></thead>
            <tbody>{companies.map(company => {
              const logo = brandLogoSrc(company.logo)
              return (
                <tr key={company.id}>
                  <th scope="row"><span className="order-company-identity">
                    {logo && <img src={logo} alt="" className="company-logo-thumbnail" loading="lazy" onError={event => { event.currentTarget.hidden = true }} />}{company.name}
                  </span></th>
                  <td>{company.products.length}</td>
                  <td><Button aria-label={'View products for ' + company.name} onClick={() => onSelect(company)}>View products <ArrowRight size={15} aria-hidden="true" /></Button></td>
                </tr>
              )
            })}</tbody>
          </table>
        </div>
      ) : <EmptyState icon={Building2} title={query.trim() ? 'No matching companies' : 'No companies available'}>{query && <Button onClick={() => setQuery('')}>Clear search</Button>}</EmptyState>}
    </section>
  )
}

export default function NewOrder() {
  const { cart } = useOutletContext()
  const draft = cart.lines
  const [company, setCompany] = useState(null)
  const [product, setProduct] = useState(null)
  const [modelId, setModelId] = useState(null)
  const [review, setReview] = useState(null)
  const [notice, setNotice] = useState(null)
  const heading = useRef(null)
  const previousStep = useRef(null)
  const step = review ? 'review' : product ? 'model' : company ? 'product' : 'company'
  const title = { company: 'Choose a company', product: company?.name + ' products', model: product?.name, review: 'Review order' }[step]

  useEffect(() => {
    if (previousStep.current !== null && previousStep.current !== step) heading.current?.focus()
    previousStep.current = step
  }, [step])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 2800)
    return () => window.clearTimeout(timer)
  }, [notice])

  function navigate(target) {
    setReview(null)
    setNotice(null)
    if (target === 'company') { setCompany(null); setProduct(null); setModelId(null) }
    if (target === 'product') { setProduct(null); setModelId(null) }
  }

  async function addPart(item) {
    if (await cart.adjust(item, 1)) setNotice({ message: item.name + ' added to cart.' })
  }

  const back = step === 'product' ? { label: 'All companies', action: () => navigate('company') }
    : step === 'model' ? { label: modelId ? 'All models' : 'All products', action: () => modelId ? setModelId(null) : navigate('product') }
    : step === 'review' ? { label: 'Continue browsing', action: () => navigate('model') } : null

  return (
    <div className="order-workspace">
      {cart.error && <div className="order-availability-message" role="alert">Could not load the cart. <Button onClick={cart.retry}>Retry</Button></div>}
      <OrderStepper current={step} onNavigate={navigate} />
      <div className={`order-workspace-layout${draft.length ? ' has-order-summary' : ''}`}>
        <section className="order-stage">
          <header className="order-stage-header">
            {back && <button type="button" className="order-back-link" onClick={back.action}><ArrowLeft size={16} aria-hidden="true" />{back.label}</button>}
            <h2 ref={heading} tabIndex={-1}>{title}</h2>
          </header>
          <div hidden={step !== 'company'}><CompanyPicker onSelect={setCompany} /></div>
          {company && <div hidden={step !== 'product'}><OrderProductBrowser key={company.id} company={company} onSelect={setProduct} /></div>}
          <div key={step} className="order-stage-content">
            {step === 'model' && <OrderModels company={company} product={product} modelId={modelId} onSelectModel={setModelId} draft={draft} addDisabled={!cart.ready || cart.checkingOut} onAdd={addPart} onReview={item => setReview([{ item, quantity: 1 }])} />}
            {step === 'review' && <>
              <OrderReviewTable lines={review === 'draft' ? draft : review} onContinue={() => navigate('model')} onRemove={review === 'draft' ? cart.remove : undefined} disabled={cart.checkingOut} />
              <CheckoutButton key={review === 'draft' ? 'cart' : review[0].item.id} cart={cart} lines={review === 'draft' ? draft : review} itemId={review === 'draft' ? undefined : review[0].item.id} />
            </>}
          </div>
        </section>
        {!!draft.length && <OrderSummary draft={draft} onAdjust={cart.adjust} disabled={cart.checkingOut} onReview={() => { setNotice(null); setReview('draft') }} />}
      </div>
      <Toast>{notice && <><CheckCircle2 size={17} aria-hidden="true" />{notice.message}</>}</Toast>
    </div>
  )
}

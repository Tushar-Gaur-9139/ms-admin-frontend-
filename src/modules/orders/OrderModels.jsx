import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import PageDataLoading from '../../components/feedback/PageDataLoading'
import { brandManagementApi } from '../../lib/api'
import CatalogThumbnail from '../../components/CatalogThumbnail'

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })

function ModelIdentifiers({ model }) {
  const range = [model.serial_range_start, model.serial_range_end].filter(Boolean).join('–')
  const serial = [model.serial_prefix, range].filter(Boolean).join(' ')
  return (
    <dl className="order-model-identifiers">
      <div><dt>Model number</dt><dd>{model.model_number}</dd></div>
      <div><dt>{model.serial_number ? 'Serial number' : 'Serial prefix / range'}</dt><dd>{model.serial_number || serial || 'Unavailable'}</dd></div>
    </dl>
  )
}

function ModelCard({ model, onOpen, onAdd, onBuy }) {
  const name = model.model_name || model.model_number
  const priced = model.sale_price != null
  return (
    <article className={'brand-card' + (onOpen ? ' brand-card-clickable' : '')}>
      <CatalogThumbnail key={model.id} image={model.image_url} name={name} />
      {onOpen && <h3 className="order-model-name">{name}</h3>}
      <ModelIdentifiers model={model} />
      {!onOpen && model.series_year && <p>Series year {model.series_year}</p>}
      <strong>{priced ? currency.format(model.sale_price) : 'Selling price unavailable'}</strong>
      {onOpen && <button type="button" className="brand-model-button brand-card-open" aria-label={`View details for ${name}`} onClick={onOpen}>View details</button>}
      <div className="admin-toolbar order-model-actions">
        <button type="button" className="admin-button" disabled={!priced} onClick={() => onAdd(model)}>Add to Cart</button>
        <button type="button" className="admin-button admin-button-primary" disabled={!priced} onClick={() => onBuy(model)}>Buy Now</button>
      </div>
    </article>
  )
}

export default function OrderModels({ company, product, cart, setCart, onBack }) {
  const [models, setModels] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [detail, setDetail] = useState(null)
  const [review, setReview] = useState(null)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    brandManagementApi.getBrandModels(company.id, product.id, { forOrder: true }).then(response => {
      if (active) setModels(response.models)
    }).catch(failure => {
      if (active) setError(failure.message || 'Could not load models.')
    })
    return () => { active = false }
  }, [company.id, product.id, attempt])

  const cartCount = cart.reduce((total, line) => total + line.quantity, 0)

  function addModel(model) {
    setCart(current => current.some(line => line.model.id === model.id)
      ? current.map(line => line.model.id === model.id ? { model, quantity: line.quantity + 1 } : line)
      : [...current, { model, quantity: 1 }])
    setNotice((model.model_name || model.model_number) + ' added to the cart.')
  }

  function buyModel(model) {
    setNotice('')
    setReview([{ model, quantity: 1 }])
  }

  return (
    <section aria-label="Order models">
      <div className="admin-toolbar order-company-toolbar">
        <button type="button" className="admin-button" onClick={() => {
          setNotice('')
          if (review) setReview(null)
          else if (detail) setDetail(null)
          else onBack()
        }}><ArrowLeft size={16} aria-hidden="true" /> {review ? 'Back' : detail ? 'All models' : 'All products'}</button>
        <h2>{review ? 'Order review' : detail ? detail.model_name || detail.model_number : company.name + ' · ' + product.name + ' models'}</h2>
        {!review && <button type="button" className="admin-button" disabled={!cartCount} onClick={() => { setNotice(''); setReview(cart) }}>Cart ({cartCount})</button>}
      </div>
      {notice && <p role="status">{notice}</p>}
      {review ? (
        <div className="panel order-model-review">
          {review.map(({ model, quantity }) => <p key={model.id}>{model.model_name || model.model_number} · {quantity} × {currency.format(model.sale_price)}</p>)}
          <p><strong>Total {currency.format(review.reduce((total, line) => total + Number(line.model.sale_price) * line.quantity, 0))}</strong></p>
          <p>This order is a draft.</p>
        </div>
      ) : detail ? (
        <ModelCard model={detail} onAdd={addModel} onBuy={buyModel} />
      ) : error ? (
        <div className="admin-toolbar">
          <p role="alert">{error}</p>
          <button type="button" className="admin-button" onClick={() => { setError(''); setAttempt(value => value + 1) }}>Retry</button>
        </div>
      ) : models === null ? (
        <PageDataLoading label="Loading models..." />
      ) : models.length ? (
        <div className="brands-grid">
          {models.map(model => <ModelCard key={model.id} model={model} onOpen={() => { setNotice(''); setDetail(model) }} onAdd={addModel} onBuy={buyModel} />)}
        </div>
      ) : <div className="panel empty-state"><p>No active models are registered for this product.</p></div>}
    </section>
  )
}

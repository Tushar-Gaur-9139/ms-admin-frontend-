import { ArrowRight, Package, Plus } from 'lucide-react'
import { useCallback } from 'react'
import { Badge, Button, Card, Skeleton } from '../../components/ui/Primitives'
import EmptyState from '../../components/feedback/EmptyState'
import { brandManagementApi } from '../../lib/api'
import useCatalogData from '../inventory/useCatalogData'
import { orderCurrency, stockStatus } from './orderCatalog'
import OrderImage from './OrderImage'

export default function OrderModels({ company, product, modelId, onSelectModel, draft, onAdd, onBuyNow, addDisabled }) {
  const load = useCallback(() => brandManagementApi.getBrandModels(company.id, product.id, { forOrder: true }), [company.id, product.id])
  const { data, loading, error, reload } = useCatalogData(load)
  const models = data?.models ?? []
  const model = models.find(entry => entry.id === modelId)

  if (loading) return <div className="order-company-skeleton premium-card" role="status" aria-label="Loading models">
    {[0, 1, 2].map(index => <Skeleton key={index} />)}
  </div>
  if (error) return <EmptyState icon={Package} title="Could not load models" description={error}><Button onClick={reload}>Retry</Button></EmptyState>
  if (!models.length) return <EmptyState icon={Package} title="No models registered for this product" />

  if (model) return (
    <section aria-label={'Spare parts for model ' + model.model_number}>
      <h3 className="order-model-heading">{model.model_number}</h3>
      {model.items.length ? <div className="order-product-grid">
        {model.items.map(item => {
          const inDraft = draft.find(line => line.item.id === item.id)?.quantity ?? 0
          const status = stockStatus(item.quantity)
          return <Card className="order-product-card order-item-card" key={item.id}>
            <OrderImage item={item} />
            <div className="order-product-card-body">
              <div className="order-product-card-heading"><h3>{item.name}</h3><Badge tone={status.tone}>{status.label}</Badge></div>
              {item.sku && <p>SKU {item.sku}</p>}
              <div className="order-product-meta"><strong>{orderCurrency.format(item.sell_price)}</strong><span>{item.quantity} available</span></div>
              <div className="order-item-actions">
                <Button variant="primary" disabled={addDisabled || inDraft >= item.quantity} onClick={() => onAdd(item)}><Plus size={16} aria-hidden="true" /> Add to cart</Button>
                <Button disabled={addDisabled || !item.quantity} onClick={() => onBuyNow(item)}>Buy now</Button>
              </div>
            </div>
          </Card>
        })}
      </div> : <EmptyState icon={Package} title="No active spare parts for this model" />}
    </section>
  )

  return (
    <div className="premium-card admin-table-viewport premium-table-viewport">
      <table className="admin-data-table" aria-label="Product models">
        <thead><tr><th scope="col">Model number</th><th scope="col">Spare parts</th><th scope="col">Actions</th></tr></thead>
        <tbody>{models.map(entry => <tr key={entry.id}>
          <th scope="row">{entry.model_number}</th><td>{entry.items.length}</td>
          <td><Button onClick={() => onSelectModel(entry.id)} aria-label={'View spare parts for ' + entry.model_number}>View spare parts <ArrowRight size={15} aria-hidden="true" /></Button></td>
        </tr>)}</tbody>
      </table>
    </div>
  )
}

import { ReceiptText, Trash2 } from 'lucide-react'
import EmptyState from '../../components/feedback/EmptyState'
import { Badge, Button } from '../../components/ui/Primitives'
import OrderQuantity from './OrderQuantity'
import { orderCurrency } from './orderCatalog'

export default function OrderReviewTable({ lines, onContinue, onRemove, onAdjust, disabled = false }) {
  const total = lines.reduce((sum, { item, quantity }) => sum + Number(item.sell_price) * quantity, 0)

  if (!lines.length) return (
    <EmptyState icon={ReceiptText} title="Your cart is empty" description="Add spare parts from New Order to place an order.">
      <Button variant="primary" onClick={onContinue}>Browse spare parts</Button>
    </EmptyState>
  )

  return (
    <section className="premium-card order-review" aria-label="Draft items">
      <div className="admin-table-viewport premium-table-viewport">
        <table className="admin-data-table" aria-label="Draft order lines">
          <thead><tr><th scope="col">Item</th><th scope="col">SKU</th><th scope="col">Qty</th><th scope="col">Unit price</th><th scope="col">Subtotal</th>{onRemove && <th scope="col">Actions</th>}</tr></thead>
          <tbody>{lines.map(({ item, quantity }) => <tr key={item.id}>
            <th scope="row">{item.name}</th><td>{item.sku || '—'}</td>
            <td>
              {onAdjust ? <OrderQuantity item={item} quantity={quantity} onAdjust={onAdjust} disabled={disabled} /> : quantity}
              {quantity > item.quantity && <div><Badge tone="danger">{item.quantity} available</Badge></div>}
            </td>
            <td>{orderCurrency.format(item.sell_price)}</td><td>{orderCurrency.format(Number(item.sell_price) * quantity)}</td>
            {onRemove && <td><Button aria-label={'Remove ' + item.name + ' from cart'} disabled={disabled} onClick={() => onRemove(item.id)}><Trash2 size={15} aria-hidden="true" /></Button></td>}
          </tr>)}</tbody>
        </table>
      </div>
      <footer className="order-summary-total"><span>Order total</span><strong>{orderCurrency.format(total)}</strong></footer>
    </section>
  )
}

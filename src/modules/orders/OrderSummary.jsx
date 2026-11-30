import { ArrowRight, ShoppingCart } from 'lucide-react'
import { Button, Card } from '../../components/ui/Primitives'
import OrderQuantity from './OrderQuantity'
import { orderCurrency } from './orderCatalog'

export default function OrderSummary({ draft, onAdjust, onViewCart, disabled }) {
  const count = draft.reduce((total, line) => total + line.quantity, 0)
  const total = draft.reduce((sum, { item, quantity }) => sum + Number(item.sell_price) * quantity, 0)

  return (
    <Card className="order-summary">
      <header><ShoppingCart size={18} aria-hidden="true" /><h2>Order summary</h2><span aria-live="polite">{count}</span></header>
      <ul>{draft.map(({ item, quantity }) => <li key={item.id}>
        <div><strong>{item.name}</strong><span>{orderCurrency.format(item.sell_price)} each</span></div>
        <OrderQuantity item={item} quantity={quantity} onAdjust={onAdjust} disabled={disabled} />
      </li>)}</ul>
      <div className="order-summary-total"><span>Total</span><strong>{orderCurrency.format(total)}</strong></div>
      <Button variant="primary" disabled={disabled} onClick={onViewCart}>View cart <ArrowRight size={16} aria-hidden="true" /></Button>
    </Card>
  )
}

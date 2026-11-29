import { ArrowRight, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { Button, Card } from '../../components/ui/Primitives'
import { orderCurrency } from './orderCatalog'

export default function OrderSummary({ draft, onAdjust, onReview, disabled }) {
  const count = draft.reduce((total, line) => total + line.quantity, 0)
  const total = draft.reduce((sum, { item, quantity }) => sum + Number(item.sell_price) * quantity, 0)

  return (
    <Card className="order-summary">
      <header><ShoppingCart size={18} aria-hidden="true" /><h2>Order summary</h2><span aria-live="polite">{count}</span></header>
      <ul>{draft.map(({ item, quantity }) => <li key={item.id}>
        <div><strong>{item.name}</strong><span>{orderCurrency.format(item.sell_price)} each</span></div>
        <div className="order-quantity">
          <Button aria-label={quantity === 1 ? 'Remove ' + item.name : 'Decrease quantity of ' + item.name} disabled={disabled} onClick={() => onAdjust(item, -1)}>
            {quantity === 1 ? <Trash2 size={14} aria-hidden="true" /> : <Minus size={14} aria-hidden="true" />}
          </Button>
          <span>{quantity}</span>
          <Button aria-label={'Increase quantity of ' + item.name} disabled={disabled || quantity >= item.quantity} onClick={() => onAdjust(item, 1)}><Plus size={14} aria-hidden="true" /></Button>
        </div>
      </li>)}</ul>
      <div className="order-summary-total"><span>Total</span><strong>{orderCurrency.format(total)}</strong></div>
      {onReview && <Button variant="primary" disabled={disabled} onClick={onReview}>Review order <ArrowRight size={16} aria-hidden="true" /></Button>}
    </Card>
  )
}

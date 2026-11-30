import { Minus, Plus, Trash2 } from 'lucide-react'
import { Button } from '../../components/ui/Primitives'

export default function OrderQuantity({ item, quantity, onAdjust, disabled }) {
  return (
    <div className="order-quantity">
      <Button aria-label={quantity === 1 ? 'Remove ' + item.name : 'Decrease quantity of ' + item.name} disabled={disabled} onClick={() => onAdjust(item, -1)}>
        {quantity === 1 ? <Trash2 size={14} aria-hidden="true" /> : <Minus size={14} aria-hidden="true" />}
      </Button>
      <span>{quantity}</span>
      <Button aria-label={'Increase quantity of ' + item.name} disabled={disabled || quantity >= item.quantity} onClick={() => onAdjust(item, 1)}><Plus size={14} aria-hidden="true" /></Button>
    </div>
  )
}

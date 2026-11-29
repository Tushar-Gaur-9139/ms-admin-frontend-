import { ShoppingBag } from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Primitives'

export default function CheckoutButton({ cart, lines, itemId }) {
  const key = useRef(null)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function placeOrder() {
    setError('')
    key.current ??= crypto.randomUUID()
    try {
      const order = await cart.checkout({
        request_id: key.current,
        ...(itemId ? { item_id: itemId } : {}),
        lines: lines.map(({ item, quantity }) => ({ item_id: item.id, quantity, unit_price: item.sell_price })),
      })
      navigate('/orders/details', { state: { placedOrderId: order.id } })
    } catch (failure) {
      setError(Object.values(failure.errors ?? {}).flat()[0] || failure.message)
      if (failure.status === 422) cart.retry()
    }
  }

  return (
    <div className="order-checkout">
      {error && <p role="alert" className="role-feedback role-feedback-error">{error}</p>}
      <Button variant="primary" disabled={!cart.ready || cart.busy || !lines.length || lines.some(line => line.quantity > line.item.quantity)} onClick={placeOrder}>
        <ShoppingBag size={16} aria-hidden="true" />{cart.checkingOut ? 'Placing order…' : 'Place order'}
      </Button>
    </div>
  )
}

import { ShoppingCart } from 'lucide-react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import EmptyState from '../../components/feedback/EmptyState'
import PageDataLoading from '../../components/feedback/PageDataLoading'
import { Button } from '../../components/ui/Primitives'
import CheckoutButton from './CheckoutButton'
import OrderReviewTable from './OrderReviewTable'
import OrderSummary from './OrderSummary'

export default function OrderCart() {
  const { orderCustomer, cart } = useOutletContext()
  const navigate = useNavigate()
  const browse = () => navigate('/orders/new')

  if (!orderCustomer) return <EmptyState icon={ShoppingCart} title="Select a customer to open their cart"><Button onClick={browse}>Choose a customer</Button></EmptyState>
  if (cart.error) return <EmptyState icon={ShoppingCart} title="Could not load the cart" description={cart.error}><Button onClick={cart.retry}>Retry</Button></EmptyState>
  if (!cart.ready) return <PageDataLoading label="Loading cart…" />

  return (
    <div className={`order-workspace-layout${cart.lines.length ? ' has-order-summary' : ''}`}>
      <div>
        <OrderReviewTable lines={cart.lines} onContinue={browse} onRemove={cart.remove} disabled={cart.checkingOut} />
        {!!cart.lines.length && <CheckoutButton cart={cart} lines={cart.lines} />}
      </div>
      {!!cart.lines.length && <OrderSummary draft={cart.lines} onAdjust={cart.adjust} disabled={cart.checkingOut} />}
    </div>
  )
}

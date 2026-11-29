import { ChevronLeft, ChevronRight, ReceiptText } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import EmptyState from '../../components/feedback/EmptyState'
import { Badge, Button } from '../../components/ui/Primitives'
import { orderApi } from '../../lib/api'
import useCatalogData from '../inventory/useCatalogData'
import CatalogLoadState from '../inventory/CatalogLoadState'
import { orderCurrency } from './orderCatalog'
import './order-product-cards.css'

export default function OrderDetails() {
  const { orderCustomer } = useOutletContext()
  const navigate = useNavigate()
  const { state } = useLocation()

  if (!orderCustomer) return (
    <EmptyState icon={ReceiptText} title="Select a customer to view their orders">
      <Button onClick={() => navigate('/orders/new')}>Choose a customer</Button>
    </EmptyState>
  )

  return <CustomerOrders key={orderCustomer.id} customerId={orderCustomer.id} placedOrderId={state?.placedOrderId} />
}

function CustomerOrders({ customerId, placedOrderId }) {
  const [page, setPage] = useState(1)
  const load = useCallback(() => orderApi.list(customerId, page), [customerId, page])
  const { data, loading, error, reload } = useCatalogData(load)
  const orders = data?.orders

  return (
    <CatalogLoadState loading={loading} error={error} retry={reload} label="Loading orders…">
      {!orders?.data.length ? <EmptyState icon={ReceiptText} title="No orders placed for this customer" /> : (
        <section className="premium-card order-review" aria-label="Placed orders">
          <div className="admin-table-viewport premium-table-viewport">
            <table className="admin-data-table">
              <thead><tr><th scope="col">Order</th><th scope="col">Customer</th><th scope="col">Items</th><th scope="col">Total</th><th scope="col">Status</th></tr></thead>
              <tbody>{orders.data.map(order => {
                const count = order.items.reduce((sum, line) => sum + Number(line.quantity), 0)
                const total = order.items.reduce((sum, line) => sum + Number(line.quantity) * Number(line.unit_price), 0)
                return <tr key={order.id} className={order.id === placedOrderId ? 'selected-row' : ''}>
                  <th scope="row">#{order.id}</th><td>{order.customer_name}</td>
                  <td><details><summary>{count} {count === 1 ? 'item' : 'items'}</summary><ul>
                    {order.items.map(item => <li key={item.id}>{item.name} · {item.quantity} × {orderCurrency.format(item.unit_price)}</li>)}
                  </ul></details></td>
                  <td>{orderCurrency.format(total)}</td><td><Badge tone="success">Placed</Badge></td>
                </tr>
              })}</tbody>
            </table>
          </div>
          <div className="table-pagination">
            <span>Page {page}</span>
            <nav className="table-page-controls" aria-label="Order pagination">
              <button type="button" aria-label="Previous page" title="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft size={15} aria-hidden="true" />
              </button>
              <button type="button" aria-label="Next page" title="Next page" disabled={!orders.next_page_url} onClick={() => setPage(page + 1)}>
                <ChevronRight size={15} aria-hidden="true" />
              </button>
            </nav>
          </div>
        </section>
      )}
    </CatalogLoadState>
  )
}

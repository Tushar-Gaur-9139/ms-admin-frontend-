import { useState } from 'react'
import { ReceiptText, Trash2 } from 'lucide-react'
import EmptyState from '../../components/feedback/EmptyState'
import TablePagination from '../../components/tables/TablePagination'
import TablePageSizeSelect from '../../components/tables/TablePageSizeSelect'
import TableColumns from '../../components/tables/TableColumns'
import useTablePagination from '../../components/tables/useTablePagination'
import { Badge, Button } from '../../components/ui/Primitives'
import { orderCurrency } from './orderCatalog'

export default function OrderReviewTable({ lines, onContinue, onRemove, disabled = false }) {
  const pagination = useTablePagination(lines)
  const [visible, setVisible] = useState({ sku: true, price: true })
  const { sku: showSku, price: showPrice } = visible
  const total = lines.reduce((sum, { item, quantity }) => sum + Number(item.sell_price) * quantity, 0)

  if (!lines.length) return (
    <EmptyState icon={ReceiptText} title="Your cart is empty" description="Add spare parts from New Order to place an order.">
      <Button variant="primary" onClick={onContinue}>Browse spare parts</Button>
    </EmptyState>
  )

  return (
    <section className="premium-card order-review" aria-label="Draft items">
      <header className="order-review-header">
        <Badge tone="warning">Draft</Badge>
        <div className="admin-toolbar">
          <TableColumns columns={{ sku: 'SKU', price: 'Unit price' }} visible={visible} onChange={(key, checked) => setVisible(current => ({ ...current, [key]: checked }))} />
          <TablePageSizeSelect value={pagination.pageSize} onChange={pagination.changePageSize} />
        </div>
      </header>
      <div className="admin-table-viewport premium-table-viewport">
        <table className="admin-data-table" aria-label="Draft order lines">
          <thead><tr><th scope="col">Item</th>{showSku && <th scope="col">SKU</th>}<th scope="col">Qty</th>{showPrice && <th scope="col">Unit price</th>}<th scope="col">Subtotal</th>{onRemove && <th scope="col">Actions</th>}</tr></thead>
          <tbody>{pagination.pageItems.map(({ item, quantity }) => <tr key={item.id}>
            <th scope="row">{item.name}</th>{showSku && <td>{item.sku || '—'}</td>}
            <td>{quantity}{quantity > item.quantity && <div><Badge tone="danger">{item.quantity} available</Badge></div>}</td>{showPrice && <td>{orderCurrency.format(item.sell_price)}</td>}<td>{orderCurrency.format(Number(item.sell_price) * quantity)}</td>
            {onRemove && <td><Button aria-label={'Remove ' + item.name + ' from cart'} disabled={disabled} onClick={() => onRemove(item.id)}><Trash2 size={15} aria-hidden="true" /></Button></td>}
          </tr>)}</tbody>
        </table>
      </div>
      <TablePagination page={pagination.page} pageSize={pagination.pageSize} total={pagination.total} onPageChange={pagination.setPage} />
      <footer className="order-summary-total"><span>Order total</span><strong>{orderCurrency.format(total)}</strong></footer>
    </section>
  )
}

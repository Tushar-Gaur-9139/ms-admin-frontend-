import { ArrowUpRight, ChevronLeft, ChevronRight, CreditCard, ReceiptText, RefreshCw, Truck, Wallet } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import EmptyState from '../../components/feedback/EmptyState'
import FormDialog from '../../components/dialogs/FormDialog'
import { Badge, Button } from '../../components/ui/Primitives'
import { orderApi } from '../../lib/api'
import useCatalogData from '../inventory/useCatalogData'
import CatalogLoadState from '../inventory/CatalogLoadState'
import { orderCurrency } from './orderCatalog'
import SharePayment from './SharePayment'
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

  return <CustomerOrders key={orderCustomer.id} customerId={orderCustomer.id} placedOrderId={state?.placedOrderId} canProcess />
}

const statusLabels = { checkout_expired: 'Checkout expired', payment_review: 'Payment needs review', pending_payment: 'Awaiting payment ? not confirmed', placed: 'Placed', processing: 'Processing', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered' }
const orderModes = { buy_now: 'Buy now', cart: 'Cart checkout' }
const advancePercentages = [20, 50, 75, 100]
const orderTotal = items => items.reduce((sum, line) => sum + Math.round(Number(line.unit_price) * 100) * Number(line.quantity), 0)
const paymentLabels = {
  creating: 'Link setup incomplete',
  pending: 'Awaiting payment',
  processing: 'Processing payment',
  failed: 'Payment failed',
  paid: 'Paid',
  partially_paid: 'Partially paid',
  expired: 'Link expired',
  cancelled: 'Link cancelled',
  review: 'Needs review',
  partially_refunded: 'Partially refunded',
  refunded: 'Refunded',
  refund_pending: 'Refund pending',
  refund_processed: 'Refund processed',
  refund_failed: 'Refund failed',
}
const offlinePaymentMethods = { cash: 'Cash', bank_transfer: 'Bank transfer', upi: 'UPI', card: 'Card' }
const paymentMethodLabel = method => offlinePaymentMethods[method] ?? method?.replaceAll('_', ' ')
const trackingDate = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'medium',
  timeZone: 'Asia/Kolkata',
})

function OrderTime({ value }) {
  return <time dateTime={value}>{trackingDate.format(new Date(value))} IST</time>
}

function OrderProgress({ order, customerId, reload, readOnly = false }) {
  const [trackingNumber, setTrackingNumber] = useState('')
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState('')

  async function update(event) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setFailure('')
    try {
      await orderApi.updateStatus(customerId, order.id, {
        status: order.next_status,
        ...(order.next_status === 'shipped' && { tracking_number: trackingNumber.trim() || null }),
      })
      reload()
    } catch (error) {
      setFailure(Object.values(error.errors ?? {}).flat()[0] || error.message)
      if (error.status === 409) reload()
    } finally {
      setSaving(false)
    }
  }

  return (
    <details className={readOnly ? undefined : 'order-progress-details'} open={readOnly ? undefined : true}>
      <summary>{readOnly ? `Track order #${order.id}` : 'Status timeline'}</summary>
      <ol className="order-tracking-timeline">
        {order.timeline.map(event => (
          <li key={event.status}>
            <strong>{statusLabels[event.status]}</strong>
            <small><OrderTime value={event.created_at} />{event.changed_by && ` · ${event.changed_by}`}</small>
          </li>
        ))}
      </ol>
      {order.tracking_number && <p>Courier tracking number <strong>{order.tracking_number}</strong></p>}
      {failure && <p className="field-error" role="alert">{failure}</p>}
      {!readOnly && order.next_status && (
        <form className="order-tracking-form" onSubmit={update}>
          {order.next_status === 'shipped' && <label className="form-group">Courier tracking number (optional)
            <input className="form-control" maxLength={100} value={trackingNumber} disabled={saving} onChange={event => setTrackingNumber(event.target.value)} />
          </label>}
          <Button type="submit" disabled={saving}>{saving ? 'Updating…' : `Mark as ${statusLabels[order.next_status].toLowerCase()}`}</Button>
        </form>
      )}
    </details>
  )
}

function OrderPayment({ order, customerId, enabled, total, loading, reload, readOnly = false, compact = false }) {
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState('')
  const [method, setMethod] = useState('cash')
  const [preferredMode, setPreferredMode] = useState('online')
  const [reference, setReference] = useState('')
  const [amount, setAmount] = useState('')
  const [advance, setAdvance] = useState(100)
  const [proofTrackingId, setProofTrackingId] = useState('')
  const [proofPaymentId, setProofPaymentId] = useState('')
  const fileInput = useRef(null)
  const request = useRef(null)
  const payment = order.payment
  const status = payment?.status
  const balance = payment?.balance_due ?? total
  const paid = payment?.paid_amount ?? 0
  const presetAmount = percent => Math.max(0, Math.ceil(total * percent / 100) - paid)
  const enteredAmount = advance === null ? Math.round(Number(amount) * 100) : presetAmount(advance)
  const canCollect = balance > 0 && !payment?.attempt_status && status !== 'review'
  const canRefresh = payment?.mode === 'online' && !!(payment.attempt_status || (!canCollect && status !== 'refunded'))
  const busy = saving || loading
  const proofOptions = payment?.proof_options ?? []
  const collectionMode = enabled ? preferredMode : 'offline'
  const selectedProof = proofOptions.find(option => option.tracking_id === proofTrackingId) ?? proofOptions[0]

  async function save(action) {
    if (busy) return
    setSaving(true)
    setFailure('')
    try {
      await action()
      request.current = null
      setAmount('')
      setAdvance(100)
      setReference('')
      reload()
    } catch (error) {
      setFailure(error.message)
      reload()
    } finally {
      setSaving(false)
    }
  }

  function recordInstallment(event, mode) {
    event.preventDefault()
    const details = { amount_paise: enteredAmount, ...(advance !== null && { advance_percent: advance }) }
    if (mode === 'offline') Object.assign(details, { method, reference: reference.trim() || null })
    const signature = JSON.stringify({ mode, ...details })
    if (request.current?.signature !== signature) request.current = { signature, id: crypto.randomUUID() }
    const data = { ...details, request_id: request.current.id }
    save(() => mode === 'online'
      ? orderApi.preparePayment(customerId, order.id, data)
      : orderApi.recordOfflinePayment(customerId, order.id, data))
  }

  function verifyProof(event) {
    event.preventDefault()
    save(async () => {
      await orderApi.verifyPaymentProof(customerId, order.id, { tracking_id: selectedProof.tracking_id, payment_id: proofPaymentId.trim() })
      setProofPaymentId('')
    })
  }

  function uploadProof(event) {
    event.preventDefault()
    const file = fileInput.current?.files[0]
    if (!file) return
    const data = new FormData()
    data.set('tracking_id', selectedProof.tracking_id)
    data.set('proof', file)
    save(async () => {
      await orderApi.uploadPaymentProof(customerId, order.id, data)
      if (fileInput.current) fileInput.current.value = ''
    })
  }

  return (
    <div className={readOnly ? 'order-tracking-form' : 'order-process-payment'}>
      <div className={readOnly ? undefined : 'order-payment-heading'}>
        {!readOnly && <h3><Wallet size={18} aria-hidden="true" /> Payment</h3>}
        <Badge tone={status === 'paid' ? 'success' : ['failed', 'review'].includes(status) ? 'danger' : status ? 'warning' : undefined}>{payment?.status_details?.label ?? paymentLabels[status] ?? 'Unpaid'}</Badge>
        {!readOnly && canRefresh && <Button disabled={busy} onClick={() => save(() => payment.attempt_status === 'creating' ? orderApi.preparePayment(customerId, order.id) : orderApi.refreshPayment(customerId, order.id))}>
          <RefreshCw size={15} aria-hidden="true" />{payment.attempt_status === 'creating' ? 'Retry link setup' : 'Refresh'}
        </Button>}
      </div>
      {payment?.status_details && <div role="status"><p>{payment.status_details.message}</p><small>{payment.status_details.next_action}</small></div>}
      {payment?.tracking_id && <small>Tracking reference: {payment.tracking_id}</small>}
      {payment?.attempt_status && payment.attempt_status !== status && <small>{paymentLabels[payment.attempt_status]}</small>}
      {readOnly && <small>Paid {orderCurrency.format(paid / 100)} · Due {orderCurrency.format(balance / 100)}</small>}
      {payment && <small>{payment.mode === 'offline' ? 'Offline' : 'Online'}{payment.method && ` · ${paymentMethodLabel(payment.method)}`}</small>}
      {!compact && payment?.payment_reference && <small>{payment.payment_reference}</small>}
      {!compact && payment?.offline_reference && <small>Receipt reference {payment.offline_reference}</small>}
      {!compact && payment?.recorded_by && <small>Recorded by {payment.recorded_by}</small>}
      {!compact && payment?.refunded_amount > 0 && <small>Refunded {orderCurrency.format(payment.refunded_amount / 100)}</small>}
      {!compact && payment?.opened_at && <small>Link opened <OrderTime value={payment.opened_at} /></small>}
      {!readOnly && payment?.share_url && <SharePayment url={payment.share_url} amount={payment.amount} orderId={order.id} retry={payment.attempt_status === 'failed'} />}
      {!compact && !!payment?.receipts?.length && <section className="order-receipts" aria-label="Payment receipts">
        <h3>Receipts</h3>
        {payment.receipts.map(receipt => <details key={receipt.tracking_id}>
          <summary><span>{receipt.method ? paymentMethodLabel(receipt.method) : receipt.mode === 'online' ? 'Online payment' : 'Offline payment'}</span><strong>{orderCurrency.format(receipt.amount / 100)}</strong></summary>
          <div className="order-receipt-meta">
            <small>Tracking ID {receipt.tracking_id}</small>
            {receipt.confirmed_at && <small>{receipt.confirmation_time_source === 'gateway' ? 'Gateway confirmed' : 'Payment recorded'} <OrderTime value={receipt.confirmed_at} /></small>}
            {(receipt.gateway_reference || receipt.offline_reference) && <small>Reference {receipt.gateway_reference ?? receipt.offline_reference}</small>}
            {receipt.recorded_by && <small>Recorded by {receipt.recorded_by}</small>}
            {receipt.proof_verified_at && <small>Proof verified <OrderTime value={receipt.proof_verified_at} />{receipt.proof_verified_by && ` by ${receipt.proof_verified_by}`}</small>}
          </div>
        </details>)}
      </section>}
      {readOnly && !compact && <PaymentActivity payment={payment} />}
      {failure && <p className="field-error" role="alert">{failure}</p>}
      {!readOnly && selectedProof && <details>
        <summary>Payment proof</summary>
        <div className="order-tracking-form">
          <label className="form-group">Installment
            <select className="form-control" value={selectedProof.tracking_id} disabled={busy} onChange={event => { setProofTrackingId(event.target.value); setProofPaymentId(''); setFailure('') }}>
              {proofOptions.map(option => <option key={option.tracking_id} value={option.tracking_id}>
                {orderCurrency.format(option.amount / 100)} · {paymentLabels[option.status]} · {option.tracking_id.slice(-8)}
              </option>)}
            </select>
          </label>
          {!!selectedProof.files.length && <ul className="order-item-breakdown">
            {selectedProof.files.map(file => <li key={file.id}>
              <a href={orderApi.paymentProofUrl(customerId, order.id, file.id)} download>{file.filename}</a>
              <small>Uploaded <OrderTime value={file.uploaded_at} />{file.uploader && ` by ${file.uploader}`}</small>
            </li>)}
          </ul>}
          <form className="order-tracking-form" onSubmit={uploadProof} key={selectedProof.tracking_id}>
            <label className="form-group">Receipt or screenshot
              <input ref={fileInput} className="form-control" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required disabled={busy} />
              <small className="form-hint">JPG, PNG, WebP or PDF, up to 5 MB</small>
            </label>
            <Button type="submit" disabled={busy}>Upload payment proof</Button>
          </form>
          {selectedProof.can_verify && <form className="order-tracking-form" onSubmit={verifyProof}>
            <label className="form-group">Gateway Payment ID
              <input className="form-control" value={proofPaymentId} required maxLength={100} disabled={busy} onChange={event => setProofPaymentId(event.target.value)} />
            </label>
            <Button type="submit" disabled={busy || !proofPaymentId.trim()}>Verify with gateway</Button>
          </form>}
        </div>
      </details>}
      {!readOnly && canCollect && <section className="order-payment-collection" aria-label="Collect payment">
        <h3>Collect payment</h3>
        <form className="order-tracking-form" onSubmit={event => recordInstallment(event, collectionMode)}>
          {enabled && <div className="order-collection-modes" role="group" aria-label="Collection method">
            <Button aria-pressed={collectionMode === 'online'} disabled={busy} onClick={() => setPreferredMode('online')}><CreditCard size={16} aria-hidden="true" /> Online link / QR</Button>
            <Button aria-pressed={collectionMode === 'offline'} disabled={busy} onClick={() => setPreferredMode('offline')}><Wallet size={16} aria-hidden="true" /> Offline receipt</Button>
          </div>}
          <div className="order-advance-options" role="group" aria-label="Advance percentage">
            {advancePercentages.map(percent => (
              <Button key={percent} aria-pressed={advance === percent} variant={advance === percent ? 'primary' : 'secondary'} disabled={busy || presetAmount(percent) <= 0} onClick={() => setAdvance(percent)}>{percent}%</Button>
            ))}
            <Button aria-pressed={advance === null} variant={advance === null ? 'primary' : 'secondary'} disabled={busy} onClick={() => setAdvance(null)}>Custom</Button>
          </div>
          {advance === null ? <label className="form-group">Amount (₹)
            <input className="form-control" type="number" step="0.01" min="0.01" max={balance / 100} required value={amount} disabled={busy} onChange={event => setAmount(event.target.value)} />
          </label> : <div className="order-collection-amount"><span>Collect now</span><strong>{orderCurrency.format(enteredAmount / 100)}</strong></div>}
          {collectionMode === 'online' ? (
            <Button type="submit" variant="primary" disabled={busy || enteredAmount < 100}>Generate link and QR <ArrowUpRight size={16} aria-hidden="true" /></Button>
          ) : <>
          <label className="form-group">Payment method
            <select className="form-control" value={method} disabled={busy} onChange={event => setMethod(event.target.value)}>
              {Object.entries(offlinePaymentMethods).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="form-group">Receipt or transaction reference{method === 'cash' && ' (optional)'}
            <input className="form-control" value={reference} maxLength={100} required={method !== 'cash'} disabled={busy} onChange={event => setReference(event.target.value)} />
          </label>
          <Button type="submit" variant="primary" disabled={busy || enteredAmount < 1 || (method !== 'cash' && !reference.trim())}>Record offline payment</Button>
          </>}
        </form>
      </section>}
    </div>
  )
}

function PaymentActivity({ payment }) {
  if (!payment?.history?.length) return null

  return <section className="order-process-fulfillment" aria-label="Payment activity">
    <h3>Payment activity</h3>
    {payment.history.map(attempt => (
      <details key={attempt.id}>
        <summary>{paymentLabels[attempt.status]} · {attempt.mode === 'offline' ? 'Offline' : attempt.provider}{attempt.advance_percent && ` · ${attempt.advance_percent}% advance`}</summary>
        <ul className="order-activity-events">
          {attempt.opened_at && <li><span>Link opened</span><small><OrderTime value={attempt.opened_at} /></small></li>}
          {attempt.events.map((event, index) => <li key={`${event.at}-${index}`}>
            <span>{paymentLabels[event.status]}{!event.applied && ' (no change)'}</span>
            <small><OrderTime value={event.at} /></small>
            {event.received_at !== event.at && <small>Received <OrderTime value={event.received_at} /></small>}
          </li>)}
          {attempt.refunds.map(refund => <li key={refund.gateway_refund_id}>
            <span>{paymentLabels[`refund_${refund.status}`]}</span><small>{orderCurrency.format(refund.amount / 100)}</small>
          </li>)}
        </ul>
      </details>
    ))}
  </section>
}

function OrderProcessDialog({ order, customerId, enabled, loading, reload, onClose }) {
  const [section, setSection] = useState('Overview')
  const total = orderTotal(order.items)
  const paid = order.payment?.paid_amount ?? 0
  const balance = order.payment?.balance_due ?? total
  return <FormDialog className="order-process-dialog" title={`Order #${order.id}`} subtitle={order.customer_name} onClose={onClose}>
    <div className="order-process-navigation" role="group" aria-label="Order sections">
      {['Overview', 'Payments', 'Activity'].map(label => (
        <button key={label} type="button" data-dialog-initial-focus={label === 'Overview' ? '' : undefined} aria-pressed={section === label} onClick={() => setSection(label)}>{label}</button>
      ))}
    </div>
    <div className="admin-dialog-body order-processing">
      <dl className="order-process-totals">
        <div><dt>Order total</dt><dd>{orderCurrency.format(total / 100)}</dd></div>
        <div><dt>Paid</dt><dd>{orderCurrency.format(paid / 100)}</dd></div>
        <div><dt>Balance due</dt><dd>{orderCurrency.format(balance / 100)}</dd></div>
      </dl>
      {section === 'Overview' && <>
        {order.delivery_address && <section className="order-process-fulfillment">
          <h3>Website order · Delivery details</h3>
          <p>{order.delivery_address.name} · {order.delivery_address.phone}</p>
          <p>{order.delivery_address.email}</p>
          <p>{order.delivery_address.address_line1}, {order.delivery_address.city}, {order.delivery_address.state} {order.delivery_address.pincode}</p>
          <p>Payment preference: {order.payment_preference === 'cod' ? 'Cash on delivery' : 'Online'}</p>
        </section>}
        <div className="order-overview-status">
          <section><Wallet size={18} aria-hidden="true" /><div><h3>Payment</h3><Badge tone={order.payment?.status === 'paid' ? 'success' : undefined}>{paymentLabels[order.payment?.status] ?? 'Unpaid'}</Badge></div>
            <Button onClick={() => setSection('Payments')}>{balance > 0 ? 'Manage payment' : 'View receipts'} <ArrowUpRight size={15} aria-hidden="true" /></Button>
          </section>
          <section><Truck size={18} aria-hidden="true" /><div><h3>Fulfillment</h3><Badge tone={order.status === 'delivered' ? 'success' : undefined}>{statusLabels[order.status]}</Badge></div>
            <Button onClick={() => setSection('Activity')}>{order.next_status ? 'Update status' : 'View timeline'} <ArrowUpRight size={15} aria-hidden="true" /></Button>
          </section>
        </div>
        <section className="order-overview-items">
          <h3>Order items</h3>
          <ul>{order.items.map(item => <li key={item.id}>
            <div><strong>{item.name}</strong><small>{item.quantity} × {orderCurrency.format(item.unit_price)}</small></div>
            <strong>{orderCurrency.format(item.quantity * item.unit_price)}</strong>
          </li>)}</ul>
        </section>
      </>}
      <div hidden={section !== 'Payments'}><OrderPayment order={order} customerId={customerId} enabled={enabled} total={total} loading={loading} reload={reload} /></div>
      {section === 'Activity' && <>
        <section className="order-process-fulfillment" aria-label="Fulfillment">
          <div className="order-payment-heading"><h3><Truck size={18} aria-hidden="true" /> Fulfillment</h3><Badge tone={order.status === 'delivered' ? 'success' : undefined}>{statusLabels[order.status]}</Badge></div>
          <OrderProgress order={order} customerId={customerId} reload={reload} />
        </section>
        <PaymentActivity payment={order.payment} />
      </>}
    </div>
  </FormDialog>
}

export function CustomerOrders({ customerId, placedOrderId, canProcess = false }) {
  const [page, setPage] = useState(1)
  const [processingId, setProcessingId] = useState(null)
  const load = useCallback(options => orderApi.list(customerId, page, options), [customerId, page])
  const { data, loading, error, reload } = useCatalogData(load, { refreshInterval: 5000 })
  const orders = data?.orders
  const processingOrder = orders?.data.find(order => order.id === processingId)

  return (
    <CatalogLoadState loading={loading && orders?.current_page !== page} error={error} retry={reload} label="Loading orders…">
      {!orders?.data.length ? <EmptyState icon={ReceiptText} title="No orders placed for this customer" /> : (
        <section className="premium-card order-review order-list" aria-label="Placed orders">
          <div className="admin-table-viewport premium-table-viewport">
            <table className="admin-data-table">
              <thead><tr><th scope="col">Order</th><th scope="col">Customer</th><th scope="col">Items</th><th scope="col">Total</th><th scope="col">Fulfillment</th><th scope="col">Payment</th>{canProcess && <th scope="col">Actions</th>}</tr></thead>
              <tbody>{orders.data.map(order => {
                const partCount = order.items.length
                const pieceCount = order.items.reduce((sum, line) => sum + Number(line.quantity), 0)
                const total = orderTotal(order.items)
                return <tr key={order.id} className={order.id === placedOrderId ? 'selected-row' : ''}>
                  <th scope="row">#{order.id}<small>{order.source === 'website' ? 'Website' : 'Admin panel'}</small>{orderModes[order.order_mode] && <small>{orderModes[order.order_mode]}</small>}</th><td>{order.customer_name}</td>
                  <td>
                    <details>
                      <summary>{partCount} {partCount === 1 ? 'part' : 'parts'} · {pieceCount} {pieceCount === 1 ? 'piece' : 'pieces'}</summary>
                      <ul className="order-item-breakdown">
                        {order.items.map(item => (
                          <li key={item.id}>
                            <strong>{item.name}</strong>{item.sku && <small>SKU {item.sku}</small>}
                            <span>{item.quantity} × {orderCurrency.format(item.unit_price)} = {orderCurrency.format(item.quantity * item.unit_price)}</span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  </td>
                  <td className="order-list-amount">{orderCurrency.format(total / 100)}</td>
                  <td>
                    <Badge tone={order.status === 'delivered' ? 'success' : undefined}>{statusLabels[order.status]}</Badge>
                    {!canProcess && <OrderProgress order={order} readOnly />}
                  </td>
                  <td><OrderPayment order={order} total={total} readOnly compact={canProcess} /></td>
                  {canProcess && <td><Button onClick={() => setProcessingId(order.id)}>Process order <ArrowUpRight size={15} aria-hidden="true" /></Button></td>}
                </tr>
              })}</tbody>
            </table>
          </div>
          {(page > 1 || orders.next_page_url) && <div className="table-pagination">
            <span>Page {page}</span>
            <nav className="table-page-controls" aria-label="Order pagination">
              <button type="button" aria-label="Previous page" title="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft size={15} aria-hidden="true" />
              </button>
              <button type="button" aria-label="Next page" title="Next page" disabled={!orders.next_page_url} onClick={() => setPage(page + 1)}>
                <ChevronRight size={15} aria-hidden="true" />
              </button>
            </nav>
          </div>}
          {processingOrder && <OrderProcessDialog key={processingOrder.id} order={processingOrder} customerId={customerId} enabled={data.payments_enabled} loading={loading} reload={reload} onClose={() => setProcessingId(null)} />}
        </section>
      )}
    </CatalogLoadState>
  )
}

import { useEffect, useState } from 'react'
import { Copy, ExternalLink, QrCode } from 'lucide-react'
import { Button } from '../../components/ui/Primitives'
import { orderCurrency } from './orderCatalog'

function PaymentQr({ url, orderId }) {
  const [image, setImage] = useState('')
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    import('qrcode')
      .then(({ default: QRCode }) => QRCode.toDataURL(url, { width: 224, margin: 4 }))
      .then(value => { if (active) setImage(value) })
      .catch(() => { if (active) setError(true) })
    return () => { active = false }
  }, [url])

  if (error) return <small>Could not generate the QR. Share the payment link instead.</small>
  if (!image) return <small>Generating QR…</small>

  return <>
    <img className="order-payment-qr" src={image} width="224" height="224" alt={`Scan to open the payment link for order #${orderId}`} />
    <a href={image} download={`order-${orderId}-payment-qr.png`}>Download QR</a>
  </>
}

export default function SharePayment({ url, amount, orderId, retry }) {
  const [showQr, setShowQr] = useState(false)
  const [message, setMessage] = useState('')

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url)
      setMessage('Payment link copied.')
    } catch {
      setMessage('Select and copy the payment link below.')
    }
  }

  return <section className="order-payment-share" aria-label="Share payment">
    <div className="order-payment-share-label">
      <strong>Payment link</strong>
      <strong>{orderCurrency.format(amount / 100)}</strong>
    </div>
    <div className="order-payment-share-actions">
      <Button variant="primary" onClick={copyLink}><Copy size={15} aria-hidden="true" /> Copy link</Button>
      <Button aria-expanded={showQr} onClick={() => setShowQr(value => !value)}><QrCode size={16} aria-hidden="true" />{showQr ? 'Hide QR' : 'Show QR'}</Button>
      <a className="admin-button premium-button premium-button-secondary" href={url} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} aria-hidden="true" /> {retry ? 'Retry payment' : 'Open link'}</a>
    </div>
    {message && <small role="status">{message}</small>}
    {message === 'Select and copy the payment link below.' && (
      <label className="form-group">Payment link
        <input className="form-control" value={url} readOnly onFocus={event => event.currentTarget.select()} />
      </label>
    )}
    {showQr && <div className="order-payment-qr-panel"><PaymentQr key={url} url={url} orderId={orderId} /></div>}
  </section>
}

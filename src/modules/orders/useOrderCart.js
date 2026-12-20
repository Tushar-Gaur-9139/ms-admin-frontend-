import { useEffect, useRef, useState } from 'react'
import { orderApi } from '../../lib/api'

const emptyCart = { lines: [], pending: [], ready: false, error: '' }

function applyOperation(lines, operation) {
  if (operation.remove) return lines.filter(line => line.item.id !== operation.item.id)
  const existing = lines.find(line => line.item.id === operation.item.id)
  const quantity = (existing?.quantity ?? 0) + operation.change
  if (quantity <= 0) return lines.filter(line => line.item.id !== operation.item.id)
  if (!existing) return [...lines, { item: operation.item, quantity }]
  return lines.map(line => line === existing ? { ...line, quantity } : line)
}

export default function useOrderCart(customerId) {
  const [carts, setCarts] = useState({})
  const [attempt, setAttempt] = useState(0)
  const [checkingOut, setCheckingOut] = useState(false)
  const checkoutLock = useRef(false)
  const queue = useRef(Promise.resolve())
  const operationId = useRef(0)
  const cart = carts[customerId] ?? emptyCart
  const lines = cart.pending.reduce(applyOperation, cart.lines)

  useEffect(() => {
    if (!customerId) return
    let active = true
    const sync = () => {
      if (document.visibilityState === 'hidden' || checkoutLock.current) return
      const load = queue.current.then(() => {
        if (active && !checkoutLock.current) return orderApi.getCart(customerId)
      })
      queue.current = load.catch(() => {})
      load.then(result => {
        if (active && result) {
          updateCart(setCarts, customerId, current => (
            current.pending.length > 0
              ? current
              : { ...current, lines: result.lines, ready: true, error: '' }
          ))
        }
      }).catch(failure => {
        if (active) {
          updateCart(setCarts, customerId, current => (
            current.ready ? current : { ...current, error: failure.message, ready: false }
          ))
        }
      })
    }
    sync()
    const timer = window.setInterval(sync, 10000)
    window.addEventListener('focus', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      active = false
      window.clearInterval(timer)
      window.removeEventListener('focus', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [customerId, attempt])

  async function mutate(operation) {
    if (!customerId || !cart.ready || checkoutLock.current) return false
    const entry = { ...operation, id: ++operationId.current }
    updateCart(setCarts, customerId, current => ({ ...current, pending: [...current.pending, entry] }))

    const request = queue.current.then(() => entry.remove
      ? orderApi.removeCartItem(customerId, entry.item.id)
      : orderApi.adjustCart(customerId, entry.item.id, entry.change))
    queue.current = request.catch(() => {})

    function finish(result) {
      updateCart(setCarts, customerId, current => ({
        ...current,
        lines: result?.lines ?? current.lines,
        pending: current.pending.filter(pending => pending.id !== entry.id),
      }))
    }

    return request.then(result => { finish(result); return true }, () => { finish(); return false })
  }

  async function checkout(data) {
    if (checkoutLock.current) throw new Error('An order is already being placed.')
    if (!customerId || !cart.ready) throw new Error('Reload the cart before placing an order.')
    checkoutLock.current = true
    setCheckingOut(true)
    try {
      const request = queue.current.then(() => orderApi.checkout(customerId, data))
      queue.current = request.catch(() => {})
      const result = await request
      updateCart(setCarts, customerId, current => ({ ...current, lines: result.lines }))
      return result.order
    } finally {
      checkoutLock.current = false
      setCheckingOut(false)
    }
  }

  return {
    lines,
    ready: cart.ready,
    error: cart.error,
    busy: cart.pending.length > 0 || checkingOut,
    checkingOut,
    retry: () => setAttempt(current => current + 1),
    adjust: (item, change) => mutate({ item, change }),
    remove: id => mutate({ item: { id }, remove: true }),
    checkout,
  }
}

function updateCart(setCarts, customerId, update) {
  setCarts(carts => ({ ...carts, [customerId]: update(carts[customerId] ?? emptyCart) }))
}

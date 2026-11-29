export const orderCurrency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 })

export function stockStatus(quantity) {
  if (quantity === 0) return { key: 'out', label: 'Out of stock', tone: 'danger' }
  if (quantity <= 5) return { key: 'low', label: 'Low stock', tone: 'warning' }
  return { key: 'in', label: 'In stock', tone: 'success' }
}

export function summarizeModels(models) {
  const items = models.flatMap(model => model.items ?? [])
  const available = items.filter(item => Number(item.quantity) > 0)
  const prices = (available.length ? available : items).map(item => Number(item.sell_price))
  const quantity = items.reduce((total, item) => total + Number(item.quantity), 0)
  return {
    modelCount: models.length,
    stock: stockStatus(quantity),
    minPrice: prices.length ? Math.min(...prices) : null,
    maxPrice: prices.length ? Math.max(...prices) : null,
  }
}

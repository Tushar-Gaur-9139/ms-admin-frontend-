import { startApiRequest } from './apiRequestState'

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')
export const getInquiries = signal => request('/api/v1/admin/inquiries', { signal, cache: 'no-store' }, { trackLoading: false, silent: true })
export const handleInquiry = id => mutate('PATCH', '/api/v1/admin/inquiries/' + id + '/handled', {}, 'Inquiry marked as handled.')

export const API_NOTIFICATION_EVENT = 'admin:api-notification'

/**
 * Sanitizes any error message from APIs or exceptions to prevent
 * database leakage, SQL query exposure, or internal schema disclosure.
 */
export function sanitizeErrorMessage(message) {
  if (!message || typeof message !== 'string') {
    return 'An unexpected error occurred. Please try again.'
  }

  if (/undefined property|undefined array key|stack trace|stdClass::/i.test(message)) {
    return 'The request could not be completed. Please try again.'
  }

  // Detect SQL query leaks, driver errors, table/column names, or stack traces
  const isSqlLeak =
    /sqlstate|pdoexception|queryexception|syntax error|database error|duplicate entry|foreign key|constraint|column\s+['"`]|table\s+['"`]|select\s+.*from|insert\s+into|update\s+.*set|delete\s+from|connection:\s*mysql/i.test(message)

  if (isSqlLeak) {
    if (/duplicate entry/i.test(message)) {
      return 'A record with matching unique details (phone, email, or code) already exists.'
    }
    return 'A database error occurred while processing your request. Please try again or contact support.'
  }

  return message
}

export function notifyApi(icon, message, notificationKey) {
  window.dispatchEvent(new CustomEvent(API_NOTIFICATION_EVENT, {
    detail: { icon, message, notificationKey },
  }))
}

async function request(path, options = {}, { trackLoading = true, silentStatuses = [], silent = false, notificationKey, clearErrorOnSuccess = false } = {}) {
  const finishRequest = trackLoading ? startApiRequest() : null

  try {
  const { headers: optionHeaders, ...requestOptions } = options
  let response
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...requestOptions,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(requestOptions.body && !(requestOptions.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
        ...optionHeaders,
      },
    })
  } catch (error) {
    if (error instanceof TypeError) {
      const connectionError = new Error('We could not connect to the account service. Check your connection and try again.')
      if (!silent) notifyApi('error', connectionError.message, notificationKey)
      throw connectionError
    }
    throw error
  }

  const payload = response.status === 204 ? null : await response.json().catch(() => null)

  if (!response.ok) {
    let message = payload?.message
      ?? (response.status === 404
        ? 'The account API route was not found. Restart the Laravel backend and try again.'
        : response.status === 419
          ? 'Your session expired. Refresh the page and try again.'
          : 'The request could not be completed. Please try again.')

    // Security check: Mask raw SQL or database leaks
    message = sanitizeErrorMessage(message)

    // Sanitize any field-specific validation errors
    const sanitizedErrors = {}
    if (payload?.errors && typeof payload.errors === 'object') {
      for (const [key, errList] of Object.entries(payload.errors)) {
        if (Array.isArray(errList)) {
          sanitizedErrors[key] = errList.map((e) => sanitizeErrorMessage(e))
        } else if (typeof errList === 'string') {
          sanitizedErrors[key] = [sanitizeErrorMessage(errList)]
        }
      }
    }

    const error = new Error(message)
    error.status = response.status
    error.errors = sanitizedErrors
    if (!silent && !silentStatuses.includes(response.status)) notifyApi('error', message, notificationKey)
    throw error
  }

  if (clearErrorOnSuccess && notificationKey) notifyApi('resolved', '', notificationKey)
  return payload
  } finally {
    finishRequest?.()
  }
}

async function mutate(method, path, body, successMessage = 'Changes saved.', notificationKey) {
  const finishRequest = startApiRequest()
  try {
    const feedback = { trackLoading: false, notificationKey }
    await request('/sanctum/csrf-cookie', { method: 'GET' }, feedback)
    const csrfToken = document.cookie
      .split('; ')
      .find((cookie) => cookie.startsWith('XSRF-TOKEN='))
      ?.slice('XSRF-TOKEN='.length)

    const multipart = body instanceof FormData
    if (multipart && method !== 'POST') body.set('_method', method)
    const payload = await request(path, {
      method: multipart ? 'POST' : method,
      body: multipart ? body : JSON.stringify(body),
      headers: csrfToken ? { 'X-XSRF-TOKEN': decodeURIComponent(csrfToken) } : {},
    }, feedback)
    if (payload?.message || successMessage) notifyApi('success', payload?.message ?? successMessage, notificationKey)
    return payload
  } finally {
    finishRequest()
  }
}

async function post(path, body, successMessage) {
  return mutate('POST', path, body, successMessage)
}

export const authApi = {
  currentUser: () => request('/api/v1/auth/me', {}, { silentStatuses: [401] }),
  login: (credentials) => post('/api/v1/auth/login', credentials, 'Signed in successfully.'),
  register: (details) => post('/api/v1/auth/register', details),
  logout: () => post('/api/v1/auth/logout', {}, 'You have been signed out.'),
  forgotPassword: (details) => post('/api/v1/auth/forgot-password', details),
  resetPassword: (details) => post('/api/v1/auth/reset-password', details),
}

export const roleManagementApi = {
  getRoles: () => request('/api/v1/admin/roles'),
  createRole: (details) => post('/api/v1/admin/roles', details, 'Role created.'),
  updateRole: (slug, details) => mutate('PUT', `/api/v1/admin/roles/${encodeURIComponent(slug)}`, details, 'Role updated.'),
  deleteRole: (slug) => mutate('DELETE', `/api/v1/admin/roles/${encodeURIComponent(slug)}`, undefined, 'Role deleted.'),
}

export const userManagementApi = {
  getUsers: () => request('/api/v1/admin/users'),
  createUser: (details) => post('/api/v1/admin/users', details, 'User account created.'),
  updateUser: (userId, details) => mutate('PUT', `/api/v1/admin/users/${userId}`, details, 'User account updated.'),
  assignRole: (userId, role) => mutate('PATCH', `/api/v1/admin/users/${userId}/role`, { role }, 'User role updated.'),
  setUserStatus: (userId, isActive) => mutate('PATCH', `/api/v1/admin/users/${userId}/status`, { is_active: isActive }),
  deleteUser: (userId) => mutate('DELETE', `/api/v1/admin/users/${userId}`, undefined, 'User account deleted.'),
}

export const customerManagementApi = {
  getCustomers: (params = {}, { signal, background = false } = {}) => {
    const searchParams = new URLSearchParams()
    if (params.search) searchParams.set('search', params.search)
    if (params.type && params.type !== 'all') searchParams.set('type', params.type)
    if (params.classification && params.classification !== 'all') searchParams.set('classification', params.classification)
    if (params.status && params.status !== 'all') searchParams.set('status', params.status)
    if (params.page) searchParams.set('page', params.page)
    if (params.per_page) searchParams.set('per_page', params.per_page)
    const queryString = searchParams.toString()
    return request(`/api/v1/admin/customers${queryString ? `?${queryString}` : ''}`, { signal, cache: 'no-store' }, { trackLoading: !background, silent: background })
  },
  createCustomer: (details) => post('/api/v1/admin/customers', details, 'Customer registered successfully.'),
  getCustomer: (customerId) => request(`/api/v1/admin/customers/${customerId}`),
  updateCustomer: (customerId, details) => mutate('PUT', `/api/v1/admin/customers/${customerId}`, details, 'Customer updated successfully.'),
  setCustomerStatus: (customerId, isActive) => mutate('PATCH', `/api/v1/admin/customers/${customerId}/status`, { is_active: isActive }),
  deleteCustomer: (customerId) => mutate('DELETE', `/api/v1/admin/customers/${customerId}`, undefined, 'Customer removed.'),
  bulkImportCustomers: (customers) => post('/api/v1/admin/customers/bulk-import', { customers }, 'Bulk customers imported successfully.'),
  bulkDeleteCustomers: (ids) => post('/api/v1/admin/customers/bulk-delete', { ids }, 'Selected customers removed successfully.'),
}

export const reportManagementApi = {
  getSummary: (params = {}) => {
    const searchParams = new URLSearchParams()
    if (params.period) searchParams.set('period', params.period)
    const queryString = searchParams.toString()
    return request(`/api/v1/admin/reports/summary${queryString ? `?${queryString}` : ''}`)
  },
}

export function brandLogoSrc(url) {
  if (url?.startsWith('/api/v1/brand-logos/')) return `${apiBaseUrl}${url}`
  return /^(https?:\/\/|\/(?!\/))/i.test(url ?? '') ? url : undefined
}

export function catalogImageSrc(url) {
  return url?.startsWith('/api/v1/catalog-images/') ? `${apiBaseUrl}${url}` : url
}

function catalogPayload(data, image, field = 'image') {
  if (!image) return data
  const body = new FormData()
  for (const [key, value] of Object.entries(data)) {
    body.set(key, typeof value === 'boolean' ? Number(value) : value ?? '')
  }
  body.set(field, image)
  return body
}

export const brandManagementApi = {
  getBrands: () => request('/api/v1/admin/brands'),
  createBrand: (data, logo) => post('/api/v1/admin/brands', catalogPayload(data, logo, 'logo'), 'Brand created successfully.'),
  updateBrand: (id, data, logo) => mutate('PUT', `/api/v1/admin/brands/${id}`, catalogPayload(data, logo, 'logo'), 'Brand updated successfully.'),
  deleteBrand: (id) => mutate('DELETE', `/api/v1/admin/brands/${id}`, undefined, 'Brand deleted.'),
  getModels: () => request('/api/v1/admin/models'),
  getBrandModels: (brandId, productId, { forOrder = false, background = false, signal } = {}) => {
    const params = new URLSearchParams()
    if (productId) params.set('product_id', productId)
    if (forOrder) params.set('for_order', '1')
    return request(`/api/v1/admin/brands/${brandId}/models${params.size ? `?${params}` : ''}`, { signal }, { trackLoading: !background, silent: background })
  },
  createModel: (brandId, data) => post(`/api/v1/admin/brands/${brandId}/models`, data, 'Model added successfully.'),
  updateModel: (modelId, data) => mutate('PUT', `/api/v1/admin/models/${modelId}`, data, 'Model updated successfully.'),
  deleteModel: (modelId) => mutate('DELETE', `/api/v1/admin/models/${modelId}`, undefined, 'Model deleted.'),
}

export const inventoryApi = {
  setHero: (id) => mutate('PATCH', `/api/v1/admin/inventory/${id}/hero`, {}, 'Website hero updated successfully.'),
  getProducts: () => request('/api/v1/admin/inventory/products'),
  createProduct: (data, image) => post('/api/v1/admin/inventory/products', catalogPayload(data, image), 'Product added.'),
  updateProduct: (id, data, image) => mutate('PUT', `/api/v1/admin/inventory/products/${id}`, catalogPayload(data, image), 'Product updated.'),
  deleteProduct: (id) => mutate('DELETE', `/api/v1/admin/inventory/products/${id}`, undefined, 'Product deleted.'),
  getParts: (params = {}) => {
    const searchParams = new URLSearchParams()
    if (params.search) searchParams.set('search', params.search)
    if (params.brand_id) searchParams.set('brand_id', params.brand_id)
    if (params.product_id) searchParams.set('product_id', params.product_id)
    if (params.stock) searchParams.set('stock', params.stock)
    if (params.page) searchParams.set('page', params.page)
    if (params.per_page) searchParams.set('per_page', params.per_page)
    const queryString = searchParams.toString()
    return request(`/api/v1/admin/inventory${queryString ? `?${queryString}` : ''}`)
  },
  createPart: (data, image) => post('/api/v1/admin/inventory', catalogPayload(data, image), 'Spare part created successfully.'),
  updatePart: (id, data, image) => mutate('PUT', `/api/v1/admin/inventory/${id}`, catalogPayload(data, image), 'Spare part updated.'),
  updateStock: (id, quantity, expectedQuantity) => mutate('PATCH', `/api/v1/admin/inventory/${id}/stock`, { quantity, expected_quantity: expectedQuantity }),
  deletePart: (id) => mutate('DELETE', `/api/v1/admin/inventory/${id}`, undefined, 'Spare part deleted.'),
  recordMovement: (id, data) => mutate(
    'POST',
    `/api/v1/admin/inventory/${id}/movements`,
    data,
    data.type === 'issue' ? 'Stock issued to job.' : 'Stock received.',
    `inventory:${id}:${data.type}`,
  ),
}

export const orderApi = {
  getCart: (customerId) => request(`/api/v1/admin/orders/${customerId}/cart`),
  adjustCart: (customerId, itemId, change) => mutate('PATCH', `/api/v1/admin/orders/${customerId}/cart`, { item_id: itemId, change }, null),
  removeCartItem: (customerId, itemId) => mutate('DELETE', `/api/v1/admin/orders/${customerId}/cart/${itemId}`, undefined, null),
  checkout: (customerId, data) => post(`/api/v1/admin/orders/${customerId}/checkout`, data, 'Order placed successfully.'),
  list: (customerId, page, { background = false } = {}) => request(
    `/api/v1/admin/orders/${customerId}?page=${page}`,
    { cache: 'no-store' },
    { trackLoading: !background, silent: background, notificationKey: `orders:${customerId}`, clearErrorOnSuccess: true },
  ),
  updateStatus: (customerId, orderId, data) => mutate('PATCH', `/api/v1/admin/orders/${customerId}/${orderId}/status`, data),
  refreshPayment: (customerId, orderId) => mutate('POST', `/api/v1/admin/orders/${customerId}/${orderId}/payment/status`, undefined, null),
  preparePayment: (customerId, orderId, data) => mutate('POST', `/api/v1/admin/orders/${customerId}/${orderId}/payment`, data, null),
  recordOfflinePayment: (customerId, orderId, data) => post(`/api/v1/admin/orders/${customerId}/${orderId}/payment/offline`, data),
  verifyPaymentProof: (customerId, orderId, data) => post(`/api/v1/admin/orders/${customerId}/${orderId}/payment/proof`, data),
  uploadPaymentProof: (customerId, orderId, data) => post(`/api/v1/admin/orders/${customerId}/${orderId}/payment/proof-files`, data),
  paymentProofUrl: (customerId, orderId, proofId) => `${apiBaseUrl}/api/v1/admin/orders/${customerId}/${orderId}/payment/proof-files/${proofId}`,
}


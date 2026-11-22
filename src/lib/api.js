import { startApiRequest } from './apiRequestState'

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')
export const API_NOTIFICATION_EVENT = 'admin:api-notification'

/**
 * Sanitizes any error message from APIs or exceptions to prevent
 * database leakage, SQL query exposure, or internal schema disclosure.
 */
export function sanitizeErrorMessage(message) {
  if (!message || typeof message !== 'string') {
    return 'An unexpected error occurred. Please try again.'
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

export function notifyApi(icon, message) {
  window.dispatchEvent(new CustomEvent(API_NOTIFICATION_EVENT, {
    detail: { icon, message },
  }))
}

async function request(path, options = {}, { trackLoading = true, silentStatuses = [] } = {}) {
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
      notifyApi('error', connectionError.message)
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
    if (!silentStatuses.includes(response.status)) notifyApi('error', message)
    throw error
  }

  return payload
  } finally {
    finishRequest?.()
  }
}

async function mutate(method, path, body, successMessage = 'Changes saved.') {
  const finishRequest = startApiRequest()
  try {
    await request('/sanctum/csrf-cookie', { method: 'GET' }, { trackLoading: false })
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
    }, { trackLoading: false })
    notifyApi('success', payload?.message ?? successMessage)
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
  getCustomers: (params = {}) => {
    const searchParams = new URLSearchParams()
    if (params.search) searchParams.set('search', params.search)
    if (params.type && params.type !== 'all') searchParams.set('type', params.type)
    if (params.classification && params.classification !== 'all') searchParams.set('classification', params.classification)
    if (params.status && params.status !== 'all') searchParams.set('status', params.status)
    if (params.page) searchParams.set('page', params.page)
    if (params.per_page) searchParams.set('per_page', params.per_page)
    const queryString = searchParams.toString()
    return request(`/api/v1/admin/customers${queryString ? `?${queryString}` : ''}`)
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

function brandPayload(data, logo) {
  if (!logo) return data
  const body = new FormData()
  const { appliance_type_ids: types, ...fields } = data
  for (const [key, value] of Object.entries(fields)) {
    body.set(key, typeof value === 'boolean' ? Number(value) : (value ?? ''))
  }
  if (Array.isArray(types)) {
    for (const id of types) body.append('appliance_type_ids[]', id)
    if (!types.length) body.set('appliance_type_ids', '')
  }
  body.set('logo', logo)
  return body
}

export function catalogImageSrc(url) {
  return url?.startsWith('/api/v1/catalog-images/') ? `${apiBaseUrl}${url}` : url
}

function catalogPayload(data, image) {
  if (!image) return data
  const body = new FormData()
  for (const [key, value] of Object.entries(data)) {
    body.set(key, typeof value === 'boolean' ? Number(value) : value ?? '')
  }
  body.set('image', image)
  return body
}

export const brandManagementApi = {
  getBrands: () => request('/api/v1/admin/brands'),
  createBrand: (data, logo) => post('/api/v1/admin/brands', brandPayload(data, logo), 'Brand created successfully.'),
  updateBrand: (id, data, logo) => mutate('PUT', `/api/v1/admin/brands/${id}`, brandPayload(data, logo), 'Brand updated successfully.'),
  deleteBrand: (id) => mutate('DELETE', `/api/v1/admin/brands/${id}`, undefined, 'Brand deleted.'),
  getBrandModels: (brandId, applianceTypeId, { forOrder = false } = {}) => {
    const params = new URLSearchParams()
    if (applianceTypeId) params.set('appliance_type_id', applianceTypeId)
    if (forOrder) params.set('for_order', '1')
    return request(`/api/v1/admin/brands/${brandId}/models${params.size ? `?${params}` : ''}`)
  },
  createModel: (brandId, data, image) => post(`/api/v1/admin/brands/${brandId}/models`, catalogPayload(data, image), 'Model added successfully.'),
  updateModel: (modelId, data, image) => mutate('PUT', `/api/v1/admin/models/${modelId}`, catalogPayload(data, image), 'Model updated successfully.'),
  deleteModel: (modelId) => mutate('DELETE', `/api/v1/admin/models/${modelId}`, undefined, 'Model deleted.'),
}

export const inventoryApi = {
  createApplianceType: (data, image) => post('/api/v1/admin/inventory/appliance-types', catalogPayload(data, image), 'Appliance type added.'),
  updateApplianceType: (id, data, image) => mutate('PUT', `/api/v1/admin/inventory/appliance-types/${id}`, catalogPayload(data, image), 'Product updated.'),
  deleteApplianceType: (id) => mutate('DELETE', `/api/v1/admin/inventory/appliance-types/${id}`, undefined, 'Product deleted.'),
  createPartCategory: (data) => post('/api/v1/admin/inventory/part-categories', data, 'Part category added.'),
  getParts: (params = {}) => {
    const searchParams = new URLSearchParams()
    if (params.search) searchParams.set('search', params.search)
    if (params.brand_id) searchParams.set('brand_id', params.brand_id)
    if (params.appliance_type_id) searchParams.set('appliance_type_id', params.appliance_type_id)
    if (params.qc_status) searchParams.set('qc_status', params.qc_status)
    if (params.low_stock) searchParams.set('low_stock', '1')
    if (params.out_of_stock) searchParams.set('out_of_stock', '1')
    if (params.page) searchParams.set('page', params.page)
    if (params.per_page) searchParams.set('per_page', params.per_page)
    const queryString = searchParams.toString()
    return request(`/api/v1/admin/inventory${queryString ? `?${queryString}` : ''}`)
  },
  createPart: (data) => post('/api/v1/admin/inventory', data, 'Spare part created successfully.'),
  getPart: (id) => request(`/api/v1/admin/inventory/${id}`),
  updatePart: (id, data) => mutate('PUT', `/api/v1/admin/inventory/${id}`, data, 'Spare part updated.'),
  updateStock: (id, qty, type, note) => mutate('PATCH', `/api/v1/admin/inventory/${id}/stock`, { stock_quantity: qty, adjustment_type: type, note }),
  deletePart: (id) => mutate('DELETE', `/api/v1/admin/inventory/${id}`, undefined, 'Spare part deleted.'),
}


// Small fetch client for the admin API. The admin key travels only in the x-admin-key header.

const KEY_STORAGE = 'adminKey'

const apiBase = () => (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')
const urlFor = (path) => {
  const base = apiBase()
  return base.endsWith('/api') ? `${base}${path}` : `${base}/api${path}`
}

export const getStoredKey = () => {
  try {
    return window.sessionStorage.getItem(KEY_STORAGE) || ''
  } catch {
    return ''
  }
}

export const storeKey = (key) => {
  try {
    if (key) window.sessionStorage.setItem(KEY_STORAGE, key)
    else window.sessionStorage.removeItem(KEY_STORAGE)
    // older versions kept it in localStorage; never leave it there
    window.localStorage.removeItem(KEY_STORAGE)
  } catch {
    /* storage unavailable */
  }
}

export class AdminApiError extends Error {
  constructor(message, status, body) {
    super(message)
    this.status = status
    this.body = body
  }
}

/**
 * Call the admin API.
 * @param {string} path e.g. '/admin/reservations'
 * @param {{ method?: string, body?: object, query?: object, key?: string }} opts
 */
export async function adminRequest(path, { method = 'GET', body, query, key } = {}) {
  const adminKey = key ?? getStoredKey()
  let url = urlFor(path)
  if (query) {
    const qs = new URLSearchParams()
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v))
    })
    const s = qs.toString()
    if (s) url += `?${s}`
  }

  let res
  try {
    res = await fetch(url, {
      method,
      headers: {
        'x-admin-key': adminKey,
        ...(body ? { 'Content-Type': 'application/json' } : {})
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store'
    })
  } catch {
    throw new AdminApiError('Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.', 0)
  }

  let data = null
  try {
    data = await res.json()
  } catch {
    data = null
  }

  if (!res.ok) {
    const message = data?.error || data?.message || `İstek başarısız oldu (${res.status})`
    throw new AdminApiError(message, res.status, data)
  }
  return data
}

export const adminApi = {
  health: (key) => adminRequest('/admin/health', { key }),
  reservations: (displayCurrency) => adminRequest('/admin/reservations', { query: { displayCurrency } }),
  analytics: (params) => adminRequest('/admin/analytics', { query: params }),
  retryTurev: (orderId) => adminRequest('/admin/retry-turve', { method: 'POST', body: { orderId } }),
  updateReservation: (orderId, patch) =>
    adminRequest(`/admin/reservations/${encodeURIComponent(orderId)}`, { method: 'PATCH', body: patch }),
  deleteReservation: (orderId) => adminRequest(`/admin/reservations/${encodeURIComponent(orderId)}`, { method: 'DELETE' }),
  coupons: () => adminRequest('/admin/coupons', { query: { _t: Date.now() } }),
  createCoupon: (coupon) => adminRequest('/admin/coupons', { method: 'POST', body: coupon }),
  toggleCoupon: (code, isActive) =>
    adminRequest(`/admin/coupons/${encodeURIComponent(code)}/toggle`, { method: 'PUT', body: { isActive } }),
  deleteCoupon: (code) => adminRequest(`/admin/coupons/${encodeURIComponent(code)}`, { method: 'DELETE' }),
  rentalTerms: () => adminRequest('/admin/rental-terms', { query: { _t: Date.now() } }),
  deleteRentalTerms: (key) => adminRequest(`/admin/rental-terms/${encodeURIComponent(key)}`, { method: 'DELETE' }),
  uploadRentalTerms
}

/** Upload one PDF for a country; the file is sent as is (not JSON). */
export async function uploadRentalTerms({ key, country, file }) {
  let res
  try {
    res = await fetch(urlFor(`/admin/rental-terms/${encodeURIComponent(key)}`), {
      method: 'PUT',
      headers: {
        'x-admin-key': getStoredKey(),
        'Content-Type': 'application/pdf',
        'x-country-name': encodeURIComponent(country),
        'x-file-name': encodeURIComponent(file.name || 'kiralama-kosullari.pdf')
      },
      body: file
    })
  } catch {
    throw new AdminApiError('Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.', 0)
  }
  let data = null
  try { data = await res.json() } catch { data = null }
  if (!res.ok) {
    const message = res.status === 413 ? 'Dosya çok büyük (en fazla 4 MB).' : (data?.error || `Yükleme başarısız oldu (${res.status})`)
    throw new AdminApiError(message, res.status, data)
  }
  return data
}

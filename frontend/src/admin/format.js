// Formatting and reservation helpers for the admin panel (Turkish UI).

export const CURRENCIES = ['EUR', 'TRY', 'USD', 'GBP']
const SYMBOL = { EUR: '€', TRY: '₺', USD: '$', GBP: '£' }

export const money = (value, currency = 'EUR', { compact = false } = {}) => {
  const n = Number(value)
  if (!Number.isFinite(n)) return '–'
  const cur = currency === 'EURO' ? 'EUR' : currency
  try {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: cur,
      maximumFractionDigits: compact && Math.abs(n) >= 1000 ? 1 : 2,
      minimumFractionDigits: compact ? 0 : 2,
      notation: compact && Math.abs(n) >= 10000 ? 'compact' : 'standard'
    }).format(n)
  } catch {
    return `${SYMBOL[cur] || ''}${n.toFixed(2)}`
  }
}

export const number = (n) => new Intl.NumberFormat('tr-TR').format(Number(n) || 0)
export const percent = (n, digits = 1) => `%${(Number(n) || 0).toFixed(digits).replace('.', ',')}`

// 'YYYY-MM-DD' -> local Date at midnight (avoids UTC shifting)
export const parseYmd = (s) => {
  if (!s || typeof s !== 'string') return null
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) {
    const d = new Date(s)
    return isNaN(d) ? null : d
  }
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
}

export const toYmd = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export const dateShort = (value) => {
  const d = value instanceof Date ? value : parseYmd(String(value || ''))
  if (!d) return '–'
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })
}

export const dateLong = (value) => {
  const d = value instanceof Date ? value : parseYmd(String(value || ''))
  if (!d) return '–'
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'short' })
}

export const dateTime = (value) => {
  const d = new Date(value)
  if (isNaN(d)) return '–'
  return d.toLocaleString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export const relativeDay = (ymd) => {
  const d = parseYmd(ymd)
  if (!d) return ''
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diff = Math.round((d - today) / 86400000)
  if (diff === 0) return 'Bugün'
  if (diff === 1) return 'Yarın'
  if (diff === -1) return 'Dün'
  if (diff > 1 && diff < 7) return `${diff} gün sonra`
  if (diff < -1 && diff > -7) return `${-diff} gün önce`
  return dateShort(d)
}

export const timeAgo = (value) => {
  const d = new Date(value)
  if (isNaN(d)) return ''
  const s = Math.round((Date.now() - d.getTime()) / 1000)
  if (s < 60) return 'az önce'
  if (s < 3600) return `${Math.floor(s / 60)} dk önce`
  if (s < 86400) return `${Math.floor(s / 3600)} sa önce`
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} gün önce`
  return dateShort(d)
}

// ---------- Reservation helpers ----------

/** confirmed | attention | resolved */
export const reservationState = (r) => {
  if (r?.status === 'SUCCESS' && r?.externalRezId) return 'confirmed'
  if (r?.resolvedAt) return 'resolved'
  return 'attention'
}

export const STATE_META = {
  confirmed: { label: 'Onaylı', tone: 'green' },
  attention: { label: 'İlgilenilmeli', tone: 'red' },
  resolved: { label: 'Çözüldü', tone: 'slate' }
}

export const problemLabel = (r) => {
  const msg = String(r?.errorMessage || '')
  if (msg.startsWith('PAID_NO_DATA')) return 'Ödeme alındı, rezervasyon verisi yok'
  if (msg.startsWith('AMOUNT_MISMATCH')) return 'Çekilen tutar beklenenden farklı'
  if (r?.status !== 'SUCCESS' || !r?.externalRezId) return "Türev'e kaydedilemedi"
  return ''
}

export const customerName = (r) =>
  (r?.user?.name || `${r?.pendingData?.user?.firstName || ''} ${r?.pendingData?.user?.lastName || ''}`).trim() || 'İsimsiz müşteri'

export const customerEmail = (r) => r?.user?.email || r?.pendingData?.user?.email || ''
export const customerPhone = (r) => r?.user?.phone || r?.pendingData?.user?.phone || ''
export const flightNumber = (r) => r?.pendingData?.user?.flightNumber || r?.pendingData?.flightNumber || ''

export const carName = (r) => {
  const n = r?.car?.name
  if (n && n !== 'Bilinmeyen Araç') return n
  const c = r?.pendingData?.car
  return c ? `${c.brand || ''} ${c.model || ''}`.trim() || 'Araç' : 'Araç'
}

export const pickupPlace = (r) =>
  r?.pendingData?.pickupLocation?.name || r?.locationLabel || r?.pickupLocationName || 'Belirtilmedi'

export const dropoffPlace = (r) =>
  r?.pendingData?.dropoffLocation?.name || r?.dropoffLocationName || pickupPlace(r)

export const rentalDays = (r) => {
  if (r?.pendingData?.days) return Number(r.pendingData.days)
  if (r?.extrasInfo?.days) return Number(r.extrasInfo.days)
  const a = new Date(`${r?.pickupDate}T${r?.pickupTime || '10:00'}`)
  const b = new Date(`${r?.dropoffDate}T${r?.dropoffTime || '10:00'}`)
  const h = (b - a) / 3600000
  if (!Number.isFinite(h) || h <= 0) return 1
  return Math.max(1, Math.floor(h / 24) + (h % 24 > 2 ? 1 : 0))
}

export const phoneLink = (phone) => {
  const digits = String(phone || '').replace(/[^\d+]/g, '')
  return digits ? `tel:${digits}` : null
}

export const whatsappLink = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '')
  return digits.length >= 8 ? `https://wa.me/${digits}` : null
}

// ---------- CSV ----------
export const downloadCsv = (filename, rows) => {
  const esc = (v) => {
    const s = v === null || v === undefined ? '' : String(v)
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  // Semicolon separator + BOM: opens correctly in Excel with Turkish locale
  const content = '﻿' + rows.map((r) => r.map(esc).join(';')).join('\r\n')
  const blob = new window.Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => window.URL.revokeObjectURL(url), 1000)
}

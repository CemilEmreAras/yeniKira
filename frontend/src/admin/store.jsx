// Admin data store: session, display currency, reservations, coupons and system health.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { adminApi, getStoredKey, storeKey } from './api'
import { reservationState } from './format'
import { useToast } from './ui'

const AdminContext = createContext(null)
const CURRENCY_KEY = 'hw_admin_currency'
const REFRESH_MS = 2 * 60 * 1000

export function AdminProvider({ children }) {
  const toast = useToast()
  const [authed, setAuthed] = useState(false)
  const [checking, setChecking] = useState(() => Boolean(getStoredKey()))
  const [currency, setCurrencyState] = useState(() => {
    try { return window.localStorage.getItem(CURRENCY_KEY) || 'EUR' } catch { return 'EUR' }
  })
  const [reservations, setReservations] = useState([])
  const [coupons, setCoupons] = useState([])
  const [health, setHealth] = useState(null)
  const [loading, setLoading] = useState(false)
  const [lastUpdated, setLastUpdated] = useState(null)
  const currencyRef = useRef(currency)

  const logout = useCallback((message) => {
    storeKey('')
    setAuthed(false)
    setReservations([])
    setCoupons([])
    setHealth(null)
    if (message) toast.error(message)
  }, [toast])

  const handleError = useCallback((err, fallback) => {
    if (err?.status === 401) {
      logout('Oturum geçersiz. Lütfen yönetici anahtarıyla tekrar giriş yapın.')
      return
    }
    toast.error(err?.message || fallback)
  }, [logout, toast])

  const loadAll = useCallback(async ({ quiet = false } = {}) => {
    if (!quiet) setLoading(true)
    try {
      const [res, cps, hl] = await Promise.all([
        adminApi.reservations(currencyRef.current),
        adminApi.coupons(),
        adminApi.health()
      ])
      setReservations(res?.reservations || [])
      setCoupons(cps?.coupons || [])
      setHealth(hl || null)
      setLastUpdated(new Date())
    } catch (err) {
      handleError(err, 'Veriler yüklenemedi.')
    } finally {
      if (!quiet) setLoading(false)
    }
  }, [handleError])

  const login = useCallback(async (key) => {
    const trimmed = String(key || '').trim()
    await adminApi.health(trimmed) // throws on wrong key / lockout
    storeKey(trimmed)
    setAuthed(true)
    await loadAll()
  }, [loadAll])

  // Resume a session kept in this tab
  useEffect(() => {
    const key = getStoredKey()
    if (!key) return
    let cancelled = false
    adminApi.health(key)
      .then(() => {
        if (cancelled) return
        setAuthed(true)
        loadAll()
      })
      .catch(() => { if (!cancelled) storeKey('') })
      .finally(() => { if (!cancelled) setChecking(false) })
    return () => { cancelled = true }
  }, [loadAll])

  // Quiet background refresh while the tab is visible
  useEffect(() => {
    if (!authed) return undefined
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') loadAll({ quiet: true })
    }, REFRESH_MS)
    return () => window.clearInterval(id)
  }, [authed, loadAll])

  const setCurrency = useCallback((c) => {
    currencyRef.current = c
    setCurrencyState(c)
    try { window.localStorage.setItem(CURRENCY_KEY, c) } catch { /* ignore */ }
    adminApi.reservations(c)
      .then((res) => setReservations(res?.reservations || []))
      .catch((err) => handleError(err, 'Para birimi değiştirilemedi.'))
  }, [handleError])

  // ---- Mutations ----
  const replaceReservation = useCallback((orderId, patch) => {
    setReservations((xs) => xs.map((r) => (r.orderId === orderId ? { ...r, ...patch } : r)))
  }, [])

  const retryTurev = useCallback(async (orderId) => {
    try {
      const res = await adminApi.retryTurev(orderId)
      replaceReservation(orderId, { status: 'SUCCESS', externalRezId: res.externalRezId, errorMessage: null })
      toast.success(`Türev'e aktarıldı · Rez. no ${res.externalRezId}`)
      return true
    } catch (err) {
      handleError(err, "Türev'e gönderilemedi.")
      return false
    }
  }, [handleError, replaceReservation, toast])

  const updateReservation = useCallback(async (orderId, patch, successMessage = 'Kaydedildi') => {
    try {
      const res = await adminApi.updateReservation(orderId, patch)
      const r = res?.reservation || {}
      replaceReservation(orderId, { adminNote: r.adminNote ?? '', resolvedAt: r.resolvedAt ?? null })
      toast.success(successMessage)
      return true
    } catch (err) {
      handleError(err, 'Kaydedilemedi.')
      return false
    }
  }, [handleError, replaceReservation, toast])

  const deleteReservation = useCallback(async (orderId) => {
    try {
      await adminApi.deleteReservation(orderId)
      setReservations((xs) => xs.filter((r) => r.orderId !== orderId))
      toast.success('Kayıt silindi')
      return true
    } catch (err) {
      handleError(err, 'Kayıt silinemedi.')
      return false
    }
  }, [handleError, toast])

  const createCoupon = useCallback(async (coupon) => {
    try {
      const res = await adminApi.createCoupon(coupon)
      setCoupons((xs) => [res.coupon, ...xs.filter((c) => c.code !== res.coupon?.code)])
      toast.success(`${res.coupon?.code} kuponu oluşturuldu`)
      return true
    } catch (err) {
      handleError(err, 'Kupon oluşturulamadı.')
      return false
    }
  }, [handleError, toast])

  const toggleCoupon = useCallback(async (code, isActive) => {
    setCoupons((xs) => xs.map((c) => (c.code === code ? { ...c, isActive } : c)))
    try {
      await adminApi.toggleCoupon(code, isActive)
      toast.success(isActive ? 'Kupon aktif' : 'Kupon durduruldu')
    } catch (err) {
      setCoupons((xs) => xs.map((c) => (c.code === code ? { ...c, isActive: !isActive } : c)))
      handleError(err, 'Kupon güncellenemedi.')
    }
  }, [handleError, toast])

  const deleteCoupon = useCallback(async (code) => {
    try {
      await adminApi.deleteCoupon(code)
      setCoupons((xs) => xs.filter((c) => c.code !== code))
      toast.success('Kupon silindi')
      return true
    } catch (err) {
      handleError(err, 'Kupon silinemedi.')
      return false
    }
  }, [handleError, toast])

  const counts = useMemo(() => {
    const live = reservations.filter((r) => !r.isTest)
    return {
      attention: live.filter((r) => reservationState(r) === 'attention').length,
      total: live.length
    }
  }, [reservations])

  const value = {
    authed, checking, login, logout,
    currency, setCurrency,
    reservations, coupons, health, counts,
    loading, lastUpdated, refresh: loadAll,
    retryTurev, updateReservation, deleteReservation,
    createCoupon, toggleCoupon, deleteCoupon,
    handleError
  }
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>
}

export const useAdmin = () => useContext(AdminContext)

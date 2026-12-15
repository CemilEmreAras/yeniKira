import { lazy, Suspense, useState } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import SEO from '../components/SEO'
import { BrandMark } from '../components/BrandLogo'
import { AdminProvider, useAdmin } from './store'
import { Button, Icon, IconButton, Select, Skeleton, ToastProvider, cx, inputClass } from './ui'
import { CURRENCIES, timeAgo } from './format'

const Overview = lazy(() => import('./pages/Overview'))
const Reservations = lazy(() => import('./pages/Reservations'))
const Finance = lazy(() => import('./pages/Finance'))
const Coupons = lazy(() => import('./pages/Coupons'))
const RentalTerms = lazy(() => import('./pages/RentalTerms'))
const System = lazy(() => import('./pages/System'))

const NAV = [
  { to: '/admin', label: 'Genel Bakış', short: 'Özet', icon: 'home', end: true },
  { to: '/admin/reservations', label: 'Rezervasyonlar', short: 'Rezerv.', icon: 'list', badge: 'attention' },
  { to: '/admin/finance', label: 'Finans', short: 'Finans', icon: 'chart' },
  { to: '/admin/coupons', label: 'Kuponlar', short: 'Kupon', icon: 'ticket' },
  { to: '/admin/rental-terms', label: 'Kiralama Koşulları', short: 'Koşullar', icon: 'file' },
  { to: '/admin/system', label: 'Sistem', short: 'Sistem', icon: 'shield', badge: 'health' }
]

const TITLES = {
  '/admin': 'Genel Bakış',
  '/admin/reservations': 'Rezervasyonlar',
  '/admin/finance': 'Finans',
  '/admin/coupons': 'Kuponlar',
  '/admin/rental-terms': 'Kiralama Koşulları',
  '/admin/system': 'Sistem durumu'
}

function Login() {
  const { login } = useAdmin()
  const [key, setKey] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!key.trim()) return
    setBusy(true)
    setError('')
    try {
      await login(key)
    } catch (err) {
      setError(err.status === 401 ? 'Anahtar hatalı. Lütfen tekrar deneyin.' : err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative grid min-h-[100svh] place-items-center overflow-hidden bg-ink px-4">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[720px] -translate-x-1/2 rounded-full bg-brand/25 blur-[120px]" />
      <form onSubmit={submit} className="relative w-full max-w-sm rounded-3xl bg-white p-7 shadow-[0_40px_100px_-30px_rgba(0,0,0,0.8)]">
        <div className="flex items-center gap-3">
          <BrandMark className="h-11 w-11" />
          <div>
            <p className="text-[17px] font-bold tracking-tight text-ink">HW Move</p>
            <p className="text-[13px] text-slate-500">Yönetim paneli</p>
          </div>
        </div>
        <label htmlFor="admin-key" className="mt-7 block text-[13px] font-semibold text-slate-700">Yönetici anahtarı</label>
        <div className="relative mt-1.5">
          <input
            id="admin-key"
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            autoFocus
            value={key}
            onChange={(e) => setKey(e.target.value)}
            className={cx(inputClass, 'h-11 pr-11')}
            placeholder="••••••••••••"
          />
          <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Anahtarı gizle' : 'Anahtarı göster'} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:text-ink">
            <Icon name={show ? 'eyeOff' : 'eye'} className="h-4 w-4" />
          </button>
        </div>
        {error && (
          <p role="alert" className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-[13px] text-red-700">
            <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />{error}
          </p>
        )}
        <Button type="submit" variant="primary" size="lg" loading={busy} className="mt-5 w-full">Giriş yap</Button>
        <p className="mt-4 text-center text-[12px] leading-relaxed text-slate-400">
          Anahtar yalnızca bu sekmede tutulur, sekmeyi kapatınca silinir.
        </p>
      </form>
    </div>
  )
}

function useNavBadge(kind) {
  const { counts, health } = useAdmin()
  if (kind === 'attention') return counts.attention || null
  if (kind === 'health' && health?.checks) {
    const missing = health.checks.filter((c) => c.required && !c.ok).length
    return missing || null
  }
  return null
}

function NavItem({ item, compact = false }) {
  const badge = useNavBadge(item.badge)
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        compact
          ? cx('relative flex flex-col items-center gap-1 rounded-xl px-1 py-1.5 text-[10.5px] font-semibold', isActive ? 'text-brand' : 'text-slate-500')
          : cx('group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors', isActive ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white')
      }
    >
      {({ isActive }) => (
        <>
          <span className={cx('relative', compact && 'grid h-7 w-12 place-items-center rounded-full', compact && isActive && 'bg-brand-50')}>
            <Icon name={item.icon} className="h-[19px] w-[19px]" strokeWidth={isActive ? 2.1 : 1.8} />
            {compact && badge && <span className="absolute -right-0.5 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{badge}</span>}
          </span>
          <span className={compact ? '' : 'flex-1'}>{compact ? item.short : item.label}</span>
          {!compact && badge && <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">{badge}</span>}
        </>
      )}
    </NavLink>
  )
}

function Shell() {
  const { logout, currency, setCurrency, refresh, loading, lastUpdated, health } = useAdmin()
  const location = useLocation()
  const path = location.pathname.replace(/\/+$/, '') || '/admin'
  const title = TITLES[path] || 'Yönetim'
  const mode = health?.turevMode

  return (
    <div className="min-h-[100svh] bg-slate-50 text-ink">
      {/* Sidebar (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-ink px-4 py-5 lg:flex">
        <div className="flex items-center gap-3 px-2">
          <BrandMark className="h-9 w-9" />
          <div className="leading-tight">
            <p className="text-[15px] font-bold tracking-tight text-white">HW Move</p>
            <p className="text-[12px] text-white/50">Yönetim paneli</p>
          </div>
        </div>
        <nav className="mt-8 flex flex-col gap-1" aria-label="Yönetim">
          {NAV.map((item) => <NavItem key={item.to} item={item} />)}
        </nav>
        <div className="mt-auto space-y-3">
          {mode && (
            <div className="rounded-xl bg-white/5 px-3 py-2.5 text-[12px] text-white/60">
              Türev: <span className={mode === 'live' ? 'font-semibold text-emerald-400' : 'font-semibold text-amber-300'}>{mode === 'live' ? 'Canlı' : 'Örnek veri'}</span>
            </div>
          )}
          <button type="button" onClick={() => logout()} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium text-white/60 transition hover:bg-white/5 hover:text-white">
            <Icon name="logout" className="h-[19px] w-[19px]" /> Çıkış yap
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-slate-50/85 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <BrandMark className="h-8 w-8 lg:hidden" />
            <h1 className="min-w-0 flex-1 truncate text-[16px] font-semibold tracking-tight sm:text-[18px]">{title}</h1>
            {lastUpdated && <span className="hidden text-[12.5px] text-slate-500 md:inline">Güncellendi {timeAgo(lastUpdated)}</span>}
            <Select value={currency} onChange={setCurrency} label="Para birimi" options={CURRENCIES.map((c) => ({ value: c, label: c }))} className="w-[92px]" />
            <IconButton icon="refresh" label="Yenile" onClick={() => refresh()} className={loading ? 'animate-spin' : ''} />
            <IconButton icon="logout" label="Çıkış yap" onClick={() => logout()} className="lg:hidden" />
          </div>
        </header>

        <main className="mx-auto max-w-[1400px] px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12">
          <Suspense fallback={<PageSkeleton />}>
            <Routes>
              <Route index element={<Overview />} />
              <Route path="reservations" element={<Reservations />} />
              <Route path="finance" element={<Finance />} />
              <Route path="coupons" element={<Coupons />} />
              <Route path="rental-terms" element={<RentalTerms />} />
              <Route path="system" element={<System />} />
              <Route path="*" element={<Overview />} />
            </Routes>
          </Suspense>
        </main>
      </div>

      {/* Bottom tabs (mobile) */}
      <nav aria-label="Yönetim" className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid h-16 max-w-lg grid-cols-6 items-center px-1">
          {NAV.map((item) => <NavItem key={item.to} item={item} compact />)}
        </div>
      </nav>
    </div>
  )
}

function PageSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
      </div>
      <Skeleton className="h-80 rounded-2xl" />
    </div>
  )
}

function Gate() {
  const { authed, checking } = useAdmin()
  if (checking && !authed) {
    return (
      <div className="grid min-h-[100svh] place-items-center bg-ink">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white" aria-label="Yükleniyor" />
      </div>
    )
  }
  return authed ? <Shell /> : <Login />
}

export default function AdminApp() {
  return (
    <ToastProvider>
      <AdminProvider>
        <SEO title="Yönetim" noindex />
        <Gate />
      </AdminProvider>
    </ToastProvider>
  )
}

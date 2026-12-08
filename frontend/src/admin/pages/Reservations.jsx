import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAdmin } from '../store'
import { Badge, Button, Card, Checkbox, EmptyState, Icon, IconButton, SearchInput, Segmented, Select, Skeleton, cx } from '../ui'
import ReservationDrawer from './ReservationDrawer'
import {
  STATE_META, carName, customerEmail, customerName, customerPhone, dateShort, downloadCsv, money, parseYmd,
  pickupPlace, problemLabel, rentalDays, reservationState, toYmd
} from '../format'

const PAGE = 20
const RANGES = [
  { value: 'all', label: 'Tüm zamanlar' },
  { value: 'today', label: 'Bugün' },
  { value: '7', label: 'Son 7 gün' },
  { value: '30', label: 'Son 30 gün' },
  { value: 'month', label: 'Bu ay' },
  { value: 'upcoming', label: 'Yaklaşan alışlar' }
]

const normalize = (s) => String(s || '').toLocaleLowerCase('tr-TR')

function SortHeader({ label, field, sort, setSort, className = '' }) {
  const active = sort.field === field
  return (
    <th scope="col" className={cx('px-4 py-3 text-left font-semibold', className)}>
      <button
        type="button"
        onClick={() => setSort({ field, dir: active && sort.dir === 'desc' ? 'asc' : 'desc' })}
        className={cx('inline-flex items-center gap-1 uppercase tracking-wide hover:text-ink', active && 'text-ink')}
      >
        {label}
        <Icon name={active && sort.dir === 'asc' ? 'arrowUp' : 'arrowDown'} className={cx('h-3.5 w-3.5', active ? 'opacity-100' : 'opacity-30')} />
      </button>
    </th>
  )
}

export default function Reservations() {
  const { reservations, currency, loading, lastUpdated } = useAdmin()
  const [mountedAt] = useState(() => Date.now())
  const nowTs = lastUpdated ? lastUpdated.getTime() : mountedAt
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [stateFilter, setStateFilter] = useState('all')
  const [range, setRange] = useState('all')
  const [payment, setPayment] = useState('all')
  const [location, setLocation] = useState('all')
  const [showTest, setShowTest] = useState(false)
  const [sort, setSort] = useState({ field: 'created', dir: 'desc' })
  const searchRef = useRef(null)

  const openId = params.get('order')
  const openReservation = useMemo(() => reservations.find((r) => r.orderId === openId) || null, [reservations, openId])
  const openRow = (id) => setParams((p) => { const n = new URLSearchParams(p); n.set('order', id); return n })
  const closeRow = () => setParams((p) => { const n = new URLSearchParams(p); n.delete('order'); return n })

  // "/" focuses search
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const base = useMemo(() => reservations.filter((r) => showTest || !r.isTest), [reservations, showTest])

  const locations = useMemo(() => {
    const set = new Set(base.map((r) => r.locationLabel).filter(Boolean))
    return [...set].sort((a, b) => a.localeCompare(b, 'tr'))
  }, [base])

  const stateCounts = useMemo(() => {
    const c = { all: base.length, attention: 0, confirmed: 0, resolved: 0 }
    base.forEach((r) => { c[reservationState(r)] += 1 })
    return c
  }, [base])

  const filtered = useMemo(() => {
    const q = normalize(query.trim())
    const today = new Date(nowTs)
    today.setHours(0, 0, 0, 0)
    const todayYmd = toYmd(today)
    const inRange = (r) => {
      if (range === 'all') return true
      if (range === 'upcoming') {
        const d = parseYmd(r.pickupDate)
        return d && d >= today
      }
      const created = new Date(r.createdAt)
      if (range === 'today') return toYmd(created) === todayYmd
      if (range === 'month') return created.getFullYear() === today.getFullYear() && created.getMonth() === today.getMonth()
      return nowTs - created.getTime() <= Number(range) * 86400000
    }
    const rows = base.filter((r) => {
      if (stateFilter !== 'all' && reservationState(r) !== stateFilter) return false
      if (payment !== 'all' && r.paymentMode !== payment) return false
      if (location !== 'all' && r.locationLabel !== location) return false
      if (!inRange(r)) return false
      if (!q) return true
      const hay = normalize([r.orderId, r.externalRezId, customerName(r), customerEmail(r), customerPhone(r), carName(r), pickupPlace(r), r.appliedCoupon?.code].join(' '))
      return hay.includes(q)
    })
    const key = {
      created: (r) => new Date(r.createdAt).getTime() || 0,
      pickup: (r) => `${r.pickupDate} ${r.pickupTime || ''}`,
      total: (r) => Number(r.displayTotalRevenue) || 0,
      customer: (r) => normalize(customerName(r))
    }[sort.field]
    const dir = sort.dir === 'asc' ? 1 : -1
    rows.sort((a, b) => (key(a) > key(b) ? dir : key(a) < key(b) ? -dir : 0))
    if (range === 'upcoming' && sort.field === 'created') rows.sort((a, b) => `${a.pickupDate} ${a.pickupTime}`.localeCompare(`${b.pickupDate} ${b.pickupTime}`))
    return rows
  }, [base, query, stateFilter, range, payment, location, sort, nowTs])

  // Page number belongs to the current filter set: any filter change starts again at page 1
  const filterKey = [query, stateFilter, range, payment, location, showTest].join('|')
  const [pageState, setPageState] = useState({ key: '', page: 1 })
  const page = pageState.key === filterKey ? pageState.page : 1
  const setPage = (fn) => setPageState((ps) => {
    const current = ps.key === filterKey ? ps.page : 1
    return { key: filterKey, page: typeof fn === 'function' ? fn(current) : fn }
  })

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE))
  const pageRows = filtered.slice((page - 1) * PAGE, page * PAGE)
  const totals = useMemo(() => ({
    revenue: filtered.reduce((s, r) => s + (Number(r.displayTotalRevenue) || 0), 0),
    profit: filtered.reduce((s, r) => s + (Number(r.payPartProfit) || 0), 0)
  }), [filtered])
  const fmt = (v) => money(v, currency)
  const activeFilters = [range !== 'all', payment !== 'all', location !== 'all', Boolean(query)].filter(Boolean).length

  const exportCsv = () => {
    const rows = [[
      'Sipariş no', 'Türev rez. no', 'Durum', 'Oluşturulma', 'Müşteri', 'E-posta', 'Telefon', 'Araç', 'Alış tarihi', 'Alış saati',
      'İade tarihi', 'İade saati', 'Lokasyon', 'Gün', 'Ödeme', `Toplam (${currency})`, `Online çekilen (${currency})`, `Teslimde (${currency})`, `Kâr (${currency})`, 'Kupon', 'Not'
    ]]
    filtered.forEach((r) => rows.push([
      r.orderId, r.externalRezId || '', STATE_META[reservationState(r)].label, new Date(r.createdAt).toLocaleString('tr-TR'),
      customerName(r), customerEmail(r), customerPhone(r), carName(r), r.pickupDate, r.pickupTime, r.dropoffDate, r.dropoffTime,
      pickupPlace(r), rentalDays(r), r.paymentMode === 'payFull' ? 'Tam' : 'Kısmi',
      (Number(r.displayTotalRevenue) || 0).toFixed(2), (Number(r.paidAmount) || 0).toFixed(2), (Number(r.remainingAmount) || 0).toFixed(2),
      (Number(r.payPartProfit) || 0).toFixed(2), r.appliedCoupon?.code || '', r.adminNote || ''
    ]))
    downloadCsv(`hwrental-rezervasyonlar-${toYmd(new Date())}.csv`, rows)
  }

  const clearFilters = () => { setQuery(''); setRange('all'); setPayment('all'); setLocation('all') }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <Card className="p-3 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <SearchInput inputRef={searchRef} value={query} onChange={setQuery} placeholder="İsim, e-posta, telefon, sipariş veya Türev no…" className="lg:max-w-md lg:flex-1" />
          <div className="-mx-1 overflow-x-auto px-1">
            <Segmented
              value={stateFilter}
              onChange={setStateFilter}
              options={[
                { value: 'all', label: 'Tümü', count: stateCounts.all },
                { value: 'attention', label: 'İlgilenilmeli', count: stateCounts.attention },
                { value: 'confirmed', label: 'Onaylı', count: stateCounts.confirmed },
                { value: 'resolved', label: 'Çözüldü', count: stateCounts.resolved }
              ]}
            />
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
          <Select value={range} onChange={setRange} label="Tarih" options={RANGES} className="w-full sm:w-[170px]" />
          <Select value={payment} onChange={setPayment} label="Ödeme" options={[{ value: 'all', label: 'Tüm ödemeler' }, { value: 'payPart', label: 'Kısmi ödeme' }, { value: 'payFull', label: 'Tamamı ödendi' }]} className="w-full sm:w-[160px]" />
          <Select value={location} onChange={setLocation} label="Lokasyon" options={[{ value: 'all', label: 'Tüm lokasyonlar' }, ...locations.map((l) => ({ value: l, label: l }))]} className="w-full sm:w-[180px]" />
          <Checkbox checked={showTest} onChange={setShowTest} label="Test kayıtları" />
          {activeFilters > 0 && <Button size="sm" variant="ghost" icon="x" onClick={clearFilters}>Temizle</Button>}
          <div className="ml-auto flex items-center gap-2">
            <Button size="sm" icon="download" onClick={exportCsv} disabled={!filtered.length}>CSV</Button>
          </div>
        </div>
      </Card>

      {/* Summary strip */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 px-1 text-[13px] text-slate-500">
        <span><b className="font-semibold text-ink">{filtered.length}</b> kayıt</span>
        <span>Gelir <b className="font-semibold text-ink tabular-nums">{fmt(totals.revenue)}</b></span>
        <span>Kâr <b className="font-semibold text-emerald-700 tabular-nums">{fmt(totals.profit)}</b></span>
      </div>

      {loading && !lastUpdated ? (
        <Card className="space-y-3 p-4">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-14" />)}</Card>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={base.length ? 'filter' : 'list'}
            title={base.length ? 'Eşleşen kayıt yok' : 'Henüz rezervasyon yok'}
            body={base.length ? 'Arama veya filtreleri değiştirmeyi deneyin.' : 'Online ödeme ile gelen rezervasyonlar burada listelenecek.'}
            action={base.length ? <Button onClick={() => { clearFilters(); setStateFilter('all') }}>Filtreleri temizle</Button> : null}
          />
        </Card>
      ) : (
        <>
          {/* Desktop table */}
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-[13.5px]">
                <thead className="border-b border-slate-200 bg-slate-50/70 text-[12px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <SortHeader label="Müşteri" field="customer" sort={sort} setSort={setSort} />
                    <SortHeader label="Alış" field="pickup" sort={sort} setSort={setSort} />
                    <th scope="col" className="px-4 py-3 text-left font-semibold">Araç · lokasyon</th>
                    <th scope="col" className="px-4 py-3 text-left font-semibold">Ödeme</th>
                    <SortHeader label="Toplam" field="total" sort={sort} setSort={setSort} className="text-right" />
                    <SortHeader label="Oluşturulma" field="created" sort={sort} setSort={setSort} />
                    <th scope="col" className="px-4 py-3 text-left font-semibold">Durum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pageRows.map((r) => {
                    const st = reservationState(r)
                    return (
                      <tr
                        key={r.orderId}
                        onClick={() => openRow(r.orderId)}
                        onKeyDown={(e) => { if (e.key === 'Enter') openRow(r.orderId) }}
                        tabIndex={0}
                        className={cx('cursor-pointer transition-colors hover:bg-slate-50 focus:bg-brand-50/40 focus:outline-none', openId === r.orderId && 'bg-brand-50/50')}
                      >
                        <td className="px-4 py-3">
                          <p className="font-semibold text-ink">{customerName(r)}</p>
                          <p className="max-w-[220px] truncate text-[12.5px] text-slate-500">{customerEmail(r) || customerPhone(r) || r.orderId}</p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <p className="font-medium text-ink">{dateShort(r.pickupDate)} · {r.pickupTime || '10:00'}</p>
                          <p className="text-[12.5px] text-slate-500">{rentalDays(r)} gün · iade {dateShort(r.dropoffDate)}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="max-w-[220px] truncate font-medium text-ink">{carName(r)}</p>
                          <p className="max-w-[220px] truncate text-[12.5px] text-slate-500">{pickupPlace(r)}</p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={r.paymentMode === 'payFull' ? 'violet' : 'blue'}>{r.paymentMode === 'payFull' ? 'Tam' : 'Kısmi'}</Badge>
                          {r.paymentMode !== 'payFull' && Number(r.remainingAmount) > 0 && <p className="mt-1 whitespace-nowrap text-[12px] text-slate-500">teslimde {fmt(r.remainingAmount)}</p>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <p className="font-semibold tabular-nums text-ink">{fmt(r.displayTotalRevenue)}</p>
                          <p className="text-[12px] tabular-nums text-emerald-700">kâr {fmt(r.payPartProfit)}</p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-[12.5px] text-slate-500">{new Date(r.createdAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}<br />{new Date(r.createdAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</td>
                        <td className="px-4 py-3">
                          <Badge tone={STATE_META[st].tone} dot>{STATE_META[st].label}</Badge>
                          {st === 'attention' && <p className="mt-1 max-w-[160px] truncate text-[12px] text-red-600">{problemLabel(r)}</p>}
                          {r.adminNote && <p className="mt-1 flex items-center gap-1 text-[12px] text-slate-500"><Icon name="note" className="h-3.5 w-3.5" />not var</p>}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile cards */}
          <ul className="space-y-2.5 md:hidden">
            {pageRows.map((r) => {
              const st = reservationState(r)
              return (
                <li key={r.orderId}>
                  <button type="button" onClick={() => openRow(r.orderId)} className="w-full rounded-2xl bg-white p-4 text-left ring-1 ring-slate-200/70 active:scale-[0.99]">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-semibold text-ink">{customerName(r)}</p>
                        <p className="truncate text-[12.5px] text-slate-500">{carName(r)} · {pickupPlace(r)}</p>
                      </div>
                      <Badge tone={STATE_META[st].tone} dot>{STATE_META[st].label}</Badge>
                    </div>
                    <div className="mt-3 flex items-end justify-between gap-3">
                      <div className="text-[13px] text-slate-600">
                        <p className="font-medium text-ink">{dateShort(r.pickupDate)} {r.pickupTime} → {dateShort(r.dropoffDate)}</p>
                        <p className="text-[12px] text-slate-500">{rentalDays(r)} gün · {r.paymentMode === 'payFull' ? 'Tamamı ödendi' : 'Kısmi ödeme'}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[15px] font-semibold tabular-nums">{fmt(r.displayTotalRevenue)}</p>
                        <p className="text-[12px] tabular-nums text-emerald-700">kâr {fmt(r.payPartProfit)}</p>
                      </div>
                    </div>
                    {st === 'attention' && <p className="mt-2 rounded-lg bg-red-50 px-2.5 py-1.5 text-[12.5px] text-red-700">{problemLabel(r)}</p>}
                  </button>
                </li>
              )
            })}
          </ul>

          {/* Pagination */}
          {pages > 1 && (
            <div className="flex items-center justify-between px-1">
              <p className="text-[13px] text-slate-500">{(page - 1) * PAGE + 1}–{Math.min(page * PAGE, filtered.length)} / {filtered.length}</p>
              <div className="flex items-center gap-1">
                <IconButton icon="chevronL" label="Önceki sayfa" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} />
                <span className="min-w-[64px] text-center text-[13px] font-semibold tabular-nums">{page} / {pages}</span>
                <IconButton icon="chevronR" label="Sonraki sayfa" onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page === pages} />
              </div>
            </div>
          )}
        </>
      )}

      {openReservation && <ReservationDrawer key={openReservation.orderId} reservation={openReservation} onClose={closeRow} />}
    </div>
  )
}

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAdmin } from '../store'
import { Badge, Card, CardHeader, EmptyState, Icon, Skeleton, Stat } from '../ui'
import { BarChart, BarList } from '../charts'
import {
  STATE_META, carName, customerName, customerPhone, dateShort, money, number, parseYmd, phoneLink,
  pickupPlace, problemLabel, relativeDay, reservationState, timeAgo
} from '../format'

const DAY = 86400000
const MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara']

const sum = (xs, f) => xs.reduce((s, x) => s + (Number(f(x)) || 0), 0)
const pct = (now, before) => (before > 0 ? ((now - before) / before) * 100 : null)

export default function Overview() {
  const { reservations, currency, loading, lastUpdated, coupons } = useAdmin()
  const fmt = (v, compact) => money(v, currency, { compact })
  const [mountedAt] = useState(() => Date.now())
  const nowTs = lastUpdated ? lastUpdated.getTime() : mountedAt

  const data = useMemo(() => {
    const live = reservations.filter((r) => !r.isTest)
    const now = nowTs
    const created = (r) => new Date(r.createdAt).getTime()
    const last30 = live.filter((r) => now - created(r) <= 30 * DAY)
    const prev30 = live.filter((r) => now - created(r) > 30 * DAY && now - created(r) <= 60 * DAY)

    // 12-month series by booking date
    const months = []
    const base = new Date(now)
    base.setDate(1)
    for (let i = 11; i >= 0; i--) {
      const d = new Date(base.getFullYear(), base.getMonth() - i, 1)
      months.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: `${MONTHS[d.getMonth()]}${d.getMonth() === 0 ? ` ${String(d.getFullYear()).slice(2)}` : ''}`, revenue: 0, profit: 0 })
    }
    const idx = new Map(months.map((m, i) => [m.key, i]))
    live.forEach((r) => {
      const d = new Date(r.createdAt)
      const i = idx.get(`${d.getFullYear()}-${d.getMonth()}`)
      if (i !== undefined) {
        months[i].revenue += Number(r.displayTotalRevenue) || 0
        months[i].profit += Number(r.payPartProfit) || 0
      }
    })

    const today = new Date(now)
    today.setHours(0, 0, 0, 0)
    const upcoming = live
      .filter((r) => reservationState(r) !== 'resolved')
      .filter((r) => {
        const d = parseYmd(r.pickupDate)
        return d && d >= today && d - today <= 7 * DAY
      })
      .sort((a, b) => `${a.pickupDate} ${a.pickupTime}`.localeCompare(`${b.pickupDate} ${b.pickupTime}`))

    const attention = live
      .filter((r) => reservationState(r) === 'attention')
      .sort((a, b) => created(b) - created(a))

    const recent = [...live].sort((a, b) => created(b) - created(a)).slice(0, 6)

    const locMap = new Map()
    live.filter((r) => now - created(r) <= 90 * DAY).forEach((r) => {
      const k = r.locationLabel || 'Belirtilmedi'
      const e = locMap.get(k) || { key: k, label: k, value: 0, count: 0 }
      e.value += Number(r.displayTotalRevenue) || 0
      e.count += 1
      locMap.set(k, e)
    })
    const topLocations = [...locMap.values()].sort((a, b) => b.value - a.value).slice(0, 6).map((l) => ({ ...l, meta: `${l.count} rez.` }))

    return {
      revenue: sum(last30, (r) => r.displayTotalRevenue),
      revenuePrev: sum(prev30, (r) => r.displayTotalRevenue),
      profit: sum(last30, (r) => r.payPartProfit),
      profitPrev: sum(prev30, (r) => r.payPartProfit),
      count: last30.length,
      countPrev: prev30.length,
      collected: sum(last30, (r) => r.paidAmount),
      dueAtPickup: sum(last30, (r) => r.remainingAmount),
      months, upcoming, attention, recent, topLocations,
      total: live.length
    }
  }, [reservations, nowTs])

  const activeCoupons = coupons.filter((c) => c.isActive && (c.usedCount || 0) < (c.maxUsage || 0)).length

  if (loading && !lastUpdated) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}</div>
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    )
  }

  const greeting = (() => {
    const h = new Date().getHours()
    return h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar'
  })()

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[13px] font-medium text-slate-500">{new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h2 className="mt-0.5 text-[24px] font-semibold tracking-tight">{greeting} 👋</h2>
        </div>
        <p className="text-[13px] text-slate-500">Son 30 gün, önceki 30 günle karşılaştırmalı</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Toplam gelir" value={fmt(data.revenue)} icon="wallet" delta={pct(data.revenue, data.revenuePrev)} hint="kira + ekler, müşteri toplamı" />
        <Stat label="Kârımız" value={fmt(data.profit)} icon="trend" tone="green" delta={pct(data.profit, data.profitPrev)} hint={data.revenue > 0 ? `marj %${((data.profit / data.revenue) * 100).toFixed(1)}` : 'komisyon + koruma'} />
        <Stat label="Rezervasyon" value={number(data.count)} icon="calendar" tone="violet" delta={pct(data.count, data.countPrev)} hint={`toplam ${number(data.total)}`} />
        <Stat label="Tahsilat" value={fmt(data.collected)} icon="check" tone="amber" hint={`${fmt(data.dueAtPickup)} teslimde alınacak`} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Chart */}
        <Card className="xl:col-span-2">
          <CardHeader
            title="Gelir ve kâr"
            subtitle="Son 12 ay, rezervasyon tarihine göre"
            action={<Link to="/admin/finance" className="text-[13px] font-semibold text-brand hover:underline">Finans detayı →</Link>}
          />
          <div className="mt-2 flex gap-4 px-5 text-[12.5px] text-slate-500">
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-brand" />Gelir</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />Kâr</span>
          </div>
          <div className="px-3 pb-3">
            <BarChart
              labels={data.months.map((m) => m.label)}
              series={[{ label: 'Gelir', values: data.months.map((m) => m.revenue) }, { label: 'Kâr', values: data.months.map((m) => m.profit) }]}
              format={(v, axis) => money(v, currency, { compact: axis })}
            />
          </div>
        </Card>

        {/* Needs attention */}
        <Card className="flex flex-col">
          <CardHeader
            title="İlgilenilmesi gerekenler"
            subtitle="Ödemesi alınmış ama Türev'e düşmemiş kayıtlar"
            action={data.attention.length > 0 && <Badge tone="red" dot>{data.attention.length}</Badge>}
          />
          {data.attention.length === 0 ? (
            <EmptyState icon="check" title="Her şey yolunda" body="Türev'e aktarılmayı bekleyen kayıt yok." />
          ) : (
            <ul className="mt-3 flex-1 divide-y divide-slate-100 px-2 pb-2">
              {data.attention.slice(0, 5).map((r) => (
                <li key={r.orderId}>
                  <Link to={`/admin/reservations?order=${encodeURIComponent(r.orderId)}`} className="flex items-start gap-3 rounded-xl px-3 py-3 transition hover:bg-slate-50">
                    <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-red-50 text-red-600"><Icon name="alert" className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-semibold text-ink">{customerName(r)}</span>
                      <span className="block truncate text-[12.5px] text-red-600">{problemLabel(r)}</span>
                      <span className="block text-[12px] text-slate-500">{timeAgo(r.createdAt)} · {fmt(r.displayTotalRevenue)}</span>
                    </span>
                    <Icon name="chevronR" className="mt-2 h-4 w-4 text-slate-300" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Upcoming pickups */}
        <Card className="xl:col-span-2">
          <CardHeader title="Yaklaşan teslimler" subtitle="Önümüzdeki 7 gün" action={<Badge tone="blue">{data.upcoming.length}</Badge>} />
          {data.upcoming.length === 0 ? (
            <EmptyState icon="calendar" title="Bu hafta teslim yok" body="Önümüzdeki 7 gün içinde alınacak araç görünmüyor." />
          ) : (
            <ul className="mt-3 divide-y divide-slate-100 px-2 pb-2">
              {data.upcoming.slice(0, 8).map((r) => {
                const tel = phoneLink(customerPhone(r))
                return (
                  <li key={r.orderId} className="flex items-center gap-3 rounded-xl px-3 py-3">
                    <div className="w-[68px] shrink-0 text-center">
                      <p className="text-[12px] font-semibold text-brand">{relativeDay(r.pickupDate)}</p>
                      <p className="text-[15px] font-semibold tabular-nums text-ink">{r.pickupTime || '10:00'}</p>
                    </div>
                    <Link to={`/admin/reservations?order=${encodeURIComponent(r.orderId)}`} className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-ink hover:text-brand">{customerName(r)}</p>
                      <p className="truncate text-[12.5px] text-slate-500">{carName(r)} · {pickupPlace(r)}</p>
                    </Link>
                    <Badge tone={STATE_META[reservationState(r)].tone} className="hidden sm:inline-flex">{STATE_META[reservationState(r)].label}</Badge>
                    {tel && (
                      <a href={tel} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-500 ring-1 ring-slate-200 hover:bg-slate-50 hover:text-ink" aria-label={`${customerName(r)} ara`}>
                        <Icon name="phone" className="h-4 w-4" />
                      </a>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        {/* Top locations */}
        <Card>
          <CardHeader title="En iyi lokasyonlar" subtitle="Son 90 gün, gelire göre" />
          <div className="px-3 pb-4 pt-3">
            <BarList items={data.topLocations} format={(v) => money(v, currency, { compact: true })} empty="Henüz rezervasyon yok" />
          </div>
          <div className="mx-5 mb-5 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-[13px]">
            <span className="text-slate-500">Aktif kupon</span>
            <Link to="/admin/coupons" className="font-semibold text-ink hover:text-brand">{activeCoupons} →</Link>
          </div>
        </Card>
      </div>

      {/* Recent */}
      <Card>
        <CardHeader title="Son rezervasyonlar" action={<Link to="/admin/reservations" className="text-[13px] font-semibold text-brand hover:underline">Tümü →</Link>} />
        {data.recent.length === 0 ? (
          <EmptyState icon="list" title="Henüz rezervasyon yok" body="Online ödeme ile gelen rezervasyonlar burada görünecek." />
        ) : (
          <ul className="mt-3 grid grid-cols-1 gap-2 px-3 pb-4 md:grid-cols-2 xl:grid-cols-3">
            {data.recent.map((r) => {
              const st = reservationState(r)
              return (
                <li key={r.orderId}>
                  <Link to={`/admin/reservations?order=${encodeURIComponent(r.orderId)}`} className="flex items-center gap-3 rounded-xl px-3 py-3 ring-1 ring-slate-100 transition hover:bg-slate-50 hover:ring-slate-200">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-[13px] font-bold text-slate-600">
                      {customerName(r).split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-semibold text-ink">{customerName(r)}</span>
                      <span className="block truncate text-[12.5px] text-slate-500">{dateShort(r.pickupDate)} – {dateShort(r.dropoffDate)} · {carName(r)}</span>
                    </span>
                    <span className="text-right">
                      <span className="block text-[13.5px] font-semibold tabular-nums">{fmt(r.displayTotalRevenue)}</span>
                      <Badge tone={STATE_META[st].tone} className="mt-1">{STATE_META[st].label}</Badge>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </div>
  )
}

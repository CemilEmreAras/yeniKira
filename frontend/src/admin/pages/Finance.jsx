import { useEffect, useMemo, useState } from 'react'
import { useAdmin } from '../store'
import { adminApi } from '../api'
import { Button, Card, CardHeader, Checkbox, EmptyState, Segmented, Select, Skeleton, Stat, cx, inputClass } from '../ui'
import { BarChart, BarList, Donut } from '../charts'
import { downloadCsv, money, number, percent, toYmd } from '../format'

const PERIODS = [
  { value: 'monthly', label: 'Aylık' },
  { value: 'quarterly', label: 'Çeyreklik' },
  { value: 'yearly', label: 'Yıllık' }
]

const QUICK = [
  { key: 'all', label: 'Tümü' },
  { key: 'ytd', label: 'Bu yıl' },
  { key: '90', label: 'Son 90 gün' },
  { key: '30', label: 'Son 30 gün' }
]

const rangeFor = (key) => {
  const end = new Date()
  if (key === 'all') return { startDate: '', endDate: '' }
  if (key === 'ytd') return { startDate: `${end.getFullYear()}-01-01`, endDate: toYmd(end) }
  const start = new Date()
  start.setDate(start.getDate() - Number(key))
  return { startDate: toYmd(start), endDate: toYmd(end) }
}

export default function Finance() {
  const { currency, handleError, lastUpdated } = useAdmin()
  const [period, setPeriod] = useState('monthly')
  const [region, setRegion] = useState('ALL')
  const [location, setLocation] = useState('ALL')
  const [status, setStatus] = useState('ALL')
  const [dates, setDates] = useState({ startDate: '', endDate: '' })
  const [quick, setQuick] = useState('all')
  const [excludeTest, setExcludeTest] = useState(true)
  const [tab, setTab] = useState('period')
  const [result, setResult] = useState({ key: null, data: null })

  const query = useMemo(() => ({
    period, region, location, status, ...dates, excludeTest: excludeTest ? 'true' : 'false', displayCurrency: currency
  }), [period, region, location, status, dates, excludeTest, currency])
  const queryKey = `${JSON.stringify(query)}|${lastUpdated ? lastUpdated.getTime() : 0}`

  useEffect(() => {
    let cancelled = false
    adminApi.analytics(query)
      .then((res) => { if (!cancelled) setResult({ key: queryKey, data: res }) })
      .catch((err) => {
        if (cancelled) return
        handleError(err, 'Finans verileri yüklenemedi.')
        setResult((r) => ({ ...r, key: queryKey }))
      })
    return () => { cancelled = true }
  }, [query, queryKey, handleError])

  const data = result.data
  const loading = result.key !== queryKey

  const fmt = (v, compact) => money(v, currency, { compact })
  const s = data?.summary || {}
  const regions = data?.filters?.regions || []
  const locations = data?.filters?.locations || []

  const rows = useMemo(() => {
    if (!data) return []
    if (tab === 'region') return data.byRegion.map((r) => ({ key: r.regionId, ...r, label: r.regionLabel }))
    if (tab === 'location') return data.byLocation.map((r) => ({ key: `${r.locationLabel}-${r.regionId}`, ...r, label: r.locationLabel, sub: r.regionLabel }))
    return [...data.timeSeries].reverse().map((r) => ({ key: r.key, ...r }))
  }, [data, tab])

  const exportCsv = () => {
    if (!data) return
    const out = [[`HW Rental finans raporu (${currency})`], []]
    out.push(['Dönem', 'Rezervasyon', 'Başarılı', 'Hatalı', 'Gelir', 'Kâr', 'Marj %'])
    data.timeSeries.forEach((r) => out.push([r.label, r.count, r.successCount, r.errorCount, r.totalRevenue.toFixed(2), r.payPartProfit.toFixed(2), r.profitMargin]))
    out.push([], ['Lokasyon', 'Bölge', 'Rezervasyon', 'Gelir', 'Kâr', 'Kâr payı %'])
    data.byLocation.forEach((r) => out.push([r.locationLabel, r.regionLabel, r.count, r.totalRevenue.toFixed(2), r.payPartProfit.toFixed(2), r.profitShare]))
    downloadCsv(`hwrental-finans-${period}-${toYmd(new Date())}.csv`, out)
  }

  const setQuickRange = (k) => { setQuick(k); setDates(rangeFor(k)) }
  const reset = () => { setRegion('ALL'); setLocation('ALL'); setStatus('ALL'); setQuickRange('all') }
  const hasFilters = region !== 'ALL' || location !== 'ALL' || status !== 'ALL' || dates.startDate || dates.endDate

  return (
    <div className="space-y-5">
      {/* Filters */}
      <Card className="p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented value={period} onChange={setPeriod} options={PERIODS} />
          <div className="flex flex-wrap gap-1">
            {QUICK.map((q) => (
              <button key={q.key} type="button" onClick={() => setQuickRange(q.key)}
                className={cx('h-8 rounded-lg px-3 text-[13px] font-semibold transition', quick === q.key ? 'bg-ink text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-ink')}>
                {q.label}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button size="sm" icon="download" onClick={exportCsv} disabled={!data}>CSV</Button>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Select value={region} onChange={(v) => { setRegion(v); setLocation('ALL') }} label="Bölge"
            options={[{ value: 'ALL', label: 'Tüm bölgeler' }, ...regions.map((r) => ({ value: r.id, label: r.label }))]} className="w-[200px]" />
          <Select value={location} onChange={setLocation} label="Lokasyon"
            options={[{ value: 'ALL', label: 'Tüm lokasyonlar' }, ...locations.map((l) => ({ value: l.name, label: l.name }))]} className="w-[190px]" />
          <Select value={status} onChange={setStatus} label="Durum"
            options={[{ value: 'ALL', label: 'Tüm durumlar' }, { value: 'SUCCESS', label: 'Türev onaylı' }, { value: 'TURVE_ERROR', label: 'Türev hatalı' }]} className="w-[160px]" />
          <label className="flex items-center gap-1.5 text-[13px] text-slate-500">
            <span className="sr-only">Başlangıç</span>
            <input type="date" value={dates.startDate} max={dates.endDate || undefined} onChange={(e) => { setQuick(''); setDates((d) => ({ ...d, startDate: e.target.value })) }} className={cx(inputClass, 'w-[150px]')} />
            –
            <span className="sr-only">Bitiş</span>
            <input type="date" value={dates.endDate} min={dates.startDate || undefined} onChange={(e) => { setQuick(''); setDates((d) => ({ ...d, endDate: e.target.value })) }} className={cx(inputClass, 'w-[150px]')} />
          </label>
          <Checkbox checked={excludeTest} onChange={setExcludeTest} label={`Test kayıtlarını hariç tut${data?.excludedTestCount ? ` (${data.excludedTestCount})` : ''}`} />
          {hasFilters && <Button size="sm" variant="ghost" icon="x" onClick={reset}>Sıfırla</Button>}
        </div>
      </Card>

      {loading && !data ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}</div>
      ) : !data || s.totalReservations === 0 ? (
        <Card><EmptyState icon="chart" title="Bu filtrelerle veri yok" body="Tarih aralığını genişletmeyi veya filtreleri sıfırlamayı deneyin." action={hasFilters ? <Button onClick={reset}>Filtreleri sıfırla</Button> : null} /></Card>
      ) : (
        <>
          <div className={cx('grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4 transition-opacity', loading && 'opacity-60')}>
            <Stat label="Toplam gelir" value={fmt(s.totalRevenue)} icon="wallet" hint={`rezervasyon başı ${fmt(s.avgRevenuePerRes)}`} />
            <Stat label="Kârımız" value={fmt(s.payPartProfit)} icon="trend" tone="green" hint={`rezervasyon başı ${fmt(s.avgProfitPerRes)}`} />
            <Stat label="Kâr marjı" value={percent(s.profitMargin)} icon="chart" tone="violet">
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-violet-500" style={{ width: `${Math.min(100, Math.max(2, s.profitMargin))}%` }} />
              </div>
            </Stat>
            <Stat label="Rezervasyon" value={number(s.totalReservations)} icon="calendar" tone="amber" hint={`${number(s.successCount)} onaylı · ${number(s.errorCount)} hatalı`} />
          </div>

          <Card>
            <CardHeader title="Gelir ve kâr" subtitle={PERIODS.find((p) => p.value === period)?.label + ' dağılım'} />
            <div className="mt-2 flex gap-4 px-5 text-[12.5px] text-slate-500">
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-brand" />Gelir</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />Kâr</span>
            </div>
            <div className="px-3 pb-3">
              <BarChart
                height={300}
                labels={data.timeSeries.map((t) => t.label.replace(/\s*\(.*\)$/, ''))}
                series={[{ label: 'Gelir', values: data.timeSeries.map((t) => t.totalRevenue) }, { label: 'Kâr', values: data.timeSeries.map((t) => t.payPartProfit) }]}
                format={(v, axis) => fmt(v, axis)}
              />
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
            <Card className="xl:col-span-2">
              <CardHeader title="Bölgelere göre kâr" subtitle="Bölgeye tıklayarak filtreleyin" />
              <div className="p-5">
                <Donut items={data.byRegion.map((r) => ({ key: r.regionId, label: r.regionLabel, value: r.payPartProfit }))} format={(v) => fmt(v, true)} />
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {data.byRegion.map((r) => (
                    <button key={r.regionId} type="button" onClick={() => { setRegion(region === r.regionId ? 'ALL' : r.regionId); setLocation('ALL') }}
                      className={cx('rounded-full px-3 py-1 text-[12.5px] font-semibold ring-1 transition', region === r.regionId ? 'bg-brand text-white ring-brand' : 'text-slate-600 ring-slate-200 hover:bg-slate-50')}>
                      {r.regionLabel}
                    </button>
                  ))}
                </div>
              </div>
            </Card>
            <Card className="xl:col-span-3">
              <CardHeader title="Lokasyonlar" subtitle="Gelire göre sıralı · tıklayarak filtreleyin" />
              <div className="max-h-[360px] overflow-y-auto px-3 pb-4 pt-3">
                <BarList
                  items={data.byLocation.map((l) => ({ key: l.locationLabel, label: l.locationLabel, value: l.totalRevenue, meta: `${l.count} rez. · kâr ${fmt(l.payPartProfit, true)}` }))}
                  format={(v) => fmt(v, true)}
                  selected={location !== 'ALL' ? location : undefined}
                  onSelect={(k) => setLocation(location === k ? 'ALL' : k)}
                />
              </div>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
              <h2 className="text-[15px] font-semibold tracking-tight">Döküm</h2>
              <Segmented size="sm" value={tab} onChange={setTab} options={[{ value: 'period', label: 'Dönem' }, { value: 'region', label: 'Bölge' }, { value: 'location', label: 'Lokasyon' }]} />
            </div>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[640px] text-[13.5px]">
                <thead className="border-y border-slate-200 bg-slate-50/70 text-[12px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 text-left font-semibold">{tab === 'period' ? 'Dönem' : tab === 'region' ? 'Bölge' : 'Lokasyon'}</th>
                    <th className="px-4 py-3 text-right font-semibold">Rezervasyon</th>
                    <th className="px-4 py-3 text-right font-semibold">Gelir</th>
                    <th className="px-4 py-3 text-right font-semibold">Kâr</th>
                    <th className="px-4 py-3 text-right font-semibold">Marj</th>
                    <th className="px-5 py-3 text-right font-semibold">Kâr payı</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r) => (
                    <tr key={r.key} className="hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <p className="font-medium text-ink">{r.label}</p>
                        {r.sub && <p className="text-[12px] text-slate-500">{r.sub}</p>}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{number(r.count)}{r.errorCount > 0 && <span className="ml-1 text-[12px] text-red-600">({r.errorCount} hatalı)</span>}</td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums">{fmt(r.totalRevenue)}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-emerald-700">{fmt(r.payPartProfit)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{percent(r.profitMargin)}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{percent(r.profitShare)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-semibold">
                  <tr>
                    <td className="px-5 py-3">Toplam</td>
                    <td className="px-4 py-3 text-right tabular-nums">{number(s.totalReservations)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{fmt(s.totalRevenue)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-emerald-700">{fmt(s.payPartProfit)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{percent(s.profitMargin)}</td>
                    <td className="px-5 py-3 text-right tabular-nums">%100</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Card>
          <p className="px-1 text-[12.5px] leading-relaxed text-slate-500">
            Kâr: kısmi ödemelerde online alınan ön ödeme, tam ödemelerde %10 komisyon + koruma ve esnek iptal ücretleri, kupon indirimi düşülerek.
            Tutarlar seçilen para birimine güncel kurla çevrilir.
          </p>
        </>
      )}
    </div>
  )
}

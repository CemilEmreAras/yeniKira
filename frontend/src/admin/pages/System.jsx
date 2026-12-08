import { useAdmin } from '../store'
import { Badge, Card, CardHeader, Icon, Skeleton, cx } from '../ui'

export default function System() {
  const { health, reservations, coupons, lastUpdated } = useAdmin()
  if (!health) return <Skeleton className="h-96 rounded-2xl" />

  const required = health.checks.filter((c) => c.required)
  const done = required.filter((c) => c.ok).length
  const ready = done === required.length
  const tests = reservations.filter((r) => r.isTest).length

  return (
    <div className="space-y-5">
      <Card className={cx('overflow-hidden', ready ? 'ring-emerald-200' : 'ring-amber-200')}>
        <div className={cx('flex flex-wrap items-center gap-4 p-5', ready ? 'bg-emerald-50' : 'bg-amber-50')}>
          <span className={cx('grid h-12 w-12 place-items-center rounded-2xl', ready ? 'bg-emerald-500 text-white' : 'bg-amber-400 text-white')}>
            <Icon name={ready ? 'check' : 'alert'} className="h-6 w-6" strokeWidth={2.2} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[17px] font-semibold text-ink">{ready ? 'Site canlı ödeme almaya hazır' : 'Online ödeme için eksikler var'}</p>
            <p className="text-[13.5px] text-slate-600">{done} / {required.length} zorunlu ayar tamam · ortam: {health.environment}</p>
          </div>
          <div className="w-full sm:w-48">
            <div className="h-2 overflow-hidden rounded-full bg-white">
              <div className={cx('h-full rounded-full', ready ? 'bg-emerald-500' : 'bg-amber-400')} style={{ width: `${(done / required.length) * 100}%` }} />
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Canlıya çıkış kontrol listesi" subtitle="Bu değerler Vercel → yenikira-be → Settings → Environment Variables altında girilir. Değerler burada asla gösterilmez." />
        <ul className="mt-3 divide-y divide-slate-100 px-2 pb-2">
          {health.checks.map((c) => (
            <li key={c.key} className="flex items-start gap-3 px-3 py-3.5">
              <span className={cx('mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full', c.ok ? 'bg-emerald-100 text-emerald-600' : c.required ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-500')}>
                <Icon name={c.ok ? 'check' : c.required ? 'x' : 'alert'} className="h-4 w-4" strokeWidth={2.4} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-[14.5px] font-semibold text-ink">
                  {c.label}
                  {!c.required && <Badge tone="slate">önerilen</Badge>}
                  {c.key === 'database' && c.configured && !c.ok && <Badge tone="red">bağlanamıyor</Badge>}
                </p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-slate-500">{c.hint}</p>
              </div>
              <Badge tone={c.ok ? 'green' : c.required ? 'red' : 'slate'}>{c.ok ? 'Tamam' : 'Eksik'}</Badge>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="p-5">
          <p className="text-[13px] text-slate-500">Türev bağlantısı</p>
          <p className="mt-1 text-[18px] font-semibold">{health.turevMode === 'live' ? 'Canlı' : 'Örnek veri'}</p>
          <p className="mt-1 text-[12.5px] text-slate-500">{health.turevMode === 'live' ? 'Araçlar ve rezervasyonlar gerçek Türev hesabından.' : 'Hesap gelene kadar sahte araç verisi gösteriliyor; rezervasyonlar Türev’e gitmiyor.'}</p>
        </Card>
        <Card className="p-5">
          <p className="text-[13px] text-slate-500">Veritabanı</p>
          <p className="mt-1 text-[18px] font-semibold">{health.dbConnected ? 'Bağlı' : 'Bağlı değil'}</p>
          <p className="mt-1 text-[12.5px] text-slate-500">{health.dbConnected ? 'Rezervasyonlar ve kuponlar kalıcı olarak saklanıyor.' : 'Kayıtlar sunucu yeniden başlayınca kaybolabilir.'}</p>
        </Card>
        <Card className="p-5">
          <p className="text-[13px] text-slate-500">Kayıtlar</p>
          <p className="mt-1 text-[18px] font-semibold">{reservations.length} rezervasyon · {coupons.length} kupon</p>
          <p className="mt-1 text-[12.5px] text-slate-500">{tests ? `${tests} test kaydı listelerde gizli tutuluyor.` : 'Test kaydı yok.'}{lastUpdated ? ` Son güncelleme ${lastUpdated.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}.` : ''}</p>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="text-[15px] font-semibold">Güvenlik notları</h2>
        <ul className="mt-3 space-y-2 text-[13.5px] leading-relaxed text-slate-600">
          <li className="flex gap-2"><Icon name="shield" className="mt-0.5 h-4 w-4 shrink-0 text-brand" />Yönetici anahtarı yalnızca bu tarayıcı sekmesinde tutulur; ortak bilgisayarda işiniz bitince çıkış yapın.</li>
          <li className="flex gap-2"><Icon name="shield" className="mt-0.5 h-4 w-4 shrink-0 text-brand" />5 hatalı denemeden sonra giriş 15 dakika kilitlenir.</li>
          <li className="flex gap-2"><Icon name="shield" className="mt-0.5 h-4 w-4 shrink-0 text-brand" />Anahtarı değiştirmek için Vercel’de ADMIN_SECRET_KEY değerini güncelleyip yeniden yayınlayın.</li>
        </ul>
      </Card>
    </div>
  )
}

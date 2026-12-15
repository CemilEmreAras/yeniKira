import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { adminApi } from '../api'
import { Badge, Button, Card, ConfirmDialog, EmptyState, Icon, SearchInput, Segmented, Skeleton, Stat, useToast } from '../ui'
import { dateTime, number } from '../format'

const MAX_BYTES = 4 * 1024 * 1024

const apiBase = () => (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')
const publicPdfUrl = (key) => {
  const base = apiBase()
  return `${base.endsWith('/api') ? base : `${base}/api`}/rental-terms/${encodeURIComponent(key)}.pdf`
}

const sizeText = (bytes) => {
  const n = Number(bytes) || 0
  if (n >= 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
  return `${Math.max(1, Math.round(n / 1024))} KB`
}

function CountryRow({ item, busy, onUpload, onDelete }) {
  const inputRef = useRef(null)
  const doc = item.document
  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${doc ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
          <Icon name={doc ? 'file' : 'globe'} className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-[14.5px] font-semibold text-ink">
            {item.country}
            {doc ? <Badge tone="green" dot>PDF var</Badge> : item.locationCount != null && <Badge tone="amber" dot>PDF yok</Badge>}
            {item.locationCount == null && <Badge tone="slate">Sistemde yok</Badge>}
          </p>
          <p className="mt-0.5 truncate text-[12.5px] text-slate-500">
            {item.locationCount != null && <>{number(item.locationCount)} lokasyon</>}
            {doc && <>{item.locationCount != null && ' · '}{doc.fileName} · {sizeText(doc.size)} · {dateTime(doc.updatedAt)}</>}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {doc && (
          <a href={publicPdfUrl(item.key)} target="_blank" rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50">
            <Icon name="eye" className="h-4 w-4" />Görüntüle
          </a>
        )}
        {item.locationCount != null && (
          <>
            <input ref={inputRef} type="file" accept="application/pdf,.pdf" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onUpload(item, f) }} />
            <Button size="sm" variant={doc ? 'secondary' : 'primary'} icon="upload" loading={busy} onClick={() => inputRef.current?.click()}>
              {doc ? 'Değiştir' : 'PDF yükle'}
            </Button>
          </>
        )}
        {doc && (
          <Button size="sm" variant="ghost" icon="trash" aria-label={`${item.country} PDF'ini sil`} onClick={() => onDelete(item)} disabled={busy}>
            Sil
          </Button>
        )}
      </div>
    </li>
  )
}

export default function RentalTerms() {
  const toast = useToast()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [busyKey, setBusyKey] = useState('')
  const [toDelete, setToDelete] = useState(null)

  const load = useCallback(async () => {
    try {
      setError('')
      setData(await adminApi.rentalTerms())
    } catch (e) {
      setError(e.message)
    }
  }, [])

  useEffect(() => {
    const id = setTimeout(load, 0)
    return () => clearTimeout(id)
  }, [load])

  const all = useMemo(() => {
    if (!data) return []
    const orphans = (data.orphans || []).map((d) => ({ key: d.key, country: d.country, locationCount: null, document: d }))
    return [...(data.countries || []), ...orphans]
  }, [data])

  const counts = useMemo(() => ({
    total: (data?.countries || []).length,
    withDoc: (data?.countries || []).filter((c) => c.document).length,
    orphans: (data?.orphans || []).length
  }), [data])

  const list = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr')
    return all
      .filter((c) => (filter === 'missing' ? !c.document : filter === 'done' ? Boolean(c.document) : true))
      .filter((c) => !q || c.country.toLocaleLowerCase('tr').includes(q))
  }, [all, filter, query])

  const upload = async (item, file) => {
    if (file.type && file.type !== 'application/pdf') return toast.error('Yalnızca PDF dosyası yüklenebilir.')
    if (file.size > MAX_BYTES) return toast.error('Dosya çok büyük (en fazla 4 MB).')
    setBusyKey(item.key)
    try {
      await adminApi.uploadRentalTerms({ key: item.key, country: item.country, file })
      toast.success(`${item.country} kiralama koşulları yüklendi.`)
      await load()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusyKey('')
    }
  }

  const doDelete = async () => {
    const item = toDelete
    setBusyKey(item.key)
    try {
      await adminApi.deleteRentalTerms(item.key)
      toast.success(`${item.country} PDF'i silindi.`)
      await load()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusyKey('')
      setToDelete(null)
    }
  }

  if (!data && !error) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-80" />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <Stat label="Sistemdeki ülke" value={number(counts.total)} icon="globe" />
        <Stat label="PDF yüklenen" value={number(counts.withDoc)} icon="file" tone="green" />
        <Stat label="PDF bekleyen" value={number(counts.total - counts.withDoc)} icon="clock" tone="amber" />
      </div>

      {error && (
        <Card className="flex items-center gap-3 p-4 text-[13.5px] text-red-700">
          <Icon name="alert" className="h-5 w-5" />{error}
          <Button size="sm" className="ml-auto" onClick={load}>Tekrar dene</Button>
        </Card>
      )}
      {data?.storage === 'unavailable' && (
        <Card className="p-4 text-[13.5px] leading-relaxed text-amber-800 ring-amber-200">
          <strong>Veritabanı bağlı değil.</strong> PDF dosyaları veritabanında saklanır; sunucuya <code>MONGODB_URI</code> tanımlanana kadar yükleme yapılamaz.
        </Card>
      )}
      {data?.locationsError && (
        <Card className="p-4 text-[13.5px] text-amber-800">{data.locationsError} Ülke listesi eksik olabilir.</Card>
      )}

      <Card className="flex flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-center">
        <SearchInput value={query} onChange={setQuery} placeholder="Ülke ara…" className="lg:max-w-xs lg:flex-1" />
        <div className="-mx-1 overflow-x-auto px-1">
          <Segmented value={filter} onChange={setFilter} options={[
            { value: 'all', label: 'Tümü', count: all.length },
            { value: 'missing', label: 'PDF yok', count: counts.total - counts.withDoc },
            { value: 'done', label: 'PDF var', count: counts.withDoc + counts.orphans }
          ]} />
        </div>
        <p className="text-[12.5px] text-slate-500 lg:ml-auto">Ülkeler kiralama sisteminden gelir · PDF, en fazla 4 MB</p>
      </Card>

      <Card className="overflow-hidden">
        {list.length === 0 ? (
          <EmptyState icon="globe" title={all.length ? 'Eşleşen ülke yok' : 'Kiralama sisteminden ülke gelmedi'}
            body={all.length ? 'Filtreyi veya aramayı değiştirin.' : 'Lokasyonlar alınınca ülkeler burada listelenir.'} />
        ) : (
          <ul className="divide-y divide-slate-100">
            {list.map((item) => (
              <CountryRow key={item.key} item={item} busy={busyKey === item.key} onUpload={upload} onDelete={setToDelete} />
            ))}
          </ul>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(toDelete)}
        tone="danger"
        title={`${toDelete?.country || ''} PDF'i silinsin mi?`}
        body="Müşteriler bu ülkedeki araçlarda kiralama koşullarını göremez. İstediğiniz zaman yeniden yükleyebilirsiniz."
        confirmLabel="Sil"
        loading={Boolean(busyKey)}
        onConfirm={doDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}

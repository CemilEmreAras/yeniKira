import { useMemo, useState } from 'react'
import { useAdmin } from '../store'
import {
  Badge, Button, Card, ConfirmDialog, CopyButton, Drawer, EmptyState, Field, Icon, IconButton, SearchInput,
  Segmented, Stat, Toggle, cx, inputClass
} from '../ui'
import { dateShort, dateTime, money, number, toYmd } from '../format'

const couponState = (c) => {
  if (c.expiresAt && new Date(c.expiresAt) < new Date()) return 'expired'
  if ((c.usedCount || 0) >= (c.maxUsage || 0)) return 'used'
  if (!c.isActive) return 'paused'
  return 'active'
}
const STATE = {
  active: { label: 'Aktif', tone: 'green' },
  paused: { label: 'Durduruldu', tone: 'slate' },
  used: { label: 'Tükendi', tone: 'amber' },
  expired: { label: 'Süresi doldu', tone: 'red' }
}

const discountText = (c) => (c.discountType === 'percentage' ? `%${Number(c.discountValue)}` : money(c.discountValue, 'EUR', { compact: true }))

const daysLeft = (iso) => {
  if (!iso) return null
  return Math.ceil((new Date(iso) - new Date()) / 86400000)
}

function CouponCard({ c, onToggle, onDelete, onHistory }) {
  const st = couponState(c)
  const used = c.usedCount || 0
  const max = c.maxUsage || 1
  const left = daysLeft(c.expiresAt)
  const history = c.usageHistory || []
  return (
    <Card className={cx('flex overflow-hidden', st !== 'active' && 'opacity-[0.85]')}>
      <div className={cx('relative flex w-[96px] shrink-0 flex-col items-center justify-center text-white', st === 'active' ? 'bg-brand' : 'bg-slate-400')}>
        <span className="text-[24px] font-bold leading-none tracking-tight">{discountText(c)}</span>
        <span className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-white/80">indirim</span>
        {/* ticket notches */}
        <span className="absolute -right-2 -top-2 h-4 w-4 rounded-full bg-slate-50" />
        <span className="absolute -bottom-2 -right-2 h-4 w-4 rounded-full bg-slate-50" />
      </div>
      <div className="min-w-0 flex-1 border-l-2 border-dashed border-slate-200 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1">
            <span className="truncate font-mono text-[15px] font-bold tracking-wide text-ink">{c.code}</span>
            <CopyButton text={c.code} label="Kodu kopyala" />
          </div>
          <Badge tone={STATE[st].tone} dot>{STATE[st].label}</Badge>
        </div>
        <div className="mt-3">
          <div className="flex justify-between text-[12.5px] text-slate-500">
            <span>Kullanım</span>
            <span className="font-semibold tabular-nums text-ink">{used} / {max}</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className={cx('h-full rounded-full', used >= max ? 'bg-amber-500' : 'bg-brand')} style={{ width: `${Math.min(100, (used / max) * 100)}%` }} />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-slate-500">
          <span>Min. {Number(c.minAmount) > 0 ? money(c.minAmount, 'EUR', { compact: true }) : 'yok'}</span>
          <span className={cx(left !== null && left <= 7 && left >= 0 && 'font-semibold text-amber-600')}>
            {c.expiresAt ? (left < 0 ? `${dateShort(c.expiresAt)} bitti` : left === 0 ? 'Bugün bitiyor' : `${left} gün kaldı`) : 'Süresiz'}
          </span>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <label className="flex items-center gap-2 text-[13px] font-medium text-slate-600">
            <Toggle checked={Boolean(c.isActive)} onChange={(v) => onToggle(c, v)} disabled={st === 'used' || st === 'expired'} label={`${c.code} aktif`} />
            {c.isActive ? 'Açık' : 'Kapalı'}
          </label>
          <div className="flex items-center gap-1">
            {history.length > 0 && <Button size="sm" variant="ghost" icon="clock" onClick={() => onHistory(c)}>{history.length}</Button>}
            <IconButton icon="trash" label={`${c.code} kuponunu sil`} onClick={() => onDelete(c)} className="hover:bg-red-50 hover:text-red-600" />
          </div>
        </div>
      </div>
    </Card>
  )
}

const EMPTY_FORM = { code: '', discountType: 'percentage', discountValue: '', maxUsage: '1', minAmount: '', expiresAt: '' }

const generateCode = () => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = new Uint8Array(6)
  window.crypto.getRandomValues(bytes)
  return `HW${Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')}`
}

function CouponForm({ open, onClose }) {
  const { createCoupon, coupons } = useAdmin()
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }))

  const validate = () => {
    const e = {}
    const code = form.code.trim().toUpperCase()
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) e.code = '3–30 karakter; harf, rakam, - ve _ kullanılabilir.'
    else if (coupons.some((c) => c.code === code)) e.code = 'Bu kod zaten var.'
    const v = Number(form.discountValue)
    if (!(v > 0)) e.discountValue = 'Sıfırdan büyük bir değer girin.'
    else if (form.discountType === 'percentage' && v > 100) e.discountValue = 'Yüzde en fazla 100 olabilir.'
    const m = Number(form.maxUsage)
    if (!Number.isInteger(m) || m < 1) e.maxUsage = 'En az 1 olmalı.'
    if (form.minAmount && !(Number(form.minAmount) >= 0)) e.minAmount = 'Geçerli bir tutar girin.'
    if (form.expiresAt && form.expiresAt < toYmd(new Date())) e.expiresAt = 'Geçmiş bir tarih seçilemez.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (!validate()) return
    setBusy(true)
    const ok = await createCoupon({
      code: form.code.trim().toUpperCase(),
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      maxUsage: Number(form.maxUsage),
      minAmount: Number(form.minAmount) || 0,
      expiresAt: form.expiresAt ? `${form.expiresAt}T23:59:59` : null,
      isActive: true
    })
    setBusy(false)
    if (ok) { setForm(EMPTY_FORM); setErrors({}); onClose() }
  }

  const preview = { ...form, code: form.code.toUpperCase() || 'KUPONKODU', discountValue: Number(form.discountValue) || 0, isActive: true, usedCount: 0, maxUsage: Number(form.maxUsage) || 1 }

  return (
    <Drawer open={open} onClose={onClose} title="Yeni kupon" subtitle="Müşterinin ödeme sayfasında gireceği indirim kodu" width="max-w-lg"
      footer={<div className="flex justify-end gap-2"><Button onClick={onClose}>Vazgeç</Button><Button variant="primary" type="submit" form="coupon-form" loading={busy}>Kuponu oluştur</Button></div>}
    >
      <form id="coupon-form" onSubmit={submit} className="space-y-5" noValidate>
        <div className="pointer-events-none">
          <CouponCard c={{ ...preview, expiresAt: form.expiresAt ? `${form.expiresAt}T23:59:59` : null }} onToggle={() => {}} onDelete={() => {}} onHistory={() => {}} />
        </div>
        <Field label="Kupon kodu" htmlFor="c-code" error={errors.code} hint="Büyük harfe çevrilir.">
          <div className="flex gap-2">
            <input id="c-code" value={form.code} onChange={(e) => set('code')(e.target.value.toUpperCase().replace(/\s/g, ''))} className={cx(inputClass, 'font-mono uppercase tracking-wide')} placeholder="YAZ2026" maxLength={30} />
            <Button icon="sparkle" onClick={() => set('code')(generateCode())}>Üret</Button>
          </div>
        </Field>
        <Field label="İndirim türü">
          <Segmented value={form.discountType} onChange={set('discountType')} options={[{ value: 'percentage', label: 'Yüzde (%)' }, { value: 'fixed', label: 'Sabit tutar (€)' }]} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label={form.discountType === 'percentage' ? 'İndirim (%)' : 'İndirim (€)'} htmlFor="c-val" error={errors.discountValue}>
            <input id="c-val" type="number" inputMode="decimal" min="1" max={form.discountType === 'percentage' ? 100 : undefined} value={form.discountValue} onChange={(e) => set('discountValue')(e.target.value)} className={inputClass} placeholder={form.discountType === 'percentage' ? '15' : '25'} />
          </Field>
          <Field label="Kullanım hakkı" htmlFor="c-max" error={errors.maxUsage} hint="1 = tek kullanımlık">
            <input id="c-max" type="number" inputMode="numeric" min="1" step="1" value={form.maxUsage} onChange={(e) => set('maxUsage')(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Minimum tutar (€)" htmlFor="c-min" error={errors.minAmount} hint="Boş = sınır yok">
            <input id="c-min" type="number" inputMode="decimal" min="0" value={form.minAmount} onChange={(e) => set('minAmount')(e.target.value)} className={inputClass} placeholder="0" />
          </Field>
          <Field label="Son kullanma" htmlFor="c-exp" error={errors.expiresAt} hint="Boş = süresiz">
            <input id="c-exp" type="date" min={toYmd(new Date())} value={form.expiresAt} onChange={(e) => set('expiresAt')(e.target.value)} className={inputClass} />
          </Field>
        </div>
        <p className="rounded-xl bg-slate-100 px-3 py-2.5 text-[12.5px] leading-relaxed text-slate-600">
          İndirim, toplam kiralama tutarı üzerinden hesaplanır; sabit tutarlı kuponlar euro cinsindendir ve müşterinin seçtiği para birimine çevrilir.
        </p>
      </form>
    </Drawer>
  )
}

export default function Coupons() {
  const { coupons, toggleCoupon, deleteCoupon } = useAdmin()
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [toDelete, setToDelete] = useState(null)
  const [history, setHistory] = useState(null)
  const [busy, setBusy] = useState(false)

  const stats = useMemo(() => {
    const s = { active: 0, paused: 0, used: 0, expired: 0, uses: 0, discount: 0 }
    coupons.forEach((c) => {
      s[couponState(c)] += 1
      s.uses += c.usedCount || 0
      ;(c.usageHistory || []).forEach((u) => { s.discount += Number(u.discountAmount) || 0 })
    })
    return s
  }, [coupons])

  const list = useMemo(() => {
    const q = query.trim().toUpperCase()
    return coupons
      .filter((c) => (filter === 'all' ? true : filter === 'ended' ? ['used', 'expired'].includes(couponState(c)) : couponState(c) === filter))
      .filter((c) => !q || c.code.includes(q))
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
  }, [coupons, filter, query])

  const doDelete = async () => {
    setBusy(true)
    await deleteCoupon(toDelete.code)
    setBusy(false)
    setToDelete(null)
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Aktif kupon" value={number(stats.active)} icon="ticket" tone="green" />
        <Stat label="Durdurulan" value={number(stats.paused)} icon="clock" tone="violet" />
        <Stat label="Toplam kullanım" value={number(stats.uses)} icon="users" />
        <Stat label="Verilen indirim" value={money(stats.discount, 'EUR')} icon="wallet" tone="amber" hint="kullanım geçmişine göre" />
      </div>

      <Card className="flex flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-center">
        <SearchInput value={query} onChange={setQuery} placeholder="Kupon kodu ara…" className="lg:max-w-xs lg:flex-1" />
        <div className="-mx-1 overflow-x-auto px-1">
          <Segmented value={filter} onChange={setFilter} options={[
            { value: 'all', label: 'Tümü', count: coupons.length },
            { value: 'active', label: 'Aktif', count: stats.active },
            { value: 'paused', label: 'Durduruldu', count: stats.paused },
            { value: 'ended', label: 'Biten', count: stats.used + stats.expired }
          ]} />
        </div>
        <Button variant="primary" icon="plus" onClick={() => setCreating(true)} className="lg:ml-auto">Yeni kupon</Button>
      </Card>

      {list.length === 0 ? (
        <Card>
          <EmptyState icon="ticket" title={coupons.length ? 'Eşleşen kupon yok' : 'Henüz kupon yok'}
            body={coupons.length ? 'Filtreyi veya aramayı değiştirin.' : 'Kampanya ve sadık müşteriler için indirim kodu oluşturun.'}
            action={!coupons.length && <Button variant="primary" icon="plus" onClick={() => setCreating(true)}>İlk kuponu oluştur</Button>} />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {list.map((c) => (
            <CouponCard key={c.code} c={c} onToggle={(cp, v) => toggleCoupon(cp.code, v)} onDelete={setToDelete} onHistory={setHistory} />
          ))}
        </div>
      )}

      <CouponForm open={creating} onClose={() => setCreating(false)} />

      <Drawer open={Boolean(history)} onClose={() => setHistory(null)} title={history ? `${history.code} kullanımları` : ''} subtitle={history ? `${(history.usageHistory || []).length} kullanım` : ''} width="max-w-lg">
        <ul className="space-y-2">
          {(history?.usageHistory || []).slice().reverse().map((u, i) => (
            <li key={`${u.orderId}-${i}`} className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-ink">{u.customerName || 'Müşteri'}</p>
                  <p className="truncate text-[12.5px] text-slate-500">{u.customerEmail || '–'}</p>
                </div>
                <span className="text-[14px] font-semibold tabular-nums text-emerald-700">−{money(u.discountAmount, 'EUR')}</span>
              </div>
              <p className="mt-2 flex items-center gap-2 text-[12px] text-slate-500"><Icon name="clock" className="h-3.5 w-3.5" />{dateTime(u.usedAt)} · <span className="font-mono">{u.orderId}</span></p>
            </li>
          ))}
        </ul>
      </Drawer>

      <ConfirmDialog
        open={Boolean(toDelete)}
        tone="danger"
        title={`${toDelete?.code || ''} silinsin mi?`}
        body="Kupon kalıcı olarak silinir ve artık kullanılamaz. Kullanım geçmişi de silinir."
        confirmLabel="Sil"
        loading={busy}
        onConfirm={doDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}

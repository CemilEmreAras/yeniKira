import { useState } from 'react'
import { useAdmin } from '../store'
import { Badge, Button, ConfirmDialog, CopyButton, Drawer, Icon, Toggle, cx } from '../ui'
import {
  STATE_META, carName, customerEmail, customerName, customerPhone, dateLong, dateTime, dropoffPlace, flightNumber,
  money, phoneLink, pickupPlace, problemLabel, rentalDays, reservationState, whatsappLink
} from '../format'

function Section({ title, icon, children, className = '' }) {
  return (
    <section className={cx('rounded-2xl bg-white p-4 ring-1 ring-slate-200/70', className)}>
      <h3 className="mb-3 flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-slate-500">
        <Icon name={icon} className="h-4 w-4" />{title}
      </h3>
      {children}
    </section>
  )
}

function Row({ label, children, strong = false }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5 text-[14px]">
      <span className="text-slate-500">{label}</span>
      <span className={cx('min-w-0 text-right tabular-nums', strong ? 'font-semibold text-ink' : 'text-ink')}>{children}</span>
    </div>
  )
}

function Action({ href, icon, label, external }) {
  if (!href) return null
  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      className="flex flex-1 flex-col items-center gap-1 rounded-xl bg-white px-2 py-2.5 text-[12px] font-semibold text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50 hover:text-ink"
    >
      <Icon name={icon} className="h-[18px] w-[18px]" />{label}
    </a>
  )
}

export default function ReservationDrawer({ reservation: r, onClose }) {
  const { currency, retryTurev, updateReservation, deleteReservation } = useAdmin()
  const [note, setNote] = useState(r?.adminNote || '')
  const [confirm, setConfirm] = useState(null) // 'retry' | 'delete'
  const [busy, setBusy] = useState(false)
  const [savingNote, setSavingNote] = useState(false)

  if (!r) return <Drawer open={false} onClose={onClose} />

  const state = reservationState(r)
  const meta = STATE_META[state]
  const pd = r.pendingData || {}
  const phone = customerPhone(r)
  const email = customerEmail(r)
  const fmt = (v) => money(v, currency)
  const extras = r.extrasInfo?.activeExtras || []
  const coupon = r.appliedCoupon?.code || pd.couponCode
  const isConfirmed = state === 'confirmed'

  const runConfirm = async () => {
    setBusy(true)
    if (confirm === 'retry') await retryTurev(r.orderId)
    if (confirm === 'delete') {
      const ok = await deleteReservation(r.orderId)
      if (ok) onClose()
    }
    setBusy(false)
    setConfirm(null)
  }

  const saveNote = async () => {
    setSavingNote(true)
    await updateReservation(r.orderId, { adminNote: note }, 'Not kaydedildi')
    setSavingNote(false)
  }

  return (
    <>
      <Drawer
        open
        onClose={onClose}
        title={customerName(r)}
        subtitle={`${r.orderId} · ${dateTime(r.createdAt)}`}
        headerExtra={
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge tone={meta.tone} dot>{meta.label}</Badge>
            <Badge tone={r.paymentMode === 'payFull' ? 'violet' : 'blue'}>{r.paymentMode === 'payFull' ? 'Tamamı ödendi' : 'Kısmi ödeme'}</Badge>
            {r.hasCdw && <Badge tone="green">Tam koruma</Badge>}
            {r.isTest && <Badge tone="amber">Test</Badge>}
          </div>
        }
        footer={
          <div className="flex items-center justify-between gap-2">
            <Button variant="ghost" icon="trash" onClick={() => setConfirm('delete')} className="text-red-600 hover:bg-red-50 hover:text-red-700">Sil</Button>
            {!isConfirmed && r.pendingData && (
              <Button variant="primary" icon="send" onClick={() => setConfirm('retry')}>{"Türev'e gönder"}</Button>
            )}
          </div>
        }
      >
        <div className="space-y-4">
          {!isConfirmed && (
            <div className={cx('flex items-start gap-3 rounded-2xl p-4 ring-1', state === 'resolved' ? 'bg-slate-100 ring-slate-200' : 'bg-red-50 ring-red-200')}>
              <Icon name={state === 'resolved' ? 'check' : 'alert'} className={cx('mt-0.5 h-5 w-5 shrink-0', state === 'resolved' ? 'text-slate-500' : 'text-red-600')} />
              <div className="min-w-0 flex-1">
                <p className={cx('text-[14px] font-semibold', state === 'resolved' ? 'text-slate-700' : 'text-red-800')}>
                  {state === 'resolved' ? 'Çözüldü olarak işaretlendi' : problemLabel(r)}
                </p>
                {r.errorMessage && <p className="mt-1 break-words text-[12.5px] leading-relaxed text-slate-600">{r.errorMessage}</p>}
                {!r.pendingData && state !== 'resolved' && (
                  <p className="mt-1 text-[12.5px] text-slate-600">{"Bu kayıtta rezervasyon verisi yok. Müşteriyle iletişime geçip Türev'e elle girin ya da iade edin."}</p>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="text-[11.5px] font-medium text-slate-500">Çözüldü</span>
                <Toggle
                  checked={Boolean(r.resolvedAt)}
                  onChange={(v) => updateReservation(r.orderId, { resolved: v }, v ? 'Çözüldü olarak işaretlendi' : 'İşaret kaldırıldı')}
                  label="Çözüldü olarak işaretle"
                />
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <Action href={phoneLink(phone)} icon="phone" label="Ara" />
            <Action href={whatsappLink(phone)} icon="chat" label="WhatsApp" external />
            <Action href={email ? `mailto:${email}?subject=${encodeURIComponent(`HW Rental rezervasyonunuz ${r.externalRezId || r.orderId}`)}` : null} icon="mail" label="E-posta" />
          </div>

          <Section title="Müşteri" icon="users">
            <Row label="Ad soyad" strong>{customerName(r)}</Row>
            {email && <Row label="E-posta"><span className="break-all">{email}</span></Row>}
            {phone && <Row label="Telefon">{phone}</Row>}
            {(r.user?.country || pd.user?.country) && <Row label="Ülke">{r.user?.country || pd.user?.country}</Row>}
            {flightNumber(r) && <Row label="Uçuş no">{flightNumber(r)}</Row>}
            {pd.user?.age && <Row label="Yaş">{pd.user.age}</Row>}
          </Section>

          <Section title="Yolculuk" icon="car">
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-brand ring-1 ring-slate-200"><Icon name="car" className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="truncate text-[14.5px] font-semibold text-ink">{carName(r)}</p>
                <p className="text-[12.5px] text-slate-500">{r.car?.group || pd.car?.category || 'Standart'} · {rentalDays(r)} gün</p>
              </div>
            </div>
            <ol className="relative mt-4 space-y-4 pl-6 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-slate-200">
              <li className="relative">
                <span className="absolute -left-6 top-1 h-3.5 w-3.5 rounded-full border-2 border-brand bg-white" />
                <p className="text-[12px] font-semibold uppercase tracking-wide text-slate-500">Alış</p>
                <p className="text-[14.5px] font-semibold text-ink">{dateLong(r.pickupDate)} · {r.pickupTime || '10:00'}</p>
                <p className="text-[13px] text-slate-500">{pickupPlace(r)}</p>
              </li>
              <li className="relative">
                <span className="absolute -left-6 top-1 h-3.5 w-3.5 rounded-full bg-brand" />
                <p className="text-[12px] font-semibold uppercase tracking-wide text-slate-500">İade</p>
                <p className="text-[14.5px] font-semibold text-ink">{dateLong(r.dropoffDate)} · {r.dropoffTime || '10:00'}</p>
                <p className="text-[13px] text-slate-500">{dropoffPlace(r)}</p>
              </li>
            </ol>
          </Section>

          <Section title="Ödeme" icon="wallet">
            <Row label="Müşteri toplamı" strong>{fmt(r.displayTotalRevenue)}</Row>
            <Row label="Online çekilen">{fmt(r.paidAmount)}</Row>
            <Row label="Teslimde alınacak">{fmt(r.remainingAmount)}</Row>
            {coupon && <Row label="Kupon"><Badge tone="violet">{coupon}</Badge>{Number(pd.discountAmount) > 0 && <span className="ml-2 text-[13px] text-slate-500">−{money(pd.discountAmount, 'EUR')}</span>}</Row>}
            <div className="mt-2 flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2.5">
              <span className="text-[13.5px] font-semibold text-emerald-800">Kârımız</span>
              <span className="text-[15px] font-bold tabular-nums text-emerald-700">{fmt(r.payPartProfit)}</span>
            </div>
          </Section>

          {extras.length > 0 && (
            <Section title="Ekler" icon="sparkle">
              <ul className="divide-y divide-slate-100">
                {extras.map((x) => (
                  <li key={x.key} className="flex items-center justify-between gap-3 py-2 text-[14px]">
                    <span className="text-ink">{x.label}</span>
                    <span className="text-right tabular-nums text-slate-600">
                      {x.pricePerDay > 0 ? `${money(x.pricePerDay, 'EUR')} × ${r.extrasInfo?.days || rentalDays(r)} gün = ${money(x.totalPrice, 'EUR')}` : 'Dahil'}
                    </span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section title="Kayıt numaraları" icon="key">
            <div className="flex items-center justify-between gap-2 py-1 text-[14px]">
              <span className="text-slate-500">Sipariş no</span>
              <span className="flex items-center gap-1 font-mono text-[13px]">{r.orderId}<CopyButton text={r.orderId} /></span>
            </div>
            <div className="flex items-center justify-between gap-2 py-1 text-[14px]">
              <span className="text-slate-500">Türev rez. no</span>
              {r.externalRezId ? (
                <span className="flex items-center gap-1 font-mono text-[13px]">{r.externalRezId}<CopyButton text={String(r.externalRezId)} /></span>
              ) : <span className="text-red-600">yok</span>}
            </div>
            <Row label="Oluşturulma">{dateTime(r.createdAt)}</Row>
          </Section>

          <Section title="İç not" icon="note">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="Örn. Müşteriyle telefonda görüşüldü, araç ofiste hazır."
              className="w-full resize-y rounded-xl bg-slate-50 p-3 text-[14px] text-ink ring-1 ring-inset ring-slate-200 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand"
            />
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[12px] text-slate-400">Sadece yöneticiler görür</span>
              <Button size="sm" variant="dark" onClick={saveNote} loading={savingNote} disabled={note === (r.adminNote || '')}>Notu kaydet</Button>
            </div>
          </Section>

          <details className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70">
            <summary className="cursor-pointer text-[13px] font-semibold text-slate-500">Ham kayıt verisi (teknik)</summary>
            <pre className="mt-3 max-h-80 overflow-auto rounded-xl bg-ink p-3 text-[11.5px] leading-relaxed text-slate-200">{JSON.stringify(r.pendingData || r, null, 2)}</pre>
          </details>
        </div>
      </Drawer>

      <ConfirmDialog
        open={confirm === 'retry'}
        title="Türev'e tekrar gönderilsin mi?"
        body="Bu rezervasyon Türev sistemine yeniden kaydedilecek. Türev'de elle oluşturduysanız göndermeyin, aksi halde çift kayıt oluşur."
        confirmLabel="Gönder"
        loading={busy}
        onConfirm={runConfirm}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        tone="danger"
        title="Kayıt silinsin mi?"
        body={<>Bu işlem sadece paneldeki kaydı siler, Türev&apos;deki rezervasyonu ve banka ödemesini <b>iptal etmez</b>. Geri alınamaz.</>}
        confirmLabel="Kalıcı olarak sil"
        loading={busy}
        onConfirm={runConfirm}
        onCancel={() => setConfirm(null)}
      />
    </>
  )
}

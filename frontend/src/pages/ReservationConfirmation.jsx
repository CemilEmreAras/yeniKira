import { useState, useEffect, useRef } from 'react'
import { useParams, Link, useLocation } from 'react-router-dom'
import { useTranslation, Trans } from 'react-i18next'
import { getReservation } from '../services/api'
import { motion, useReducedMotion } from 'framer-motion'
import SEO from '../components/SEO'
import { Icon, Price, Card, Badge, Button, TripTimeline, SummaryRow, CarStage, Skeleton } from '../components/booking/kit'

const isDev = false

const PLACEHOLDER_IMG = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2Y1ZjVmNSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMjAiIGZpbGw9IiM5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5BcmHDpyBSZXNtaTwvdGV4dD48L3N2Zz4='

/* ---------- Presentation helpers ---------- */

const CURRENCY_SYMBOLS = { EUR: '€', EURO: '€', USD: '$', GBP: '£', TRY: '₺', TL: '₺' }
const currencySymbol = (c) => CURRENCY_SYMBOLS[String(c || '').toUpperCase()] || (c ? `${c} ` : '€')

/** Circle + check, drawn once (~400ms). */
function SuccessMark() {
  const reduce = useReducedMotion()
  const draw = (delay, duration) => (reduce ? { initial: false } : {
    initial: { pathLength: 0 },
    animate: { pathLength: 1 },
    transition: { duration, delay, ease: [0.65, 0, 0.35, 1] },
  })
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12 text-emerald-600 dark:text-emerald-400" fill="none" aria-hidden="true">
      <circle cx="24" cy="24" r="22" className="fill-emerald-50 dark:fill-emerald-500/10" />
      <motion.circle cx="24" cy="24" r="22" stroke="currentColor" strokeWidth="2" transform="rotate(-90 24 24)" {...draw(0, 0.25)} />
      <motion.path d="M15.5 24.5 21 30l11.5-12" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" {...draw(0.2, 0.2)} />
    </svg>
  )
}

/* ---------- .ics (client-side, no backend) ---------- */
const pad = (n) => String(n).padStart(2, '0')
function icsParts(dateStr, timeStr) {
  if (!dateStr) return null
  let y, m, d
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateStr))
  if (iso) {
    y = +iso[1]; m = +iso[2]; d = +iso[3]
  } else {
    const dt = new Date(dateStr)
    if (Number.isNaN(dt.getTime())) return null
    y = dt.getFullYear(); m = dt.getMonth() + 1; d = dt.getDate()
  }
  const tm = /^(\d{1,2}):(\d{2})/.exec(String(timeStr || ''))
  return new Date(y, m - 1, d, tm ? +tm[1] : 10, tm ? +tm[2] : 0)
}
const icsLocal = (dt) => `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`
const icsText = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1')

function downloadIcs({ start, uid, title, description, location }) {
  const end = new Date(start.getTime() + 60 * 60 * 1000)
  const now = new Date()
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//HW Rental//Booking//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${icsText(uid)}@hwrental`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${icsLocal(start)}`,
    `DTEND:${icsLocal(end)}`,
    `SUMMARY:${icsText(title)}`,
    `DESCRIPTION:${icsText(description)}`,
    `LOCATION:${icsText(location)}`,
    'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(title)}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')
  const url = window.URL.createObjectURL(new window.Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `hw-rental-${String(uid).replace(/[^\w-]+/g, '')}.ics`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => window.URL.revokeObjectURL(url), 1000)
}

/* Hide site chrome when printing so the page prints as a one-page receipt. */
const PRINT_CSS = `@media print {
  @page { size: A4; margin: 14mm; }
  .App > header, .App > footer, .App > [class*="fixed"] { display: none !important; }
  .App main { padding-top: 0 !important; }
  html, body { background: #fff !important; }
}`

function ReservationConfirmation() {
  const { t } = useTranslation()
  const { reservationNumber } = useParams()
  const location = useLocation()
  const [reservation, setReservation] = useState(location.state?.reservation || null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const copyTimer = useRef(null)

  useEffect(() => () => clearTimeout(copyTimer.current), [])

  useEffect(() => {
    // Eğer state'den rezervasyon geldiyse, API'ye gerek yok
    if (location.state?.reservation) {
      setReservation(location.state.reservation)
      setLoading(false)
      return
    }

    // State yoksa, önce localStorage'dan kontrol et
    const savedReservation = localStorage.getItem(`reservation_${reservationNumber}`)
    if (savedReservation) {
      try {
        setReservation(JSON.parse(savedReservation))
        setLoading(false)
        return
      } catch (e) {
        if (isDev) {
          console.error('LocalStorage rezervasyon parse hatası:', e)
        }
      }
    }

    // LocalStorage'da da yoksa API'den çek
    fetchReservation()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reservationNumber, location.state])

  const fetchReservation = async () => {
    try {
      // API service fonksiyonunu kullan (production'da doğru URL'i kullanır)
      const reservationData = await getReservation(reservationNumber)
      setReservation(reservationData)
      // API'den geldiyse localStorage'a kaydet
      localStorage.setItem(`reservation_${reservationNumber}`, JSON.stringify(reservationData))
    } catch (error) {
      if (isDev) {
        console.error('Rezervasyon bilgileri yüklenirken hata:', error)
      }
      // API hatası varsa, localStorage'dan tekrar dene
      const savedReservation = localStorage.getItem(`reservation_${reservationNumber}`)
      if (savedReservation) {
        try {
          setReservation(JSON.parse(savedReservation))
        } catch (e) {
          if (isDev) {
            console.error('LocalStorage rezervasyon parse hatası:', e)
          }
        }
      }
    } finally {
      setLoading(false)
    }
  }

  const shell = (children) => (
    <div className="min-h-[80vh] bg-slate-50 px-4 pb-20 pt-10 text-slate-700 sm:px-6 sm:pt-14 dark:bg-ink dark:text-slate-300 print:min-h-0 print:bg-white print:p-0 print:text-black">
      <SEO title={t('reservationConfirmation.title')} noindex={true} />
      <style>{PRINT_CSS}</style>
      <div className="mx-auto max-w-[720px]">{children}</div>
    </div>
  )

  if (loading) {
    return shell(
      <div role="status" aria-live="polite">
        <span className="sr-only">{t('reservationConfirmation.loading')}</span>
        <div className="flex flex-col items-center gap-4">
          <Skeleton className="h-12 w-12 rounded-full" />
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-9 w-48 rounded-full" />
        </div>
        <Card className="mt-10 p-6">
          <div className="flex gap-4">
            <Skeleton className="h-20 w-28 rounded-xl" />
            <div className="flex-1 space-y-2 pt-2">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          </div>
          <Skeleton className="mt-6 h-24 w-full" />
        </Card>
      </div>
    )
  }

  if (!reservation) {
    return shell(
      <Card className="px-6 py-10 text-center sm:px-10">
        <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300">
          <Icon name="info" className="h-5 w-5" />
        </span>
        <h1 className="mt-4 text-xl font-semibold tracking-tight text-ink dark:text-white">{t('booking.confirm.notFoundTitle')}</h1>
        <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-slate-500 dark:text-slate-400">{t('booking.confirm.notFoundText')}</p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/" className="inline-flex h-11 items-center justify-center rounded-xl bg-brand px-5 text-[15px] font-semibold text-white no-underline transition-colors hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2">
            {t('reservationConfirmation.backToHome')}
          </Link>
          <Link to="/contact" className="inline-flex h-11 items-center justify-center rounded-xl bg-white px-5 text-[15px] font-semibold text-ink no-underline ring-1 ring-inset ring-slate-300 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 dark:bg-white/5 dark:text-white dark:ring-white/15">
            {t('booking.confirm.contact')}
          </Link>
        </div>
      </Card>
    )
  }

  const car = reservation.car

  // Araç kategorisi (group_str) ve şanzıman / koltuk bilgilerini API'den gelen veriye göre ve i18n ile hazırla
  const categoryRaw = (car.group_str || car.groupStr || car.Group_Str || car.category || '').trim().toUpperCase()
  const categoryMap = {
    'STANDARD': t('common.standard'),
    'MINI': t('common.mini'),
    'ECONOMY': t('common.economy'),
    'COMPACT': t('common.compact'),
    'INTERMEDIATE': t('common.intermediate'),
    'MIDSIZE': t('common.midsize')
  }
  const categoryTag = categoryMap[categoryRaw] || categoryRaw.charAt(0) + categoryRaw.slice(1).toLowerCase() || t('common.standard')

  const transmissionStr = (car.transmission || car.Transmission || '').toLowerCase()
  const isManual = transmissionStr.includes('manuel') || transmissionStr.includes('manual') || transmissionStr === 'm'
  const transmissionText = isManual ? t('common.manual') : t('common.automatic')

  const seats = car.seats || car.Seats || car.chairs || car.Chairs || 5

  const refNo = reservation.externalRezId || reservation.reservationNumber

  // Backend'den gelen image field'ını direkt kullan (artık direkt https://t1.trvcar.com/ formatında)
  const imageSrc = (() => {
    if (car.image && car.image.trim() !== '' && !car.image.includes('data:image/svg+xml')) {
      // Backend artık direkt https://t1.trvcar.com/{image_path} formatında URL döndürüyor
      const imageUrl = car.image;

      // Resim URL'ini logla (sadece development)
      if (isDev) {
        console.log(`ReservationConfirmation: ${car.brand || car.Brand} ${car.model || car.Car_Name}`)
        console.log(`  Image URL:`, imageUrl)
      }

      return imageUrl;
    }

    // Hiç resim yoksa placeholder
    if (isDev) {
      console.warn(`ReservationConfirmation: ${car.brand || car.Brand} ${car.model || car.Car_Name} - Resim yok, placeholder kullanılıyor`)
    }
    return PLACEHOLDER_IMG;
  })()
  const onImageError = (e) => {
    if (!e.target.src.includes('data:image/svg+xml')) {
      e.target.src = PLACEHOLDER_IMG
    }
  }

  const carName = `${car.brand || car.Brand} ${car.model || car.Car_Name}`
  const sym = currencySymbol(reservation.currency)
  const total = reservation.totalPrice || 0
  const isPartial = reservation.paymentAmount && reservation.paymentAmount < total

  const pickupDateText = new Date(reservation.pickupDate).toLocaleDateString('en-US')
  const dropoffDateText = new Date(reservation.dropoffDate).toLocaleDateString('en-US')
  const pickupPlace = [reservation.pickupLocation?.city, reservation.pickupLocation?.address].filter(Boolean).join(', ')
  const dropoffPlace = !reservation.dropoffLocation?.sameLocation
    ? [reservation.dropoffLocation?.city, reservation.dropoffLocation?.address].filter(Boolean).join(', ')
    : pickupPlace

  const statusTone = { confirmed: 'positive', pending: 'neutral', cancelled: 'danger', completed: 'neutral' }[reservation.status]
  const statusLabel = {
    pending: t('reservationConfirmation.statusPending'),
    confirmed: t('reservationConfirmation.statusConfirmed'),
    cancelled: t('reservationConfirmation.statusCancelled'),
    completed: t('reservationConfirmation.statusCompleted'),
  }[reservation.status]

  const noteText = (reservation.extras?.extendedCancellation || reservation.extras?.selected?.extendedCancellation)
    ? `Your reservation confirmation has been sent to ${reservation.user.email}. You can cancel your reservation free of charge even during the final 72 hours before the vehicle pick-up time.`
    : t('reservationConfirmation.noteText', { email: reservation.user.email })

  const calendarStart = icsParts(reservation.pickupDate, reservation.pickupTime)

  const copyRef = async () => {
    try {
      await window.navigator.clipboard.writeText(String(refNo))
      setCopied(true)
      clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard unavailable — nothing to show */
    }
  }

  const addToCalendar = () => {
    if (!calendarStart) return
    downloadIcs({
      start: calendarStart,
      uid: refNo,
      title: `${t('booking.confirm.calendarTitle')} · ${carName}`,
      description: t('booking.confirm.calendarDescription', { ref: refNo }),
      location: pickupPlace,
    })
  }

  const fadeUp = (delay) => ({
    initial: { opacity: 0, y: 6 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.25, delay, ease: 'easeOut' },
  })

  const nextSteps = [
    { icon: 'mail', title: t('booking.confirm.next1Title'), text: t('booking.confirm.next1Text') },
    { icon: 'card', title: t('booking.confirm.next2Title'), text: t('booking.confirm.next2Text') },
    {
      icon: 'pin',
      title: t('booking.confirm.next3Title'),
      text: reservation.pickupTime
        ? t('booking.confirm.next3Text', { place: pickupPlace, date: pickupDateText, time: reservation.pickupTime })
        : t('booking.confirm.next3TextNoTime', { place: pickupPlace, date: pickupDateText }),
    },
  ]

  return shell(
    <>
      {/* Print-only receipt header */}
      <div className="mb-6 hidden items-baseline justify-between border-b border-slate-300 pb-3 print:flex">
        <span className="text-lg font-semibold text-black">HW Rental</span>
        <span className="text-sm text-slate-600">{t('booking.confirm.receiptTitle')}</span>
      </div>

      {/* ============ Header ============ */}
      <header className="flex flex-col items-center text-center print:items-start print:text-left">
        <div className="print:hidden"><SuccessMark /></div>
        <motion.h1 {...fadeUp(0.15)} className="mt-5 text-[28px] font-semibold leading-8 tracking-tight text-ink dark:text-white print:mt-0 print:text-2xl">
          {t('booking.confirm.title')}
        </motion.h1>

        <motion.div {...fadeUp(0.2)} className="mt-4 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white py-1 pl-4 pr-1 shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:border-white/10 dark:bg-ink-900 print:border-slate-300 print:pr-4 print:shadow-none">
          <span className="text-[13px] text-slate-500 dark:text-slate-400">{t('booking.confirm.refLabel')}</span>
          <span className="ml-1.5 font-mono text-[15px] font-semibold tabular-nums tracking-wide text-ink dark:text-white">{refNo}</span>
          <button
            type="button"
            onClick={copyRef}
            aria-label={t('booking.confirm.copyAria')}
            className="ml-2 inline-flex h-8 min-w-[84px] items-center justify-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white print:hidden"
          >
            {copied ? (
              <>
                <Icon name="check" className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={2.2} />
                {t('booking.confirm.copied')}
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
                </svg>
                {t('booking.confirm.copy')}
              </>
            )}
          </button>
        </motion.div>
        <span className="sr-only" aria-live="polite">{copied ? t('booking.confirm.copiedAnnounce') : ''}</span>

        {reservation.user?.email && (
          <motion.p {...fadeUp(0.25)} className="mt-4 text-[15px] text-slate-600 dark:text-slate-300">
            <Trans
              i18nKey="booking.confirm.emailSent"
              values={{ email: reservation.user.email }}
              components={{ 1: <span className="font-medium text-ink dark:text-white" /> }}
            />
          </motion.p>
        )}
      </header>

      {/* ============ What happens next ============ */}
      <motion.section {...fadeUp(0.3)} aria-labelledby="next-title" className="mt-10 print:hidden">
        <Card className="p-5 sm:p-7">
          <h2 id="next-title" className="text-[17px] font-semibold tracking-tight text-ink dark:text-white">{t('booking.confirm.nextTitle')}</h2>
          <ol className="mt-5">
            {nextSteps.map((s, i) => (
              <li key={s.icon} className="relative flex gap-4">
                <div className="flex flex-col items-center">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-ink dark:bg-white/10 dark:text-white">
                    <Icon name={s.icon} className="h-[18px] w-[18px]" />
                  </span>
                  {i < nextSteps.length - 1 && <span className="my-1.5 w-px flex-1 bg-slate-200 dark:bg-white/10" aria-hidden="true" />}
                </div>
                <div className={i < nextSteps.length - 1 ? 'pb-5' : ''}>
                  <p className="pt-1.5 text-[15px] font-semibold text-ink dark:text-white">{s.title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </motion.section>

      {/* ============ Booking details ============ */}
      <motion.section {...fadeUp(0.35)} aria-labelledby="details-title" className="mt-4 print:mt-6">
        <Card className="overflow-hidden print:rounded-xl print:border-slate-300 print:shadow-none">
          <div className="flex items-center justify-between gap-3 px-5 pt-5 sm:px-7 sm:pt-6">
            <h2 id="details-title" className="text-[17px] font-semibold tracking-tight text-ink dark:text-white">{t('booking.confirm.detailsTitle')}</h2>
            {statusLabel && <Badge tone={statusTone}>{statusLabel}</Badge>}
          </div>

          {/* Car */}
          <div className="flex items-center gap-4 px-5 py-5 sm:px-7">
            <CarStage src={imageSrc} alt={carName} onError={onImageError} className="h-[72px] w-[104px] shrink-0 rounded-xl sm:h-20 sm:w-[120px] print:bg-none" />
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-ink dark:text-white">
                {carName} <span className="font-normal text-slate-500 dark:text-slate-400">{t('booking.confirm.orSimilar')}</span>
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-slate-500 dark:text-slate-400">
                <span>{categoryTag}</span>
                <span className="inline-flex items-center gap-1"><Icon name="gear" className="h-3.5 w-3.5" />{transmissionText}</span>
                <span className="inline-flex items-center gap-1"><Icon name="seat" className="h-3.5 w-3.5" /><span className="tabular-nums">{seats}</span> {t('reservationConfirmation.seats')}</span>
              </p>
            </div>
          </div>

          <div className="grid gap-px border-t border-slate-200/80 bg-slate-200/80 sm:grid-cols-2 dark:border-white/10 dark:bg-white/10 print:grid-cols-2">
            {/* Trip */}
            <div className="bg-white px-5 py-5 sm:px-7 dark:bg-ink-900">
              <TripTimeline
                pickup={{ label: t('booking.confirm.pickup'), date: pickupDateText, time: reservation.pickupTime, place: pickupPlace }}
                ret={{ label: t('booking.confirm.return'), date: dropoffDateText, time: reservation.dropoffTime, place: dropoffPlace }}
              />
            </div>
            {/* Driver */}
            <div className="bg-white px-5 py-5 sm:px-7 dark:bg-ink-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('booking.confirm.driver')}</p>
              <p className="mt-0.5 text-[15px] font-semibold text-ink dark:text-white">{reservation.user.firstName} {reservation.user.lastName}</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                {reservation.user.email && (
                  <li className="flex min-w-0 items-center gap-2"><Icon name="mail" className="h-4 w-4 shrink-0 text-slate-400" /><span className="truncate">{reservation.user.email}</span></li>
                )}
                {reservation.user.phone && (
                  <li className="flex items-center gap-2"><Icon name="phone" className="h-4 w-4 shrink-0 text-slate-400" /><span className="tabular-nums">{reservation.user.phone}</span></li>
                )}
              </ul>
            </div>
          </div>

          {/* Price */}
          <div className="border-t border-slate-200/80 px-5 py-5 sm:px-7 dark:border-white/10">
            <h3 className="text-sm font-semibold text-ink dark:text-white">{t('booking.confirm.priceTitle')}</h3>
            <div className="mt-2">
              {reservation.basePrice ? (
                <SummaryRow
                  label={reservation.days ? t('booking.confirm.rentalDays', { count: reservation.days }) : t('reservationConfirmation.carRental')}
                  value={<Price value={reservation.basePrice} symbol={sym} size="sm" className="font-medium" />}
                />
              ) : null}
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-slate-200/80 pt-3 dark:border-white/10">
              <span className="text-[15px] font-semibold text-ink dark:text-white">{t('booking.confirm.total')}</span>
              <Price value={total} symbol={sym} size="lg" />
            </div>
            {reservation.paymentAmount ? (
              <div className="mt-3 rounded-xl bg-slate-50 px-4 py-2 dark:bg-white/5 print:border print:border-slate-200 print:bg-white">
                <SummaryRow label={t('booking.confirm.paidNow')} value={<Price value={reservation.paymentAmount} symbol={sym} size="sm" />} />
                {isPartial && (
                  <SummaryRow muted label={t('booking.confirm.dueAtPickup')} value={<Price value={total - reservation.paymentAmount} symbol={sym} size="sm" className="font-medium" />} />
                )}
              </div>
            ) : null}
            {isPartial && (
              <p className="mt-2 text-[13px] text-slate-500 dark:text-slate-400">{t('reservationConfirmation.partialPaymentNote')}</p>
            )}
          </div>

          {/* Note */}
          <div className="flex items-start gap-2.5 border-t border-slate-200/80 bg-slate-50/60 px-5 py-4 sm:px-7 dark:border-white/10 dark:bg-white/[0.02] print:bg-white">
            <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <p className="text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">{noteText}</p>
          </div>
        </Card>
      </motion.section>

      {/* ============ Actions ============ */}
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button variant="secondary" onClick={() => window.print()}>
            <Icon name="print" className="h-4 w-4" />
            {t('booking.confirm.print')}
          </Button>
          {calendarStart && (
            <Button variant="secondary" onClick={addToCalendar}>
              <Icon name="calendar" className="h-4 w-4" />
              {t('booking.confirm.addToCalendar')}
            </Button>
          )}
        </div>
        <Link to="/" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-[15px] font-semibold text-white no-underline shadow-[0_1px_0_rgba(255,255,255,0.15)_inset,0_1px_2px_rgba(16,24,40,0.15)] transition-colors hover:bg-brand-600 active:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 dark:focus-visible:ring-offset-ink">
          {t('reservationConfirmation.backToHome')}
          <Icon name="arrowR" className="h-4 w-4" />
        </Link>
      </div>
    </>
  )
}

export default ReservationConfirmation

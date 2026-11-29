import { useState, useEffect, useRef } from 'react'
import { useParams, Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation, Trans } from 'react-i18next'
import { getReservation } from '../services/api'
import { motion, useReducedMotion } from 'framer-motion'
import SEO from '../components/SEO'
import { Icon, Price, Badge, ToneStage, toneFor, TripBand, AppBar, Skeleton, pressable } from '../components/booking/kit'

const isDev = false

const PLACEHOLDER_IMG = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2Y1ZjVmNSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMjAiIGZpbGw9IiM5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5BcmHDpyBSZXNtaTwvdGV4dD48L3N2Zz4='

/* ---------- Presentation helpers ---------- */

const CURRENCY_SYMBOLS = { EUR: '€', EURO: '€', USD: '$', GBP: '£', TRY: '₺', TL: '₺' }
const currencySymbol = (c) => CURRENCY_SYMBOLS[String(c || '').toUpperCase()] || (c ? `${c} ` : '€')

/** "Mon, 12 May" in the active language; falls back to the raw string. */
function formatDay(dateStr, lang) {
  const dt = new Date(dateStr)
  if (!dateStr || Number.isNaN(dt.getTime())) return dateStr || ''
  try {
    return dt.toLocaleDateString(lang || undefined, { weekday: 'short', day: 'numeric', month: 'short' })
  } catch {
    return dt.toLocaleDateString()
  }
}

function tripDays(from, to) {
  const a = new Date(from)
  const b = new Date(to)
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null
  return Math.max(1, Math.round((b - a) / 86400000))
}

const fadeUp = (delay, y = 10) => ({
  initial: { opacity: 0, y },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, delay, ease: [0.22, 1, 0.36, 1] },
})

const ticketShadow = 'shadow-[0_24px_60px_-30px_rgba(7,11,23,0.35)]'
const linkFocus = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 dark:focus-visible:ring-offset-ink'

/** Circle + check, drawn once (~450ms) on the dark band. */
function SuccessMark() {
  const reduce = useReducedMotion()
  const draw = (delay, duration) => (reduce ? { initial: false } : {
    initial: { pathLength: 0 },
    animate: { pathLength: 1 },
    transition: { duration, delay, ease: [0.65, 0, 0.35, 1] },
  })
  return (
    <svg viewBox="0 0 48 48" className="h-14 w-14 text-emerald-400 lg:h-16 lg:w-16" fill="none" aria-hidden="true">
      <circle cx="24" cy="24" r="22" className="fill-emerald-400/10" />
      <motion.circle cx="24" cy="24" r="22" stroke="currentColor" strokeWidth="2" transform="rotate(-90 24 24)" {...draw(0.05, 0.3)} />
      <motion.path d="M15.5 24.5 21 30l11.5-12" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" {...draw(0.3, 0.22)} />
    </svg>
  )
}

function CopyGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </svg>
  )
}

/** Perforated tear line: two notches cut from the ticket edge + a dashed rule. */
function Perforation() {
  return (
    <div className="relative h-8" aria-hidden="true">
      <span className="absolute -left-4 top-0 h-8 w-8 rounded-full bg-slate-50 shadow-[inset_-1px_0_0_rgba(15,23,42,0.08)] dark:bg-ink dark:shadow-[inset_-1px_0_0_rgba(255,255,255,0.08)] print:bg-white" />
      <span className="absolute -right-4 top-0 h-8 w-8 rounded-full bg-slate-50 shadow-[inset_1px_0_0_rgba(15,23,42,0.08)] dark:bg-ink dark:shadow-[inset_1px_0_0_rgba(255,255,255,0.08)] print:bg-white" />
      <span className="absolute inset-x-6 top-1/2 border-t-2 border-dashed border-slate-200 dark:border-white/10 print:border-slate-300" />
    </div>
  )
}

/** One end of the trip on the ticket: label, big time, date, place. */
function TripEnd({ label, time, day, place, align = 'left' }) {
  const right = align === 'right'
  return (
    <div className={`min-w-0 ${right ? 'text-right' : ''}`}>
      <p className="text-[13px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 text-[30px] font-semibold leading-none tracking-tight tabular-nums text-ink sm:text-[40px] lg:text-[44px] dark:text-white">
        {time || day}
      </p>
      {time && <p className="mt-2 text-[15px] font-semibold text-ink dark:text-white">{day}</p>}
      {place && (
        <p className={`mt-1.5 flex items-start gap-1 text-[13px] leading-snug text-slate-500 sm:text-sm dark:text-slate-400 ${right ? 'justify-end' : ''}`}>
          {!right && <Icon name="pin" className="mt-0.5 hidden h-3.5 w-3.5 shrink-0 sm:block" />}
          <span className="break-words">{place}</span>
          {right && <Icon name="pin" className="mt-0.5 hidden h-3.5 w-3.5 shrink-0 sm:block" />}
        </p>
      )}
    </div>
  )
}

/** Big tappable action tile (mobile-first, also used on desktop). */
function ActionTile({ icon, title, hint, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex min-h-[64px] w-full items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 text-left transition-[transform,border-color,box-shadow] hover:border-slate-300 hover:shadow-[0_8px_24px_-16px_rgba(7,11,23,0.35)] dark:border-white/10 dark:bg-ink-900 dark:hover:border-white/20 ${linkFocus} ${pressable}`}
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-100 text-ink transition-colors group-hover:bg-ink group-hover:text-white dark:bg-white/10 dark:text-white dark:group-hover:bg-white dark:group-hover:text-ink">
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block text-[15px] font-semibold text-ink dark:text-white">{title}</span>
        {hint && <span className="mt-0.5 block text-[13px] leading-snug text-slate-500 dark:text-slate-400">{hint}</span>}
      </span>
    </button>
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

/* Hide site chrome when printing so the ticket prints as a clean one-page receipt. */
const PRINT_CSS = `@media print {
  @page { size: A4; margin: 14mm; }
  .App > header, .App > footer, .App > [class*="fixed"], .print\\:hidden { display: none !important; }
  .App, .App main { padding-top: 0 !important; padding-bottom: 0 !important; }
  html, body { background: #fff !important; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}`

/** Page frame: SEO, print CSS, mobile app bar, page background. */
function PageShell({ title, appBarTitle, appBarSubtitle, onBack, children }) {
  return (
    <div className="min-h-[80vh] bg-slate-50 pb-12 text-slate-700 lg:pb-24 dark:bg-ink dark:text-slate-300 print:min-h-0 print:bg-white print:pb-0 print:text-black">
      <SEO title={title} noindex={true} />
      <style>{PRINT_CSS}</style>
      <div className="print:hidden">
        <AppBar title={appBarTitle} subtitle={appBarSubtitle} onBack={onBack} />
      </div>
      {children}
    </div>
  )
}

function ReservationConfirmation() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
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

  const goHome = () => navigate('/')
  const shellProps = {
    title: t('reservationConfirmation.title'),
    appBarTitle: t('booking.confirm.appBarTitle'),
    onBack: goHome,
  }

  if (loading) {
    return (
      <PageShell {...shellProps}>
        <div role="status" aria-live="polite">
          <span className="sr-only">{t('reservationConfirmation.loading')}</span>
          <TripBand className="pb-28 pt-8 lg:pb-36 lg:pt-14">
            <div className="mx-auto flex max-w-[880px] flex-col items-center px-4 text-center sm:px-6 lg:items-start lg:text-left">
              <span className="block h-14 w-14 animate-pulse rounded-full bg-white/10" />
              <span className="mt-5 block h-9 w-64 animate-pulse rounded-lg bg-white/10 sm:w-80" />
              <span className="mt-3 block h-4 w-52 animate-pulse rounded bg-white/10" />
            </div>
          </TripBand>
          <div className="mx-auto -mt-20 max-w-[880px] px-4 sm:px-6 lg:-mt-24">
            <div className={`overflow-hidden rounded-3xl bg-white p-5 sm:p-7 dark:bg-ink-900 ${ticketShadow}`}>
              <div className="flex flex-col gap-5 sm:flex-row">
                <Skeleton className="aspect-[16/10] w-full rounded-2xl sm:w-[44%]" />
                <div className="flex-1 space-y-3 pt-2">
                  <Skeleton className="h-5 w-24 rounded-full" />
                  <Skeleton className="h-7 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </div>
              <div className="mt-8 grid grid-cols-2 gap-6">
                <Skeleton className="h-20" />
                <Skeleton className="h-20" />
              </div>
            </div>
          </div>
        </div>
      </PageShell>
    )
  }

  if (!reservation) {
    return (
      <PageShell {...shellProps} appBarTitle={t('booking.confirm.notFoundBar')}>
        <TripBand className="pb-24 pt-8 lg:pb-32 lg:pt-14">
          <div className="mx-auto max-w-[720px] px-4 text-center sm:px-6">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/10 text-white">
              <Icon name="info" className="h-6 w-6" />
            </span>
            <h1 className="mt-5 text-[28px] font-semibold leading-tight tracking-tight text-white sm:text-[36px]">{t('booking.confirm.notFoundTitle')}</h1>
          </div>
        </TripBand>
        <div className="mx-auto -mt-14 max-w-[720px] px-4 sm:px-6 lg:-mt-16">
          <div className={`rounded-3xl bg-white px-5 py-7 text-center sm:px-10 sm:py-9 dark:bg-ink-900 ${ticketShadow}`}>
            <p className="mx-auto max-w-md text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">{t('booking.confirm.notFoundText')}</p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Link to="/" className={`inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-brand px-6 text-[15px] font-semibold text-white no-underline transition-colors hover:bg-brand-600 ${linkFocus} ${pressable}`}>
                {t('reservationConfirmation.backToHome')}
              </Link>
              <Link to="/contact" className={`inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-white px-6 text-[15px] font-semibold text-ink no-underline ring-1 ring-inset ring-slate-300 transition-colors hover:bg-slate-50 dark:bg-white/5 dark:text-white dark:ring-white/15 ${linkFocus} ${pressable}`}>
                <Icon name="phone" className="h-4 w-4" />
                {t('booking.confirm.contact')}
              </Link>
            </div>
          </div>
        </div>
      </PageShell>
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
    ? `Your reservation confirmation has been sent to ${reservation.user?.email}. You can cancel your reservation free of charge even during the final 72 hours before the vehicle pick-up time.`
    : t('reservationConfirmation.noteText', { email: reservation.user?.email })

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

  /* ---- presentation-only derived values ---- */
  const lang = i18n.resolvedLanguage || i18n.language
  const tone = toneFor(categoryRaw || categoryTag)
  const firstName = reservation.user?.firstName
  const days = reservation.days || tripDays(reservation.pickupDate, reservation.dropoffDate)
  const pickupDay = formatDay(reservation.pickupDate, lang) || pickupDateText
  const dropoffDay = formatDay(reservation.dropoffDate, lang) || dropoffDateText
  const driverName = [reservation.user?.firstName, reservation.user?.lastName].filter(Boolean).join(' ')

  return (
    <PageShell {...shellProps} appBarSubtitle={refNo ? `${t('booking.confirm.refShort')} ${refNo}` : undefined}>
      {/* ============ Band: success moment ============ */}
      <TripBand className="pb-28 pt-8 sm:pt-10 lg:pb-36 lg:pt-14 print:bg-white print:pb-4 print:pt-0 print:text-black">
        <div className="mx-auto max-w-[880px] px-4 sm:px-6">
          {/* Print-only receipt header */}
          <div className="mb-4 hidden items-baseline justify-between border-b border-slate-300 pb-3 print:flex">
            <span className="text-lg font-semibold text-black">HW Rental</span>
            <span className="text-sm text-slate-600">{t('booking.confirm.receiptTitle')}</span>
          </div>

          <header className="flex flex-col items-center text-center lg:flex-row lg:items-center lg:gap-6 lg:text-left print:items-start print:text-left">
            <div className="shrink-0 print:hidden"><SuccessMark /></div>
            <div className="mt-5 min-w-0 lg:mt-0 print:mt-0">
              <motion.p {...fadeUp(0.2, 6)} className="text-[13px] font-semibold uppercase tracking-[0.14em] text-emerald-300 print:hidden">
                {t('booking.confirm.appBarTitle')}
              </motion.p>
              <motion.h1 {...fadeUp(0.28)} className="mt-2 text-[32px] font-semibold leading-[1.08] tracking-tight text-white sm:text-[40px] lg:text-[44px] print:mt-0 print:text-2xl print:text-black">
                {firstName ? t('booking.confirm.heroTitleName', { name: firstName }) : t('booking.confirm.heroTitle')}
              </motion.h1>
              {reservation.user?.email && (
                <motion.p {...fadeUp(0.34, 6)} className="mx-auto mt-3 max-w-[34rem] text-[15px] leading-relaxed text-white/70 lg:mx-0 print:text-slate-600">
                  <Trans
                    i18nKey="booking.confirm.emailSent"
                    values={{ email: reservation.user?.email }}
                    components={{ 1: <span className="inline-block max-w-full break-words font-medium text-white print:text-black" /> }}
                  />
                </motion.p>
              )}
            </div>
          </header>
        </div>
      </TripBand>

      <div className="mx-auto max-w-[880px] px-4 sm:px-6">
        {/* ============ Boarding-pass ticket ============ */}
        <motion.article
          {...fadeUp(0.18, 24)}
          aria-labelledby="ticket-title"
          className={`relative -mt-20 rounded-3xl bg-white lg:-mt-24 dark:bg-ink-900 ${ticketShadow} print:mt-2 print:break-inside-avoid print:border print:border-slate-300 print:shadow-none`}
        >
          <h2 id="ticket-title" className="sr-only">{t('booking.confirm.detailsTitle')}</h2>

          {/* Car */}
          <div className="flex flex-col gap-5 p-4 sm:flex-row sm:items-center sm:gap-7 sm:p-6 lg:p-7">
            <ToneStage
              src={imageSrc}
              alt={carName}
              category={categoryRaw || categoryTag}
              onError={onImageError}
              className="aspect-[16/10] w-full shrink-0 rounded-2xl sm:aspect-[4/3] sm:w-[44%] lg:w-[46%]"
            />
            <div className="min-w-0 flex-1 px-1 sm:px-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-semibold ${tone.chip}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
                  {categoryTag}
                </span>
                {statusLabel && <Badge tone={statusTone} className="rounded-full px-2.5 py-1 text-[13px]">{statusLabel}</Badge>}
              </div>
              <p className="mt-3 text-[26px] font-semibold leading-tight tracking-tight text-ink sm:text-[30px] dark:text-white">{carName}</p>
              <p className="mt-0.5 text-[15px] text-slate-500 dark:text-slate-400">{t('booking.confirm.orSimilar')}</p>
              <p className="mt-4 flex flex-wrap items-center gap-2 text-[13px] font-medium text-slate-700 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 dark:bg-white/5"><Icon name="gear" className="h-3.5 w-3.5" />{transmissionText}</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 dark:bg-white/5"><Icon name="seat" className="h-3.5 w-3.5" /><span className="tabular-nums">{seats}</span> {t('reservationConfirmation.seats')}</span>
              </p>
            </div>
          </div>

          <Perforation />

          {/* Trip: pickup → return */}
          <div className="px-5 pb-2 pt-3 sm:px-7 lg:px-8">
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3 sm:gap-6">
              <TripEnd label={t('booking.confirm.pickup')} time={reservation.pickupTime} day={pickupDay} place={pickupPlace} />
              <div className="flex flex-col items-center pt-7 sm:pt-9">
                <div className="flex items-center gap-1 text-slate-300 dark:text-white/20" aria-hidden="true">
                  <span className="hidden h-px w-8 bg-current sm:block lg:w-14" />
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-ink text-white dark:bg-white dark:text-ink">
                    <Icon name="arrowR" className="h-4 w-4" strokeWidth={2} />
                  </span>
                  <span className="hidden h-px w-8 bg-current sm:block lg:w-14" />
                </div>
                {days ? (
                  <span className="mt-2 whitespace-nowrap text-[13px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                    {t('booking.confirm.duration', { count: days })}
                  </span>
                ) : null}
              </div>
              <TripEnd label={t('booking.confirm.return')} time={reservation.dropoffTime} day={dropoffDay} place={dropoffPlace} align="right" />
            </div>
          </div>

          <Perforation />

          {/* Stub: reference · driver · total */}
          <div className="grid gap-5 px-5 pb-6 pt-2 sm:grid-cols-2 sm:gap-6 sm:px-7 lg:grid-cols-[1.2fr_1fr_1fr] lg:px-8 lg:pb-7">
            <div className="sm:col-span-2 lg:col-span-1">
              <p className="text-[13px] font-medium text-slate-500 dark:text-slate-400">{t('booking.confirm.refLabel')}</p>
              <div className="mt-1.5 flex items-center gap-3">
                <span className="min-w-0 break-all font-mono text-[24px] font-semibold leading-tight tracking-[0.06em] tabular-nums text-ink sm:text-[26px] dark:text-white">{refNo}</span>
                <button
                  type="button"
                  onClick={copyRef}
                  aria-label={t('booking.confirm.copyAria')}
                  className={`inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 text-[13px] font-semibold transition-colors ${copied ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-slate-100 text-ink hover:bg-slate-200 dark:bg-white/10 dark:text-white dark:hover:bg-white/15'} ${linkFocus} ${pressable} print:hidden`}
                >
                  {copied ? <Icon name="check" className="h-4 w-4" strokeWidth={2.2} /> : <CopyGlyph />}
                  {copied ? t('booking.confirm.copied') : t('booking.confirm.copy')}
                </button>
              </div>
              <span className="sr-only" aria-live="polite">{copied ? t('booking.confirm.copiedAnnounce') : ''}</span>
            </div>

            <div className="min-w-0">
              <p className="text-[13px] font-medium text-slate-500 dark:text-slate-400">{t('booking.confirm.driver')}</p>
              <p className="mt-1.5 truncate text-[17px] font-semibold text-ink dark:text-white">{driverName}</p>
              <ul className="mt-1.5 space-y-1 text-[13px] text-slate-500 dark:text-slate-400">
                {reservation.user?.email && (
                  <li className="flex min-w-0 items-center gap-1.5"><Icon name="mail" className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{reservation.user?.email}</span></li>
                )}
                {reservation.user?.phone && (
                  <li className="flex items-center gap-1.5"><Icon name="phone" className="h-3.5 w-3.5 shrink-0" /><span className="tabular-nums">{reservation.user?.phone}</span></li>
                )}
              </ul>
            </div>

            <div className="min-w-0 sm:text-right lg:text-right">
              <p className="text-[13px] font-medium text-slate-500 dark:text-slate-400">{t('booking.confirm.total')}</p>
              <Price value={total} symbol={sym} size="custom" className="mt-1 block text-[34px] leading-none sm:text-[38px]" />
              {reservation.basePrice ? (
                <p className="mt-2 text-[13px] text-slate-500 dark:text-slate-400">
                  {reservation.days ? t('booking.confirm.rentalDays', { count: reservation.days }) : t('reservationConfirmation.carRental')}
                  {' · '}
                  <Price value={reservation.basePrice} symbol={sym} size="sm" className="!text-[13px] font-medium !text-slate-600 dark:!text-slate-300" />
                </p>
              ) : null}
              {reservation.paymentAmount ? (
                isPartial ? (
                  <div className="mt-3 space-y-1 rounded-2xl bg-slate-50 px-3.5 py-2.5 text-left text-[13px] dark:bg-white/5 print:border print:border-slate-200 print:bg-white">
                    <p className="flex items-baseline justify-between gap-3">
                      <span className="text-slate-600 dark:text-slate-300">{t('booking.confirm.paidNow')}</span>
                      <Price value={reservation.paymentAmount} symbol={sym} size="sm" />
                    </p>
                    <p className="flex items-baseline justify-between gap-3">
                      <span className="text-slate-500 dark:text-slate-400">{t('booking.confirm.dueAtPickup')}</span>
                      <Price value={total - reservation.paymentAmount} symbol={sym} size="sm" className="font-medium" />
                    </p>
                  </div>
                ) : (
                  <p className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-emerald-700 dark:text-emerald-300">
                    <Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.2} />
                    {t('booking.confirm.paidInFull')}
                  </p>
                )
              ) : null}
            </div>
          </div>

          {isPartial && (
            <p className="px-5 pb-4 text-[13px] text-slate-500 sm:px-7 lg:px-8 dark:text-slate-400">{t('reservationConfirmation.partialPaymentNote')}</p>
          )}

          {/* Note */}
          <div className="flex items-start gap-2.5 rounded-b-3xl border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-7 lg:px-8 dark:border-white/5 dark:bg-white/[0.02] print:bg-white">
            <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <p className="text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">{noteText}</p>
          </div>
        </motion.article>

        {/* ============ Next steps + actions ============ */}
        <div className="mt-4 grid gap-4 sm:mt-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-6 print:hidden">
          <motion.section {...fadeUp(0.3)} aria-labelledby="next-title" className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-7 dark:border-white/10 dark:bg-ink-900">
            <h2 id="next-title" className="text-[20px] font-semibold tracking-tight text-ink dark:text-white">{t('booking.confirm.nextTitle')}</h2>
            <ol className="mt-5">
              {nextSteps.map((s, i) => (
                <li key={s.icon} className="relative flex gap-4">
                  <div className="flex flex-col items-center">
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${i === 0 ? 'bg-ink text-white dark:bg-white dark:text-ink' : 'bg-slate-100 text-ink dark:bg-white/10 dark:text-white'}`}>
                      <Icon name={s.icon} className="h-[18px] w-[18px]" />
                    </span>
                    {i < nextSteps.length - 1 && <span className="my-1.5 w-px flex-1 bg-slate-200 dark:bg-white/10" aria-hidden="true" />}
                  </div>
                  <div className={`min-w-0 ${i < nextSteps.length - 1 ? 'pb-6' : ''}`}>
                    <p className="pt-2 text-[15px] font-semibold text-ink dark:text-white">{s.title}</p>
                    <p className="mt-0.5 break-words text-sm leading-relaxed text-slate-500 dark:text-slate-400">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </motion.section>

          <motion.aside {...fadeUp(0.36)} aria-label={t('booking.confirm.actionsTitle')} className="flex flex-col gap-3">
            <h2 className="px-1 text-[13px] font-semibold text-slate-500 dark:text-slate-400 lg:pt-1">{t('booking.confirm.actionsTitle')}</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              {calendarStart && (
                <ActionTile icon="calendar" title={t('booking.confirm.addToCalendar')} hint={t('booking.confirm.calendarHint')} onClick={addToCalendar} />
              )}
              <ActionTile icon="print" title={t('booking.confirm.print')} hint={t('booking.confirm.printHint')} onClick={() => window.print()} />
            </div>
            <Link
              to="/"
              className={`mt-1 inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-brand px-6 text-base font-semibold text-white no-underline shadow-[0_1px_0_rgba(255,255,255,0.15)_inset,0_10px_24px_-12px_rgba(47,91,255,0.6)] transition-colors hover:bg-brand-600 active:bg-brand-700 ${linkFocus} ${pressable}`}
            >
              {t('reservationConfirmation.backToHome')}
              <Icon name="arrowR" className="h-4 w-4" strokeWidth={2} />
            </Link>
          </motion.aside>
        </div>
      </div>
    </PageShell>
  )
}

export default ReservationConfirmation

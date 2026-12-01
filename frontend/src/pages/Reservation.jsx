import { useState, useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams, useNavigate, useLocation, useSearchParams, Link } from 'react-router-dom'
import { createReservation, getLocations, validateCoupon, checkCarAvailability } from '../services/api'
import QNBPaymentForm from '../components/QNBPaymentForm';
import SEO from '../components/SEO';
import { useCurrency } from '../context/CurrencyContext'
import PhoneInput from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import { motion, AnimatePresence } from 'framer-motion'
import {
  Icon, Price, AnimatedNumber, Card, Button, Field, inputClass,
  TripTimeline, SummaryRow, Skeleton,
  ToneStage, toneFor, TripBand, AppBar, Sheet, pressable,
} from '../components/booking/kit'

// const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder');
const isDev = false



/* =====================================================================
 * HW Rental — Checkout presentation helpers (display only, no business logic)
 * Design spec: frontend/BOOKING.md → "Checkout"
 * ===================================================================== */

// Strips leading emoji / check symbols that some translation strings carry
const cleanText = (s) => (typeof s === 'string' ? s.replace(/^[\p{Extended_Pictographic}️✓✔✗\s]+/u, '') : s)
// "First Name *" → "First Name" (the Field component renders its own required marker)
const bareLabel = (s) => (typeof s === 'string' ? s.replace(/\s*\*\s*$/, '') : s)
const fmtMoney = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const EXTRA_ICON = {
  additionalDriver: 'user',
  babySeat: 'baby',
  childSeat: 'baby',
  navigation: 'nav',
  gps: 'nav',
  scdw: 'shield',
  fullInsurance: 'shield',
  youngDriver: 'driver',
  extendedCancellation: 'calendar',
}

const T = 'booking.checkout'

// Inputs: 16px text + 48px height below lg (prevents iOS zoom, comfortable touch target), kit size on desktop
const fieldCls = inputClass.replace('text-[15px]', 'text-base lg:text-[15px]').replace('py-2.5', 'py-3 lg:py-2.5')
// Overlapping cards on the trip band get a real, soft shadow (BOOKING.md v2)
const liftShadow = 'shadow-[0_1px_2px_rgba(16,24,40,0.04)] lg:shadow-[0_24px_60px_-30px_rgba(7,11,23,0.35)]'

/** Card-styled radio that wraps a real <input type="radio">. Selection = brand. */
function RadioCard({ checked, children, className = '', ...input }) {
  return (
    <label
      className={`relative flex cursor-pointer flex-col rounded-2xl border-2 p-4 text-left ${pressable} has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand has-[:focus-visible]:ring-offset-2 dark:ring-offset-ink-900 ${
        checked
          ? 'border-brand bg-brand-50/60 shadow-[0_14px_32px_-20px_rgba(47,91,255,0.6)] dark:bg-brand/10'
          : 'border-slate-200 bg-white hover:border-slate-300 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-white/25'
      } ${className}`}
    >
      <input type="radio" checked={checked} className="sr-only" {...input} />
      {children}
    </label>
  )
}

/** Round radio indicator (brand when on). */
function RadioDot({ on, light = false }) {
  return (
    <span
      aria-hidden="true"
      className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition-colors ${
        on ? 'border-brand bg-brand text-white' : light ? 'border-white/35' : 'border-slate-300 dark:border-white/25'
      }`}
    >
      {on && <Icon name="check" className="h-3.5 w-3.5" strokeWidth={3} />}
    </span>
  )
}

/** Visual on/off switch (the real checkbox lives next to it, visually hidden). */
function Toggle({ on }) {
  return (
    <span aria-hidden="true" className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ${on ? 'bg-brand' : 'bg-slate-200 dark:bg-white/15'}`}>
      <span className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow-[0_1px_3px_rgba(16,24,40,0.25)] transition-transform duration-200 ${on ? 'translate-x-5' : 'translate-x-0'}`} />
    </span>
  )
}

/** Checkout step card: bold numbered header, rounded-3xl surface. */
function StepCard({ id, step, title, subtitle, children }) {
  return (
    <section
      id={id}
      className={`scroll-mt-20 rounded-3xl border border-slate-200/70 bg-white p-5 sm:p-7 lg:scroll-mt-28 dark:border-white/10 dark:bg-ink-900 ${liftShadow}`}
    >
      <header className="mb-5 flex items-start gap-3.5 sm:mb-6">
        {step != null && (
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-ink text-sm font-bold text-white dark:bg-white dark:text-ink">{step}</span>
        )}
        <div className="min-w-0 pt-0.5">
          <h2 className="text-lg font-bold leading-tight tracking-tight text-ink sm:text-xl dark:text-white">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </div>
      </header>
      {children}
    </section>
  )
}

/** Desktop step indicator on the dark trip band. steps: [{ key, label, to?, done?, current? }] */
function StepTrail({ steps, label }) {
  return (
    <nav aria-label={label}>
      <ol className="flex items-center gap-2">
        {steps.map((s, i) => (
          <li key={s.key} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true" className={`h-px w-6 xl:w-10 ${s.done || s.current ? 'bg-white/45' : 'bg-white/15'}`} />}
            {s.done ? (
              <Link
                to={s.to}
                className="inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-[13px] font-medium text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <span className="grid h-6 w-6 place-items-center rounded-full bg-white/15 text-white">
                  <Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.6} />
                </span>
                {s.label}
              </Link>
            ) : s.current ? (
              <span aria-current="step" className="inline-flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3.5 text-[13px] font-semibold text-ink">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-ink text-[11px] font-bold text-white">{i + 1}</span>
                {s.label}
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 text-[13px] font-medium text-white/40">
                <span className="grid h-6 w-6 place-items-center rounded-full border border-white/20 text-[11px] font-semibold">{i + 1}</span>
                {s.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

/** Compact segmented progress for the mobile hero card. */
function StepBars({ total, current, caption }) {
  return (
    <div>
      <p className="text-[13px] text-slate-500 dark:text-slate-400">{caption}</p>
      <div className="mt-2 flex gap-1.5" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i < current - 1 ? 'bg-ink dark:bg-white' : i === current - 1 ? 'bg-brand' : 'bg-slate-200 dark:bg-white/10'}`} />
        ))}
      </div>
    </div>
  )
}

/** Protection tier: coloured header strip, price, included/not-included rows, unmistakable selected state. */
function TierCard({ selected, onSelect, dark, icon, badge, name, tagline, price, priceNote, features, included, labels }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`group relative flex h-full w-full flex-col overflow-hidden rounded-3xl border-2 bg-white text-left ${pressable} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 dark:bg-white/[0.03] dark:ring-offset-ink-900 ${
        selected
          ? 'border-brand shadow-[0_22px_44px_-24px_rgba(47,91,255,0.6)]'
          : 'border-slate-200 hover:border-slate-300 dark:border-white/10 dark:hover:border-white/25'
      }`}
    >
      {/* Header strip */}
      <span className={`block px-5 pb-5 pt-4 ${dark ? 'bg-ink text-white dark:bg-white/[0.09]' : 'bg-slate-100 text-ink dark:bg-white/[0.04] dark:text-white'}`}>
        <span className="flex items-center justify-between gap-3">
          <span className="flex min-w-0 items-center gap-2">
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${dark ? 'bg-white/10 text-white' : 'bg-white text-slate-600 dark:bg-white/10 dark:text-slate-200'}`}>
              <Icon name={icon} className="h-5 w-5" />
            </span>
            {badge && (
              <span className={`truncate rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.06em] ${dark ? 'bg-white text-ink' : 'bg-white text-slate-600 dark:bg-white/10 dark:text-slate-200'}`}>
                {badge}
              </span>
            )}
          </span>
          <RadioDot on={selected} light={dark} />
        </span>
        <span className="mt-4 block text-xl font-bold tracking-tight">{name}</span>
        <span className={`mt-0.5 block text-[13px] leading-5 ${dark ? 'text-white/65' : 'text-slate-500 dark:text-slate-400'}`}>{tagline}</span>
        <span className="mt-4 flex items-baseline gap-1.5">{price}</span>
        <span className={`mt-1 block min-h-5 text-[13px] tabular-nums ${dark ? 'text-white/60' : 'text-slate-500 dark:text-slate-400'}`}>{priceNote}</span>
      </span>

      {/* Coverage rows */}
      <span className="block flex-1 space-y-3 px-5 py-5">
        {features.map((f) => (
          <span key={f} className={`flex items-start gap-3 text-sm ${included ? 'text-slate-800 dark:text-slate-100' : 'text-slate-400 dark:text-slate-500'}`}>
            <span className={`mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full ${included ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-slate-100 text-slate-400 dark:bg-white/5 dark:text-slate-500'}`}>
              <Icon name={included ? 'check' : 'x'} className="h-3 w-3" strokeWidth={3} title={included ? labels.included : labels.notIncluded} />
            </span>
            <span>{f}</span>
          </span>
        ))}
      </span>

      {/* Selection footer */}
      <span
        className={`flex h-12 items-center justify-center gap-2 text-sm font-semibold transition-colors ${
          selected ? 'bg-brand text-white' : 'border-t border-slate-100 text-slate-600 group-hover:text-ink dark:border-white/10 dark:text-slate-300 dark:group-hover:text-white'
        }`}
      >
        {selected && <Icon name="check" className="h-4 w-4" strokeWidth={2.6} />}
        {selected ? labels.selected : labels.choose}
      </span>
    </button>
  )
}

/** Tappable extra tile with a real (visually hidden) checkbox. */
// Today's date in the visitor's own time zone (YYYY-MM-DD); toISOString() would use UTC.
const localToday = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function ExtraTile({ on, onToggle, icon, label, description, total, perDay, symbol, labels }) {
  return (
    <label
      className={`relative flex h-full cursor-pointer flex-col rounded-2xl border-2 p-4 ${pressable} has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand has-[:focus-visible]:ring-offset-2 dark:ring-offset-ink-900 ${
        on
          ? 'border-brand bg-brand-50/60 dark:bg-brand/10'
          : 'border-slate-200 bg-white hover:border-slate-300 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-white/25'
      }`}
    >
      <input type="checkbox" checked={on} onChange={onToggle} className="sr-only" />
      <span className="flex items-start justify-between gap-3">
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl transition-colors ${on ? 'bg-brand text-white' : 'bg-slate-100 text-slate-700 dark:bg-white/[0.06] dark:text-slate-200'}`}>
          <Icon name={icon} className="h-5 w-5" />
        </span>
        <Toggle on={on} />
      </span>
      <span className="mt-3 block text-[15px] font-semibold leading-snug text-ink dark:text-white">{label}</span>
      {description && <span className="mt-1 block text-[13px] leading-5 text-slate-500 dark:text-slate-400">{description}</span>}
      <span className="mt-auto flex items-end justify-between gap-3 pt-4">
        <span className="min-w-0">
          <Price value={total} symbol={symbol} size="none" className="block text-[17px]" />
          <span className="block text-xs tabular-nums text-slate-500 dark:text-slate-400">{symbol}{fmtMoney(perDay)} {labels.perDay}</span>
        </span>
        <span className={`shrink-0 text-xs font-semibold ${on ? 'text-brand-700 dark:text-brand-200' : 'text-slate-500 dark:text-slate-400'}`}>
          {on ? labels.added : labels.add}
        </span>
      </span>
    </label>
  )
}

/** Spinner for busy states (border only, no decoration). */
function Spinner({ className = 'h-4 w-4' }) {
  return <span className={`inline-block animate-spin rounded-full border-2 border-current border-t-transparent opacity-80 ${className}`} aria-hidden="true" />
}

function Reservation() {
  const { t, i18n } = useTranslation()
  const { carId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { currency, getCurrencySymbol, convertPriceSync } = useCurrency()
  const currencySymbol = getCurrencySymbol()
  const [urlSearchParams] = useSearchParams() // URL'den direkt parametreleri al
  const [car, setCar] = useState(() => {
    if (location.state?.car) {
      try {
        sessionStorage.setItem(`selected_car_${carId}`, JSON.stringify(location.state.car))
      } catch { /* ignore */ }
      return location.state.car
    }
    try {
      const cached = sessionStorage.getItem(`selected_car_${carId}`)
      if (cached) return JSON.parse(cached)
    } catch { /* ignore */ }
    return null
  })
  const [searchParams] = useState(() => {
    if (location.state?.searchParams) {
      try {
        sessionStorage.setItem(`selected_search_${carId}`, JSON.stringify(location.state.searchParams))
      } catch { /* ignore */ }
      return location.state.searchParams
    }
    try {
      const cached = sessionStorage.getItem(`selected_search_${carId}`)
      if (cached) return JSON.parse(cached)
    } catch { /* ignore */ }
    return {}
  })
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [showPayment, setShowPayment] = useState(false);
  const [pendingData, setPendingData] = useState(null);
  const [error, setError] = useState(null);

  // Kupon İndirimi State'leri
  const [couponCodeInput, setCouponCodeInput] = useState('');
  // Coupon as validated by the server ({ code, discountType, discountValue }); the discount amount
  // is recalculated from the current total so it follows currency, extras and date changes.
  const [appliedCouponRaw, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponMessage, setCouponMessage] = useState(null);

  // Canlı Müsaitlik Kontrolü State'leri
  const [availabilityChecking, setAvailabilityChecking] = useState(false);
  const [availabilityError, setAvailabilityError] = useState(null);
  const [availabilitySuccess, setAvailabilitySuccess] = useState(null);
  const [isInitialLoadDone, setIsInitialLoadDone] = useState(false);


  // URL'den direkt tarihleri al (öncelikli)
  const urlPickupDate = urlSearchParams.get('pickupDate')
  const urlDropoffDate = urlSearchParams.get('dropoffDate')
  const urlPickupTime = urlSearchParams.get('pickupTime')
  const urlDropoffTime = urlSearchParams.get('dropoffTime')
  const urlPickupLocationName = urlSearchParams.get('pickupLocationName')
  const urlDropoffLocationName = urlSearchParams.get('dropoffLocationName')

  // Initial state'i URL'den veya searchParams'tan al
  const initialSearchParams = location.state?.searchParams || {}
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    flightNumber: '',
    age: '',
    country: '',
    pickupDate: urlPickupDate || initialSearchParams.pickupDate || '',
    dropoffDate: urlDropoffDate || initialSearchParams.dropoffDate || '',
    pickupTime: urlPickupTime || initialSearchParams.pickupTime || '11:00',
    dropoffTime: urlDropoffTime || initialSearchParams.dropoffTime || '11:00',
    pickupLocation: {
      city: '',
      address: ''
    },
    sameLocation: true,
    dropoffLocation: {
      city: '',
      address: ''
    },
    paymentType: 'payPart' // 'payPart' or 'payFull'
  })

  // Extras configuration from API (car.extras) - memoized
  const extrasConfig = useMemo(() => {
    if (!car) {
      if (isDev) {
        console.log('⚠️ Extras: Car objesi yok')
      }
      return [];
    }

    if (!car.extras) {
      if (isDev) {
        console.log('⚠️ Extras: Car objesinde extras yok', {
          carKeys: Object.keys(car),
          hasExtras: !!car.extras,
          extras: car.extras
        })
      }
      return [];
    }

    const extras = car.extras
    const metadata = extras.metadata || {} // API'den gelen title ve description'lar
    if (isDev) {
      console.log('✅ Extras: Extras verileri bulundu', extras)
      console.log('✅ Extras Metadata:', metadata)
    }
    const config = []

    // Additional Driver
    if (extras.additionalDriver && extras.additionalDriver > 0) {
      config.push({
        key: 'additionalDriver',
        label: t('common.additionalDriver'),
        description: t('common.additionalDriverDesc'),
        pricePerDay: extras.additionalDriver // Will be converted when displayed
      })
    }

    // Baby Seat / Child Seat
    if (extras.babySeat && extras.babySeat > 0) {
      config.push({
        key: 'babySeat',
        label: t('common.babySeat'),
        description: t('common.babySeatDesc'),
        pricePerDay: extras.babySeat // Will be converted when displayed
      })
    }

    // GPS Navigation
    if (extras.navigation && extras.navigation > 0) {
      config.push({
        key: 'navigation',
        label: t('common.navigation'),
        description: t('common.navigationDesc'),
        pricePerDay: extras.navigation // Will be converted when displayed
      })
    }

    // CDW Insurance (Collision Damage Waiver - Sabit 6 EUR / gün)
    config.push({
      key: 'cdw',
      label: t('common.cdw', 'CDW Sigortası'),
      description: t('common.cdwDesc', 'Çarpışma Hasarı Muafiyeti kapsamı (Muafiyetsiz Kasko)'),
      pricePerDay: 6, // Sabit 6 EUR / gün, görüntülenirken seçili para birimine çevrilir
      isFeatured: true
    })

    // SCDW Insurance (Full Insurance)
    if (extras.scdw && extras.scdw > 0) {
      config.push({
        key: 'scdw',
        label: t('common.scdw', 'Tam Sigorta (SCDW)'),
        description: t('common.scdwDesc', 'Azaltılmış muafiyet ile genişletilmiş kapsam'),
        pricePerDay: extras.scdw // Will be converted when displayed
      })
    }

    // Young Driver
    if (extras.youngDriver && extras.youngDriver > 0) {
      // Alt yaş (genç sürücü başlangıç yaşı) - öncelik young_drive_age
      const minYoungAge =
        extras.young_drive_age ||
        extras.youngDriveAge ||
        extras.young_driver_age ||
        car.young_drive_age ||
        21

      // Üst yaş (genç sürücü sınır yaşı) - öncelik driver_age
      const maxYoungAge =
        car.driverAge ||
        car.driver_age ||
        25

      config.push({
        key: 'youngDriver',
        label: t('common.youngDriver'),
        description: t('common.youngDriverDesc', { min: minYoungAge, max: maxYoungAge }),
        pricePerDay: extras.youngDriver // Will be converted when displayed
      })
    }

    // Extended Free Cancellation - Always available, fixed price 5 EUR per day
    config.push({
      key: 'extendedCancellation',
      label: t('common.extendedCancellation'),
      description: t('common.extendedCancellationDesc'),
      pricePerDay: 5 // 5 EUR per day, will be converted when displayed
    })

    return config
  }, [car, t])

  const [selectedExtras, setSelectedExtras] = useState({ cdw: true })

  // Update selectedExtras when extrasConfig changes - CDW is pre-selected by default
  useEffect(() => {
    if (extrasConfig.length > 0) {
      setSelectedExtras(prev => {
        const hasExisting = Object.keys(prev).length > 0
        return extrasConfig.reduce((acc, extra) => {
          if (hasExisting && prev[extra.key] !== undefined) {
            acc[extra.key] = prev[extra.key]
          } else {
            // CDW comes pre-selected by default as requested
            acc[extra.key] = extra.key === 'cdw'
          }
          return acc
        }, {})
      })
    } else {
      setSelectedExtras({})
    }
  }, [extrasConfig])

  useEffect(() => {
    // İlk önce formData'yı state'den veya URL'den set et
    const stateParams = location.state?.searchParams || {}
    const hasStateParams = Object.keys(stateParams).length > 0

    if (hasStateParams || urlPickupDate || urlDropoffDate || urlPickupTime || urlDropoffTime || urlPickupLocationName || urlDropoffLocationName) {
      setFormData(prev => ({
        ...prev,
        pickupDate: urlPickupDate || stateParams.pickupDate || prev.pickupDate || '',
        dropoffDate: urlDropoffDate || stateParams.dropoffDate || prev.dropoffDate || '',
        pickupTime: urlPickupTime || stateParams.pickupTime || prev.pickupTime || '11:00',
        dropoffTime: urlDropoffTime || stateParams.dropoffTime || prev.dropoffTime || '11:00'
      }))
    }

    fetchCar()
    loadLocationData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carId, location.state, urlPickupDate, urlDropoffDate, urlPickupTime, urlDropoffTime, urlPickupLocationName, urlDropoffLocationName])

  const loadLocationData = async () => {
    try {
      // State'den searchParams'ı al (öncelikli)
      const stateParams = location.state?.searchParams || {}

      // URL'den direkt parametreleri al (öncelikli)
      const pickupId = urlSearchParams.get('pickupId') || stateParams.pickupId || searchParams.pickupId
      const dropoffId = urlSearchParams.get('dropoffId') || stateParams.dropoffId || searchParams.dropoffId
      const pickupDate = urlPickupDate || stateParams.pickupDate || searchParams.pickupDate
      const dropoffDate = urlDropoffDate || stateParams.dropoffDate || searchParams.dropoffDate
      const pickupTime = urlPickupTime || stateParams.pickupTime || searchParams.pickupTime || '11:00'
      const dropoffTime = urlDropoffTime || stateParams.dropoffTime || searchParams.dropoffTime || '11:00'
      const pickupLocationName = urlPickupLocationName || stateParams.pickupLocationName || searchParams.pickupLocationName || ''
      const dropoffLocationName = urlDropoffLocationName || stateParams.dropoffLocationName || searchParams.dropoffLocationName || ''

      // Tarihleri ve saatleri set et (state'den gelen değerler öncelikli)
      if (pickupDate || dropoffDate || pickupTime || dropoffTime) {
        setFormData(prev => ({
          ...prev,
          pickupDate: pickupDate || prev.pickupDate || '',
          dropoffDate: dropoffDate || prev.dropoffDate || '',
          pickupTime: pickupTime || prev.pickupTime || '11:00',
          dropoffTime: dropoffTime || prev.dropoffTime || '11:00'
        }))
      }

      // Eğer pickupLocationName varsa, direkt kullan (API'ye gerek yok)
      if (pickupLocationName) {
        // IN_Terminal yerine airport yaz
        let processedLocationName = pickupLocationName.replace(/IN_Terminal/gi, 'Airport').replace(/IN Terminal/gi, 'Airport')
        // Lokasyon ismini parse et: "Location Name - Address" formatından city ve address'i ayır
        const parts = processedLocationName.split(' - ')
        const city = parts[0] || processedLocationName
        const address = parts[1] || ''

        setFormData(prev => ({
          ...prev,
          pickupLocation: {
            city: city,
            address: address
          },
          // Eğer sameLocation true ise, dropoff location'ı da aynı yap
          dropoffLocation: prev.sameLocation ? {
            city: city,
            address: address
          } : prev.dropoffLocation
        }))
      } else if (pickupId) {
        // Eğer pickupLocationName yoksa ama pickupId varsa, API'den çek
        const locations = await getLocations()
        const pickupLocation = locations.find(loc =>
          loc.Location_ID === pickupId ||
          loc.location_id === pickupId ||
          loc.id === pickupId ||
          String(loc.Location_ID) === String(pickupId) ||
          String(loc.location_id) === String(pickupId) ||
          String(loc.id) === String(pickupId)
        )

        if (pickupLocation) {
          let city = pickupLocation.Location_Name || pickupLocation.location_name || pickupLocation.name || ''
          // IN_Terminal yerine airport yaz
          city = city.replace(/IN_Terminal/gi, 'Airport').replace(/IN Terminal/gi, 'Airport')
          const address = pickupLocation.Address || pickupLocation.address || ''

          setFormData(prev => ({
            ...prev,
            pickupLocation: {
              city: city,
              address: address
            },
            // Eğer sameLocation true ise, dropoff location'ı da aynı yap
            dropoffLocation: prev.sameLocation ? {
              city: city,
              address: address
            } : prev.dropoffLocation
          }))
        }
      }

      // Eğer dropoffLocationName varsa, direkt kullan
      if (dropoffLocationName && !searchParams.sameLocation) {
        // IN_Terminal yerine airport yaz
        let processedDropoffLocationName = dropoffLocationName.replace(/IN_Terminal/gi, 'Airport').replace(/IN Terminal/gi, 'Airport')
        const parts = processedDropoffLocationName.split(' - ')
        const dropoffCity = parts[0] || processedDropoffLocationName
        const dropoffAddress = parts[1] || ''

        setFormData(prev => ({
          ...prev,
          dropoffLocation: {
            city: dropoffCity,
            address: dropoffAddress
          }
        }))
      } else if (dropoffId && !searchParams.sameLocation) {
        // Eğer dropoffLocationName yoksa ama dropoffId varsa, API'den çek
        const locations = await getLocations()
        const dropoffLocation = locations.find(loc =>
          loc.Location_ID === dropoffId ||
          loc.location_id === dropoffId ||
          loc.id === dropoffId ||
          String(loc.Location_ID) === String(dropoffId) ||
          String(loc.location_id) === String(dropoffId) ||
          String(loc.id) === String(dropoffId)
        )

        if (dropoffLocation) {
          let dropoffCity = dropoffLocation.Location_Name || dropoffLocation.location_name || dropoffLocation.name || ''
          // IN_Terminal yerine airport yaz
          dropoffCity = dropoffCity.replace(/IN_Terminal/gi, 'Airport').replace(/IN Terminal/gi, 'Airport')
          const dropoffAddress = dropoffLocation.Address || dropoffLocation.address || ''

          setFormData(prev => ({
            ...prev,
            dropoffLocation: {
              city: dropoffCity,
              address: dropoffAddress
            }
          }))
        }
      }
    } catch (error) {
      if (isDev) {
        console.error('Error loading location information:', error)
      }
    }
  }

  const fetchCar = async () => {
    try {
      // Eğer state'den car geldiyse, onu kullan (CarList'ten geçirilen)
      if (car) {
        // Car objesini normalize et - farklı isimlendirmeleri kontrol et
        const normalizedCar = {
          ...car,
          rezId: car.rezId || car.Rez_ID || car.rez_ID || car.RezID,
          carsParkId: car.carsParkId || car.Cars_Park_ID || car.cars_Park_ID || car.CarsParkID,
          groupId: car.groupId || car.Group_ID || car.group_ID || car.GroupID,
          location: car.location || {
            pickupId: searchParams.pickupId,
            dropoffId: searchParams.dropoffId
          },
          // Extras verilerini koru
          extras: car.extras || car.Extras || null
        };

        // Debug: Extras verilerini kontrol et
        if (isDev) {
          console.log('🔍 Reservation: Extras verileri kontrol ediliyor:', {
            hasExtras: !!normalizedCar.extras,
            extras: normalizedCar.extras,
            originalCarExtras: car.extras,
            originalCarExtrasType: typeof car.extras,
            originalCarExtrasKeys: car.extras ? Object.keys(car.extras) : null,
            allCarKeys: Object.keys(car),
            carHasExtras: 'extras' in car,
            carHasExtrasUpper: 'Extras' in car
          })
        }

        // Normalize edilmiş car objesini set et
        setCar(normalizedCar);

        // Debug: Car objesini kontrol et - TÜM alanları göster
        if (isDev) {
          console.log('🔍 Reservation: Car objesi state\'den geldi:', {
            rezId: normalizedCar.rezId,
            carsParkId: normalizedCar.carsParkId,
            groupId: normalizedCar.groupId,
            location: normalizedCar.location,
            hasAllFields: !!(normalizedCar.rezId && normalizedCar.carsParkId && normalizedCar.groupId),
            originalCar: car
          })

          // TÜM car objesi alanlarını göster (debug için)
          console.log('🔍 Reservation: Car objesi TÜM alanları:', {
            allKeys: Object.keys(car),
            allValues: car,
            normalizedKeys: Object.keys(normalizedCar),
            normalizedValues: normalizedCar
          })
        }

        // Eğer hala eksik alanlar varsa uyar ve TÜM alanları göster
        if (!normalizedCar.rezId || !normalizedCar.carsParkId || !normalizedCar.groupId) {
          if (isDev) {
            console.error('❌ Reservation: Car objesinde hala eksik alanlar var!', {
              rezId: normalizedCar.rezId,
              carsParkId: normalizedCar.carsParkId,
              groupId: normalizedCar.groupId,
              car: normalizedCar
            })

            // Orijinal car objesindeki TÜM alanları göster
            console.error('❌ Orijinal car objesi TÜM alanları:', JSON.stringify(car, null, 2))
            console.error('❌ Orijinal car objesi keys:', Object.keys(car))

            // Tüm key'leri ve değerlerini göster
            console.error('❌ Orijinal car objesi - Tüm key-value çiftleri:')
            Object.keys(car).forEach(key => {
              console.error(`  ${key}:`, car[key], `(tip: ${typeof car[key]})`)
            })

            // Farklı isimlendirmeleri kontrol et
            console.error('❌ Farklı isimlendirmeler kontrol ediliyor:', {
              'car.Rez_ID': car.Rez_ID,
              'car.rez_ID': car.rez_ID,
              'car.RezID': car.RezID,
              'car.rezId': car.rezId,
              'car.Cars_Park_ID': car.Cars_Park_ID,
              'car.cars_Park_ID': car.cars_Park_ID,
              'car.CarsParkID': car.CarsParkID,
              'car.carsParkId': car.carsParkId,
              'car.Group_ID': car.Group_ID,
              'car.group_ID': car.group_ID,
              'car.GroupID': car.GroupID,
              'car.groupId': car.groupId
            })

            // Rez_ID, Cars_Park_ID, Group_ID içeren tüm key'leri bul
            const rezIdKeys = Object.keys(car).filter(key =>
              key.toLowerCase().includes('rez') || key.toLowerCase().includes('id')
            )
            const carsParkIdKeys = Object.keys(car).filter(key =>
              key.toLowerCase().includes('park') || key.toLowerCase().includes('cars')
            )
            const groupIdKeys = Object.keys(car).filter(key =>
              key.toLowerCase().includes('group')
            )

            console.error('❌ Rez_ID içeren key\'ler:', rezIdKeys)
            console.error('❌ Cars_Park_ID içeren key\'ler:', carsParkIdKeys)
            console.error('❌ Group_ID içeren key\'ler:', groupIdKeys)
          }
        }

        setFormData(prev => ({
          ...prev,
          // URL'den gelen tarihler öncelikli, sonra searchParams, sonra mevcut değerler
          pickupDate: urlPickupDate || searchParams.pickupDate || prev.pickupDate || initialSearchParams.pickupDate || '',
          dropoffDate: urlDropoffDate || searchParams.dropoffDate || prev.dropoffDate || initialSearchParams.dropoffDate || '',
          pickupLocation: {
            city: normalizedCar.location?.city || '',
            address: normalizedCar.location?.address || ''
          }
        }));
        setLoading(false);
        return;
      }

      // Car objesi yoksa, API'den çekmeyi dene
      // Eğer carId rezId formatındaysa (XML- ile başlıyorsa), query parametrelerinden tarih ve lokasyon bilgilerini kullan
      if (!car && carId) {
        if (isDev) {
          console.warn('⚠️ Reservation: Car objesi state\'den gelmedi, API\'den çekmeyi deniyoruz...')
        }
        try {
          // Eğer carId rezId formatındaysa ve query parametreleri varsa, onları kullan
          const isRezId = carId.startsWith('XML-');
          const pickupId = urlSearchParams.get('pickupId') || searchParams.pickupId;
          const dropoffId = urlSearchParams.get('dropoffId') || searchParams.dropoffId;
          const pickupDate = urlPickupDate || searchParams.pickupDate;
          const dropoffDate = urlDropoffDate || searchParams.dropoffDate;
          const pickupTime = urlPickupTime || searchParams.pickupTime || '10:00';
          const dropoffTime = urlDropoffTime || searchParams.dropoffTime || '10:00';
          const currency = searchParams.currency || 'EURO';
          let apiUrl = `${import.meta.env.VITE_API_URL || '/api'}/cars/${carId}`;

          if (isRezId) {
            // Query parametrelerini topla
            const queryParams = new URLSearchParams();

            if (pickupId) queryParams.append('pickupId', pickupId);
            if (dropoffId) queryParams.append('dropoffId', dropoffId);
            if (pickupDate) queryParams.append('pickupDate', pickupDate);
            if (dropoffDate) queryParams.append('dropoffDate', dropoffDate);
            if (pickupTime) {
              const [hour, min] = pickupTime.split(':');
              queryParams.append('pickupHour', hour || '10');
              queryParams.append('pickupMin', min || '0');
            }
            if (dropoffTime) {
              const [hour, min] = dropoffTime.split(':');
              queryParams.append('dropoffHour', hour || '10');
              queryParams.append('dropoffMin', min || '0');
            }
            queryParams.append('currency', currency);

            if (queryParams.toString()) {
              apiUrl += '?' + queryParams.toString();
            }

            if (isDev) {
              console.log('🔍 RezId ile araç çekiliyor:', apiUrl)
            }
          }

          // API service fonksiyonunu kullan (production'da doğru URL'i kullanır)
          const response = await fetch(apiUrl);
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
          }
          const fetchedCar = await response.json();

          setCar(fetchedCar);

          // Debug: API'den gelen car objesini kontrol et
          if (isDev) {
            console.log('🔍 API\'den gelen car objesi:', {
              rezId: fetchedCar.rezId,
              carsParkId: fetchedCar.carsParkId,
              groupId: fetchedCar.groupId,
              location: fetchedCar.location,
              car: fetchedCar
            })
          }

          // Eğer API'den gelen car objesinde de bu alanlar yoksa, uyar
          if (!fetchedCar.rezId || !fetchedCar.carsParkId || !fetchedCar.groupId) {
            if (isDev) {
              console.error('❌ API\'den gelen car objesinde rezId, carsParkId veya groupId eksik!')
              console.error('Car objesi:', fetchedCar)
            }
            if (isRezId && (!pickupId || !dropoffId || !pickupDate || !dropoffDate)) {
              alert('⚠️ Car information could not be loaded.\n\nPlease provide pickupId, dropoffId, pickupDate, and dropoffDate in the URL query parameters.');
            } else {
              alert('⚠️ Car information is missing. Please select again from the car list.');
            }
          }
        } catch (apiError) {
          // 404 hatası beklenen bir durum (MongoDB yoksa veya rezId ile bulunamazsa)
          if (apiError.response?.status === 404 || apiError.message?.includes('404')) {
            if (isDev) {
              console.warn('⚠️ Car not found from API (404).')
            }
            if (carId.startsWith('XML-')) {
              if (isDev) {
                console.warn('RezId formatında ID tespit edildi. Query parametrelerinde pickupId, dropoffId, pickupDate, dropoffDate gerekli.')
              }
              alert('⚠️ Car information could not be loaded.\n\nFor rezId format, please provide pickupId, dropoffId, pickupDate, and dropoffDate in the URL.\n\nExample: /reservation/XML-6900295?pickupId=73&dropoffId=73&pickupDate=2026-01-16&dropoffDate=2026-01-25');
            } else {
              if (isDev) {
                console.warn('Please select again from the car list or refresh the page.')
              }
              alert('⚠️ Car information could not be loaded.\n\nPlease select again from the car list.');
            }
          } else {
            if (isDev) {
              console.error('❌ API hatası:', apiError)
            }
            alert('⚠️ An error occurred while loading car information.\n\nPlease refresh the page.');
          }
        }
      }

      // Varsayılan lokasyon bilgilerini doldur
      if (car) {
        setFormData(prev => ({
          ...prev,
          // URL'den gelen tarihler öncelikli, sonra searchParams, sonra mevcut değerler
          pickupDate: urlPickupDate || searchParams.pickupDate || prev.pickupDate || initialSearchParams.pickupDate || '',
          dropoffDate: urlDropoffDate || searchParams.dropoffDate || prev.dropoffDate || initialSearchParams.dropoffDate || '',
          pickupLocation: {
            city: car.location?.city || '',
            address: car.location?.address || ''
          }
        }));
      }
    } catch (error) {
      if (isDev) {
        console.error('Error loading car information:', error)
      }
    } finally {
      setLoading(false)
      setTimeout(() => setIsInitialLoadDone(true), 800)
    }
  }

  // Tarih veya saat değiştiğinde Türev API ile canlı müsaitlik kontrolü
  useEffect(() => {
    if (!isInitialLoadDone || !car || !formData.pickupDate || !formData.dropoffDate) return;

    // Tarih + saat aralığı kontrolü (aynı gün daha erken bir iade saati de geçersiz)
    const pickupAt = new Date(`${formData.pickupDate}T${formData.pickupTime || '10:00'}`)
    const dropoffAt = new Date(`${formData.dropoffDate}T${formData.dropoffTime || '10:00'}`)
    if (!(dropoffAt > pickupAt)) {
      setAvailabilityError(t('reservation.invalidDateRange', 'İade tarihi alış tarihinden önce olamaz.'));
      setAvailabilitySuccess(null);
      return;
    }

    const timer = setTimeout(async () => {
      setAvailabilityChecking(true);
      setAvailabilityError(null);
      setAvailabilitySuccess(null);

      try {
        const pickupId = searchParams.pickupId || car?.location?.pickupId;
        const dropoffId = formData.sameLocation
          ? (searchParams.pickupId || car?.location?.pickupId)
          : (searchParams.dropoffId || car?.location?.dropoffId);

        const res = await checkCarAvailability({
          pickupId,
          dropoffId,
          pickupDate: formData.pickupDate,
          dropoffDate: formData.dropoffDate,
          pickupTime: formData.pickupTime || '11:00',
          dropoffTime: formData.dropoffTime || '11:00',
          carsParkId: car.carsParkId || car.externalId,
          groupId: car.groupId,
          brand: car.brand,
          model: car.model,
          currency: currency || 'EURO'
        });

        if (res.available && res.car) {
          // Türev'de müsait! Yeni ID'leri ve fiyatı güncelle
          setCar(prev => ({
            ...prev,
            ...res.car,
            carsParkId: res.carsParkId || res.car.carsParkId,
            groupId: res.groupId || res.car.groupId,
            rezId: res.rezId || res.car.rezId,
            pricePerDay: res.newPricePerDay || res.car.pricePerDay,
            totalPrice: res.newTotalPrice || res.car.totalPrice,
            days: res.days || res.car.days
          }));
          setAvailabilityError(null);
          setAvailabilitySuccess(t('reservation.carAvailableConfirmed', '✅ Araç seçilen yeni tarihler için onaylandı.'));
        } else {
          setAvailabilityError(t('reservation.carNotAvailableForDates', '⚠️ Bu araç seçilen yeni tarihlerde müsait değildir. Lütfen farklı tarihler seçin veya başka bir araç arayın.'));
          setAvailabilitySuccess(null);
        }
      } catch (err) {
        console.error('Müsaitlik kontrol hatası:', err);
      } finally {
        setAvailabilityChecking(false);
      }
    }, 600);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.pickupDate, formData.dropoffDate, formData.pickupTime, formData.dropoffTime, formData.sameLocation, isInitialLoadDone]);

  // Handle HTML5 validation messages in selected language
  // Handle HTML5 validation messages in selected language
  const handleInvalid = (e) => {
    if (e.target.validity.valueMissing) {
      e.target.setCustomValidity(t('reservation.fillRequiredFields'))
    } else if (e.target.type === 'email' && (e.target.validity.typeMismatch || e.target.validity.patternMismatch)) {
      e.target.setCustomValidity(t('reservation.invalidEmail'))
    } else {
      e.target.setCustomValidity(t('reservation.fillRequiredFields'))
    }
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    if (name.startsWith('pickupLocation.')) {
      const field = name.split('.')[1]
      setFormData(prev => ({
        ...prev,
        pickupLocation: {
          ...prev.pickupLocation,
          [field]: value
        }
      }))
    } else if (name.startsWith('dropoffLocation.')) {
      const field = name.split('.')[1]
      setFormData(prev => ({
        ...prev,
        dropoffLocation: {
          ...prev.dropoffLocation,
          [field]: value
        }
      }))
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : value
      }))
    }
  }

  const toggleExtra = (key) => {
    setSelectedExtras(prev => ({
      ...prev,
      [key]: !prev[key]
    }))
  }

  const formatDate = (dateString) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    const day = String(date.getDate()).padStart(2, '0')
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const year = date.getFullYear()
    return `${day}.${month}.${year}`
  }

  const formatTime = (timeString) => {
    if (!timeString) return '11:00'
    return timeString
  }

  const calculateDays = () => {
    if (!formData.pickupDate || !formData.dropoffDate) return 0
    const pickup = new Date(`${formData.pickupDate}T${formData.pickupTime || '10:00'}`)
    const dropoff = new Date(`${formData.dropoffDate}T${formData.dropoffTime || '10:00'}`)

    if (isNaN(pickup.getTime()) || isNaN(dropoff.getTime())) return 0

    const diffHours = (dropoff - pickup) / (1000 * 60 * 60)
    let days = Math.floor(diffHours / 24)
    const extraHours = diffHours % 24

    if (extraHours > 2) {
      days += 1
    }

    return days > 0 ? days : 1
  }

  const calculateBasePrice = () => {
    if (!car || !formData.pickupDate || !formData.dropoffDate) return 0

    // Eğer günlük fiyat varsa, bizim hesapladığımız gün sayısı ile çarp (2 saat kuralı dahil)
    const days = calculateDays();
    const possibleDailyPrices = [
      car.pricePerDay,
      car.Daily_Rental,
      car.daily_Rental,
      car.DailyRental,
      car.dailyRental,
      car.price,
      car.Price
    ];

    let dailyPriceValue = 0;
    for (const price of possibleDailyPrices) {
      if (price !== undefined && price !== null && price !== '') {
        const priceNum = typeof price === 'string' ? parseFloat(price) : price;
        if (!isNaN(priceNum) && priceNum > 0) {
          dailyPriceValue = priceNum;
          break;
        }
      }
    }

    if (dailyPriceValue > 0) {
      return dailyPriceValue * days;
    }

    // Günlük fiyat yoksa toplam fiyatı kullan
    const possibleTotalPrices = [
      car.totalPrice,
      car.Total_Rental,
      car.total_Rental,
      car.TotalRental,
      car.totalRental,
      car.TOTAL_RENTAL
    ];

    let totalPriceValue = 0;
    for (const price of possibleTotalPrices) {
      if (price !== undefined && price !== null && price !== '') {
        const priceNum = typeof price === 'string' ? parseFloat(price) : price;
        if (!isNaN(priceNum) && priceNum > 0) {
          totalPriceValue = priceNum;
          break;
        }
      }
    }

    return totalPriceValue;
  }

  const calculateExtrasPrice = () => {
    const days = Math.max(calculateDays(), 1)
    const extrasPriceEUR = extrasConfig.reduce((sum, extra) => {
      return selectedExtras[extra.key] ? sum + extra.pricePerDay * days : sum
    }, 0)
    return convertPriceSync(extrasPriceEUR) // Convert to selected currency
  }

  const calculateCommission = () => {
    const basePriceEUR = calculateBasePrice()
    // Komisyonu sadece araç kira bedeli üzerinden uygula (extralar hariç)
    const commissionEUR = basePriceEUR * 0.10 // %10 komisyon
    return convertPriceSync(commissionEUR) // Convert to selected currency
  }

  // Full price in EUR (same rule as the server: rental + extras + 10% commission on rental)
  const calculateRawTotalEUR = () => {
    const basePriceEUR = calculateBasePrice()
    const extrasPriceEUR = extrasConfig.reduce((sum, extra) => {
      return selectedExtras[extra.key] ? sum + extra.pricePerDay * Math.max(calculateDays(), 1) : sum
    }, 0)
    const commissionEUR = basePriceEUR * 0.10
    return basePriceEUR + extrasPriceEUR + commissionEUR
  }

  const calculateRawTotalPrice = () => convertPriceSync(calculateRawTotalEUR()) // in selected currency

  const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100

  // Coupon discount in EUR, computed against the full total (fixed coupons are in EUR), like the server.
  const couponDiscountEUR = (() => {
    if (!appliedCouponRaw) return 0
    const totalEUR = calculateRawTotalEUR()
    const value = Number(appliedCouponRaw.discountValue) || 0
    const d = appliedCouponRaw.discountType === 'percentage' ? round2((totalEUR * value) / 100) : round2(value)
    return Math.min(d, totalEUR)
  })()
  const appliedCoupon = appliedCouponRaw
    ? { ...appliedCouponRaw, discountAmount: round2(convertPriceSync(couponDiscountEUR)) }
    : null

  const calculateTotalPrice = () => {
    const rawTotal = calculateRawTotalPrice()
    if (appliedCoupon && appliedCoupon.discountAmount > 0) {
      return Math.max(0, Number((rawTotal - appliedCoupon.discountAmount).toFixed(2)))
    }
    return rawTotal
  }

  // Calculate how much should be paid now for the "Pay Part" option
  // Rule:
  // - Pay Part = basePrice'in %10'u + Extended Free Cancellation (tam tutarı)
  // - Extended Free Cancellation hem totale hem pay part'a tam olarak eklenir
  // - Komisyon ve diğer extralar pay part hesaplamasına dahil edilmez
  const calculatePayPartAmountEUR = () => {
    const basePriceEUR = calculateBasePrice()
    const days = Math.max(calculateDays(), 1)

    // CDW, SCDW ve Extended Free Cancellation seçildiyse payPart (ön ödeme) tutarına tam ekle
    let addedExtrasEUR = 0
    for (const extra of extrasConfig) {
      if ((extra.key === 'extendedCancellation' || extra.key === 'cdw' || extra.key === 'scdw') && selectedExtras[extra.key]) {
        addedExtrasEUR += extra.pricePerDay * days
      }
    }

    // Pay Part = basePrice'in %10'u + (varsa) CDW, SCDW & Extended Free Cancellation tutarlarının tamamı
    const payPartPercentEUR = basePriceEUR * 0.10
    return payPartPercentEUR + addedExtrasEUR
  }


  // Amount charged now. Computed in EUR exactly like the server, then converted and rounded once.
  const calculateAmountToPayNow = () => {
    const dueEUR = formData.paymentType === 'payFull' ? calculateRawTotalEUR() : calculatePayPartAmountEUR()
    const afterDiscountEUR = Math.max(0, dueEUR - Math.min(couponDiscountEUR, dueEUR))
    return round2(convertPriceSync(afterDiscountEUR))
  }

  const handleApplyCoupon = async (e) => {
    if (e) e.preventDefault()
    if (!couponCodeInput.trim()) return

    setCouponLoading(true)
    setCouponMessage(null)
    try {
      const res = await validateCoupon(couponCodeInput.trim(), round2(calculateRawTotalEUR()), 'EUR')
      if (res.isValid) {
        setAppliedCoupon({
          code: res.coupon.code,
          discountType: res.coupon.discountType,
          discountValue: res.coupon.discountValue
        })
        setCouponMessage({
          type: 'success',
          text: t('reservation.couponSuccess', {
            symbol: currencySymbol,
            amount: round2(convertPriceSync(Number(res.discountAmount) || 0)).toFixed(2)
          })
        })
      } else {
        setAppliedCoupon(null)
        let errorMsg = t('reservation.couponInvalid')
        if (res.code === 'USAGE_LIMIT_EXCEEDED' || (res.reason && res.reason.includes('limiti dolmuştur'))) {
          errorMsg = t('reservation.couponLimitReached')
        } else if (res.code === 'INACTIVE' || (res.reason && res.reason.includes('aktif değil'))) {
          errorMsg = t('reservation.couponInactive')
        } else if (res.code === 'EXPIRED' || (res.reason && res.reason.includes('tarihi geçmiştir'))) {
          errorMsg = t('reservation.couponExpired')
        } else if (res.code === 'MIN_AMOUNT_NOT_MET' || (res.reason && res.reason.includes('en az'))) {
          errorMsg = t('reservation.couponMinAmount', {
            min: res.minAmount || '',
            currency: currency
          })
        }
        setCouponMessage({
          type: 'error',
          text: errorMsg
        })
      }
    } catch (err) {
      setAppliedCoupon(null)
      const errData = err.response?.data
      let errorMsg = t('reservation.couponError')
      if (errData) {
        if (errData.code === 'USAGE_LIMIT_EXCEEDED' || (errData.reason && errData.reason.includes('limiti dolmuştur'))) {
          errorMsg = t('reservation.couponLimitReached')
        } else if (errData.code === 'INACTIVE' || (errData.reason && errData.reason.includes('aktif değil'))) {
          errorMsg = t('reservation.couponInactive')
        } else if (errData.code === 'EXPIRED' || (errData.reason && errData.reason.includes('tarihi geçmiştir'))) {
          errorMsg = t('reservation.couponExpired')
        } else if (errData.code === 'MIN_AMOUNT_NOT_MET' || (errData.reason && errData.reason.includes('en az'))) {
          errorMsg = t('reservation.couponMinAmount', {
            min: errData.minAmount || '',
            currency: currency
          })
        } else if (errData.code === 'NOT_FOUND' || errData.code === 'INVALID_INPUT' || (errData.reason && errData.reason.includes('Geçersiz'))) {
          errorMsg = t('reservation.couponInvalid')
        }
      }
      setCouponMessage({
        type: 'error',
        text: errorMsg
      })
    } finally {
      setCouponLoading(false)
    }
  }

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null)
    setCouponCodeInput('')
    setCouponMessage(null)
  }

  const submitReservation = async (paymentIntent = null) => {
    try {
      // API için gerekli parametreleri kontrol et
      // Car objesinden veya searchParams'tan al
      const pickupId = searchParams.pickupId || car?.location?.pickupId;
      const dropoffId = formData.sameLocation
        ? (searchParams.pickupId || car?.location?.pickupId)
        : (searchParams.dropoffId || car?.location?.dropoffId);

      // Car objesinden rezId, carsParkId, groupId al
      // Farklı isimlendirmeleri kontrol et
      let rezId = car?.rezId || car?.Rez_ID || car?.rez_ID || car?.RezID;
      let carsParkId = car?.carsParkId || car?.Cars_Park_ID || car?.cars_Park_ID || car?.CarsParkID;
      let groupId = car?.groupId || car?.Group_ID || car?.group_ID || car?.GroupID;

      // Eğer hala eksikse ve carId varsa, carId'den parse etmeyi dene
      // carId bazen rezId veya carsParkId olabilir
      if (!rezId && !carsParkId && carId) {
        // carId'yi kontrol et - belki rezId veya carsParkId içeriyor
        if (isDev) {
          console.warn('⚠️ Car objesinde rezId/carsParkId yok, carId kullanılıyor:', carId)
        }
      }

      // Eksik parametreleri kontrol et
      const missingParams = [];
      if (!pickupId) missingParams.push('pickupId');
      if (!dropoffId) missingParams.push('dropoffId');
      if (!rezId) missingParams.push('rezId');
      if (!carsParkId) missingParams.push('carsParkId');
      if (!groupId) missingParams.push('groupId');

      if (missingParams.length > 0) {
        console.error('❌ Rezervasyon için eksik parametreler:', missingParams);
        console.error('Car objesi:', car);
        console.error('Search params:', searchParams);
        console.error('Car rezId:', car?.rezId);
        console.error('Car carsParkId:', car?.carsParkId);
        console.error('Car groupId:', car?.groupId);
        console.error('Car location:', car?.location);
        alert(`Cannot make reservation. Missing information: ${missingParams.join(', ')}\n\nPlease try again from the car detail page.`);
        setSubmitting(false);
        return;
      }

      const reservationData = {
        carId: car?._id || carId,
        user: {
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phone: formData.phone,
          flightNumber: formData.flightNumber,
          age: parseInt(formData.age),
          country: formData.country
        },
        pickupDate: formData.pickupDate,
        pickupTime: formData.pickupTime || '11:00',
        dropoffDate: formData.dropoffDate,
        dropoffTime: formData.dropoffTime || '11:00',
        pickupLocation: formData.pickupLocation,
        dropoffLocation: formData.sameLocation
          ? { ...formData.pickupLocation, sameLocation: true }
          : formData.dropoffLocation,
        // API için gerekli parametreler
        pickupId: pickupId,
        dropoffId: dropoffId,
        rezId: rezId,
        carsParkId: carsParkId,
        groupId: groupId,
        extras: {
          selected: selectedExtras,
          totalExtrasPrice: calculateExtrasPrice(),
          config: extrasConfig
        },
        // Fiyat bilgileri
        basePrice: calculateBasePrice(),
        extrasPrice: calculateExtrasPrice(),
        commission: calculateCommission(),
        totalPrice: calculateTotalPrice(),
        paymentAmount: calculateAmountToPayNow(), // Amount to pay (depends on paymentType)
        paymentType: formData.paymentType, // 'payPart' or 'payFull'
        currency: car?.currency || 'EURO',
        days: calculateDays(),
        // Ödeme bilgileri
        paymentIntentId: paymentIntent ? paymentIntent.id : null,
        paymentStatus: paymentIntent ? 'paid' : 'pending',
        language: i18n.language // Add language for email localization
      }

      if (isDev) {
        console.log('📤 Sending reservation:', {
          pickupId,
          dropoffId,
          rezId,
          carsParkId,
          groupId
        })
      }

      // API service fonksiyonunu kullan (production'da doğru URL'i kullanır)
      // createReservation zaten response.data döndürüyor
      if (isDev) {
        console.log('📤 Sending reservation...')
      }
      const reservationResponse = await createReservation(reservationData)
      if (isDev) {
        console.log('✅ Reservation successful! Response:', reservationResponse)
      }

      // Response kontrolü
      if (!reservationResponse) {
        throw new Error('Reservation response not received');
      }

      // Reservation number kontrolü
      const reservationNumber = reservationResponse.reservationNumber ||
        reservationResponse.reservation_number ||
        `RES-${Date.now()}`;

      if (isDev) {
        console.log('✅ Reservation number:', reservationNumber)
      }

      // Save reservation information to localStorage (to use when MongoDB is not available)
      const reservationInfo = {
        ...reservationResponse,
        reservationNumber, // Normalized reservation number
        car: car // Add car information
      }

      if (isDev) {
        console.log('💾 Saving reservation information to localStorage...')
      }
      localStorage.setItem(`reservation_${reservationNumber}`, JSON.stringify(reservationInfo))

      // External API hatası varsa uyarı göster ama rezervasyonu tamamla
      if (reservationResponse.externalApiError) {
        if (isDev) {
          console.warn('⚠️ External API hatası:', reservationResponse.externalApiError)
        }
        // Uyarı mesajı göster ama rezervasyonu tamamla
        // alert(`⚠️ Reservation saved but could not be sent to external API.\n\n${reservationResponse.externalApiError}\n\nYour reservation number: ${reservationNumber}\n\nPlease contact the API provider: 0312 870 10 35`);
        console.warn('⚠️ Reservation saved but external API failed:', reservationResponse.externalApiError);
      }

      if (isDev) {
        console.log('🚀 Redirecting to reservation confirmation page...')
      }
      navigate(`/reservation-confirmation/${reservationNumber}`, {
        state: { reservation: reservationInfo }
      })
    } catch (error) {
      if (isDev) {
        console.error('❌ Reservation error:', error)
        console.error('❌ Error response:', error.response)
        console.error('❌ Error response data:', error.response?.data)
        console.error('❌ Error message:', error.message)
        console.error('❌ Error stack:', error.stack)
      }

      // Detaylı hata mesajı göster
      let errorMessage = 'An error occurred while making the reservation.';

      if (error.response) {
        // Backend'den gelen hata mesajı
        const errorData = error.response.data;
        if (errorData && errorData.error) {
          errorMessage = errorData.error;
        }

        if (isDev) {
          console.error('❌ Backend hata data:', errorData)
        }

        if (error.response.status === 400 || error.response.status === 409) {
          // Eğer hata mesajı "API: False" veya benzeri ise, çakışma uyarısı göster
          // Veya direkt 409 Conflict döndüyse
          if (error.response.status === 409 || errorMessage.includes('API: False') || errorMessage.includes('no longer available') || errorMessage.includes('kiralandı')) {
            const conflictMsg = `${t('reservation.carNoLongerAvailable') || 'This car is no longer available.'}\n${t('reservation.pleaseSelectAnotherCar') || 'Please select another car.'}`;
            setError(conflictMsg);
            setSubmitting(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
          }

          if (errorData.received) {
            const missing = Object.entries(errorData.received)
              .filter(([, value]) => !value)
              .map(([k]) => k);
            if (missing.length > 0) {
              errorMessage += `\n\nEksik parametreler: ${missing.join(', ')}`;
            }
          }
        }
      } else if (error.request) {
        errorMessage = i18n.language?.startsWith('tr')
          ? 'Sunucuya bağlanılamadı. Lütfen internet bağlantınızı kontrol edin.'
          : 'Could not connect to the server. Please check your internet connection.';
      } else {
        errorMessage = error.message || errorMessage;
      }

      setError(errorMessage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (isDev) {
        console.warn('⚠️ Reservation error:', errorMessage);
      }
    } finally {
      setSubmitting(false)
    }
  }

  const _handlePaymentSuccess = async (paymentIntent) => {
    // Payment successful, now create the reservation
    if (isDev) {
      console.log('Payment successful:', paymentIntent)
    }
    setShowPayment(false);
    await submitReservation(paymentIntent);
  };

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)

    // Validate required fields
    if (!formData.firstName || !formData.lastName || !formData.email || !formData.phone) {
      alert(t('reservation.fillRequiredFields'));
      setSubmitting(false);
      return;
    }

    const pickupAt = new Date(`${formData.pickupDate}T${formData.pickupTime || '10:00'}`)
    const dropoffAt = new Date(`${formData.dropoffDate}T${formData.dropoffTime || '10:00'}`)
    if (!(dropoffAt > pickupAt)) {
      setAvailabilityError(t('reservation.invalidDateRange', 'İade tarihi alış tarihinden önce olamaz.'))
      setSubmitting(false)
      return
    }

    const pickupId = searchParams.pickupId || car?.location?.pickupId;
    const dropoffId = formData.sameLocation
      ? (searchParams.pickupId || car?.location?.pickupId)
      : (searchParams.dropoffId || car?.location?.dropoffId);

    let rezId = car?.rezId || car?.Rez_ID || car?.rez_ID || car?.RezID;
    let carsParkId = car?.carsParkId || car?.Cars_Park_ID || car?.cars_Park_ID || car?.CarsParkID;
    let groupId = car?.groupId || car?.Group_ID || car?.group_ID || car?.GroupID;

    const reservationData = {
      carId: car?._id || carId,
      car: car,
      user: {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        flightNumber: formData.flightNumber,
        age: parseInt(formData.age || '25'),
        country: formData.country,
        licenseNumber: formData.licenseNumber || ''
      },
      pickupDate: formData.pickupDate,
      pickupTime: formData.pickupTime || '11:00',
      dropoffDate: formData.dropoffDate,
      dropoffTime: formData.dropoffTime || '11:00',
      pickupLocation: formData.pickupLocation,
      dropoffLocation: formData.sameLocation
        ? { ...formData.pickupLocation, sameLocation: true }
        : formData.dropoffLocation,
      pickupId: pickupId,
      dropoffId: dropoffId,
      rezId: rezId,
      carsParkId: carsParkId,
      groupId: groupId,
      extras: {
        selected: selectedExtras,
        totalExtrasPrice: calculateExtrasPrice(),
        config: extrasConfig
      },
      basePrice: calculateBasePrice(),
      calculatedBasePrice: calculateBasePrice(),
      commission: calculateCommission(),
      originalTotalPrice: calculateRawTotalPrice(),
      totalPrice: calculateTotalPrice(),
      paymentAmount: calculateAmountToPayNow(),
      paymentType: formData.paymentType,
      appliedCoupon: appliedCoupon,
      couponCode: appliedCoupon ? appliedCoupon.code : null,
      discountAmount: appliedCoupon ? appliedCoupon.discountAmount : 0,
      currency: currency
    };

    setPendingData(reservationData);
    setSubmitting(false);
    setShowPayment(true);
  }

  // ---------------------------------------------------------------
  // Presentation (UI) state — does not affect business logic
  // ---------------------------------------------------------------
  const [summaryOpen, setSummaryOpen] = useState(false)
  const [couponOpen, setCouponOpen] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const lastInvalidAt = useRef(0)

  // Mobile summary sheet: close on Escape, lock page scroll while open
  useEffect(() => {
    if (!summaryOpen) return
    const onKey = (e) => { if (e.key === 'Escape') setSummaryOpen(false) }
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [summaryOpen])

  // Native validation stays in charge (required / type / min + handleInvalid's localized message).
  // We only move the message from the browser bubble to an inline error and bring the first invalid field into view.
  const onFieldInvalid = (e) => {
    handleInvalid(e)
    e.preventDefault()
    const el = e.target
    const message = el.validationMessage
    setFieldErrors(prev => ({ ...prev, [el.name]: message }))
    const now = Date.now()
    if (now - lastInvalidAt.current > 400) {
      lastInvalidAt.current = now
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      el.focus({ preventScroll: true })
    }
  }

  const onFieldInput = (e) => {
    e.target.setCustomValidity('')
    const { name } = e.target
    setFieldErrors(prev => (prev[name] ? { ...prev, [name]: undefined } : prev))
  }

  // App-bar back: go back in history when there is one, otherwise home
  const goBack = () => {
    if (window.history.state && window.history.state.idx > 0) navigate(-1)
    else navigate('/')
  }

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-slate-50 dark:bg-ink">
        <SEO title={t('reservation.pageTitle')} noindex={true} />
        <AppBar title={t(`${T}.summary.title`)} onBack={goBack}
        backLabel={t(`${T}.back`)} />
        <TripBand className="hidden lg:block">
          <div className="mx-auto max-w-[1200px] px-8 pb-28 pt-8">
            <span className="block h-4 w-40 animate-pulse rounded-lg bg-white/10" />
            <span className="mt-10 block h-10 w-[28rem] max-w-full animate-pulse rounded-xl bg-white/10" />
            <span className="mt-4 block h-4 w-80 max-w-full animate-pulse rounded-lg bg-white/10" />
          </div>
        </TripBand>
        <div className="relative mx-auto max-w-[1200px] px-4 pb-16 pt-4 sm:px-6 lg:-mt-20 lg:px-8 lg:pt-0" aria-busy="true">
          <span className="sr-only">{t('home.loading')}</span>
          <div className="grid items-start gap-3 sm:gap-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8">
            <div className="space-y-3 sm:space-y-5">
              <Card className="flex gap-4 rounded-3xl p-4 lg:hidden">
                <Skeleton className="h-24 w-32 rounded-2xl" />
                <div className="flex-1 space-y-2 pt-1">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </Card>
              {[0, 1, 2].map((i) => (
                <Card key={i} className={`rounded-3xl p-5 sm:p-7 ${liftShadow}`}>
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-9 w-9 rounded-2xl" />
                    <Skeleton className="h-5 w-44" />
                  </div>
                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    <Skeleton className="h-48 rounded-3xl" />
                    <Skeleton className="h-48 rounded-3xl" />
                  </div>
                </Card>
              ))}
            </div>
            <Card className={`hidden overflow-hidden rounded-3xl lg:block ${liftShadow}`}>
              <Skeleton className="h-44 rounded-none" />
              <div className="p-6">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="mt-2 h-3 w-1/2" />
                <Skeleton className="mt-6 h-24" />
                <div className="mt-6 space-y-3">
                  {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-4" />)}
                </div>
                <Skeleton className="mt-6 h-10" />
              </div>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  if (!car) {
    return (
      <div className="min-h-[70vh] bg-slate-50 dark:bg-ink">
        <SEO title={t('reservation.pageTitle')} noindex={true} />
        <AppBar title={t('reservation.carNotFound')} onBack={goBack}
        backLabel={t(`${T}.back`)} />
        <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
          <Card className={`mx-auto max-w-md rounded-3xl p-8 text-center ${liftShadow}`}>
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300">
              <Icon name="info" className="h-6 w-6" />
            </span>
            <h1 className="mt-5 text-2xl font-bold tracking-tight text-ink dark:text-white">{t('reservation.carNotFound')}</h1>
            <p className="mt-2 text-[15px] text-slate-500 dark:text-slate-400">{t(`${T}.notFoundBody`)}</p>
            <Link
              to="/cars"
              className={`mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 ${pressable}`}
            >
              <Icon name="arrowL" className="h-4 w-4" />
              {t(`${T}.backToResults`)}
            </Link>
          </Card>
        </div>
      </div>
    )
  }

  // ---- Values derived for display only (read-only) ----
  const cdwOn = !!selectedExtras['cdw']
  const carImageFallback = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2Y1ZjVmNSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMjAiIGZpbGw9IiM5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5BcmHDpyBSZXNtaTwvdGV4dD48L3N2Zz4='
  const onCarImgError = (e) => {
    if (!e.target.src.includes('data:image/svg+xml')) {
      e.target.src = carImageFallback
    }
  }
  // Display-only: "FIAT EGEA" -> "Fiat Egea" (short codes like BMW / VW stay upper-case), same as the results page
  const carName = `${car.brand || car.Brand || ''} ${car.model || car.Car_Name || ''}`
    .trim()
    .replace(/[A-ZÇĞİÖŞÜ]{4,}/g, (w) => w.charAt(0) + w.slice(1).toLowerCase())
  const categoryRawDisplay = (car.group_str || car.groupStr || car.Group_Str || 'STANDARD').trim()
  const categoryLabel = (() => {
    const categoryRaw = categoryRawDisplay.toUpperCase()
    const map = {
      'STANDARD': t('common.standard'),
      'MINI': t('common.mini'),
      'ECONOMY': t('common.economy'),
      'COMPACT': t('common.compact'),
      'INTERMEDIATE': t('common.intermediate'),
      'MIDSIZE': t('common.midsize')
    }
    return map[categoryRaw] || categoryRaw.charAt(0) + categoryRaw.slice(1).toLowerCase()
  })()
  const tone = toneFor(categoryRawDisplay)
  const transmissionLabel = (() => {
    const transmission = (car.transmission || car.Transmission || '').toLowerCase()
    const isManual = transmission.includes('manuel') || transmission.includes('manual') || transmission === 'm'
    return isManual ? t('common.manual') : t('common.automatic')
  })()
  const seatsCount = car.seats || car.Seats || car.chairs || car.Chairs || 5
  const hasDates = !!(formData.pickupDate && formData.dropoffDate)
  const daysCount = calculateDays()
  const billedDays = Math.max(daysCount, 1)
  const dropoffDisplay = formData.sameLocation ? formData.pickupLocation : formData.dropoffLocation
  const otherExtras = extrasConfig.filter(e => e.key !== 'cdw')
  const selectedList = extrasConfig.filter(e => selectedExtras[e.key])

  const cdwPerDay = convertPriceSync(6)
  const totalPrice = calculateTotalPrice()
  const payNow = calculateAmountToPayNow()
  const payAtPickup = Math.max(0, Number((totalPrice - payNow).toFixed(2)))
  const payPartAmount = convertPriceSync(calculatePayPartAmountEUR())
  const payPartRest = Math.max(0, Number((calculateRawTotalPrice() - payPartAmount).toFixed(2)))
  const submitDisabled = submitting || availabilityChecking || !!availabilityError || !formData.pickupDate || !formData.dropoffDate

  const lang = i18n.language || 'en'
  const prettyDate = (d, opts = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) => {
    if (!d) return ''
    const dt = new Date(`${d}T00:00:00`)
    if (isNaN(dt.getTime())) return formatDate(d)
    try { return dt.toLocaleDateString(lang, opts) } catch { return formatDate(d) }
  }
  const placeLine = (loc) => [loc?.city, loc?.address].filter(Boolean).join(' · ')
  const daysText = (n) => t(`${T}.daysCount`, { count: n })
  const symbol = currencySymbol
  const shortDate = { day: 'numeric', month: 'short' }
  const dateRange = hasDates ? `${prettyDate(formData.pickupDate, shortDate)} – ${prettyDate(formData.dropoffDate, shortDate)}` : ''
  const carImage = car.image || carImageFallback

  // Numbered sections (extras disappears if the car has none)
  let stepCounter = 0
  const stepNo = {
    protection: ++stepCounter,
    extras: otherExtras.length > 0 ? ++stepCounter : null,
    driver: ++stepCounter,
    trip: ++stepCounter,
    payment: ++stepCounter,
  }

  const protectionFeatures = [
    t(`${T}.protection.features.excess`),
    t(`${T}.protection.features.deposit`),
    t(`${T}.protection.features.bodyGlass`),
    t(`${T}.protection.features.roadside`),
  ]
  const tierLabels = {
    included: t(`${T}.protection.included`),
    notIncluded: t(`${T}.protection.notIncluded`),
    selected: t(`${T}.protection.selected`),
    choose: t(`${T}.protection.choose`),
  }
  const extraLabels = { perDay: t(`${T}.perDay`), add: t(`${T}.extras.add`), added: t(`${T}.extras.added`) }

  const progress = [
    { key: 'search', to: '/', done: true },
    { key: 'selectCar', to: '/cars', done: true },
    { key: 'details', current: true },
    { key: 'payment' },
  ].map((s) => ({ ...s, label: t(`${T}.progress.${s.key}`) }))

  const chooseFullProtection = () => setSelectedExtras(prev => ({ ...prev, cdw: true }))
  const chooseBasicProtection = () => setSelectedExtras(prev => ({ ...prev, cdw: false }))

  // Sheet CTA: close the sheet, then submit the same form (native validation + handleSubmit run as usual)
  const submitFromSheet = () => {
    setSummaryOpen(false)
    window.setTimeout(() => {
      const form = document.getElementById('reservation-form')
      if (!form) return
      if (typeof form.requestSubmit === 'function') form.requestSubmit()
      else form.querySelector('button[type="submit"]')?.click()
    }, 80)
  }

  /* ---------------- Summary (desktop card + mobile sheet) ---------------- */
  const renderSummary = (variant = 'card') => {
    const inSheet = variant === 'sheet'
    const px = inSheet ? '' : 'px-6'
    return (
      <div>
        {/* Car on its class tone */}
        <ToneStage
          src={carImage}
          alt={carName}
          category={categoryRawDisplay}
          onError={onCarImgError}
          className={inSheet ? 'h-36 rounded-2xl' : 'h-44'}
          imgClassName="p-4"
        >
          <span className={`absolute left-4 top-4 rounded-full px-2.5 py-1 text-xs font-semibold ${tone.chip}`}>{categoryLabel}</span>
        </ToneStage>
        <div className={`${px} pt-5`}>
          <p className="text-xl font-bold leading-tight tracking-tight text-ink dark:text-white">{carName}</p>
          <p className="mt-0.5 text-[13px] text-slate-500 dark:text-slate-400">{t('reservation.orSimilar')}</p>
          <div className="mt-3 flex flex-wrap gap-2 text-[13px] font-medium text-slate-700 dark:text-slate-200">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 dark:bg-white/[0.06]"><Icon name="seat" className="h-3.5 w-3.5 text-slate-500" />{seatsCount} {t('reservation.seats').toLowerCase()}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 dark:bg-white/[0.06]"><Icon name="gear" className="h-3.5 w-3.5 text-slate-500" />{transmissionLabel}</span>
            {hasDates && <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 dark:bg-white/[0.06]"><Icon name="calendar" className="h-3.5 w-3.5 text-slate-500" />{daysText(daysCount)}</span>}
          </div>
        </div>

        {/* Trip */}
        <div className={`${px} mt-5 border-t border-slate-100 py-4 dark:border-white/5`}>
          <TripTimeline
            compact
            pickup={{ label: t(`${T}.summary.pickup`), date: hasDates ? prettyDate(formData.pickupDate) : '—', time: hasDates ? formatTime(formData.pickupTime) : '', place: placeLine(formData.pickupLocation) }}
            ret={{ label: t(`${T}.summary.return`), date: hasDates ? prettyDate(formData.dropoffDate) : '—', time: hasDates ? formatTime(formData.dropoffTime) : '', place: placeLine(dropoffDisplay) }}
          />
        </div>

        {hasDates ? (
          <>
            {/* Price breakdown */}
            <div className={`${px} border-t border-slate-100 py-3 dark:border-white/5`}>
              <SummaryRow
                label={<>{t(`${T}.summary.rental`)} <span className="text-slate-400 dark:text-slate-500">· {daysText(daysCount)}</span></>}
                value={<Price value={convertPriceSync(calculateBasePrice())} symbol={symbol} size="sm" />}
              />
              {selectedList.map((extra) => (
                <SummaryRow
                  key={extra.key}
                  label={extra.key === 'cdw' ? t(`${T}.protection.fullName`) : extra.label}
                  value={<Price value={convertPriceSync(extra.pricePerDay * billedDays)} symbol={symbol} size="sm" />}
                />
              ))}
              {!cdwOn && (
                <SummaryRow
                  label={t(`${T}.summary.damageCover`)}
                  value={<span className="font-medium text-amber-700 dark:text-amber-300">{t(`${T}.summary.notCovered`)}</span>}
                />
              )}
              <SummaryRow label={t(`${T}.summary.serviceFee`)} value={<Price value={calculateCommission()} symbol={symbol} size="sm" />} />
              <AnimatePresence initial={false}>
                {appliedCoupon && appliedCoupon.discountAmount > 0 && (
                  <motion.div
                    key="coupon-row"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <SummaryRow
                      label={<span className="text-emerald-700 dark:text-emerald-400">{t('reservation.couponDiscount')} · {appliedCoupon.code}</span>}
                      value={<span className="text-emerald-700 dark:text-emerald-400">−{symbol}{fmtMoney(appliedCoupon.discountAmount)}</span>}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Total — the hero number */}
            <div className={`${px} border-t border-slate-100 pb-6 pt-5 dark:border-white/5`}>
              <div className="flex items-end justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[15px] font-bold text-ink dark:text-white">{t(`${T}.summary.total`)}</p>
                  <p className="mt-0.5 text-[13px] text-slate-500 dark:text-slate-400">{t(`${T}.summary.forDays`, { count: daysCount })} · {t(`${T}.summary.allIn`)}</p>
                </div>
                <span className="shrink-0 text-[2.25rem] font-bold leading-none tracking-tight text-ink dark:text-white">
                  <span className="mr-0.5 align-top text-[0.5em] font-semibold opacity-60">{symbol}</span>
                  <AnimatedNumber value={totalPrice} format={fmtMoney} />
                </span>
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-2">
                <div className="rounded-2xl bg-ink px-4 py-3 text-white dark:bg-white dark:text-ink">
                  <dt className="text-xs font-medium opacity-70">{t(`${T}.summary.payNow`)}</dt>
                  <dd className="mt-0.5 text-lg font-bold tabular-nums tracking-tight">{symbol}<AnimatedNumber value={payNow} format={fmtMoney} /></dd>
                  <dd className="truncate text-[11px] opacity-60">{formData.paymentType === 'payPart' ? t('reservation.payPart') : t('reservation.payFull')}</dd>
                </div>
                <div className="rounded-2xl bg-slate-100 px-4 py-3 dark:bg-white/[0.06]">
                  <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">{t(`${T}.summary.payAtPickup`)}</dt>
                  <dd className="mt-0.5 text-lg font-bold tabular-nums tracking-tight text-ink dark:text-white">{symbol}<AnimatedNumber value={payAtPickup} format={fmtMoney} /></dd>
                </div>
              </dl>
            </div>
          </>
        ) : (
          <p className={`${px} border-t border-slate-100 py-6 text-center text-sm text-slate-500 dark:border-white/5 dark:text-slate-400`}>
            {t('reservation.pleaseSelectDates')}
          </p>
        )}
      </div>
    )
  }

  const renderHelp = () => (
    <div className="text-sm">
      <p className="font-semibold text-ink dark:text-white">{t(`${T}.help.title`)}</p>
      <p className="mt-0.5 text-[13px] text-slate-500 dark:text-slate-400">{t(`${T}.help.body`)}</p>
      <div className="mt-3 flex flex-wrap gap-2 text-[13px]">
        <a href="mailto:info@hwrental.com" className={`inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-3.5 font-medium text-slate-700 ring-1 ring-inset ring-slate-200 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:bg-white/5 dark:text-slate-200 dark:ring-white/10 dark:hover:text-white ${pressable}`}>
          <Icon name="mail" className="h-4 w-4 text-slate-400" />info@hwrental.com
        </a>
        <Link to="/contact" className={`inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-3.5 font-medium text-slate-700 ring-1 ring-inset ring-slate-200 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:bg-white/5 dark:text-slate-200 dark:ring-white/10 dark:hover:text-white ${pressable}`}>
          <Icon name="phone" className="h-4 w-4 text-slate-400" />{t(`${T}.help.contact`)}
        </Link>
      </div>
    </div>
  )

  const linkCls = 'rounded font-medium text-ink underline decoration-slate-300 underline-offset-2 hover:decoration-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:text-white dark:decoration-white/30'
  const dateInputCls = `${fieldCls} tabular-nums [color-scheme:light] dark:[color-scheme:dark]`

  return (
    <div className="min-h-screen bg-slate-50 pb-[calc(7.5rem+env(safe-area-inset-bottom))] text-slate-700 lg:pb-24 dark:bg-ink dark:text-slate-300">
      <SEO title={t('reservation.pageTitle')} noindex={true} />

      {/* ============ Mobile / tablet: app bar ============ */}
      <AppBar
        title={t(`${T}.summary.title`)}
        subtitle={[carName, dateRange].filter(Boolean).join(' · ')}
        onBack={goBack}
        backLabel={t(`${T}.back`)}
      />

      {/* ============ Desktop: trip band ============ */}
      <TripBand className="hidden lg:block">
        <div className="mx-auto max-w-[1200px] px-8 pb-28 pt-7">
          <div className="flex items-center justify-between gap-6">
            <Link
              to="/cars"
              className="-ml-2 inline-flex items-center gap-2 rounded-full px-2 py-1.5 text-sm font-medium text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <Icon name="arrowL" className="h-4 w-4" />
              {t(`${T}.backToResults`)}
            </Link>
            <StepTrail steps={progress} label={t(`${T}.progress.label`)} />
          </div>

          <h1 className="mt-10 max-w-4xl text-[40px] font-bold leading-[1.05] tracking-tight text-white xl:text-[44px]">
            <span className="text-white/55">{t(`${T}.band.almost`)}</span>
            <span className="text-white/25"> — </span>
            {carName}
          </h1>
          <p className="mt-3 max-w-xl text-[15px] text-white/60">{t(`${T}.subtitle`)}</p>

          <ul className="mt-6 flex flex-wrap gap-2 text-[13px] font-medium text-white/85">
            {placeLine(formData.pickupLocation) && (
              <li className="inline-flex items-center gap-2 rounded-full bg-white/[0.07] px-3.5 py-1.5 ring-1 ring-inset ring-white/10">
                <Icon name="pin" className="h-4 w-4 text-white/50" />{placeLine(formData.pickupLocation)}
              </li>
            )}
            {hasDates && (
              <li className="inline-flex items-center gap-2 rounded-full bg-white/[0.07] px-3.5 py-1.5 tabular-nums ring-1 ring-inset ring-white/10">
                <Icon name="calendar" className="h-4 w-4 text-white/50" />{dateRange}
              </li>
            )}
            {hasDates && (
              <li className="inline-flex items-center gap-2 rounded-full bg-white/[0.07] px-3.5 py-1.5 ring-1 ring-inset ring-white/10">
                <Icon name="clock" className="h-4 w-4 text-white/50" />{daysText(daysCount)}
              </li>
            )}
            <li className="inline-flex items-center gap-2 rounded-full bg-white/[0.07] px-3.5 py-1.5 ring-1 ring-inset ring-white/10">
              <Icon name="gear" className="h-4 w-4 text-white/50" />{transmissionLabel} · {categoryLabel}
            </li>
          </ul>
        </div>
      </TripBand>

      <div className="relative mx-auto max-w-[1200px] px-4 pt-4 sm:px-6 sm:pt-6 lg:-mt-20 lg:px-8 lg:pt-0">
        <div className="grid grid-cols-1 items-start gap-3 sm:gap-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8">

          {/* ============ Left: form ============ */}
          <div className="min-w-0">

            {/* Mobile / tablet: car hero card */}
            <div className="mb-3 overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:mb-5 lg:hidden dark:border-white/10 dark:bg-ink-900">
              <div className="flex">
                <ToneStage
                  src={carImage}
                  alt={carName}
                  category={categoryRawDisplay}
                  onError={onCarImgError}
                  className="min-h-[128px] w-[42%] shrink-0 sm:w-60"
                >
                  <span className={`absolute left-3 top-3 rounded-full px-2 py-0.5 text-[11px] font-semibold ${tone.chip}`}>{categoryLabel}</span>
                </ToneStage>
                <div className="flex min-w-0 flex-1 flex-col justify-center p-4">
                  <p className="break-words text-lg font-bold leading-tight tracking-tight text-ink dark:text-white">{carName}</p>
                  <p className="mt-0.5 text-[13px] text-slate-500 dark:text-slate-400">{t('reservation.orSimilar')} · {transmissionLabel}</p>
                  {hasDates ? (
                    <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-medium text-ink dark:text-white">
                      <span className="inline-flex items-center gap-1.5 tabular-nums"><Icon name="calendar" className="h-4 w-4 text-slate-400" />{dateRange}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:bg-white/10 dark:text-slate-300">{daysText(daysCount)}</span>
                    </p>
                  ) : (
                    <p className="mt-3 text-[13px] text-slate-500 dark:text-slate-400">{t('reservation.pleaseSelectDates')}</p>
                  )}
                </div>
              </div>
              <div className="border-t border-slate-100 px-4 py-3 dark:border-white/5">
                <StepBars
                  total={4}
                  current={3}
                  caption={<>{t(`${T}.progress.stepOf`, { current: 3, total: 4 })} · <span className="font-semibold text-ink dark:text-white">{t(`${T}.progress.details`)}</span></>}
                />
              </div>
            </div>

            {/* Submit / availability error from the server */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div role="alert" className={`mb-3 flex items-start gap-3 rounded-3xl border border-red-200 bg-red-50 p-4 sm:mb-5 sm:p-5 dark:border-red-500/20 dark:bg-red-500/10 ${liftShadow}`}>
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-400">
                      <Icon name="info" className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <h3 className="text-[15px] font-semibold text-red-800 dark:text-red-200">
                        {error.includes(t('reservation.carNoLongerAvailable')) ? (t('common.warning') || 'Warning') : (t('common.error') || 'Error')}
                      </h3>
                      <p className="mt-0.5 whitespace-pre-line break-words text-sm text-red-700 dark:text-red-300">{error}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setError(null)}
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-red-500 transition-colors hover:bg-red-100 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:hover:bg-red-500/10"
                      aria-label={t(`${T}.close`)}
                    >
                      <Icon name="x" className="h-4 w-4" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <form id="reservation-form" onSubmit={handleSubmit} className="flex flex-col gap-3 sm:gap-5 lg:gap-6">

              {/* 1 — Protection (signature element) */}
              <StepCard id="res-protection" step={stepNo.protection} title={t(`${T}.protection.title`)} subtitle={t(`${T}.protection.subtitle`)}>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4" role="group" aria-label={t(`${T}.protection.title`)}>
                  <TierCard
                    selected={cdwOn}
                    onSelect={chooseFullProtection}
                    dark
                    icon="shield"
                    badge={t(`${T}.protection.recommended`)}
                    name={t(`${T}.protection.fullName`)}
                    tagline={t(`${T}.protection.fullTagline`)}
                    price={
                      <>
                        <span className="text-lg font-semibold text-white/60">+</span>
                        <Price value={cdwPerDay} symbol={symbol} size="xl" className="!text-white" />
                        <span className="text-[13px] text-white/60">{t(`${T}.perDay`)}</span>
                      </>
                    }
                    priceNote={hasDates ? t(`${T}.protection.totalFor`, { amount: `${symbol}${fmtMoney(cdwPerDay * calculateDays())}`, count: daysCount }) : ''}
                    features={protectionFeatures}
                    included
                    labels={tierLabels}
                  />
                  <TierCard
                    selected={!cdwOn}
                    onSelect={chooseBasicProtection}
                    icon="info"
                    badge={t(`${T}.protection.basicBadge`)}
                    name={t(`${T}.protection.basicName`)}
                    tagline={t(`${T}.protection.basicTagline`)}
                    price={<span className="text-[2rem] font-bold leading-none tracking-tight">{t(`${T}.protection.noExtraCost`)}</span>}
                    priceNote={t(`${T}.protection.basicDeposit`)}
                    features={protectionFeatures}
                    included={false}
                    labels={tierLabels}
                  />
                </div>

                {/* Existing "no CDW" warning, as a calm callout */}
                <AnimatePresence initial={false}>
                  {!cdwOn && (
                    <motion.div
                      key="cdw-warning"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div role="status" className="mt-4 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center dark:border-amber-500/20 dark:bg-amber-500/10">
                        <span className="hidden h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 sm:grid dark:bg-amber-500/15 dark:text-amber-300">
                          <Icon name="info" className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1 text-sm">
                          <p className="font-semibold text-amber-900 dark:text-amber-100">{t(`${T}.protection.warningTitle`)}</p>
                          <p className="mt-0.5 text-amber-800 dark:text-amber-200/80">{t('reservation.cdwMissingWarningDesc')}</p>
                        </div>
                        <Button type="button" variant="secondary" onClick={chooseFullProtection} className={`shrink-0 rounded-2xl ${pressable}`}>
                          <Icon name="shield" className="h-4 w-4" />
                          {t(`${T}.protection.warningCta`)}
                        </Button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </StepCard>

              {/* 2 — Extras */}
              {otherExtras.length > 0 && (
                <StepCard id="res-extras" step={stepNo.extras} title={t(`${T}.extras.title`)} subtitle={t(`${T}.extras.subtitle`)}>
                  <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {otherExtras.map((extra) => (
                      <li key={extra.key}>
                        <ExtraTile
                          on={!!selectedExtras[extra.key]}
                          onToggle={() => toggleExtra(extra.key)}
                          icon={EXTRA_ICON[extra.key] || 'plus'}
                          label={extra.label}
                          description={extra.description}
                          total={convertPriceSync(extra.pricePerDay * billedDays)}
                          perDay={convertPriceSync(extra.pricePerDay)}
                          symbol={symbol}
                          labels={extraLabels}
                        />
                      </li>
                    ))}
                  </ul>
                </StepCard>
              )}

              {/* 3 — Driver details */}
              <StepCard id="res-driver" step={stepNo.driver} title={t(`${T}.driver.title`)} subtitle={t(`${T}.driver.subtitle`)}>
                <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
                  <Field label={bareLabel(t('reservation.firstName'))} htmlFor="res-firstName" required error={fieldErrors.firstName}>
                    <input
                      id="res-firstName"
                      type="text"
                      name="firstName"
                      autoComplete="given-name"
                      value={formData.firstName}
                      onChange={handleChange}
                      onInvalid={onFieldInvalid}
                      onInput={onFieldInput}
                      required
                      aria-invalid={fieldErrors.firstName ? true : undefined}
                      placeholder={t('reservation.placeholderFirstName')}
                      className={fieldCls}
                    />
                  </Field>
                  <Field label={bareLabel(t('reservation.lastName'))} htmlFor="res-lastName" required error={fieldErrors.lastName}>
                    <input
                      id="res-lastName"
                      type="text"
                      name="lastName"
                      autoComplete="family-name"
                      value={formData.lastName}
                      onChange={handleChange}
                      onInvalid={onFieldInvalid}
                      onInput={onFieldInput}
                      required
                      aria-invalid={fieldErrors.lastName ? true : undefined}
                      placeholder={t('reservation.placeholderLastName')}
                      className={fieldCls}
                    />
                  </Field>
                  <Field label={bareLabel(t('reservation.email'))} htmlFor="res-email" required error={fieldErrors.email} hint={t(`${T}.driver.emailHint`)}>
                    <input
                      id="res-email"
                      type="email"
                      name="email"
                      autoComplete="email"
                      value={formData.email}
                      onChange={handleChange}
                      onInvalid={onFieldInvalid}
                      onInput={onFieldInput}
                      required
                      aria-invalid={fieldErrors.email ? true : undefined}
                      placeholder={t('reservation.placeholderEmail')}
                      className={fieldCls}
                    />
                  </Field>
                  <Field label={bareLabel(t('reservation.phone'))} htmlFor="res-phone" required hint={t(`${T}.driver.phoneHint`)} className="min-w-0">
                    <div className="flex items-center rounded-xl border border-slate-300 bg-white px-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10 dark:border-white/15 dark:bg-white/5 [&_.PhoneInput]:w-full [&_.PhoneInputCountry]:!mr-2.5 [&_input]:!min-w-0 [&_input]:!flex-1 [&_input]:!rounded-none [&_input]:!border-0 [&_input]:!bg-transparent [&_input]:!px-0 [&_input]:!py-3 [&_input]:!text-base [&_input]:!text-ink [&_input]:!shadow-none [&_input]:!outline-none [&_input]:placeholder:!text-slate-400 lg:[&_input]:!py-2.5 lg:[&_input]:!text-[15px] dark:[&_input]:!text-white">
                      <PhoneInput
                        international
                        defaultCountry="TR"
                        value={formData.phone}
                        onChange={(val) => setFormData(prev => ({ ...prev, phone: val || '' }))}
                        name="phone"
                        id="res-phone"
                        required
                        placeholder={t('reservation.placeholderPhone')}
                        className="custom-phone-input"
                      />
                    </div>
                  </Field>
                  <Field label={bareLabel(t('reservation.age'))} htmlFor="res-age" required error={fieldErrors.age} hint={t(`${T}.driver.ageHint`)}>
                    <input
                      id="res-age"
                      type="number"
                      inputMode="numeric"
                      name="age"
                      value={formData.age}
                      onChange={handleChange}
                      onInvalid={onFieldInvalid}
                      onInput={onFieldInput}
                      min="18"
                      required
                      aria-invalid={fieldErrors.age ? true : undefined}
                      placeholder={t('reservation.placeholderAge')}
                      className={`${fieldCls} tabular-nums`}
                    />
                  </Field>
                  <Field label={bareLabel(t('reservation.country'))} htmlFor="res-country" required error={fieldErrors.country} hint={t(`${T}.driver.countryHint`)}>
                    <input
                      id="res-country"
                      type="text"
                      name="country"
                      autoComplete="country-name"
                      value={formData.country}
                      onChange={handleChange}
                      onInvalid={onFieldInvalid}
                      onInput={onFieldInput}
                      required
                      aria-invalid={fieldErrors.country ? true : undefined}
                      placeholder={t('reservation.placeholderCountry')}
                      className={fieldCls}
                    />
                  </Field>
                </div>
              </StepCard>

              {/* 4 — Trip details */}
              <StepCard id="res-trip" step={stepNo.trip} title={t(`${T}.trip.title`)} subtitle={t(`${T}.trip.subtitle`)}>
                <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
                  <Field label={bareLabel(t('reservation.pickupDate'))} htmlFor="res-pickupDate" required error={fieldErrors.pickupDate} hint={hasDates ? t(`${T}.trip.atTime`, { time: formatTime(formData.pickupTime) }) : undefined}>
                    <input
                      id="res-pickupDate"
                      type="date"
                      name="pickupDate"
                      value={formData.pickupDate}
                      onChange={handleChange}
                      min={localToday()}
                      required
                      onInvalid={onFieldInvalid}
                      onInput={onFieldInput}
                      aria-invalid={fieldErrors.pickupDate ? true : undefined}
                      className={dateInputCls}
                    />
                  </Field>
                  <Field label={bareLabel(t('reservation.dropoffDate'))} htmlFor="res-dropoffDate" required error={fieldErrors.dropoffDate} hint={hasDates ? t(`${T}.trip.atTime`, { time: formatTime(formData.dropoffTime) }) : undefined}>
                    <input
                      id="res-dropoffDate"
                      type="date"
                      name="dropoffDate"
                      value={formData.dropoffDate}
                      onChange={handleChange}
                      min={formData.pickupDate || localToday()}
                      required
                      onInvalid={onFieldInvalid}
                      onInput={onFieldInput}
                      aria-invalid={fieldErrors.dropoffDate ? true : undefined}
                      className={dateInputCls}
                    />
                  </Field>
                </div>

                {/* Live availability */}
                <div aria-live="polite">
                  <AnimatePresence mode="wait" initial={false}>
                    {availabilityChecking && (
                      <motion.p
                        key="checking"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        className="mt-4 flex items-center gap-2.5 rounded-2xl bg-slate-50 px-4 py-3 text-[13px] text-slate-600 dark:bg-white/[0.04] dark:text-slate-300"
                      >
                        <Spinner className="h-3.5 w-3.5" />
                        {t('reservation.checkingAvailability')}
                      </motion.p>
                    )}
                    {!availabilityChecking && availabilityError && (
                      <motion.div
                        key="avail-error"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        className="mt-4 flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center dark:border-red-500/20 dark:bg-red-500/10"
                      >
                        <span className="flex min-w-0 flex-1 items-start gap-2.5 text-sm text-red-800 dark:text-red-200">
                          <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                          <span>{cleanText(availabilityError)}</span>
                        </span>
                        <Button type="button" variant="secondary" onClick={() => navigate('/cars')} className={`shrink-0 rounded-2xl ${pressable}`}>
                          {t('reservation.changeCar')}
                        </Button>
                      </motion.div>
                    )}
                    {!availabilityChecking && availabilitySuccess && !availabilityError && (
                      <motion.p
                        key="avail-ok"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        className="mt-4 flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/15 dark:bg-emerald-500/10 dark:text-emerald-300"
                      >
                        <Icon name="check" className="h-4 w-4 shrink-0" strokeWidth={2.4} />
                        {cleanText(availabilitySuccess)}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-x-4 gap-y-5 border-t border-slate-100 pt-6 sm:grid-cols-2 dark:border-white/5">
                  <Field label={bareLabel(t('reservation.pickupCity'))} htmlFor="res-pickupCity" required error={fieldErrors['pickupLocation.city']}>
                    <input
                      id="res-pickupCity"
                      type="text"
                      name="pickupLocation.city"
                      value={formData.pickupLocation.city}
                      onChange={handleChange}
                      onInvalid={onFieldInvalid}
                      onInput={onFieldInput}
                      required
                      aria-invalid={fieldErrors['pickupLocation.city'] ? true : undefined}
                      placeholder={t('reservation.placeholderPickupCity')}
                      className={fieldCls}
                    />
                  </Field>
                  <Field label={bareLabel(t('reservation.pickupAddress'))} htmlFor="res-pickupAddress" required error={fieldErrors['pickupLocation.address']}>
                    <input
                      id="res-pickupAddress"
                      type="text"
                      name="pickupLocation.address"
                      value={formData.pickupLocation.address}
                      onChange={handleChange}
                      onInvalid={onFieldInvalid}
                      onInput={onFieldInput}
                      required
                      aria-invalid={fieldErrors['pickupLocation.address'] ? true : undefined}
                      placeholder={t('reservation.placeholderPickupAddress')}
                      className={fieldCls}
                    />
                  </Field>
                </div>

                {/* Same-location switch */}
                <label className={`mt-5 flex cursor-pointer select-none items-center justify-between gap-4 rounded-2xl border-2 border-slate-200 px-4 py-3.5 hover:border-slate-300 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand dark:border-white/10 dark:hover:border-white/20 ${pressable}`}>
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300">
                      <Icon name="pin" className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold text-ink dark:text-white">{t('reservation.returnToSameLocation')}</span>
                      <span className="mt-0.5 block text-[13px] text-slate-500 dark:text-slate-400">{t(`${T}.trip.sameLocationHint`)}</span>
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    role="switch"
                    name="sameLocation"
                    checked={formData.sameLocation}
                    onChange={handleChange}
                    className="sr-only"
                  />
                  <Toggle on={formData.sameLocation} />
                </label>

                <AnimatePresence initial={false}>
                  {!formData.sameLocation && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <div className="grid grid-cols-1 gap-x-4 gap-y-5 pt-5 sm:grid-cols-2">
                        <Field label={bareLabel(t('reservation.dropoffCity'))} htmlFor="res-dropoffCity" required error={fieldErrors['dropoffLocation.city']}>
                          <input
                            id="res-dropoffCity"
                            type="text"
                            name="dropoffLocation.city"
                            value={formData.dropoffLocation.city}
                            onChange={handleChange}
                            onInvalid={onFieldInvalid}
                            onInput={onFieldInput}
                            required={!formData.sameLocation}
                            aria-invalid={fieldErrors['dropoffLocation.city'] ? true : undefined}
                            placeholder={t('reservation.placeholderDropoffCity')}
                            className={fieldCls}
                          />
                        </Field>
                        <Field label={bareLabel(t('reservation.dropoffAddress'))} htmlFor="res-dropoffAddress" required error={fieldErrors['dropoffLocation.address']}>
                          <input
                            id="res-dropoffAddress"
                            type="text"
                            name="dropoffLocation.address"
                            value={formData.dropoffLocation.address}
                            onChange={handleChange}
                            onInvalid={onFieldInvalid}
                            onInput={onFieldInput}
                            required={!formData.sameLocation}
                            aria-invalid={fieldErrors['dropoffLocation.address'] ? true : undefined}
                            placeholder={t('reservation.placeholderDropoffAddress')}
                            className={fieldCls}
                          />
                        </Field>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="mt-6 border-t border-slate-100 pt-6 dark:border-white/5">
                  <Field
                    label={<span className="inline-flex items-center gap-1.5">{t('reservation.flightNumber')} <span className="font-normal text-slate-400">{t(`${T}.optional`)}</span></span>}
                    htmlFor="res-flightNumber"
                    hint={t(`${T}.trip.flightHint`)}
                    className="sm:max-w-[calc(50%-0.5rem)]"
                  >
                    <input
                      id="res-flightNumber"
                      type="text"
                      name="flightNumber"
                      value={formData.flightNumber}
                      onChange={handleChange}
                      placeholder={t('reservation.placeholderFlightNumber')}
                      className={`${fieldCls} uppercase placeholder:normal-case`}
                    />
                  </Field>
                </div>
              </StepCard>

              {/* 5 — Payment option + coupon */}
              <StepCard id="res-payment" step={stepNo.payment} title={t('reservation.paymentOption')} subtitle={t(`${T}.payment.subtitle`)}>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4" role="radiogroup" aria-label={t('reservation.paymentOption')}>
                  {[
                    { value: 'payPart', icon: 'calendar', title: t('reservation.payPart'), desc: t('reservation.payPartDesc'), amount: payPartAmount, note: t(`${T}.payment.restAtPickup`, { amount: `${symbol}${fmtMoney(payPartRest)}` }) },
                    { value: 'payFull', icon: 'card', title: t('reservation.payFull'), desc: t('reservation.payFullDesc'), amount: calculateTotalPrice(), note: t(`${T}.payment.nothingAtPickup`) },
                  ].map((opt) => {
                    const on = formData.paymentType === opt.value
                    return (
                      <RadioCard
                        key={opt.value}
                        name="paymentType"
                        value={opt.value}
                        checked={formData.paymentType === opt.value}
                        onChange={handleChange}
                        className="p-5"
                      >
                        <span className="flex items-start justify-between gap-3">
                          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-colors ${on ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300'}`}>
                            <Icon name={opt.icon} className="h-5 w-5" />
                          </span>
                          <RadioDot on={on} />
                        </span>
                        <span className="mt-4 block text-[17px] font-bold tracking-tight text-ink dark:text-white">{opt.title}</span>
                        <span className="mt-0.5 block text-[13px] leading-5 text-slate-500 dark:text-slate-400">{opt.desc}</span>
                        <span className="mt-5 block border-t border-slate-200/70 pt-4 dark:border-white/10">
                          <span className="block text-xs font-medium uppercase tracking-[0.06em] text-slate-500 dark:text-slate-400">{t(`${T}.payment.today`)}</span>
                          <Price value={opt.amount} symbol={symbol} size="xl" className="mt-1.5 block" />
                          <span className="mt-1.5 block text-[13px] tabular-nums text-slate-500 dark:text-slate-400">{opt.note}</span>
                        </span>
                      </RadioCard>
                    )
                  })}
                </div>

                {/* Coupon */}
                <div className="mt-5 border-t border-slate-100 pt-5 dark:border-white/5">
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between gap-3 rounded-2xl bg-emerald-50 px-4 py-3 ring-1 ring-inset ring-emerald-600/15 dark:bg-emerald-500/10">
                      <span className="flex min-w-0 items-center gap-2 text-sm text-emerald-800 dark:text-emerald-200">
                        <Icon name="tag" className="h-4 w-4 shrink-0" />
                        <span className="font-semibold">{appliedCoupon.code}</span>
                        <span className="truncate">· {t('reservation.couponAppliedDiscount', { symbol: currencySymbol, amount: appliedCoupon.discountAmount.toFixed(2) })}</span>
                      </span>
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        className="shrink-0 rounded px-1 py-2 text-sm font-medium text-slate-600 underline-offset-2 hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:text-slate-300 dark:hover:text-white"
                      >
                        {t('reservation.couponRemove')}
                      </button>
                    </div>
                  ) : !couponOpen ? (
                    <button
                      type="button"
                      onClick={() => setCouponOpen(true)}
                      aria-expanded="false"
                      className={`inline-flex h-11 items-center gap-2 rounded-full bg-slate-100 px-4 text-sm font-semibold text-ink hover:bg-slate-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:bg-white/[0.06] dark:text-white dark:hover:bg-white/10 ${pressable}`}
                    >
                      <Icon name="tag" className="h-4 w-4 text-slate-500" />
                      {t(`${T}.payment.haveCoupon`)}
                    </button>
                  ) : (
                    <div>
                      <label htmlFor="res-coupon" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">{t('reservation.couponTitle')}</label>
                      <div className="flex gap-2 sm:max-w-md">
                        <input
                          id="res-coupon"
                          type="text"
                          autoComplete="off"
                          placeholder={t('reservation.couponPlaceholder')}
                          value={couponCodeInput}
                          onChange={(e) => setCouponCodeInput(e.target.value.toUpperCase())}
                          onKeyDown={(e) => {
                            // Enter applies the coupon instead of submitting the booking form
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              if (!couponLoading && couponCodeInput.trim()) handleApplyCoupon()
                            }
                          }}
                          aria-invalid={couponMessage?.type === 'error' ? true : undefined}
                          aria-describedby={couponMessage ? 'res-coupon-msg' : undefined}
                          className={`${fieldCls} min-w-0 flex-1 uppercase tracking-wide placeholder:normal-case placeholder:tracking-normal`}
                        />
                        <Button
                          type="button"
                          variant="dark"
                          onClick={handleApplyCoupon}
                          disabled={couponLoading || !couponCodeInput.trim()}
                          className={`h-12 min-w-[88px] shrink-0 lg:h-11 ${pressable}`}
                        >
                          {couponLoading ? <Spinner /> : t('reservation.couponApply')}
                        </Button>
                      </div>
                    </div>
                  )}
                  <div aria-live="polite">
                    {couponMessage && couponMessage.type === 'error' && (
                      <p id="res-coupon-msg" className="mt-1.5 flex items-center gap-1 text-[13px] text-red-600 dark:text-red-400">
                        <Icon name="info" className="h-3.5 w-3.5" />
                        {couponMessage.text}
                      </p>
                    )}
                  </div>
                </div>
              </StepCard>

              {/* Consent + CTA */}
              <div className="rounded-3xl bg-white p-5 ring-1 ring-inset ring-slate-200/70 sm:p-7 lg:bg-transparent lg:p-0 lg:pt-2 lg:ring-0 dark:bg-ink-900 dark:ring-white/10 lg:dark:bg-transparent">
                <p className="text-[13px] leading-5 text-slate-500 dark:text-slate-400">
                  {t(`${T}.consent.prefix`)}
                  <Link to="/terms" className={linkCls}>{t(`${T}.consent.terms`)}</Link>
                  {t(`${T}.consent.sep`)}
                  <Link to="/pre-sale-agreement" className={linkCls}>{t(`${T}.consent.preSale`)}</Link>
                  {t(`${T}.consent.and`)}
                  <Link to="/privacy" className={linkCls}>{t(`${T}.consent.privacy`)}</Link>
                  {t(`${T}.consent.suffix`)}
                </p>

                <Button type="submit" size="lg" className={`mt-4 h-14 w-full rounded-2xl text-base ${pressable}`} disabled={submitDisabled}>
                  {submitting ? (
                    <>
                      <Spinner />
                      {t('reservation.processingReservation')}
                    </>
                  ) : (
                    <>
                      <span>{t(`${T}.cta`)}</span>
                      {hasDates && (
                        <span className="tabular-nums">
                          <span className="mx-1 opacity-60">·</span>
                          {symbol}<AnimatedNumber value={payNow} format={fmtMoney} />
                        </span>
                      )}
                    </>
                  )}
                </Button>

                {!submitting && (!hasDates || availabilityError) && (
                  <p className="mt-2 text-center text-[13px] text-slate-500 dark:text-slate-400">
                    {!hasDates ? t(`${T}.ctaNeedDates`) : t(`${T}.ctaUnavailable`)}
                  </p>
                )}

                <p className="mt-3 flex items-center justify-center gap-1.5 text-[13px] text-slate-500 dark:text-slate-400">
                  <Icon name="lock" className="h-3.5 w-3.5" />
                  {t(`${T}.secure`)}
                </p>
              </div>
            </form>

            {/* Good to know */}
            <div className="mt-3 rounded-3xl border border-slate-200/70 bg-white p-5 sm:mt-5 sm:p-7 lg:mt-10 lg:border-0 lg:border-t lg:bg-transparent lg:px-0 lg:pb-0 lg:pt-6 dark:border-white/10 dark:bg-ink-900 lg:dark:bg-transparent">
              <h2 className="text-[15px] font-bold text-ink dark:text-white">{t(`${T}.goodToKnow`)}</h2>
              <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
                {[
                  ['calendar', t('reservation.info1'), true],
                  ['card', t('reservation.info2')],
                  ['shield', t('reservation.info3')],
                  ['mail', t('reservation.info4')],
                ].map(([icon, txt, positive]) => (
                  <li key={icon} className="flex items-start gap-3 text-[13px] leading-5 text-slate-600 dark:text-slate-400">
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${positive ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400' : 'bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400'}`}>
                      <Icon name={icon} className="h-4 w-4" />
                    </span>
                    <span className="pt-1.5">{txt}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Help (mobile / tablet; desktop shows it under the summary) */}
            <div className="mt-3 rounded-3xl border border-slate-200/70 bg-white p-5 sm:mt-5 sm:p-7 lg:hidden dark:border-white/10 dark:bg-ink-900">
              {renderHelp()}
            </div>
          </div>

          {/* ============ Right: summary (desktop) ============ */}
          <aside className="hidden lg:sticky lg:top-[89px] lg:block" aria-label={t(`${T}.summary.title`)}>
            <div className={`overflow-hidden rounded-3xl border border-slate-200/70 bg-white dark:border-white/10 dark:bg-ink-900 ${liftShadow}`}>
              <h2 className="sr-only">{t(`${T}.summary.title`)}</h2>
              {renderSummary('card')}
              <div className="px-6 pb-6">
                <Button type="submit" form="reservation-form" size="lg" disabled={submitDisabled} className={`h-13 w-full rounded-2xl ${pressable}`}>
                  {submitting ? <Spinner /> : (
                    <>
                      {t(`${T}.cta`)}
                      <Icon name="arrowR" className="h-4 w-4" />
                    </>
                  )}
                </Button>
                <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Icon name="lock" className="h-3.5 w-3.5" />
                  {t(`${T}.secure`)}
                </p>
              </div>
            </div>
            <div className="px-2 pt-5">{renderHelp()}</div>
          </aside>
        </div>
      </div>

      {/* ============ Mobile / tablet: bottom pay bar ============ */}
      <div className="fixed inset-x-0 bottom-0 z-40 lg:hidden">
        <div className="rounded-t-3xl border-t border-slate-200/70 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-16px_40px_-24px_rgba(7,11,23,0.45)] backdrop-blur-xl dark:border-white/10 dark:bg-ink-900/95">
          <div className="mx-auto flex max-w-[1200px] items-center gap-2 px-4 py-3 sm:gap-3 sm:px-6">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                {t(`${T}.summary.total`)}{hasDates ? ` · ${daysText(daysCount)}` : ''}
              </p>
              <p className="truncate text-[22px] font-bold leading-7 tracking-tight tabular-nums text-ink dark:text-white">
                {hasDates ? (<><span className="mr-0.5 align-top text-[0.6em] font-semibold opacity-60">{symbol}</span><AnimatedNumber value={totalPrice} format={fmtMoney} /></>) : '—'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSummaryOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={summaryOpen}
              className={`inline-flex h-12 shrink-0 items-center gap-1 rounded-2xl px-3 text-sm font-semibold text-ink ring-1 ring-inset ring-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:text-white dark:ring-white/15 ${pressable}`}
            >
              {t(`${T}.summary.details`)}
              <Icon name="chevD" className="h-4 w-4 rotate-180" strokeWidth={2} />
            </button>
            <Button type="submit" form="reservation-form" size="sm" disabled={submitDisabled} className={`h-12 shrink-0 rounded-2xl px-4 sm:px-6 ${pressable}`}>
              {submitting ? <Spinner /> : (
                <>
                  {t(`${T}.ctaShort`)}
                  <Icon name="arrowR" className="h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* ============ Mobile / tablet: summary sheet ============ */}
      <div className="lg:hidden">
        <Sheet
          open={summaryOpen}
          onClose={() => setSummaryOpen(false)}
          title={t(`${T}.summary.title`)}
          labelledBy="res-summary-title"
          footer={
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">{t(`${T}.summary.payNow`)}</p>
                <p className="truncate text-lg font-bold tabular-nums tracking-tight text-ink dark:text-white">
                  {hasDates ? (<>{symbol}<AnimatedNumber value={payNow} format={fmtMoney} /></>) : '—'}
                </p>
              </div>
              <Button type="button" onClick={submitFromSheet} disabled={submitDisabled} className={`h-12 shrink-0 rounded-2xl px-6 ${pressable}`}>
                {t(`${T}.ctaShort`)}
                <Icon name="arrowR" className="h-4 w-4" />
              </Button>
            </div>
          }
        >
          {renderSummary('sheet')}
          <div className="border-t border-slate-100 pt-4 dark:border-white/5">{renderHelp()}</div>
        </Sheet>
      </div>

      {/* ============ Payment modal ============ */}
      <AnimatePresence>
        {showPayment && (
          <motion.div
            key="payment-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[10050] flex items-center justify-center overflow-y-auto bg-ink/60 p-2.5 backdrop-blur-sm sm:p-5"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setShowPayment(false);
              }
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1] }}
              className="relative my-auto w-full max-w-[520px]"
            >
              <QNBPaymentForm
                reservationData={pendingData}
                totalAmount={calculateAmountToPayNow()}
                currency={currency}
                onClose={() => setShowPayment(false)}
                onError={(err) => console.error('Payment Error:', err)}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default Reservation

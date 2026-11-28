import { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams, useNavigate, useLocation, useSearchParams, Link } from 'react-router-dom'
import { createReservation, getLocations, validateCoupon, checkCarAvailability } from '../services/api'
import QNBPaymentForm from '../components/QNBPaymentForm';
import SEO from '../components/SEO';
import { useCurrency } from '../context/CurrencyContext'
import PhoneInput from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { EASE, MonoTag } from '../components/ui/hw'
// import { loadStripe } from '@stripe/stripe-js';
// import { Elements } from '@stripe/react-stripe-js';
// import PaymentForm from '../components/PaymentForm';

// const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder');
const isDev = false



/* =====================================================================
 * HW Rental — Rezervasyon sayfası görsel yardımcıları (yalnızca sunum)
 * ===================================================================== */
const STEP_IDS = ['res-vehicle', 'res-driver', 'res-trip', 'res-extras', 'res-payment']

// Çeviri metinlerinin başındaki emoji / sembolleri yalnızca görüntülemede temizler
const cleanText = (s) => (typeof s === 'string' ? s.replace(/^[\p{Extended_Pictographic}️✓✔✗\s]+/u, '') : s)

const fmtMoney = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const inputCls =
  'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-base sm:text-[15px] text-slate-900 placeholder:text-slate-400 shadow-[0_1px_0_rgba(15,23,42,0.04)] transition-[border-color,box-shadow] duration-200 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15 dark:border-white/10 dark:bg-ink-700/60 dark:text-white dark:placeholder:text-slate-500 [color-scheme:light] dark:[color-scheme:dark]'

const ICONS = {
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zm-7 8a7 7 0 0114 0',
  baby: 'M9 7a3 3 0 106 0 3 3 0 00-6 0zm-3 13l2-7h8l2 7M8 13l-2-2m10 2l2-2',
  compass: 'M12 21a9 9 0 100-18 9 9 0 000 18zm3.5-12.5l-2 5-5 2 2-5 5-2z',
  shield: 'M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z',
  shieldCheck: 'M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3zm-3 9l2 2 4-4',
  cap: 'M3 9l9-4 9 4-9 4-9-4zm4 2v4c0 1.5 2.5 3 5 3s5-1.5 5-3v-4',
  refresh: 'M20 11a8 8 0 00-14.9-3M4 5v3.5h3.5M4 13a8 8 0 0014.9 3M20 19v-3.5h-3.5',
  seat: 'M7 20v-3h10v3M6 13h12v4H6zM8 13V6a2 2 0 012-2h4a2 2 0 012 2v7',
  gear: 'M12 15a3 3 0 100-6 3 3 0 000 6zm0-12v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6l2.1 2.1m0-12.8l-2.1 2.1M7.7 16.3l-2.1 2.1',
  bolt: 'M13 3L5 13h6l-1 8 8-10h-6l1-8z',
  lock: 'M6 11h12v9H6zm2 0V8a4 4 0 018 0v3',
  alert: 'M12 9v4m0 3.5v.01M10.3 4.3L2.6 18a2 2 0 001.7 3h15.4a2 2 0 001.7-3L13.7 4.3a2 2 0 00-3.4 0z',
  arrowLeft: 'M19 12H5m6-6l-6 6 6 6',
  arrowRight: 'M5 12h14m-6-6l6 6-6 6',
  tag: 'M3 12V4h8l10 10-8 8L3 12zm5-4.5h.01',
  info: 'M12 21a9 9 0 100-18 9 9 0 000 18zm0-5v-5m0-3h.01',
  x: 'M6 6l12 12M18 6L6 18',
  chevronUp: 'M6 15l6-6 6 6',
  pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21zm0-9a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
  plane: 'M10 14l-6 2v-2l6-4V5a2 2 0 014 0v5l6 4v2l-6-2v4l2 1.5V21l-4-1-4 1v-1.5l2-1.5v-4z',
  calendar: 'M4 7h16v13H4zM4 11h16M8 3v4m8-4v4',
  card: 'M3 6h18v12H3zM3 10h18M7 15h4',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  minus: 'M5 12h14',
}

function Icon({ name, className = 'h-5 w-5', strokeWidth = 1.8 }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={ICONS[name] || ICONS.info} />
    </svg>
  )
}

const EXTRA_ICON = {
  additionalDriver: 'user',
  babySeat: 'baby',
  childSeat: 'baby',
  navigation: 'compass',
  gps: 'compass',
  scdw: 'shield',
  fullInsurance: 'shield',
  youngDriver: 'cap',
  extendedCancellation: 'refresh',
}

/** Sayı değişince yaylı (spring) geçişle akan fiyat */
function AnimatedNumber({ value, className = '' }) {
  const mv = useMotionValue(Number(value) || 0)
  const spring = useSpring(mv, { stiffness: 140, damping: 22, mass: 0.6 })
  const text = useTransform(spring, (v) => fmtMoney(v))
  useEffect(() => { mv.set(Number(value) || 0) }, [value, mv])
  return <motion.span className={`tabular-nums ${className}`}>{text}</motion.span>
}

/** Seçim kartlarındaki çizilerek beliren onay işareti */
function CheckMark({ on, tone = 'brand', shape = 'square' }) {
  const onCls = tone === 'risk' ? 'border-red-600 bg-red-600' : 'border-brand bg-brand'
  return (
    <motion.span
      initial={false}
      animate={{ scale: on ? 1 : 0.92 }}
      transition={{ type: 'spring', stiffness: 420, damping: 18 }}
      className={`flex h-6 w-6 shrink-0 items-center justify-center border-2 transition-colors duration-200 ${shape === 'round' ? 'rounded-full' : 'rounded-lg'} ${on ? `${onCls} text-white` : 'border-slate-300 bg-white text-transparent dark:border-white/20 dark:bg-transparent'}`}
    >
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <motion.path d={ICONS.check} initial={false} animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }} transition={{ duration: 0.35, ease: EASE }} />
      </svg>
    </motion.span>
  )
}

function FieldLabel({ children, optional }) {
  return (
    <label className="mb-2 flex items-center justify-between gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
      <span>{children}</span>
      {optional && <span className="normal-case tracking-normal text-slate-400 dark:text-slate-500">{optional}</span>}
    </label>
  )
}

/** Açık "kâğıt" form kartı */
function Panel({ id, index, eyebrow, title, children, className = '' }) {
  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.8, ease: EASE }}
      className={`scroll-mt-[150px] rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-[0_24px_60px_-40px_rgba(7,11,23,0.35)] sm:p-7 dark:border-white/10 dark:bg-ink-800/70 ${className}`}
    >
      <header className="mb-6 flex items-start gap-4">
        <span className="font-mono text-[13px] font-bold text-brand dark:text-brand-2">{index}</span>
        <div className="min-w-0 flex-1">
          {eyebrow && <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">{eyebrow}</div>}
          <h2 className="m-0 text-xl font-extrabold tracking-[-0.03em] text-slate-900 sm:text-2xl dark:text-white">{title}</h2>
        </div>
      </header>
      {children}
    </motion.section>
  )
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
  const [appliedCoupon, setAppliedCoupon] = useState(null);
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

    // Tarih aralığı kontrolü
    if (new Date(formData.dropoffDate) < new Date(formData.pickupDate)) {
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
          setAvailabilityError(res.reason || t('reservation.carNotAvailableForDates', '⚠️ Bu araç seçilen yeni tarihlerde müsait değildir. Lütfen farklı tarihler seçin veya başka bir araç arayın.'));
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

  const calculateRawTotalPrice = () => {
    const basePriceEUR = calculateBasePrice()
    const extrasPriceEUR = extrasConfig.reduce((sum, extra) => {
      return selectedExtras[extra.key] ? sum + extra.pricePerDay * Math.max(calculateDays(), 1) : sum
    }, 0)
    // Komisyon sadece base price üzerinden
    const commissionEUR = basePriceEUR * 0.10
    const totalEUR = basePriceEUR + extrasPriceEUR + commissionEUR
    return convertPriceSync(totalEUR) // Convert to selected currency
  }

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


  const calculateAmountToPayNow = () => {
    let amount = 0
    if (formData.paymentType === 'payFull') {
      amount = calculateRawTotalPrice()
    } else {
      const payPartEUR = calculatePayPartAmountEUR()
      amount = convertPriceSync(payPartEUR)
    }

    if (appliedCoupon && appliedCoupon.discountAmount > 0) {
      amount = Math.max(0, Number((amount - appliedCoupon.discountAmount).toFixed(2)))
    }
    return amount
  }

  const handleApplyCoupon = async (e) => {
    if (e) e.preventDefault()
    if (!couponCodeInput.trim()) return

    setCouponLoading(true)
    setCouponMessage(null)
    try {
      const currentRawTotal = calculateRawTotalPrice()
      const res = await validateCoupon(couponCodeInput.trim(), currentRawTotal, currency)
      if (res.isValid) {
        setAppliedCoupon({
          code: res.coupon.code,
          discountType: res.coupon.discountType,
          discountValue: res.coupon.discountValue,
          discountAmount: res.discountAmount
        })
        setCouponMessage({
          type: 'success',
          text: t('reservation.couponSuccess', {
            symbol: currencySymbol,
            amount: res.discountAmount.toFixed(2)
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
  // Sunum (UI) durumları — iş mantığını etkilemez
  // ---------------------------------------------------------------
  const [activeStep, setActiveStep] = useState(0)
  const [summaryOpen, setSummaryOpen] = useState(false)

  useEffect(() => {
    if (loading || !car) return
    if (typeof window === 'undefined' || typeof window.IntersectionObserver === 'undefined') return
    const els = STEP_IDS.map(id => document.getElementById(id)).filter(Boolean)
    if (!els.length) return
    const obs = new window.IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          const i = STEP_IDS.indexOf(en.target.id)
          if (i >= 0) setActiveStep(i)
        }
      })
    }, { rootMargin: '-40% 0px -55% 0px' })
    els.forEach(el => obs.observe(el))
    return () => obs.disconnect()
  }, [loading, car])

  const scrollToStep = (i) => {
    const el = document.getElementById(STEP_IDS[i])
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  if (loading) {
    return (
      <div className="hw-paper min-h-[70vh]">
        <SEO title={t('reservation.pageTitle')} noindex={true} />
        <div className="mx-auto flex max-w-[1320px] flex-col items-center justify-center gap-5 px-5 py-28 text-center">
          <div className="relative h-1 w-48 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
            <motion.span
              className="absolute inset-y-0 left-0 w-1/3 rounded-full bg-gradient-to-r from-brand to-brand-2"
              animate={{ x: ['-100%', '300%'] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            />
          </div>
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
            {t('home.loading')}
          </div>
        </div>
      </div>
    )
  }

  if (!car) {
    return (
      <div className="hw-paper min-h-[70vh]">
        <SEO title={t('reservation.pageTitle')} noindex={true} />
        <div className="mx-auto max-w-xl px-5 py-28 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 text-red-600 dark:text-red-400">
            <Icon name="alert" className="h-7 w-7" />
          </div>
          <p className="text-lg font-semibold text-red-600 dark:text-red-400">{t('reservation.carNotFound')}</p>
          <Link to="/cars" className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3.5 font-bold text-white transition-colors hover:bg-brand-600">
            <Icon name="arrowLeft" className="h-4 w-4" />
            {t('reservation.backToCars', 'Araç Listesine Dön')}
          </Link>
        </div>
      </div>
    )
  }

  // ---- Görüntüleme için türetilen değerler (yalnızca okuma) ----
  const cdwOn = !!selectedExtras['cdw']
  const carImageFallback = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2Y1ZjVmNSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMjAiIGZpbGw9IiM5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5BcmHDpyBSZXNtaTwvdGV4dD48L3N2Zz4='
  const carName = `${car.brand || car.Brand || ''} ${car.model || car.Car_Name || ''}`.trim()
  const categoryLabel = (() => {
    const categoryRaw = (car.group_str || car.groupStr || car.Group_Str || 'STANDARD').trim().toUpperCase()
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
  const transmissionLabel = (() => {
    const transmission = (car.transmission || car.Transmission || '').toLowerCase()
    const isManual = transmission.includes('manuel') || transmission.includes('manual') || transmission === 'm'
    return isManual ? t('common.manual') : t('common.automatic')
  })()
  const seatsCount = car.seats || car.Seats || car.chairs || car.Chairs || 5
  const hasDates = !!(formData.pickupDate && formData.dropoffDate)
  const daysCount = calculateDays()
  const dropoffDisplay = formData.sameLocation ? formData.pickupLocation : formData.dropoffLocation
  const otherExtras = extrasConfig.filter(e => e.key !== 'cdw')

  const steps = [
    t('reservationPage.steps.vehicle'),
    t('reservationPage.steps.driver'),
    t('reservationPage.steps.trip'),
    t('reservationPage.steps.extras'),
    t('reservationPage.steps.payment'),
  ]

  const carImg = (cls) => (
    <img
      src={car.image || carImageFallback}
      alt={carName}
      className={cls}
      onError={(e) => {
        if (!e.target.src.includes('data:image/svg+xml')) {
          e.target.src = carImageFallback
        }
      }}
      loading="lazy"
    />
  )

  // Boarding-pass özeti (masaüstünde yan kart, mobilde açılır panel)
  const renderSummary = ({ perforated = true } = {}) => (
    <div className="relative">
      {/* Rota */}
      <div className="px-5 pt-5 sm:px-6">
        <div className="mb-3 font-mono text-[10px] uppercase tracking-[0.24em] text-slate-500">
          {t('reservationPage.route')}
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
          <div className="min-w-0">
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand-2">{t('reservationPage.from')}</div>
            <div className="truncate text-lg font-extrabold tracking-[-0.02em]" title={formData.pickupLocation.city}>
              {formData.pickupLocation.city || '—'}
            </div>
          </div>
          <div className="relative flex w-16 items-center sm:w-20" aria-hidden="true">
            <span className="h-2 w-2 shrink-0 rounded-full border-2 border-brand-2" />
            <svg className="h-2 flex-1" viewBox="0 0 60 4" preserveAspectRatio="none">
              <line x1="0" y1="2" x2="60" y2="2" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" className="text-white/30" />
            </svg>
            <motion.span
              className="absolute top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-brand-2 shadow-[0_0_10px_rgb(var(--brand-2))]"
              animate={{ left: ['10%', '85%'] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut', repeatType: 'reverse' }}
            />
            <span className="h-2 w-2 shrink-0 rounded-full bg-brand-2" />
          </div>
          <div className="min-w-0 text-right">
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand-2">{t('reservationPage.to')}</div>
            <div className="truncate text-lg font-extrabold tracking-[-0.02em]" title={dropoffDisplay.city}>
              {dropoffDisplay.city || '—'}
            </div>
          </div>
        </div>
      </div>

      {hasDates ? (
        <>
          {/* Tarih çipleri */}
          <div className="mt-4 grid grid-cols-2 gap-2 px-5 sm:px-6">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">{t('reservation.pickupDateLabel')}</div>
              <div className="mt-1 font-mono text-[13px] font-semibold text-white">{formatDate(formData.pickupDate)}</div>
              <div className="font-mono text-[12px] text-brand-2">{formatTime(formData.pickupTime)}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-right">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">{t('reservation.dropoffDateLabel')}</div>
              <div className="mt-1 font-mono text-[13px] font-semibold text-white">{formatDate(formData.dropoffDate)}</div>
              <div className="font-mono text-[12px] text-brand-2">{formatTime(formData.dropoffTime)}</div>
            </div>
          </div>
          <div className="mt-2 flex items-center justify-center gap-2 px-5 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400 sm:px-6">
            <span className="h-px w-6 bg-white/15" />
            <span>{t('reservation.numberOfDays')}: <span className="text-white">{daysCount} {t('reservation.days')}</span></span>
            <span className="h-px w-6 bg-white/15" />
          </div>

          {/* Perforasyon */}
          <div className="relative my-5" aria-hidden="true">
            {perforated && (
              <>
                <span className="hw-paper absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full" />
                <span className="hw-paper absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full" />
              </>
            )}
            <div className="mx-5 border-t-2 border-dashed border-white/15 sm:mx-6" />
          </div>

          {/* Fiyat dökümü */}
          <div className="space-y-2.5 px-5 text-sm sm:px-6">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-slate-400">{t('reservationPage.carRental')}</span>
              <span className="font-semibold text-white">{currencySymbol} <AnimatedNumber value={convertPriceSync(calculateBasePrice())} /></span>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-slate-400">{t('reservationPage.serviceFee')}</span>
              <span className="font-semibold text-white">{currencySymbol} <AnimatedNumber value={calculateCommission()} /></span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-slate-400">{t('reservation.extras')}</span>
              <div className="text-right">
                <span className="font-semibold text-white">{currencySymbol} <AnimatedNumber value={calculateExtrasPrice()} /></span>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={cdwOn ? 'cdw-on' : 'cdw-off'}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.25 }}
                    className={`mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${cdwOn ? 'bg-brand-2/15 text-brand-2' : 'bg-red-600 text-white'}`}
                  >
                    <Icon name={cdwOn ? 'shieldCheck' : 'alert'} className="h-3.5 w-3.5" strokeWidth={2.2} />
                    {cdwOn
                      ? cleanText(t('reservation.cdwIncludedNotice', '🛡️ CDW Kasko Güvencesi Dahil'))
                      : cleanText(t('reservation.cdwMissingSidebarNotice', '⚠️ CDW Koruması Seçilmedi (Yüksek Risk)'))}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Kupon */}
            <div className="!mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
                <Icon name="tag" className="h-3.5 w-3.5" />
                <span>{t('reservation.couponTitle')}</span>
              </div>
              {appliedCoupon ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-brand-2/30 bg-brand-2/10 px-3 py-2">
                  <div className="min-w-0">
                    <span className="block truncate font-mono text-sm font-bold text-brand-2">{appliedCoupon.code}</span>
                    <span className="block text-xs text-slate-300">
                      {t('reservation.couponAppliedDiscount', { symbol: currencySymbol, amount: appliedCoupon.discountAmount.toFixed(2) })}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="shrink-0 cursor-pointer rounded-full border border-white/15 px-3 py-1 text-xs font-bold text-slate-200 transition-colors hover:border-white/40 hover:text-white"
                  >
                    {t('reservation.couponRemove')}
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder={t('reservation.couponPlaceholder')}
                    value={couponCodeInput}
                    onChange={(e) => setCouponCodeInput(e.target.value.toUpperCase())}
                    className="min-w-0 flex-1 rounded-full border border-white/10 bg-white/[0.06] px-4 py-2 font-mono text-base uppercase text-white placeholder:text-slate-500 focus:border-brand-2 focus:outline-none sm:text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={couponLoading || !couponCodeInput.trim()}
                    className="shrink-0 cursor-pointer rounded-full bg-white px-4 py-2 text-xs font-bold text-ink transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {couponLoading ? '...' : t('reservation.couponApply')}
                  </button>
                </div>
              )}
              <AnimatePresence>
                {couponMessage && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className={`overflow-hidden text-xs font-medium ${couponMessage.type === 'success' ? 'text-brand-2' : 'text-red-400'}`}
                  >
                    <div className="pt-2">{couponMessage.text}</div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <AnimatePresence initial={false}>
              {appliedCoupon && appliedCoupon.discountAmount > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="flex items-baseline justify-between gap-3 pt-1 font-semibold text-brand-2">
                    <span className="min-w-0 truncate">{t('reservation.couponDiscount')} ({appliedCoupon.code})</span>
                    <span>-{currencySymbol} {appliedCoupon.discountAmount.toFixed(2)}</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Toplam */}
          <div className="mt-5 border-t border-white/10 px-5 pt-4 sm:px-6">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-semibold text-slate-300">{t('reservation.totalPrice')}</span>
              <span className="text-xl font-extrabold tracking-[-0.02em] text-white">
                {currencySymbol} <AnimatedNumber value={calculateTotalPrice()} />
              </span>
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-3 text-xs text-slate-500">
              <span>{t('reservation.paymentType')}</span>
              <span className="font-semibold text-slate-300">{formData.paymentType === 'payPart' ? t('reservation.payPart') : t('reservation.payFull')}</span>
            </div>
          </div>
          <div className="relative mt-4 overflow-hidden bg-gradient-to-r from-brand to-brand-600 px-5 py-4 sm:px-6">
            <div className="hw-grid-dots absolute inset-0 opacity-30" aria-hidden="true" />
            <div className="relative flex items-end justify-between gap-3">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/70">{t('reservation.toPayNow')}</div>
                <div className="mt-0.5 text-[11px] text-white/60">{t('reservationPage.secureCheckout')}</div>
              </div>
              <div className="text-right text-2xl font-extrabold tracking-[-0.03em] text-white sm:text-3xl">
                {currencySymbol} <AnimatedNumber value={calculateAmountToPayNow()} />
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="px-5 py-8 text-center text-sm text-slate-400 sm:px-6">
          {t('reservation.pleaseSelectDates')}
        </div>
      )}
    </div>
  )

  return (
    <div className="hw-paper min-h-screen pb-32 text-slate-900 transition-colors duration-300 lg:pb-20 dark:text-slate-100">
      <SEO title={t('reservation.pageTitle')} noindex={true} />

      {/* ============ Gece bandı: başlık ============ */}
      <section className="relative overflow-hidden bg-ink text-white">
        <div className="hw-grid-dots absolute inset-0 opacity-40" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-32 -top-32 h-[380px] w-[380px] rounded-full bg-brand/30 blur-[120px]" aria-hidden="true" />
        <motion.div
          className="pointer-events-none absolute bottom-6 left-0 h-px w-1/2 bg-gradient-to-r from-transparent via-brand-2 to-transparent"
          animate={{ x: ['-60%', '220%'] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-[1320px] px-4 pb-10 pt-8 sm:px-6 sm:pt-10 md:px-8">
          <Link
            to="/cars"
            className="group inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400 transition-colors hover:text-white"
          >
            <Icon name="arrowLeft" className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            <span>{t('reservation.backToCars', 'Araç Listesine Dön')}</span>
          </Link>
          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <MonoTag index="HW">{t('reservationPage.secureCheckout')}</MonoTag>
              <motion.h1
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, ease: EASE }}
                className="mt-4 text-[clamp(2rem,5vw,3.6rem)] font-extrabold leading-[1] tracking-[-0.035em]"
              >
                {t('reservation.pageTitle')}
                <span className="hw-gradient-text">.</span>
              </motion.h1>
            </div>
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.9, ease: EASE, delay: 0.15 }}
              className="flex min-w-0 items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pl-1.5 pr-4 backdrop-blur"
            >
              <span className="flex h-10 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/10">
                {carImg('h-full w-full object-contain')}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold">{carName}</span>
                <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-brand-2">{categoryLabel}</span>
              </span>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ============ Yapışkan ilerleme çubuğu ============ */}
      <div className="sticky top-[52px] z-40 border-b border-white/10 bg-ink/90 text-white backdrop-blur-xl sm:top-[58px] tablet:top-[64px] lg:top-[76px]">
        <div className="mx-auto max-w-[1320px] px-4 py-3 sm:px-6 md:px-8">
          <div className="relative">
            {/* Taban + animasyonlu ilerleme çizgisi */}
            <div className="absolute left-3 right-3 top-3 h-px bg-white/10" aria-hidden="true" />
            <motion.div
              className="absolute left-3 top-3 h-px origin-left bg-gradient-to-r from-brand to-brand-2 shadow-[0_0_12px_rgb(var(--brand-2))]"
              style={{ width: 'calc(100% - 1.5rem)' }}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: activeStep / (steps.length - 1) }}
              transition={{ duration: 0.7, ease: EASE }}
              aria-hidden="true"
            />
            <ol className="relative m-0 flex list-none justify-between p-0">
              {steps.map((label, i) => {
                const done = i < activeStep
                const current = i === activeStep
                return (
                  <li key={label} className="flex min-w-0 flex-col items-center">
                    <button
                      type="button"
                      onClick={() => scrollToStep(i)}
                      className="group flex cursor-pointer flex-col items-center gap-1.5 bg-transparent"
                      aria-current={current ? 'step' : undefined}
                    >
                      <motion.span
                        animate={{ scale: current ? 1.15 : 1 }}
                        transition={{ type: 'spring', stiffness: 380, damping: 20 }}
                        className={`relative flex h-6 w-6 items-center justify-center rounded-full border font-mono text-[10px] font-bold transition-colors duration-300 ${
                          current
                            ? 'border-brand-2 bg-brand text-white'
                            : done
                              ? 'border-brand bg-brand text-white'
                              : 'border-white/20 bg-ink text-slate-400 group-hover:border-white/40'
                        }`}
                      >
                        {current && <span className="absolute inset-0 animate-ping rounded-full border border-brand-2/60" />}
                        {done ? <Icon name="check" className="h-3 w-3" strokeWidth={3} /> : `0${i + 1}`}
                      </motion.span>
                      <span className={`hidden font-mono text-[10px] uppercase tracking-[0.16em] transition-colors sm:block ${current ? 'text-white' : 'text-slate-500 group-hover:text-slate-300'}`}>
                        {label}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
            <div className="mt-1.5 text-center font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400 sm:hidden">
              {t('reservationPage.stepOf', { current: activeStep + 1, total: steps.length })} · <span className="text-white">{steps[activeStep]}</span>
            </div>
          </div>

          {/* CDW yoksa: risk uyarısı (yapışkan) */}
          <AnimatePresence initial={false}>
            {!cdwOn && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.35, ease: EASE }}
                className="overflow-hidden"
              >
                <div className="mt-3 flex flex-col gap-3 rounded-2xl border border-red-400/40 bg-red-600/90 p-3 text-white sm:flex-row sm:items-center sm:justify-between sm:p-3.5">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15">
                      <Icon name="alert" className="h-[18px] w-[18px]" strokeWidth={2.2} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold leading-tight">
                        {t('reservation.cdwMissingWarningTitle', "DİKKAT: Güvencesiz (CDW'siz) Standart Plan Seçildi!")}
                      </div>
                      <p className="m-0 mt-0.5 hidden text-xs leading-relaxed text-red-50 md:block">
                        {t('reservation.cdwMissingWarningDesc', 'Aracı CDW güvencesi olmadan kiralıyorsunuz. Hasar, çizik veya kaza durumunda yüksek muafiyet bedeli, çekici masrafları ve depozito kesintisi tamamen sürücüye ait olacaktır.')}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedExtras(prev => ({ ...prev, cdw: true }))}
                    className="flex w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-ink transition-colors hover:bg-brand-50 sm:w-auto"
                  >
                    <Icon name="shieldCheck" className="h-4 w-4 text-brand" strokeWidth={2.2} />
                    <span>{t('reservation.upgradeToFullProtectionShort', 'Tam Korumaya Geç')}</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ============ İçerik ============ */}
      <div className="mx-auto box-border max-w-[1320px] px-4 pt-8 sm:px-6 sm:pt-10 md:px-8">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className="min-w-0">

            {/* Hata mesajı */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="mb-6 flex items-start gap-3 rounded-[24px] border border-red-200 bg-red-50 p-4 sm:p-5 dark:border-red-900/50 dark:bg-red-950/40"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-600 dark:text-red-400">
                    <Icon name="alert" className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="mb-1 font-semibold text-red-800 dark:text-red-300">{error.includes(t('reservation.carNoLongerAvailable')) ? (t('common.warning') || 'Warning') : (t('common.error') || 'Error')}</h3>
                    <p className="m-0 whitespace-pre-line break-words text-sm text-red-600 dark:text-red-400">{error}</p>
                  </div>
                  <button onClick={() => setError(null)} className="cursor-pointer text-red-400 hover:text-red-600" aria-label="close">
                    <Icon name="x" className="h-5 w-5" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit} className="flex flex-col gap-6">

              {/* 01 — Araç */}
              <Panel id="res-vehicle" index="01" eyebrow={t('reservation.carInformation')} title={carName}>
                <div className="grid gap-5 sm:grid-cols-[220px_minmax(0,1fr)] sm:items-center">
                  <div className="relative flex h-[150px] items-center justify-center overflow-hidden rounded-3xl bg-ink">
                    <div className="hw-grid-dots absolute inset-0 opacity-40" aria-hidden="true" />
                    <div className="absolute inset-x-6 bottom-5 h-6 rounded-[50%] bg-brand-2/30 blur-xl" aria-hidden="true" />
                    <motion.div
                      initial={{ x: -40, opacity: 0 }}
                      whileInView={{ x: 0, opacity: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 1, ease: EASE }}
                      className="relative flex h-full w-full items-center justify-center p-4"
                    >
                      {carImg('max-h-full max-w-full object-contain drop-shadow-[0_18px_24px_rgba(0,0,0,0.5)]')}
                    </motion.div>
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-brand/20 bg-brand/[0.07] px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-brand dark:text-brand-2">
                        {categoryLabel}
                      </span>
                      <span className="text-xs text-slate-400">({t('reservation.orSimilar')})</span>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      {[
                        { icon: 'seat', text: `${seatsCount} ${t('reservation.seats')}` },
                        { icon: 'gear', text: transmissionLabel },
                        { icon: 'bolt', text: t('reservation.instantConfirmation', 'Anında Onay') },
                        { icon: 'lock', text: t('reservation.secureReservation', 'Güvenli Rezervasyon') },
                      ].map((f) => (
                        <div key={f.icon} className="flex min-w-0 items-center gap-2 rounded-2xl border border-slate-200/80 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300">
                          <Icon name={f.icon} className="h-4 w-4 shrink-0 text-brand dark:text-brand-2" />
                          <span className="truncate">{f.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </Panel>

              {/* 02 — Sürücü */}
              <Panel id="res-driver" index="02" eyebrow={steps[1]} title={t('reservation.personalInformation')}>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <FieldLabel>{t('reservation.firstName')}</FieldLabel>
                    <input
                      type="text"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleChange}
                      onInvalid={handleInvalid}
                      onInput={(e) => e.target.setCustomValidity('')}
                      required
                      placeholder={t('reservation.placeholderFirstName')}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <FieldLabel>{t('reservation.lastName')}</FieldLabel>
                    <input
                      type="text"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleChange}
                      onInvalid={handleInvalid}
                      onInput={(e) => e.target.setCustomValidity('')}
                      required
                      placeholder={t('reservation.placeholderLastName')}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <FieldLabel>{t('reservation.email')}</FieldLabel>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      onInvalid={handleInvalid}
                      onInput={(e) => e.target.setCustomValidity('')}
                      required
                      placeholder={t('reservation.placeholderEmail')}
                      className={inputCls}
                    />
                  </div>
                  <div className="min-w-0">
                    <FieldLabel>{t('reservation.phone')}</FieldLabel>
                    <div className="rounded-2xl border border-slate-200 bg-white px-3 shadow-[0_1px_0_rgba(15,23,42,0.04)] transition-[border-color,box-shadow] focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15 dark:border-white/10 dark:bg-ink-700/60 [&_.PhoneInputCountry]:!mr-2 [&_input]:!min-w-0 [&_input]:!rounded-none [&_input]:!border-0 [&_input]:!bg-transparent [&_input]:!px-1 [&_input]:!py-3.5 [&_input]:!text-base [&_input]:!text-slate-900 [&_input]:!shadow-none [&_input]:!outline-none sm:[&_input]:!text-[15px] dark:[&_input]:!text-white">
                      <PhoneInput
                        international
                        defaultCountry="TR"
                        value={formData.phone}
                        onChange={(val) => setFormData(prev => ({ ...prev, phone: val || '' }))}
                        name="phone"
                        required
                        placeholder={t('reservation.placeholderPhone')}
                        className="custom-phone-input"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <FieldLabel>
                      <span className="inline-flex items-center gap-1.5"><Icon name="plane" className="h-3.5 w-3.5" />{t('reservation.flightNumber')}</span>
                    </FieldLabel>
                    <input
                      type="text"
                      name="flightNumber"
                      value={formData.flightNumber}
                      onChange={handleChange}
                      placeholder={t('reservation.placeholderFlightNumber')}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <FieldLabel>{t('reservation.age')}</FieldLabel>
                    <input
                      type="number"
                      name="age"
                      value={formData.age}
                      onChange={handleChange}
                      onInvalid={handleInvalid}
                      onInput={(e) => e.target.setCustomValidity('')}
                      min="18"
                      required
                      placeholder={t('reservation.placeholderAge')}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <FieldLabel>{t('reservation.country')}</FieldLabel>
                    <input
                      type="text"
                      name="country"
                      value={formData.country}
                      onChange={handleChange}
                      onInvalid={handleInvalid}
                      onInput={(e) => e.target.setCustomValidity('')}
                      required
                      placeholder={t('reservation.placeholderCountry')}
                      className={inputCls}
                    />
                  </div>
                </div>
              </Panel>

              {/* 03 — Yolculuk (tarih & lokasyon) */}
              <Panel id="res-trip" index="03" eyebrow={steps[2]} title={t('reservation.dateAndLocation')}>
                <div className="relative grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <FieldLabel>
                      <span className="inline-flex items-center gap-1.5"><Icon name="calendar" className="h-3.5 w-3.5" />{t('reservation.pickupDate')}</span>
                    </FieldLabel>
                    <input
                      type="date"
                      name="pickupDate"
                      value={formData.pickupDate}
                      onChange={handleChange}
                      min={new Date().toISOString().split('T')[0]}
                      required
                      onInvalid={handleInvalid}
                      onInput={(e) => e.target.setCustomValidity('')}
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                  <div>
                    <FieldLabel>
                      <span className="inline-flex items-center gap-1.5"><Icon name="calendar" className="h-3.5 w-3.5" />{t('reservation.dropoffDate')}</span>
                    </FieldLabel>
                    <input
                      type="date"
                      name="dropoffDate"
                      value={formData.dropoffDate}
                      onChange={handleChange}
                      min={formData.pickupDate || new Date().toISOString().split('T')[0]}
                      required
                      onInvalid={handleInvalid}
                      onInput={(e) => e.target.setCustomValidity('')}
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                </div>

                {/* Canlı müsaitlik bildirimi */}
                <AnimatePresence mode="wait" initial={false}>
                  {availabilityChecking && (
                    <motion.div
                      key="checking"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="mt-4 flex items-center gap-3 rounded-2xl border border-brand/20 bg-brand/[0.06] p-3 text-xs font-medium text-brand dark:text-brand-2"
                    >
                      <span className="relative h-1 w-10 overflow-hidden rounded-full bg-brand/15">
                        <motion.span
                          className="absolute inset-y-0 left-0 w-1/2 rounded-full bg-brand"
                          animate={{ x: ['-100%', '200%'] }}
                          transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
                        />
                      </span>
                      <span>{t('reservation.checkingAvailability')}</span>
                    </motion.div>
                  )}
                  {!availabilityChecking && availabilityError && (
                    <motion.div
                      key="avail-error"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/25 bg-red-500/10 p-3.5 text-xs font-bold text-red-600 dark:text-red-400"
                    >
                      <span className="flex min-w-0 items-start gap-2">
                        <Icon name="alert" className="h-4 w-4 shrink-0" />
                        <span>{cleanText(availabilityError)}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate('/cars')}
                        className="shrink-0 cursor-pointer rounded-full bg-brand px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-brand-600"
                      >
                        {t('reservation.changeCar')}
                      </button>
                    </motion.div>
                  )}
                  {!availabilityChecking && availabilitySuccess && !availabilityError && (
                    <motion.div
                      key="avail-ok"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="mt-4 flex items-center gap-2.5 rounded-2xl border border-brand-2/30 bg-brand-2/10 p-3 text-xs font-semibold text-brand-700 dark:text-brand-2"
                    >
                      <CheckMark on shape="round" />
                      <span>{cleanText(availabilitySuccess)}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Aynı lokasyon anahtarı */}
                <label className="mt-5 flex cursor-pointer select-none items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 dark:border-white/10 dark:bg-white/[0.03]">
                  <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
                    <Icon name="refresh" className="h-4 w-4 text-brand dark:text-brand-2" />
                    {t('reservation.returnToSameLocation')}
                  </span>
                  <input
                    type="checkbox"
                    name="sameLocation"
                    checked={formData.sameLocation}
                    onChange={handleChange}
                    className="peer sr-only"
                  />
                  <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300 peer-focus-visible:ring-4 peer-focus-visible:ring-brand/25 ${formData.sameLocation ? 'bg-brand' : 'bg-slate-300 dark:bg-white/15'}`} aria-hidden="true">
                    <motion.span
                      className="absolute top-1 h-5 w-5 rounded-full bg-white shadow"
                      initial={false}
                      animate={{ left: formData.sameLocation ? 24 : 4 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    />
                  </span>
                </label>

                {/* Lokasyon alanları — kesikli rota çizgisiyle */}
                <div className="relative mt-5 pl-7">
                  <div className="absolute bottom-6 left-[9px] top-6 w-px border-l-2 border-dashed border-brand/30 dark:border-brand-2/30" aria-hidden="true" />
                  <div className="relative">
                    <span className="absolute -left-7 top-9 flex h-5 w-5 items-center justify-center rounded-full border-2 border-brand bg-white dark:border-brand-2 dark:bg-ink-800" aria-hidden="true">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand dark:bg-brand-2" />
                    </span>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <FieldLabel>{t('reservation.pickupCity')}</FieldLabel>
                        <input
                          type="text"
                          name="pickupLocation.city"
                          value={formData.pickupLocation.city}
                          onChange={handleChange}
                          onInvalid={handleInvalid}
                          onInput={(e) => e.target.setCustomValidity('')}
                          required
                          placeholder={t('reservation.placeholderPickupCity')}
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <FieldLabel>{t('reservation.pickupAddress')}</FieldLabel>
                        <input
                          type="text"
                          name="pickupLocation.address"
                          value={formData.pickupLocation.address}
                          onChange={handleChange}
                          onInvalid={handleInvalid}
                          onInput={(e) => e.target.setCustomValidity('')}
                          required
                          placeholder={t('reservation.placeholderPickupAddress')}
                          className={inputCls}
                        />
                      </div>
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {!formData.sameLocation && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.45, ease: EASE }}
                        className="overflow-hidden"
                      >
                        <div className="relative pt-5">
                          <span className="absolute -left-7 top-14 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-white dark:bg-brand-2" aria-hidden="true">
                            <Icon name="pin" className="h-3 w-3" strokeWidth={2.4} />
                          </span>
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <FieldLabel>{t('reservation.dropoffCity')}</FieldLabel>
                              <input
                                type="text"
                                name="dropoffLocation.city"
                                value={formData.dropoffLocation.city}
                                onChange={handleChange}
                                onInvalid={handleInvalid}
                                onInput={(e) => e.target.setCustomValidity('')}
                                required={!formData.sameLocation}
                                placeholder={t('reservation.placeholderDropoffCity')}
                                className={inputCls}
                              />
                            </div>
                            <div>
                              <FieldLabel>{t('reservation.dropoffAddress')}</FieldLabel>
                              <input
                                type="text"
                                name="dropoffLocation.address"
                                value={formData.dropoffLocation.address}
                                onChange={handleChange}
                                onInvalid={handleInvalid}
                                onInput={(e) => e.target.setCustomValidity('')}
                                required={!formData.sameLocation}
                                placeholder={t('reservation.placeholderDropoffAddress')}
                                className={inputCls}
                              />
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </Panel>

              {/* 04 — Ekstralar & güvence */}
              <Panel id="res-extras" index="04" eyebrow={steps[3]} title={t('reservation.extrasAndAddons')}>
                <div className="mb-4">
                  <span className={`font-mono text-[11px] font-bold uppercase tracking-[0.2em] transition-colors ${cdwOn ? 'text-brand dark:text-brand-2' : 'text-red-600 dark:text-red-400'}`}>
                    {t('reservation.protectionSelectionTitle', 'Güvence Paketi Seçimi')}
                  </span>
                  <p className="m-0 mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {t('reservation.protectionSelectionDesc', 'İhtiyacınıza uygun güvence seviyesini seçin. Sürpriz masraflardan korunmak için Tam Koruma önerilir.')}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {/* Kart 1: Temel koruma (CDW'siz) */}
                  <motion.div
                    onClick={() => setSelectedExtras(prev => ({ ...prev, cdw: false }))}
                    whileTap={{ scale: 0.985 }}
                    className={`relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-3xl border-2 p-5 transition-colors duration-300 ${
                      !cdwOn
                        ? 'border-red-600 bg-red-50 dark:border-red-500 dark:bg-red-950/40'
                        : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 dark:border-white/10 dark:bg-white/[0.02] dark:hover:border-white/20'
                    }`}
                  >
                    <div>
                      <div className="mb-4 flex items-center justify-between gap-2">
                        <span className={`rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] transition-colors ${!cdwOn ? 'bg-red-600 text-white' : 'bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-300'}`}>
                          {t('reservation.standardPackage', 'Standart Paket')}
                        </span>
                        <CheckMark on={!cdwOn} tone="risk" shape="round" />
                      </div>
                      <h3 className="m-0 text-base font-extrabold tracking-[-0.02em] text-slate-900 dark:text-white">
                        {t('reservation.basicProtectionTitle', 'Temel Koruma (CDW\'siz)')}
                      </h3>
                      <div className="mb-4 mt-1 flex items-baseline gap-1.5">
                        <span className={`text-2xl font-extrabold tracking-[-0.03em] ${!cdwOn ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-white'}`}>
                          +0 {currencySymbol}
                        </span>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {t('reservation.includedInPrice', '(Fiyata Dahil)')}
                        </span>
                      </div>
                      <ul className={`m-0 list-none space-y-2.5 border-t p-0 pt-4 text-xs leading-relaxed ${!cdwOn ? 'border-red-200 text-red-900/90 dark:border-red-900/50 dark:text-red-100/90' : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300'}`}>
                        {[
                          ['alert', t('reservation.highExcess', 'Yüksek Muafiyet:'), t('reservation.highExcessDesc', 'Hasar halinde araç grubuna göre yüksek tutarlı sorumluluk payı sürücüye aittir.')],
                          ['alert', t('reservation.depositBlock', 'Depozito Blokesi:'), t('reservation.depositBlockDesc', 'Teslimatta kredi kartından güvence depozitosu çekilir/bloke edilir.')],
                          ['x', t('reservation.noScratchProtection', 'Çizik & Kaporta Koruması Yok:'), t('reservation.noScratchProtectionDesc', 'Park sürtmeleri ve çizikler depozitodan kesilir.')],
                          ['x', t('reservation.paidTowing', 'Ücretli Çekici:'), t('reservation.paidTowingDesc', 'Olası kaza anında yol yardım ve çekici masrafları sürücüye aittir.')],
                        ].map(([ic, strong, desc]) => (
                          <li key={strong} className="flex items-start gap-2">
                            <Icon name={ic} className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${!cdwOn ? 'text-red-600 dark:text-red-400' : 'text-slate-400'}`} strokeWidth={2.4} />
                            <span><strong>{strong}</strong> {desc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="mt-5">
                      <button
                        type="button"
                        className={`w-full rounded-full px-4 py-2.5 text-center text-xs font-bold transition-colors ${!cdwOn ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-slate-200/70 text-slate-600 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-300'}`}
                      >
                        {!cdwOn ? cleanText(t('reservation.basicProtectionSelected', '✓ Temel Koruma Seçildi')) : t('reservation.chooseThisPackage', 'Bu Paketi Tercih Et')}
                      </button>
                    </div>
                  </motion.div>

                  {/* Kart 2: Tam koruma (CDW) — önerilen */}
                  <motion.div
                    onClick={() => setSelectedExtras(prev => ({ ...prev, cdw: true }))}
                    whileTap={{ scale: 0.985 }}
                    className={`relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-3xl border-2 p-5 transition-colors duration-300 ${
                      cdwOn
                        ? 'border-brand bg-ink text-white shadow-[0_30px_60px_-30px_rgb(var(--brand)/0.7)]'
                        : 'border-brand/30 bg-white hover:border-brand dark:bg-ink-800'
                    }`}
                  >
                    {cdwOn && (
                      <>
                        <div className="hw-grid-dots pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />
                        <motion.div
                          className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-brand/40 blur-3xl"
                          animate={{ opacity: [0.5, 0.9, 0.5] }}
                          transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
                          aria-hidden="true"
                        />
                      </>
                    )}
                    <div className="relative">
                      <div className="mb-4 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-brand to-brand-2 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-white">
                          <Icon name="shieldCheck" className="h-3.5 w-3.5" strokeWidth={2.2} />
                          <span>{cleanText(t('reservation.recommendedProtection', 'ÖNERİLEN • %100 GÜVENCE'))}</span>
                        </span>
                        <CheckMark on={cdwOn} shape="round" />
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className={`m-0 text-base font-extrabold tracking-[-0.02em] ${cdwOn ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                          {t('reservation.vipFullProtectionTitle', 'VIP Tam Koruma (CDW Kasko)')}
                        </h3>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${cdwOn ? 'border-brand-2/40 bg-brand-2/15 text-brand-2' : 'border-brand/25 bg-brand/10 text-brand'}`}>
                          {t('reservation.zeroRisk', 'Sıfır Risk')}
                        </span>
                      </div>
                      <div className="mb-4 mt-1 flex flex-wrap items-baseline gap-x-1.5">
                        <span className={`text-2xl font-extrabold tracking-[-0.03em] ${cdwOn ? 'hw-gradient-text' : 'text-brand'}`}>
                          +{currencySymbol}{convertPriceSync(6).toFixed(2)}
                        </span>
                        <span className={`text-xs font-medium ${cdwOn ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'}`}>
                          {t('reservation.perDay', '/ gün')}
                        </span>
                        <span className="ml-1 font-mono text-[11px] font-bold text-slate-400">
                          ({t('reservation.totalAmount', 'Toplam:')} +{currencySymbol}{(convertPriceSync(6) * calculateDays()).toFixed(2)})
                        </span>
                      </div>
                      <ul className={`m-0 list-none space-y-2.5 border-t p-0 pt-4 text-xs leading-relaxed ${cdwOn ? 'border-white/10 text-slate-200' : 'border-slate-200 text-slate-700 dark:border-white/10 dark:text-slate-200'}`}>
                        {[
                          [t('reservation.zeroLiability', 'Excess Covered up to €1,500:'), t('reservation.zeroLiabilityDesc', 'If the vehicle is damaged during your rental, your excess is covered up to €1,500 per rental. Simply keep the damage report and the repair invoice, and submit them to us after your trip. No unexpected costs, no stress.')],
                          [t('reservation.depositRefundGuarantee', 'Depozito İade Güvencesi:'), t('reservation.depositRefundGuaranteeDesc', 'Depozitonuz hasar gerekçesiyle kesilmez, güvence altındadır.')],
                          [t('reservation.scratchGlassProtection', 'Çizik, Kaporta & Cam Koruması:'), t('reservation.scratchGlassProtectionDesc', 'Sürtmeler, göçükler ve küçük hasarlar %100 kapsanır.')],
                          [t('reservation.freeRoadsideAssistance', '7/24 Ücretsiz Yol Yardım:'), t('reservation.freeRoadsideAssistanceDesc', 'Acil çekici, lastik ve ikame araç desteği ücretsiz sağlanır.')],
                        ].map(([strong, desc]) => (
                          <li key={strong} className="flex items-start gap-2">
                            <Icon name="check" className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${cdwOn ? 'text-brand-2' : 'text-brand'}`} strokeWidth={3} />
                            <span><strong>{strong}</strong> {desc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="relative mt-5">
                      <button
                        type="button"
                        className={`flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-center text-xs font-bold transition-colors ${cdwOn ? 'bg-brand text-white hover:bg-brand-600' : 'border-2 border-brand text-brand hover:bg-brand/10'}`}
                      >
                        <Icon name="shieldCheck" className="h-4 w-4" strokeWidth={2.2} />
                        <span>{cdwOn ? t('reservation.fullProtectionSelected', 'Tam Koruma Seçildi (Önerilen)') : t('reservation.upgradeToFullProtection', 'Tam Korumaya Yükselt (+6 €/gün)')}</span>
                      </button>
                    </div>
                  </motion.div>
                </div>

                {/* Durum şeridi */}
                <AnimatePresence mode="wait" initial={false}>
                  {cdwOn ? (
                    <motion.div
                      key="cdw-banner-on"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.3 }}
                      className="mt-4 flex items-start gap-3 rounded-2xl border border-brand/20 bg-brand/[0.06] p-4 dark:border-brand-2/20 dark:bg-brand-2/[0.06]"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
                        <Icon name="shieldCheck" className="h-4 w-4" strokeWidth={2.2} />
                      </span>
                      <div className="text-xs leading-relaxed">
                        <div className="mb-0.5 text-sm font-extrabold text-slate-900 dark:text-white">
                          {t('reservation.cdwActiveBannerTitle', 'Tam Güvence Aktif — Çerçeve & Riskler Sıfırlandı')}
                        </div>
                        <div className="text-slate-600 dark:text-slate-300">
                          {t('reservation.cdwActiveBannerDesc', 'VIP Tam Koruma (CDW Kasko) seçili! Kaza, çizik, cam hasarı ve yol yardım masraflarına karşı %100 güvence altındasınız; depozitonuz tam koruma altında.')}
                        </div>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="cdw-banner-off"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.3 }}
                      className="mt-4 flex flex-col items-start justify-between gap-3 rounded-2xl bg-red-600 p-4 text-white sm:flex-row sm:items-center"
                    >
                      <div className="flex items-start gap-3 text-xs leading-relaxed">
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/20">
                          <Icon name="alert" className="h-4 w-4" strokeWidth={2.2} />
                        </span>
                        <div>
                          <div className="mb-0.5 text-sm font-extrabold">
                            {t('reservation.cdwMissingWarningTitle', "DİKKAT: Güvencesiz (CDW'siz) Standart Plan Seçildi!")}
                          </div>
                          <div className="text-red-50">
                            {t('reservation.cdwMissingWarningDesc', 'Aracı CDW güvencesi olmadan kiralıyorsunuz. Hasar, çizik veya kaza durumunda yüksek muafiyet bedeli, çekici masrafları ve depozito kesintisi tamamen sürücüye ait olacaktır.')}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedExtras(prev => ({ ...prev, cdw: true }))}
                        className="flex w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-xs font-extrabold text-ink transition-colors hover:bg-brand-50 sm:w-auto"
                      >
                        <Icon name="shieldCheck" className="h-4 w-4 text-brand" strokeWidth={2.2} />
                        {t('reservation.upgradeToFullProtectionShort', 'Tam Korumaya Geç')}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Diğer ek hizmetler — seçilebilir kartlar */}
                {otherExtras.length > 0 && (
                  <div className="mt-7">
                    <div className="mb-3 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                      {t('reservation.otherExtrasTitle', 'Diğer Ek Hizmetler')}
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {otherExtras.map((extra) => {
                        const on = !!selectedExtras[extra.key]
                        return (
                          <motion.label
                            key={extra.key}
                            whileTap={{ scale: 0.98 }}
                            className={`relative flex cursor-pointer flex-col gap-3 overflow-hidden rounded-3xl border-2 p-4 transition-colors duration-300 ${
                              on
                                ? 'border-brand bg-brand/[0.05] dark:bg-brand/10'
                                : 'border-slate-200 bg-white hover:border-slate-300 dark:border-white/10 dark:bg-white/[0.02] dark:hover:border-white/20'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={!!selectedExtras[extra.key]}
                              onChange={() => toggleExtra(extra.key)}
                              className="peer sr-only"
                            />
                            <motion.span
                              className="pointer-events-none absolute inset-0 origin-left bg-gradient-to-r from-brand/[0.08] to-brand-2/[0.06]"
                              initial={false}
                              animate={{ scaleX: on ? 1 : 0, opacity: on ? 1 : 0 }}
                              transition={{ duration: 0.5, ease: EASE }}
                              aria-hidden="true"
                            />
                            <div className="relative flex items-start justify-between gap-3">
                              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition-colors duration-300 ${on ? 'bg-brand text-white' : 'bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-300'}`}>
                                <Icon name={EXTRA_ICON[extra.key] || 'info'} className="h-5 w-5" />
                              </span>
                              <span className="rounded-lg peer-focus-visible:ring-4 peer-focus-visible:ring-brand/25">
                                <CheckMark on={on} />
                              </span>
                            </div>
                            <div className="relative min-w-0">
                              <span className="block text-sm font-bold text-slate-900 dark:text-white">{extra.label}</span>
                              <span className="mt-0.5 block text-xs leading-relaxed text-slate-500 dark:text-slate-400">{extra.description}</span>
                            </div>
                            <div className="relative mt-auto flex items-baseline gap-1 border-t border-dashed border-slate-200 pt-3 dark:border-white/10">
                              <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">+{currencySymbol} {convertPriceSync(extra.pricePerDay).toFixed(2)}</span>
                              <span className="text-xs text-slate-400">/ {t('reservation.day')}</span>
                            </div>
                          </motion.label>
                        )
                      })}
                    </div>
                  </div>
                )}
              </Panel>

              {/* 05 — Ödeme seçeneği */}
              <Panel id="res-payment" index="05" eyebrow={steps[4]} title={t('reservation.paymentOption')}>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    { value: 'payPart', title: t('reservation.payPart'), desc: t('reservation.payPartDesc'), amount: convertPriceSync(calculatePayPartAmountEUR()) },
                    { value: 'payFull', title: t('reservation.payFull'), desc: t('reservation.payFullDesc'), amount: calculateTotalPrice() },
                  ].map((opt) => {
                    const on = formData.paymentType === opt.value
                    return (
                      <label
                        key={opt.value}
                        className={`relative flex cursor-pointer flex-col gap-3 overflow-hidden rounded-3xl border-2 p-5 transition-colors duration-300 ${
                          on
                            ? 'border-brand bg-ink text-white'
                            : 'border-slate-200 bg-white hover:border-slate-300 dark:border-white/10 dark:bg-white/[0.02] dark:hover:border-white/20'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentType"
                          value={opt.value}
                          checked={formData.paymentType === opt.value}
                          onChange={handleChange}
                          className="peer sr-only"
                        />
                        {on && <div className="hw-grid-dots pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />}
                        <div className="relative flex items-center justify-between gap-2">
                          <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${on ? 'bg-brand text-white' : 'bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-300'}`}>
                            <Icon name="card" className="h-[18px] w-[18px]" />
                          </span>
                          <span className="rounded-full peer-focus-visible:ring-4 peer-focus-visible:ring-brand/25">
                            <CheckMark on={on} shape="round" />
                          </span>
                        </div>
                        <div className="relative">
                          <span className={`block text-base font-bold ${on ? 'text-white' : 'text-slate-900 dark:text-white'}`}>{opt.title}</span>
                          <span className={`mt-1 block text-xs leading-snug ${on ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'}`}>{opt.desc}</span>
                        </div>
                        <div className={`relative mt-auto text-2xl font-extrabold tracking-[-0.03em] ${on ? 'hw-gradient-text' : 'text-slate-900 dark:text-white'}`}>
                          {currencySymbol} <AnimatedNumber value={opt.amount} />
                        </div>
                      </label>
                    )
                  })}
                </div>

                {!cdwOn && (
                  <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-2xl bg-red-600 p-3.5 text-white sm:flex-row sm:items-center">
                    <div className="flex items-center gap-2.5 text-xs font-extrabold">
                      <Icon name="alert" className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                      <span>{t('reservation.cdwMissingWarningTitle', "DİKKAT: Güvencesiz (CDW'siz) Standart Plan Seçildi!")}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedExtras(prev => ({ ...prev, cdw: true }))}
                      className="flex w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold text-ink transition-colors hover:bg-brand-50 sm:w-auto"
                    >
                      <Icon name="shieldCheck" className="h-4 w-4 text-brand" strokeWidth={2.2} />
                      {t('reservation.upgradeToFullProtectionShort', 'Tam Korumaya Geç')}
                    </button>
                  </div>
                )}

                {/* Gönder */}
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.98 }}
                  className="group relative mt-6 flex w-full cursor-pointer items-center justify-center gap-3 overflow-hidden rounded-full bg-brand px-8 py-4 text-base font-bold text-white shadow-[0_20px_40px_-20px_rgb(var(--brand))] transition-colors hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50 sm:text-lg"
                  disabled={submitting || availabilityChecking || !!availabilityError || !formData.pickupDate || !formData.dropoffDate}
                >
                  <span className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 skew-x-[-20deg] bg-white/20 transition-transform duration-700 group-hover:translate-x-[420%]" aria-hidden="true" />
                  {submitting ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      <span>{t('reservation.processingReservation')}</span>
                    </>
                  ) : (
                    <>
                      <Icon name="lock" className="h-5 w-5" />
                      <span>{t('reservation.confirmReservation')}</span>
                      <Icon name="arrowRight" className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                    </>
                  )}
                </motion.button>
              </Panel>
            </form>
          </div>

          {/* ============ Sağ: boarding pass özeti (masaüstü) ============ */}
          <aside className="hidden h-fit flex-col gap-5 lg:sticky lg:top-[164px] lg:flex">
            <motion.div
              initial={{ opacity: 0, y: 30, rotate: 1.5 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ duration: 1, ease: EASE, delay: 0.2 }}
              className={`relative overflow-hidden rounded-[28px] border bg-ink text-white shadow-[0_40px_80px_-40px_rgba(7,11,23,0.8)] transition-colors duration-300 ${cdwOn ? 'border-white/10' : 'border-red-500/70'}`}
            >
              {/* Üst şerit */}
              <div className="flex items-center justify-between border-b border-white/10 px-6 py-3.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-slate-400">HW Rental · {t('reservationPage.boardingPass')}</span>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand-2">{t('reservation.reservationSummary')}</span>
              </div>
              {/* Araç sahnesi */}
              <div className="relative flex h-40 items-center justify-center overflow-hidden">
                <div className="hw-grid-dots absolute inset-0 opacity-40" aria-hidden="true" />
                <div className="absolute inset-x-10 bottom-6 h-8 rounded-[50%] bg-brand/40 blur-2xl" aria-hidden="true" />
                <motion.div
                  className="absolute bottom-8 left-0 h-px w-1/3 bg-gradient-to-r from-transparent via-brand-2 to-transparent"
                  animate={{ x: ['-100%', '400%'] }}
                  transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                  aria-hidden="true"
                />
                <motion.div
                  animate={{ y: [0, -4, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                  className="relative flex h-full w-full items-center justify-center px-8 py-5"
                >
                  {carImg('max-h-full max-w-full object-contain drop-shadow-[0_20px_25px_rgba(0,0,0,0.6)]')}
                </motion.div>
              </div>
              <div className="px-6">
                <div className="truncate text-lg font-extrabold tracking-[-0.02em]">{carName}</div>
                <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500">{categoryLabel} · {transmissionLabel} · {seatsCount} {t('reservation.seats')}</div>
              </div>
              {renderSummary({ perforated: true })}
            </motion.div>

            {/* Önemli bilgiler */}
            <div className="rounded-[28px] border border-slate-200/80 bg-white p-5 text-xs dark:border-white/10 dark:bg-ink-800/70">
              <h4 className="mb-3 flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                <Icon name="info" className="h-4 w-4 text-brand dark:text-brand-2" />
                <span>{t('reservation.importantInformation')}</span>
              </h4>
              <ul className="m-0 list-none space-y-2.5 p-0 text-slate-600 dark:text-slate-400">
                {[t('reservation.info1'), t('reservation.info2'), t('reservation.info3'), t('reservation.info4')].map((txt, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="mt-0.5 font-mono text-[10px] font-bold text-brand dark:text-brand-2">0{i + 1}</span>
                    <span>{txt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* Önemli bilgiler (mobil) */}
          <div className="rounded-[28px] border border-slate-200/80 bg-white p-5 text-xs lg:hidden dark:border-white/10 dark:bg-ink-800/70">
            <h4 className="mb-3 flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <Icon name="info" className="h-4 w-4 text-brand dark:text-brand-2" />
              <span>{t('reservation.importantInformation')}</span>
            </h4>
            <ul className="m-0 list-none space-y-2.5 p-0 text-slate-600 dark:text-slate-400">
              {[t('reservation.info1'), t('reservation.info2'), t('reservation.info3'), t('reservation.info4')].map((txt, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="mt-0.5 font-mono text-[10px] font-bold text-brand dark:text-brand-2">0{i + 1}</span>
                  <span>{txt}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* ============ Mobil: açılır özet çubuğu ============ */}
      <div className="fixed inset-x-0 bottom-0 z-40 lg:hidden">
        <AnimatePresence>
          {summaryOpen && (
            <motion.div
              key="summary-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSummaryOpen(false)}
              className="fixed inset-0 -z-10 bg-ink/60 backdrop-blur-sm"
              aria-hidden="true"
            />
          )}
        </AnimatePresence>
        <div className={`mx-auto max-w-2xl overflow-hidden rounded-t-[28px] border border-b-0 bg-ink text-white shadow-[0_-20px_50px_-20px_rgba(7,11,23,0.7)] ${cdwOn ? 'border-white/10' : 'border-red-500/70'}`}>
          <AnimatePresence initial={false}>
            {summaryOpen && (
              <motion.div
                key="summary-body"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.45, ease: EASE }}
                className="overflow-hidden"
              >
                <div className="max-h-[62vh] overflow-y-auto overscroll-contain pb-2">
                  <div className="flex items-center gap-3 border-b border-white/10 px-5 py-3">
                    <span className="flex h-10 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/10">
                      {carImg('h-full w-full object-contain')}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold">{carName}</div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">{t('reservationPage.boardingPass')}</div>
                    </div>
                  </div>
                  {renderSummary({ perforated: false })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <button
            type="button"
            onClick={() => setSummaryOpen(v => !v)}
            aria-expanded={summaryOpen}
            className="flex w-full cursor-pointer items-center justify-between gap-3 bg-transparent px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] text-left"
          >
            <span className="min-w-0">
              <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
                {hasDates ? t('reservation.toPayNow') : t('reservation.reservationSummary')}
              </span>
              <span className="block truncate text-xl font-extrabold tracking-[-0.03em]">
                {hasDates ? (<>{currencySymbol} <AnimatedNumber value={calculateAmountToPayNow()} /></>) : '—'}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2 rounded-full border border-white/15 px-3.5 py-2 text-xs font-bold">
              {summaryOpen ? t('reservationPage.hideSummary') : t('reservationPage.showSummary')}
              <motion.span animate={{ rotate: summaryOpen ? 180 : 0 }} transition={{ duration: 0.3 }} className="flex">
                <Icon name="chevronUp" className="h-4 w-4" strokeWidth={2.2} />
              </motion.span>
            </span>
          </button>
        </div>
      </div>

      {/* ============ Ödeme modalı ============ */}
      <AnimatePresence>
        {showPayment && (
          <motion.div
            key="payment-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10050] flex items-center justify-center bg-ink/85 p-2.5 backdrop-blur-md sm:p-5"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setShowPayment(false);
              }
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.98 }}
              transition={{ duration: 0.5, ease: EASE }}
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

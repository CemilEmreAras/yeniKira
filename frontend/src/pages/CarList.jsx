import { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { getCars, getLocations } from '../services/api'
import { Icon, Price, Badge, Button, Segmented, CheckDot, Skeleton, ToneStage, toneFor, TripBand, AppBar, Sheet, pressable } from '../components/booking/kit'
import { useCurrency } from '../context/CurrencyContext'
import SEO from '../components/SEO'

function CarList() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { currency, getCurrencySymbol, convertPriceSync } = useCurrency()
  const currencySymbol = getCurrencySymbol()
  const [allCars, setAllCars] = useState([])
  const [cars, setCars] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [retryKey, setRetryKey] = useState(0)
  const [locations, setLocations] = useState([])


  const [filters, setFilters] = useState({
    category: [],
    transmission: [],
    minPrice: 0,
    maxPrice: 750,
    pickupLocation: '',
    sortBy: 'price',
    order: 'asc'
  })

  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState({
    price: true,
    pickupLocation: true,
    carType: true,
    transmission: true
  })

  // Mobile filter bottom-sheet (presentation only)
  const [sheetOpen, setSheetOpen] = useState(false)
  useEffect(() => {
    if (!sheetOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [sheetOpen])

  // Date format: "13.01.2026"
  const _formatDate = (dateString) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    const day = String(date.getDate()).padStart(2, '0')
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const year = date.getFullYear()
    return `${day}.${month}.${year}`
  }

  // Date format: "14 Jan, 2026"
  const _formatDateShort = (dateString) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const day = date.getDate()
    const month = months[date.getMonth()]
    const year = date.getFullYear()
    return `${day} ${month}, ${year}`
  }

  // Time format: "12:00"
  const formatTime = (timeString) => {
    if (!timeString) return '12:00'
    return timeString
  }

  // Get location name
  const getLocationName = (locationId) => {
    if (!locationId) return ''
    const location = locations.find(loc =>
      (loc.location_id || loc.Location_ID) === locationId
    )
    if (location) {
      let name = location.location_name || location.Location_Name || ''
      // IN_Terminal yerine airport yaz
      name = name.replace(/IN_Terminal/gi, 'Airport').replace(/IN Terminal/gi, 'Airport')
      return name
    }
    let name = searchParams.get('pickupLocationName') || ''
    // IN_Terminal yerine airport yaz
    name = name.replace(/IN_Terminal/gi, 'Airport').replace(/IN Terminal/gi, 'Airport')
    return name
  }

  const pickupLocationName = getLocationName(searchParams.get('pickupId'))
  const dropoffLocationName = getLocationName(searchParams.get('dropoffId'))
  const pickupDate = searchParams.get('pickupDate')
  const dropoffDate = searchParams.get('dropoffDate')
  const pickupTime = searchParams.get('pickupTime') || '10:00'
  const dropoffTime = searchParams.get('dropoffTime') || '10:00'

  // Calculate number of days
  const calculateDays = () => {
    if (!pickupDate || !dropoffDate) return 1
    const pickup = new Date(`${pickupDate}T${pickupTime}`)
    const dropoff = new Date(`${dropoffDate}T${dropoffTime}`)

    if (isNaN(pickup.getTime()) || isNaN(dropoff.getTime())) return 1

    const diffHours = (dropoff - pickup) / (1000 * 60 * 60)
    let days = Math.floor(diffHours / 24)
    const extraHours = diffHours % 24

    if (extraHours > 2) {
      days += 1
    }

    return days > 0 ? days : 1
  }

  const days = calculateDays()

  // Load locations
  useEffect(() => {
    const loadLocations = async () => {
      try {
        const locs = await getLocations()
        setLocations(locs || [])
      } catch (error) {
        console.error('Error loading locations:', error)
      }
    }
    loadLocations()
  }, [])

  // Filtreleri uygula
  useEffect(() => {
    if (allCars.length === 0) {
      setCars([])
      return
    }

    let filtered = [...allCars]

    // Category filter - strictly based on group_str, default to STANDARD if missing
    if (filters.category && filters.category.length > 0) {
      filtered = filtered.filter(car => {
        const carGroupStr = (car.group_str || car.groupStr || car.Group_Str || 'STANDARD').trim().toUpperCase()
        return filters.category.includes(carGroupStr)
      })
    }

    // Transmission filter
    if (filters.transmission && filters.transmission.length > 0) {
      filtered = filtered.filter(car => {
        const carTransmission = (car.transmission || car.Transmission || '').toLowerCase()
        const isManual = carTransmission.includes('manuel') || carTransmission.includes('manual') || carTransmission === 'm'
        const isAutomatic = carTransmission.includes('otomatik') || carTransmission.includes('automatic') || carTransmission.includes('auto') || carTransmission === 'o'

        if (filters.transmission.includes('Manual') && isManual) return true
        if (filters.transmission.includes('Automatic') && isAutomatic) return true
        return false
      })
    }

    // Fiyat filtresi
    if (filters.minPrice > 0) {
      filtered = filtered.filter(car => {
        const totalPrice = car.totalPrice || car.Total_Rental || car.total_Rental || 0
        const pricePerDay = car.pricePerDay || car.Daily_Rental || car.daily_Rental || 0
        const price = totalPrice > 0 ? totalPrice : pricePerDay
        return price >= filters.minPrice
      })
    }

    if (filters.maxPrice < 750) {
      filtered = filtered.filter(car => {
        const totalPrice = car.totalPrice || car.Total_Rental || car.total_Rental || 0
        const pricePerDay = car.pricePerDay || car.Daily_Rental || car.daily_Rental || 0
        const price = totalPrice > 0 ? totalPrice : pricePerDay
        return price <= filters.maxPrice
      })
    }

    // Sıralama
    filtered.sort((a, b) => {
      let aValue = 0
      let bValue = 0

      if (filters.sortBy === 'price') {
        const calculatePrice = (car) => {
          const totalPrice = parseFloat(car.totalPrice || car.Total_Rental || car.total_Rental || 0)
          const pricePerDay = parseFloat(car.pricePerDay || car.Daily_Rental || car.daily_Rental || 0)
          // Display logic uses: totalPrice > 0 ? totalPrice : pricePerDay * days
          return totalPrice > 0 ? totalPrice : pricePerDay * days
        }

        aValue = calculatePrice(a)
        bValue = calculatePrice(b)
      }

      if (filters.order === 'asc') {
        return aValue - bValue
      } else {
        return bValue - aValue
      }
    })

    setCars(filtered)
  }, [allCars, filters, days])

  useEffect(() => {
    // Ignore responses from an older search (e.g. currency changed while loading)
    let cancelled = false
    const fetchCars = async () => {
      try {
        setLoading(true)
        setLoadError(false)
        const params = {
          pickupId: searchParams.get('pickupId') || '',
          dropoffId: searchParams.get('dropoffId') || '',
          pickupDate: searchParams.get('pickupDate') || '',
          dropoffDate: searchParams.get('dropoffDate') || '',
          pickupHour: (pickupTime || '10:00').split(':')[0],
          pickupMin: (pickupTime || '10:00').split(':')[1],
          dropoffHour: (dropoffTime || '10:00').split(':')[0],
          dropoffMin: (dropoffTime || '10:00').split(':')[1],
          currency: currency
        }

        const carsData = await getCars(params)
        if (cancelled) return
        setAllCars(carsData || [])
      } catch (error) {
        if (cancelled) return
        console.error('Error loading cars:', error)
        setAllCars([])
        setCars([])
        setLoadError(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchCars()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, currency, retryKey])

  const handleFilterChange = (key, value) => {
    if (key === 'category' || key === 'transmission') {
      setFilters(prev => {
        const current = prev[key] || []
        const updated = current.includes(value)
          ? current.filter(item => item !== value)
          : [...current, value]
        return { ...prev, [key]: updated }
      })
    } else {
      setFilters(prevFilters => ({ ...prevFilters, [key]: value }))
    }
  }

  const _resetFilters = () => {
    setFilters({
      category: [],
      transmission: [],
      minPrice: 0,
      maxPrice: 750,
      pickupLocation: '',
      sortBy: 'price',
      order: 'asc'
    })
  }

  // Map pickup location to rental conditions document URL
  const getRentalConditionsUrl = () => {
    const nameCombined = `${pickupLocationName || ''} ${dropoffLocationName || ''}`.toLowerCase()

    const configs = [
      {
        keywords: ['new zealand', 'auckland'],
        file: 'auckland-new-zealand-vehicle-rental-terms-conditions.pdf'
      },
      {
        keywords: ['bahamas', 'nassau'],
        file: 'bahamas-vehicle-rental-terms-conditions.pdf'
      },
      {
        keywords: ['baku', 'azerbaijan', 'gyd'],
        file: 'baku-azerbaijan-vehicle-rental-terms-conditions.pdf'
      },
      {
        keywords: ['barbados', 'bridgetown'],
        file: 'barbados-vehicle-rental-terms-conditions.pdf'
      },
      {
        keywords: ['bulgaria', 'bulgaristan', 'sofia', 'varna'],
        file: 'bulgaria-vehicle-rental-terms-conditions.pdf'
      },
      {
        keywords: ['fiji', 'nadi', 'suva', 'nan'],
        file: 'fiji-vehicle-rental-terms-conditions.pdf'
      },
      {
        keywords: ['jordan', 'amman', 'queen alia', 'amm'],
        file: 'jordan-vehicle-rental-terms-conditions.pdf'
      },
      {
        keywords: ['kenya', 'nairobi', 'mombasa'],
        file: 'kenya-vehicle-rental-terms-conditions.pdf'
      },
      {
        keywords: ['malaysia', 'malezya', 'kuala lumpur', 'kul', 'penang', 'pen'],
        file: 'malaysia-vehicle-rental-terms-conditions.pdf'
      },
      {
        keywords: ['mauritius'],
        file: 'mauritius-vehicle-rental-terms-conditions.pdf'
      },
      {
        keywords: ['mexico', 'meksika', 'cancun', 'cun', 'mexico city'],
        file: 'mexico-vehicle-rental-terms-conditions.pdf'
      },
      {
        keywords: ['miami', 'mia', 'orlando', 'mco', 'usa'],
        file: 'miami-usa-vehicle-rental-terms-conditions.pdf'
      },
      {
        keywords: ['oman', 'muscat', 'salalah'],
        file: 'oman-vehicle-rental-terms-conditions.pdf'
      },
      {
        keywords: ['morocco', 'fas', 'agadir', 'marrakesh', 'marrakech', 'casablanca', 'rabat'],
        file: 'morocco-vehicle-rental-terms-conditions.pdf'
      },
      {
        keywords: [
          'sint maarten',
          'sint martin',
          'st maarten',
          'st. maarten',
          'st martin',
          'philipsburg',
          'princess juliana',
          'sxm'
        ],
        file: 'sint-maarten-vehicle-rental-terms-conditions.pdf'
      },
      {
        keywords: ['sri lanka', 'colombo'],
        file: 'sri-lanka-vehicle-rental-terms-conditions.pdf'
      },
      {
        keywords: ['sydney', 'syd', 'australia'],
        file: 'sydney-australia-vehicle-rental-terms-conditions.pdf'
      },
      {
        keywords: ['trinidad', 'tobago', 'port of spain'],
        file: 'trinidad-and-tobago-vehicle-rental-terms-conditions.pdf'
      },
      {
        keywords: ['tirana', 'albania'],
        file: 'tirana-vehicle-rental-terms-conditions.pdf'
      },
      {
        keywords: ['turkey', 'türkiye', 'istanbul', 'ankara', 'izmir', 'antalya', 'bodrum', 'dalaman', 'montenegro', 'karadağ', 'podgorica', 'tivat', 'budva'],
        file: 'turkey-montenegro-vehicle-rental-terms-conditions.pdf'
      },
      {
        keywords: ['zambia', 'lusaka', 'livingstone', 'ndola', 'solwezi', 'kenneth kaunda', 'lun'],
        file: 'zambia-vehicle-rental-terms-conditions.pdf'
      },
      {
        keywords: ['zanzibar', 'tanzania'],
        file: 'zanzibar-tanzania-vehicle-rental-terms-conditions.pdf'
      }
    ]

    for (const cfg of configs) {
      const match = cfg.keywords.some((kw) => nameCombined.includes(kw))
      if (match) {
        return `/docs/rental-conditions/${cfg.file}`
      }
    }

    return null
  }



  // Get all unique group_str values from API data (normalized as UPPERCASE)
  // If group_str is missing, default to STANDARD
  const availableCategories = useMemo(() => {
    const categories = new Set()
    allCars.forEach(car => {
      const groupStr = (car.group_str || car.groupStr || car.Group_Str || 'STANDARD').trim()
      categories.add(groupStr.toUpperCase())
    })
    return Array.from(categories).sort()
  }, [allCars])

  // Calculate counts for each category in allCars
  const categoryCounts = useMemo(() => {
    const counts = { ALL: allCars.length }
    allCars.forEach(car => {
      const cat = (car.group_str || car.groupStr || car.Group_Str || 'STANDARD').trim().toUpperCase()
      counts[cat] = (counts[cat] || 0) + 1
    })
    return counts
  }, [allCars])

  const getCategoryLabel = (cat) => {
    if (!cat) return ''
    if (cat === 'ALL') return t('common.all', 'Tümü')
    const upper = cat.toUpperCase()
    const map = {
      'STANDARD': t('common.standard', 'Standart'),
      'MINI': t('common.mini', 'Mini'),
      'ECONOMY': t('common.economy', 'Ekonomik'),
      'COMPACT': t('common.compact', 'Kompakt'),
      'INTERMEDIATE': t('common.intermediate', 'Orta Boy'),
      'MIDSIZE': t('common.midsize', 'Orta Boy'),
      'SUV': 'SUV',
      'LUXURY': t('common.luxury', 'Lüks'),
      'VAN': t('common.van', 'Van / Minivan'),
      'MINIVAN': t('common.minivan', 'Minivan')
    }
    return map[upper] || cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase()
  }

  const handleSelectCategoryPill = (cat) => {
    if (cat === 'ALL') {
      setFilters(prev => ({ ...prev, category: [] }))
    } else {
      setFilters(prev => {
        const current = prev.category || []
        if (current.includes(cat) && current.length === 1) {
          return { ...prev, category: [] }
        }
        return { ...prev, category: [cat] }
      })
    }
  }

  // Calculate max price
  const maxPrice = allCars.length > 0 ? Math.max(...allCars.map(car => {
    const totalPrice = car.totalPrice || car.Total_Rental || car.total_Rental || 0
    const pricePerDay = car.pricePerDay || car.Daily_Rental || car.daily_Rental || 0
    return totalPrice > 0 ? totalPrice : pricePerDay * days
  }), 750) : 750

  // Reset filters
  const handleResetFilters = () => {
    setFilters({
      category: [],
      transmission: [],
      minPrice: 0,
      maxPrice: maxPrice,
      pickupLocation: '',
      sortBy: 'price',
      order: 'asc'
    })
  }

  // Toggle section
  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }))
  }

  /* UI-only derived data (does not affect filtering, sorting or pricing) */
  const reduceMotion = useReducedMotion()

  // Close the mobile filter sheet with Escape
  useEffect(() => {
    if (!sheetOpen) return
    const onKey = (e) => { if (e.key === 'Escape') setSheetOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sheetOpen])

  const transmissionCounts = useMemo(() => {
    const counts = { Manual: 0, Automatic: 0 }
    allCars.forEach(car => {
      const tr = (car.transmission || car.Transmission || '').toLowerCase()
      if (tr.includes('manuel') || tr.includes('manual') || tr === 'm') counts.Manual += 1
      if (tr.includes('otomatik') || tr.includes('automatic') || tr.includes('auto') || tr === 'o') counts.Automatic += 1
    })
    return counts
  }, [allCars])

  // Quick picks: same total as shown on each card, computed from the visible list.
  const quickPicks = useMemo(() => {
    if (cars.length < 2) return null
    const shownTotal = (car) => {
      const totalPrice = car.totalPrice || car.Total_Rental || car.total_Rental || 0
      const pricePerDay = car.pricePerDay || car.Daily_Rental || car.daily_Rental || 0
      const basePrice = pricePerDay > 0 ? pricePerDay * days : totalPrice
      return convertPriceSync(basePrice * 1.1)
    }
    const space = (car) => {
      const seats = Number(car.seats || car.Seats || car.chairs || car.Chairs || 5) || 0
      const bags = Number(car.smallBags || car.small_bags || car.Small_Bags || car.bags || car.Bags || 2) || 0
      return seats * 100 + bags
    }
    const entries = cars.map((car, index) => ({
      id: `car-${car._id || car.externalId || index}`,
      name: tidyName(`${car.brand || car.Brand || ''} ${car.model || car.Car_Name || ''}`),
      price: shownTotal(car),
      space: space(car)
    }))
    const cheapest = entries.reduce((a, b) => (b.price < a.price ? b : a))
    const roomiest = entries.reduce((a, b) => (b.space > a.space || (b.space === a.space && b.price < a.price) ? b : a))
    return { cheapest, roomiest: roomiest.id !== cheapest.id && roomiest.space > cheapest.space ? roomiest : null }
  }, [cars, days, convertPriceSync])

  /* ------------------------------------------------------------------
   * Presentation helpers (no business logic below this line)
   * ------------------------------------------------------------------ */
  // Same values as before; "Recommended" maps to the existing 'popular-asc' option.
  const sortOptions = [
    { value: 'popular-asc', label: t('booking.results.sort.recommended') },
    { value: 'price-asc', label: t('booking.results.sort.priceLow') },
    { value: 'price-desc', label: t('booking.results.sort.priceHigh') }
  ]
  const currentSort = `${filters.sortBy}-${filters.order}`
  const handleSortChange = (val) => {
    const [sortBy, order] = val.split('-')
    handleFilterChange('sortBy', sortBy)
    handleFilterChange('order', order)
  }
  const activeFilterCount = filters.category.length + filters.transmission.length

  const lang = i18n.resolvedLanguage || i18n.language || 'en'
  const formatTripDate = (dateString) => {
    if (!dateString) return '—'
    const date = new Date(`${dateString}T00:00`)
    if (isNaN(date.getTime())) return dateString
    try {
      return new Intl.DateTimeFormat(lang, { weekday: 'short', day: 'numeric', month: 'short' }).format(date)
    } catch {
      return dateString
    }
  }
  const moneyText = (n) => `${currencySymbol}${formatMoney(n)}`
  const dropoffDiffers = Boolean(dropoffLocationName) && dropoffLocationName !== pickupLocationName

  const scrollToCar = (id) => {
    const el = document.getElementById(id)
    if (!el) return
    el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' })
    el.focus({ preventScroll: true })
  }

  const handleBack = () => {
    if (window.history.length <= 1) navigate('/')
    else navigate(-1)
  }

  const SEOBlock = (
    <SEO
      title={t('seo.cars.title')}
      description={t('seo.cars.description')}
      keywords={t('seo.cars.keywords')}
    />
  )

  const tripSubtitle = `${formatTripDate(pickupDate)} – ${formatTripDate(dropoffDate)} · ${t('booking.results.days', { count: days })}`

  /* Mobile / tablet: app bar replaces the site header */
  const appBar = (
    <AppBar
      title={pickupLocationName || t('booking.results.appTitle')}
      subtitle={tripSubtitle}
      onBack={handleBack}
      right={(
        <button
          type="button"
          onClick={() => navigate('/')}
          aria-label={t('booking.results.editSearch')}
          className="grid h-11 w-11 place-items-center rounded-full transition active:scale-90 active:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          <Icon name="edit" className="h-5 w-5" strokeWidth={1.9} />
        </button>
      )}
    />
  )

  /* Desktop: dark trip band continues the site header; results overlap it */
  const tripBand = (
    <TripBand className="hidden lg:block">
      <div className="mx-auto max-w-[1200px] px-8 pb-32 pt-10 xl:pt-12">
        <div className="flex items-end justify-between gap-10">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 text-[13px] font-medium text-white/55">
              <Icon name="pin" className="h-4 w-4 shrink-0" />
              {dropoffDiffers
                ? `${t('booking.results.pickup')} · ${t('booking.results.return')}`
                : t('booking.results.pickupReturn')}
            </p>
            <p className="mt-2 flex min-w-0 items-center gap-4 text-[40px] font-bold leading-[1.08] tracking-[-0.025em] xl:text-[44px]">
              <span className="min-w-0 truncate" title={pickupLocationName || undefined}>
                {pickupLocationName || t('booking.results.appTitle')}
              </span>
              {dropoffDiffers && (
                <>
                  <Icon name="arrowR" className="h-7 w-7 shrink-0 text-white/35" strokeWidth={2} />
                  <span className="sr-only">{t('booking.results.return')}: </span>
                  <span className="min-w-0 truncate" title={dropoffLocationName}>{dropoffLocationName}</span>
                </>
              )}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
              <TripDate label={t('booking.results.pickup')} date={formatTripDate(pickupDate)} time={formatTime(pickupTime)} />
              <span className="flex items-center gap-3">
                <span className="h-px w-8 bg-white/25 xl:w-12" aria-hidden />
                <span className="whitespace-nowrap rounded-full bg-white/10 px-3.5 py-1.5 text-[13px] font-semibold tabular-nums text-white ring-1 ring-inset ring-white/15">
                  {t('booking.results.days', { count: days })}
                </span>
                <Icon name="arrowR" className="h-4 w-4 text-white/35" />
              </span>
              <TripDate label={t('booking.results.return')} date={formatTripDate(dropoffDate)} time={formatTime(dropoffTime)} />
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/')}
            className={`inline-flex h-12 shrink-0 items-center gap-2 rounded-2xl bg-white px-5 text-[15px] font-semibold text-ink hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-ink ${pressable}`}
          >
            <Icon name="edit" className="h-4 w-4" strokeWidth={1.9} />
            {t('booking.results.editSearch')}
          </button>
        </div>
      </div>
    </TripBand>
  )

  const pageShell = (children) => (
    <>
      {SEOBlock}
      <div className="min-h-screen w-full overflow-x-clip bg-slate-50 text-slate-700 dark:bg-ink dark:text-slate-200">
        {appBar}
        {tripBand}
        <div className="relative mx-auto max-w-[1200px] px-4 pb-12 sm:px-6 lg:-mt-24 lg:px-8 lg:pb-20">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[272px_minmax(0,1fr)] xl:gap-8">
            {children}
          </div>
        </div>
      </div>
    </>
  )

  if (loading) {
    return pageShell(
      <>
        <aside className="hidden lg:block" aria-hidden>
          <div className={`${surfaceClass} p-5`}>
            <Skeleton className="h-6 w-24" />
            <div className="mt-6 space-y-3">
              {[0, 1].map(i => <Skeleton key={i} className="h-5 w-full" />)}
            </div>
            <div className="mt-8 space-y-3">
              {[0, 1, 2, 3, 4].map(i => <Skeleton key={i} className="h-5 w-full" />)}
            </div>
          </div>
        </aside>
        <main className="flex min-w-0 flex-col gap-3 lg:gap-5" aria-busy="true">
          <p className="sr-only" role="status">{t('booking.results.loading')}</p>
          <div className={`pt-5 ${headerCardClass}`} aria-hidden>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <Skeleton className="h-8 w-60" />
                <Skeleton className="mt-2 h-4 w-44" />
              </div>
              <Skeleton className="hidden h-10 w-80 rounded-xl lg:block" />
            </div>
            <div className="-mx-4 mt-4 flex gap-2 overflow-hidden px-4 sm:-mx-6 sm:px-6 lg:hidden">
              {[0, 1, 2, 3, 4].map(i => <Skeleton key={i} className="h-11 w-24 shrink-0 rounded-full" />)}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-1 lg:gap-5">
            {[0, 1, 2, 3].map(i => <CardSkeleton key={i} />)}
          </div>
        </main>
      </>
    )
  }

  /* Filter controls, shared by desktop sidebar and mobile sheet */
  const renderFilterPanel = (idPrefix, withHeading = true) => (
    <div>
      {withHeading && (
        <div className="mb-1 flex h-9 items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight text-ink dark:text-white">{t('booking.results.filters')}</h2>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="rounded-md text-[13px] font-semibold text-slate-600 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-ink hover:decoration-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:text-slate-300 dark:hover:text-white"
            >
              {t('booking.results.clearAll')}
            </button>
          )}
        </div>
      )}

      <FilterGroup
        title={t('carList.transmission')}
        open={expandedSections.transmission}
        onToggle={() => toggleSection('transmission')}
        id={`${idPrefix}-transmission`}
        reduceMotion={reduceMotion}
      >
        {[
          { value: 'Manual', label: t('common.manual') },
          { value: 'Automatic', label: t('common.automatic') }
        ].map(opt => (
          <FilterOption
            key={opt.value}
            name={`${idPrefix}-transmission`}
            value={opt.value}
            label={opt.label}
            count={transmissionCounts[opt.value]}
            checked={filters.transmission.includes(opt.value)}
            onChange={() => handleFilterChange('transmission', opt.value)}
          />
        ))}
      </FilterGroup>

      <FilterGroup
        title={t('carList.carType')}
        open={expandedSections.carType}
        onToggle={() => toggleSection('carType')}
        id={`${idPrefix}-carType`}
        reduceMotion={reduceMotion}
      >
        {(availableCategories.length > 0
          ? availableCategories
          : ['MINI', 'ECONOMY', 'COMPACT', 'INTERMEDIATE', 'STANDARD']
        ).map(category => (
          <FilterOption
            key={category}
            name={`${idPrefix}-carType`}
            value={category}
            label={getCategoryLabel(category)}
            count={categoryCounts[category] || 0}
            checked={filters.category.includes(category)}
            onChange={() => handleFilterChange('category', category)}
            dot={toneFor(`${category} ${getCategoryLabel(category)}`).dot}
          />
        ))}
      </FilterGroup>
    </div>
  )

  const filteredOut = allCars.length > 0

  return pageShell(
    <>
      {/* Desktop filters */}
      <aside className="hidden lg:block" aria-label={t('booking.results.filters')}>
        <div className={`${surfaceClass} sticky top-[89px] max-h-[calc(100vh-105px)] overflow-y-auto overscroll-contain px-5 pb-2 pt-4 [scrollbar-width:thin]`}>
          {renderFilterPanel('desk')}
        </div>
      </aside>

      <main className="flex min-w-0 flex-col gap-3 lg:gap-5">
        {/* Headline + sort + quick picks (bare on mobile, a card on desktop) */}
        <section className={`pt-5 ${headerCardClass}`}>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <h1 className="text-[28px] font-bold leading-[1.1] tracking-[-0.02em] text-ink dark:text-white sm:text-[32px] lg:text-[28px]" aria-live="polite">
                <span className="tabular-nums">{t('booking.results.title', { count: cars.length })}</span>
                <span className="sr-only"> · {t('seo.cars.h1', { location: pickupLocationName || t('common.global') })}</span>
              </h1>
              <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
                <Icon name="shield" className="h-4 w-4 shrink-0 text-slate-400" />
                {t('booking.results.note')}
              </p>
            </div>
            <div role="group" aria-label={t('booking.results.sortLabel')} className="hidden shrink-0 lg:block">
              <Segmented
                value={currentSort}
                onChange={handleSortChange}
                options={sortOptions}
                layoutId="results-sort"
              />
            </div>
          </div>

          {/* Mobile / tablet: one snap-scrolling chip row for filters, sort and classes */}
          <div className="-mx-4 mt-4 flex snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:hidden [&::-webkit-scrollbar]:hidden">
            <Chip
              selected={activeFilterCount > 0}
              onClick={() => setSheetOpen(true)}
              aria-haspopup="dialog"
            >
              <Icon name="filter" className="h-4 w-4" strokeWidth={2} />
              {t('booking.results.filters')}
              {activeFilterCount > 0 && (
                <span className="grid h-5 min-w-[20px] place-items-center rounded-full bg-white px-1.5 text-[11px] font-bold tabular-nums text-ink dark:bg-ink dark:text-white">
                  {activeFilterCount}
                </span>
              )}
            </Chip>
            <ChipDivider />
            <div role="group" aria-label={t('booking.results.sortLabel')} className="flex shrink-0 gap-2">
              {sortOptions.map(opt => (
                <Chip
                  key={opt.value}
                  selected={currentSort === opt.value}
                  onClick={() => handleSortChange(opt.value)}
                >
                  {opt.label}
                </Chip>
              ))}
            </div>
            {availableCategories.length > 0 && <ChipDivider />}
            {availableCategories.length > 0 && ['ALL', ...availableCategories].map(cat => {
              const isSelected = cat === 'ALL'
                ? (!filters.category || filters.category.length === 0)
                : (filters.category && filters.category.includes(cat))
              const count = categoryCounts[cat] || 0
              if (count === 0 && cat !== 'ALL') return null
              return (
                <Chip key={cat} selected={isSelected} onClick={() => handleSelectCategoryPill(cat)}>
                  {cat !== 'ALL' && (
                    <span className={`h-2 w-2 shrink-0 rounded-full ${toneFor(`${cat} ${getCategoryLabel(cat)}`).dot}`} aria-hidden />
                  )}
                  {getCategoryLabel(cat)}
                  <span className={`tabular-nums font-medium ${isSelected ? 'text-white/60 dark:text-ink/50' : 'text-slate-400'}`}>{count}</span>
                </Chip>
              )
            })}
          </div>

          {/* Quick picks (client-side, from the visible list) */}
          {quickPicks && (
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:gap-3 lg:mt-5">
              <QuickPick
                label={t('booking.results.pick.cheapest')}
                icon="tag"
                strong
                name={quickPicks.cheapest.name}
                price={quickPicks.cheapest.price}
                symbol={currencySymbol}
                onClick={() => scrollToCar(quickPicks.cheapest.id)}
                ariaLabel={t('booking.results.pick.jump', { name: quickPicks.cheapest.name })}
              />
              {quickPicks.roomiest && (
                <QuickPick
                  label={t('booking.results.pick.roomiest')}
                  icon="bag"
                  name={quickPicks.roomiest.name}
                  price={quickPicks.roomiest.price}
                  symbol={currencySymbol}
                  onClick={() => scrollToCar(quickPicks.roomiest.id)}
                  ariaLabel={t('booking.results.pick.jump', { name: quickPicks.roomiest.name })}
                />
              )}
            </div>
          )}
        </section>

        {/* Car listings */}
        {loadError ? (
          <div role="alert" className={`${surfaceClass} px-6 py-12 text-center sm:py-16`}>
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300">
              <Icon name="info" className="h-7 w-7" strokeWidth={1.8} />
            </span>
            <h2 className="mt-5 text-[22px] font-bold tracking-tight text-ink dark:text-white">
              {t('booking.results.error.title', 'We could not load the cars')}
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-[15px] leading-relaxed text-slate-500 dark:text-slate-400">
              {t('booking.results.error.body', 'This is usually a temporary connection problem. Please try again.')}
            </p>
            <div className="mt-7">
              <Button variant="primary" size="lg" onClick={() => setRetryKey((k) => k + 1)} className={`rounded-2xl ${pressable}`}>
                {t('booking.results.error.retry', 'Try again')}
              </Button>
            </div>
          </div>
        ) : cars.length === 0 ? (
          <div className={`${surfaceClass} px-6 py-12 text-center sm:py-16`}>
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-slate-100 text-ink dark:bg-white/10 dark:text-white">
              <Icon name={filteredOut ? 'filter' : 'calendar'} className="h-7 w-7" strokeWidth={1.8} />
            </span>
            <h2 className="mt-5 text-[22px] font-bold tracking-tight text-ink dark:text-white">
              {filteredOut ? t('booking.results.filtered.title') : t('booking.results.empty.title')}
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-[15px] leading-relaxed text-slate-500 dark:text-slate-400">
              {filteredOut ? t('booking.results.filtered.body') : t('booking.results.empty.body')}
            </p>
            <div className="mt-7">
              {filteredOut ? (
                <Button variant="dark" size="lg" onClick={handleResetFilters} className={`rounded-2xl ${pressable}`}>
                  {t('booking.results.filtered.action')}
                </Button>
              ) : (
                <Button variant="primary" size="lg" onClick={() => navigate('/')} className={`rounded-2xl ${pressable}`}>
                  <Icon name="edit" className="h-4 w-4" strokeWidth={1.9} />
                  {t('booking.results.editSearch')}
                </Button>
              )}
            </div>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-1 lg:gap-5" aria-label={t('booking.results.title', { count: cars.length })}>
            <AnimatePresence mode="popLayout">
              {cars.map((car, index) => {
                const totalPrice = car.totalPrice || car.Total_Rental || car.total_Rental || 0
                const pricePerDay = car.pricePerDay || car.Daily_Rental || car.daily_Rental || 0
                // Alış/Bırakış saat farkı 2 saati geçerse 1 gün ekleme kuralını fiyata yansıt
                const basePrice = pricePerDay > 0 ? pricePerDay * days : totalPrice
                const finalPriceEUR = basePrice * 1.1 // %10 komisyon eklendi
                const finalPrice = convertPriceSync(finalPriceEUR) // Convert to selected currency
                const _dailyPrice = pricePerDay > 0 ? pricePerDay : (totalPrice > 0 ? totalPrice / days : 0)

                // Category must come directly from group_str (normalized)
                const categoryRaw = (car.group_str || car.groupStr || car.Group_Str || 'STANDARD').trim().toUpperCase()
                // Translate category
                const categoryMap = {
                  'STANDARD': t('common.standard'),
                  'SUV': 'SUV',
                  'MINI': t('common.mini'),
                  'ECONOMY': t('common.economy'),
                  'COMPACT': t('common.compact'),
                  'INTERMEDIATE': t('common.intermediate'),
                  'MIDSIZE': t('common.midsize')
                }
                const categoryTag = categoryMap[categoryRaw] || categoryRaw.charAt(0) + categoryRaw.slice(1).toLowerCase()

                const transmission = (car.transmission || car.Transmission || '').toLowerCase()
                const isManual = transmission.includes('manuel') || transmission.includes('manual') || transmission === 'm'
                const transmissionText = isManual ? t('common.manual') : t('common.automatic')

                // Fuel type translation
                const fuelType = (car.fuel_type || car.Fuel || 'Petrol').toLowerCase()
                const isDiesel = fuelType.includes('diesel') || fuelType.includes('dizel')
                const fuelText = isDiesel ? t('common.diesel') : t('common.petrol')

                const seats = car.seats || car.Seats || car.chairs || car.Chairs || 5
                const bags = car.smallBags || car.small_bags || car.Small_Bags || car.bags || car.Bags || 2

                const depositValueRaw = car.provision
                const depositValueEUR = typeof depositValueRaw === 'number'
                  ? depositValueRaw
                  : Number(depositValueRaw || 0)
                const depositValue = convertPriceSync(depositValueEUR) // Convert to selected currency
                const isZeroDeposit = !depositValue || depositValue === 0

                const locCombined = `${pickupLocationName || ''} ${dropoffLocationName || ''}`.toLowerCase()
                const isDominicanRepublic = [
                  'dominican', 'dominik', 'rebublic',
                  'sti)', '(sti)', 'santiago de los caballeros', 'santiago airport',
                  'punta cana', 'puj)', '(puj)',
                  'santo domingo', 'sdq)', '(sdq)', 'las américas', 'las americas', 'napolitano',
                  'puerto plata', 'pop)', '(pop)',
                  'la romana', 'lrm)', '(lrm)'
                ].some(keyword => locCombined.includes(keyword))

                const kmLimitRaw = car.km_limit || car.kmLimit || car.Km_Limit || car.KmLimit || 0
                const kmLimit = typeof kmLimitRaw === 'string' ? parseFloat(kmLimitRaw) : (typeof kmLimitRaw === 'number' ? kmLimitRaw : 0)
                const mileageText = kmLimit && kmLimit > 0 && !isNaN(kmLimit)
                  ? t('carList.kmPerDayIncluded', { km: kmLimit, defaultValue: `${kmLimit} km/gün dahil` })
                  : t('carList.unlimitedMileage')

                const included = [
                  mileageText,
                  !isDominicanRepublic && t('booking.results.inc.cdw'),
                  !isDominicanRepublic && t('booking.results.inc.theft'),
                  t('booking.results.inc.taxes')
                ].filter(Boolean)

                const acRaw = car.air_conditioning || car.AirCondition
                const specs = [
                  { icon: 'seat', text: t('booking.results.seats', { count: Number(seats) || seats }) },
                  { icon: 'bag', text: t('booking.results.bags', { count: Number(bags) || bags }) },
                  { icon: 'gear', text: transmissionText },
                  { icon: 'fuel', text: fuelText },
                  { icon: 'snow', text: typeof acRaw === 'string' && acRaw.trim() && !/^(yes|evet|true|1|a\/c)$/i.test(acRaw.trim()) ? acRaw : t('booking.results.ac') }
                ]

                const carName = tidyName(`${car.brand || car.Brand || ''} ${car.model || car.Car_Name || ''}`)
                const cardKey = car._id || car.externalId || index
                const imageFallback = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2Y1ZjVmNSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMjAiIGZpbGw9IiM5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5BcmHDpyBSZXNtaTwvdGV4dD48L3N2Zz4='

                /* UI only: class tone + quick-pick ribbons */
                const toneKey = `${categoryRaw} ${categoryTag}`
                const tone = toneFor(toneKey)
                const isCheapest = quickPicks?.cheapest?.id === `car-${cardKey}`
                const isRoomiest = quickPicks?.roomiest?.id === `car-${cardKey}`
                const stagger = !reduceMotion && index < 6

                return (
                  <motion.li
                    layout={reduceMotion ? false : 'position'}
                    key={cardKey}
                    id={`car-${cardKey}`}
                    tabIndex={-1}
                    initial={reduceMotion ? false : (stagger ? { opacity: 0, y: 14 } : { opacity: 0 })}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.15 } }}
                    transition={{
                      duration: 0.25,
                      ease: [0.2, 0, 0, 1],
                      delay: stagger ? index * 0.04 : 0,
                      layout: { duration: 0.25, ease: [0.2, 0, 0, 1] }
                    }}
                    className="scroll-mt-24 rounded-3xl focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 dark:focus-visible:ring-offset-ink lg:scroll-mt-28"
                  >
                    <article
                      aria-label={carName || undefined}
                      className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-[0_1px_2px_rgba(16,24,40,0.05),0_16px_40px_-32px_rgba(7,11,23,0.35)] ring-1 ring-slate-900/[0.06] transition-[transform,box-shadow] duration-300 ease-out dark:bg-ink-900 dark:ring-white/10 lg:grid lg:grid-cols-[248px_minmax(0,1fr)] lg:hover:-translate-y-0.5 lg:hover:shadow-[0_24px_60px_-30px_rgba(7,11,23,0.35)] xl:grid-cols-[288px_minmax(0,1fr)_236px]"
                    >
                      {/* Image */}
                      <div className="p-2 lg:row-span-2 lg:p-3 lg:pr-0 xl:row-span-1">
                        <ToneStage category={toneKey} className="aspect-[16/9] rounded-[20px] lg:aspect-[4/3]">
                          <img
                            src={car.image || imageFallback}
                            alt={`${car.brand || car.Brand} ${car.model || car.Car_Name} - ${t('carList.bookNow')} - HW Rental`}
                            className="absolute inset-x-0 bottom-[13%] h-[70%] w-full object-contain object-bottom px-6 mix-blend-multiply transition-transform duration-500 ease-out dark:mix-blend-normal lg:px-5 lg:group-hover:translate-x-1"
                            loading={index < 2 ? "eager" : "lazy"}
                            {...{ fetchpriority: index < 2 ? "high" : "auto" }}
                            decoding="async"
                            width="400"
                            height="300"
                            onError={(e) => {
                              if (!e.target.src.includes('data:image/svg+xml')) {
                                e.target.src = imageFallback
                              }
                            }}
                          />
                          <span className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${tone.chip} dark:bg-white/10 dark:text-white`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} aria-hidden />
                            {categoryTag}
                          </span>
                          {(isCheapest || isRoomiest) && (
                            <span className="absolute right-3 top-3 flex flex-col items-end gap-1.5">
                              {isCheapest && <PickRibbon kind="price" label={t('booking.results.badge.bestPrice')} />}
                              {isRoomiest && <PickRibbon kind="space" label={t('booking.results.badge.mostSpace')} />}
                            </span>
                          )}
                        </ToneStage>
                      </div>

                      {/* Details */}
                      <div className="flex min-w-0 flex-col px-4 pb-4 pt-2 lg:px-6 lg:pb-4 lg:pt-5 xl:pb-5">
                        <h3 className="min-w-0">
                          <span className="block truncate text-[20px] font-bold leading-tight tracking-[-0.015em] text-ink dark:text-white lg:text-[22px]" title={carName}>
                            {carName}
                          </span>
                          <span className="mt-0.5 block text-[13px] text-slate-500 dark:text-slate-400">
                            {t('carList.orSimilar', 'veya benzeri')}
                          </span>
                        </h3>

                        <ul className="mt-3 flex flex-wrap gap-x-3.5 gap-y-2 text-[13px] font-medium leading-5 text-slate-700 dark:text-slate-200">
                          {specs.map((s) => (
                            <li key={s.icon} className="flex items-center gap-1.5 whitespace-nowrap">
                              <Icon name={s.icon} className="h-[18px] w-[18px] shrink-0 text-slate-400" />
                              {s.text}
                            </li>
                          ))}
                        </ul>

                        <ul className="mt-4 grid grid-cols-1 gap-x-4 gap-y-1.5 text-[13px] leading-5 text-slate-700 dark:text-slate-200 min-[420px]:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
                          {included.map((item) => (
                            <li key={item} className="flex min-w-0 items-start gap-2">
                              <Icon name="check" strokeWidth={2.4} className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                              <span className="min-w-0">{item}</span>
                            </li>
                          ))}
                        </ul>

                        <p className="mt-4 flex min-w-0 items-center gap-1.5 text-[13px] leading-5 text-slate-500 dark:text-slate-400">
                          <Icon name="pin" className="h-4 w-4 shrink-0 text-slate-400" />
                          <span className="truncate">
                            <span className="font-semibold text-slate-700 dark:text-slate-200">{pickupLocationName || '—'}</span>
                            <span aria-hidden> · </span>
                            {t('carList.freeShuttle')}
                          </span>
                        </p>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          <Badge tone="positive" icon="check" className="rounded-full px-2.5 py-1">{t('booking.results.freeCancellation')}</Badge>
                          {isZeroDeposit ? (
                            <Badge tone="positive" className="rounded-full px-2.5 py-1">{t('booking.results.noDeposit')}</Badge>
                          ) : (
                            <Badge tone="neutral" icon="shield" className="rounded-full px-2.5 py-1">
                              {t('booking.results.deposit')}
                              <span className="tabular-nums">{moneyText(depositValue)}</span>
                            </Badge>
                          )}
                          <Badge tone="neutral" icon="fuel" className="rounded-full px-2.5 py-1">{t('booking.results.fuelPolicy')}</Badge>
                        </div>
                      </div>

                      {/* Price + action */}
                      <div className="mx-4 mt-auto flex items-end justify-between gap-3 border-t border-slate-100 py-4 dark:border-white/10 lg:col-start-2 lg:mx-6 lg:mt-0 xl:col-start-auto xl:mx-0 xl:my-5 xl:flex-col xl:items-stretch xl:border-l xl:border-t-0 xl:px-6 xl:py-1">
                        <div className="min-w-0 xl:text-right">
                          <Price value={finalPrice} symbol={currencySymbol} size="xl" className="whitespace-nowrap max-[399px]:text-[1.75rem] xl:text-[2.25rem]" />
                          <p className="mt-1.5 text-[13px] font-medium text-slate-600 dark:text-slate-300">
                            {t('booking.results.totalFor', { count: days })}
                          </p>
                          <p className="text-[13px] tabular-nums text-slate-500 dark:text-slate-400">
                            {t('booking.results.perDay', { price: moneyText(finalPrice / days) })}
                          </p>
                        </div>

                        <div className="flex w-[124px] shrink-0 flex-col items-stretch gap-0.5 min-[400px]:w-[136px] sm:w-40 xl:w-full">
                          <Link
                            to={{
                              pathname: `/reservation/${car._id || car.externalId || car.rezId || car.carsParkId || 'unknown'}`,
                              search: searchParams.toString() ? `?${searchParams.toString()}` : ''
                            }}
                            state={{
                              car: {
                                ...car,
                                rezId: car.rezId || car.Rez_ID || car.rez_ID || car.RezID,
                                carsParkId: car.carsParkId || car.Cars_Park_ID || car.cars_Park_ID || car.CarsParkID,
                                groupId: car.groupId || car.Group_ID || car.group_ID || car.GroupID,
                                location: car.location || {
                                  pickupId: searchParams.get('pickupId'),
                                  dropoffId: searchParams.get('dropoffId')
                                },
                                extras: car.extras || car.Extras || null
                              },
                              searchParams: {
                                ...Object.fromEntries(searchParams),
                                pickupLocationName: searchParams.get('pickupLocationName'),
                                dropoffLocationName: searchParams.get('dropoffLocationName')
                              }
                            }}
                            aria-label={t('booking.results.selectCar', { name: carName })}
                            className={primaryLinkClass}
                          >
                            {t('booking.results.select')}
                            <Icon name="arrowR" className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={2.2} />
                          </Link>
                          <button
                            type="button"
                            className="inline-flex h-9 items-center justify-center rounded-md px-2 text-[13px] font-medium text-slate-500 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-ink hover:decoration-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:text-slate-400 dark:decoration-white/20 dark:hover:text-white"
                            onClick={(e) => {
                              e.preventDefault()
                              const url = getRentalConditionsUrl()
                              if (url) {
                                window.open(url, '_blank', 'noopener,noreferrer')
                              } else {
                                alert(t('carList.rentalConditionsAlert', 'Bu lokasyon için henüz kiralama koşulları bulunmuyor.'))
                              }
                            }}
                          >
                            {t('booking.results.rentalTerms')}
                          </button>
                        </div>
                      </div>
                    </article>
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </ul>
        )}
      </main>

      {/* Mobile filter sheet */}
      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={t('booking.results.filters')}
        labelledBy="results-sheet-title"
        footer={(
          <div className="flex gap-3">
            <Button
              variant="secondary"
              size="lg"
              onClick={handleResetFilters}
              disabled={activeFilterCount === 0}
              className={`rounded-2xl ${pressable}`}
            >
              {t('booking.results.clearAll')}
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={() => setSheetOpen(false)}
              className={`flex-1 rounded-2xl ${pressable}`}
            >
              {t('carlist.showResults', { count: cars.length })}
            </Button>
          </div>
        )}
      >
        {renderFilterPanel('sheet', false)}
      </Sheet>
    </>
  )
}

/* ====================================================================
 * Presentational sub-components
 * ==================================================================== */
const surfaceClass = 'rounded-3xl bg-white shadow-[0_24px_60px_-30px_rgba(7,11,23,0.35)] ring-1 ring-slate-900/[0.06] dark:bg-ink-900 dark:ring-white/10'

// Desktop: the results header sits in an overlapping card; on mobile it is bare on the page.
const headerCardClass = 'lg:rounded-3xl lg:bg-white lg:p-6 lg:shadow-[0_24px_60px_-30px_rgba(7,11,23,0.35)] lg:ring-1 lg:ring-slate-900/[0.06] lg:dark:bg-ink-900 lg:dark:ring-white/10'

// Mirrors kit <Button variant="primary"> for a router <Link>, app-sized.
const primaryLinkClass = `inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-2xl bg-brand px-4 text-[15px] font-semibold text-white shadow-[0_1px_0_rgba(255,255,255,0.15)_inset,0_8px_20px_-10px_rgba(47,91,255,0.55)] hover:bg-brand-600 active:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 dark:focus-visible:ring-offset-ink-900 ${pressable}`

const formatMoney = (n) => {
  const v = Number.isFinite(Number(n)) ? Number(n) : 0
  return v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/** "FIAT EGEA" -> "Fiat Egea"; keeps short codes (BMW, X5, GLC) and mixed-case names as they are. */
const tidyName = (raw) => raw
  .trim()
  .replace(/\s+/g, ' ')
  .split(' ')
  .map(w => (w.length > 3 && w === w.toUpperCase() && /[A-ZÇĞİÖŞÜ]/.test(w)
    ? w.charAt(0) + w.slice(1).toLocaleLowerCase('en-US')
    : w))
  .join(' ')

function TripDate({ label, date, time }) {
  return (
    <div className="min-w-0">
      <p className="text-[12px] font-medium text-white/50">{label}</p>
      <p className="mt-0.5 whitespace-nowrap text-xl font-semibold tabular-nums tracking-tight text-white xl:text-[22px]">
        {date}
        <span className="ml-2 font-medium text-white/55">{time}</span>
      </p>
    </div>
  )
}

function Chip({ selected, onClick, children, className = '', ...rest }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`inline-flex h-11 shrink-0 snap-start items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 dark:focus-visible:ring-offset-ink ${pressable} ${
        selected
          ? 'bg-ink text-white shadow-[0_6px_16px_-8px_rgba(7,11,23,0.6)] dark:bg-white dark:text-ink'
          : 'bg-white text-slate-700 ring-1 ring-inset ring-slate-200 dark:bg-white/5 dark:text-slate-200 dark:ring-white/10'
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

function ChipDivider() {
  return <span className="my-auto h-6 w-px shrink-0 bg-slate-200 dark:bg-white/10" aria-hidden />
}

function PickRibbon({ kind, label }) {
  const isPrice = kind === 'price'
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full py-1 pl-2 pr-2.5 text-xs font-bold shadow-[0_6px_16px_-8px_rgba(7,11,23,0.5)] ${
        isPrice
          ? 'bg-ink text-white dark:bg-white dark:text-ink'
          : 'bg-white text-ink ring-1 ring-inset ring-slate-900/10 dark:bg-ink-800 dark:text-white dark:ring-white/15'
      }`}
    >
      <Icon name={isPrice ? 'tag' : 'bag'} className="h-3.5 w-3.5" strokeWidth={2.2} />
      {label}
    </span>
  )
}

function FilterGroup({ title, open, onToggle, id, reduceMotion, children }) {
  return (
    <section className="border-t border-slate-100 py-3.5 first:border-t-0 dark:border-white/10">
      <h3>
        <button
          type="button"
          className="flex h-10 w-full items-center justify-between rounded-md text-left text-[15px] font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:text-white"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
        >
          {title}
          <span className="grid h-7 w-7 place-items-center rounded-full bg-slate-100 dark:bg-white/10">
            <Icon name="chevD" className={`h-4 w-4 text-slate-500 transition-transform duration-200 dark:text-slate-300 ${open ? 'rotate-180' : ''}`} strokeWidth={2} />
          </span>
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={`${id}-panel`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2, ease: [0.2, 0, 0, 1] }}
            className="overflow-hidden"
          >
            <div className="flex flex-col pt-1">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

function FilterOption({ name, value, label, count, checked, onChange, dot }) {
  return (
    <label className="-mx-2 flex min-h-11 cursor-pointer select-none items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-slate-100/80 active:bg-slate-100 dark:hover:bg-white/[0.04]">
      <input
        type="checkbox"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="peer sr-only"
      />
      <span className="rounded-md peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2 dark:peer-focus-visible:ring-offset-ink">
        <CheckDot checked={checked} />
      </span>
      {dot && <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} aria-hidden />}
      <span className={`min-w-0 flex-1 truncate text-[15px] ${checked ? 'font-semibold text-ink dark:text-white' : 'text-slate-700 dark:text-slate-200'}`}>{label}</span>
      {count != null && <span className="text-[13px] tabular-nums text-slate-400">{count}</span>}
    </label>
  )
}

function QuickPick({ label, icon, name, price, symbol, onClick, ariaLabel, strong = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`flex min-w-0 flex-col items-start gap-2 rounded-2xl bg-white p-3.5 text-left ring-1 ring-inset ring-slate-200 hover:ring-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:bg-white/[0.04] dark:ring-white/10 lg:bg-slate-50 lg:dark:bg-white/[0.04] sm:flex-row sm:items-center sm:gap-3 ${pressable}`}
    >
      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${strong ? 'bg-ink text-white dark:bg-white dark:text-ink' : 'bg-white text-ink ring-1 ring-inset ring-slate-200 dark:bg-white/10 dark:text-white dark:ring-white/10'}`}>
        <Icon name={icon} className="h-4 w-4" strokeWidth={2} />
      </span>
      <span className="min-w-0 max-w-full flex-1">
        <span className="block text-[13px] font-medium text-slate-500 dark:text-slate-400">{label}</span>
        <span className="mt-0.5 block truncate text-[15px] font-semibold text-ink dark:text-white">{name}</span>
      </span>
      <Price value={price} symbol={symbol} size="lg" className="shrink-0 whitespace-nowrap !text-xl" />
    </button>
  )
}

function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-slate-900/[0.06] dark:bg-ink-900 dark:ring-white/10 lg:grid lg:grid-cols-[248px_minmax(0,1fr)] xl:grid-cols-[288px_minmax(0,1fr)_236px]" aria-hidden>
      <div className="p-2 lg:row-span-2 lg:p-3 lg:pr-0 xl:row-span-1">
        <Skeleton className="aspect-[16/9] w-full rounded-[20px] lg:aspect-auto lg:h-full lg:min-h-[208px]" />
      </div>
      <div className="px-4 pb-4 pt-2 lg:px-6 lg:pt-5">
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="mt-2 h-3.5 w-20" />
        <div className="mt-4 flex flex-wrap gap-3">
          {[0, 1, 2, 3, 4].map(i => <Skeleton key={i} className="h-4 w-16" />)}
        </div>
        <div className="mt-5 grid gap-2 lg:grid-cols-2">
          {[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-4 w-4/5" />)}
        </div>
        <div className="mt-5 flex gap-2">
          {[0, 1, 2].map(i => <Skeleton key={i} className="h-6 w-24 rounded-full" />)}
        </div>
      </div>
      <div className="mx-4 flex items-end justify-between gap-4 border-t border-slate-100 py-4 dark:border-white/10 lg:col-start-2 lg:mx-6 xl:col-start-auto xl:mx-0 xl:my-5 xl:flex-col xl:items-stretch xl:border-l xl:border-t-0 xl:px-6">
        <div className="flex flex-col gap-2 xl:items-end">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-3.5 w-24" />
        </div>
        <Skeleton className="h-12 w-[124px] rounded-2xl min-[400px]:w-[136px] sm:w-40 xl:w-full" />
      </div>
    </div>
  )
}

export default CarList

import { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { getCars, getLocations } from '../services/api'
import { Icon, Price, Card, Badge, Button, Segmented, CheckDot, CarStage, Skeleton } from '../components/booking/kit'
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
    const fetchCars = async () => {
      try {
        setLoading(true)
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
        setAllCars(carsData || [])
      } catch (error) {
        console.error('Error loading cars:', error)
        setAllCars([])
        setCars([])
      } finally {
        setLoading(false)
      }
    }

    fetchCars()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, currency])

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

  const SEOBlock = (
    <SEO
      title={t('seo.cars.title')}
      description={t('seo.cars.description')}
      keywords={t('seo.cars.keywords')}
    />
  )

  /* Search summary: one quiet sticky bar (desktop only) */
  const summaryBar = (
    <div className="border-b border-slate-200/80 bg-white dark:border-white/10 dark:bg-ink-900 lg:sticky lg:top-[73px] lg:z-30">
      <div className="mx-auto flex max-w-[1200px] items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 flex-1 flex-col gap-1 md:flex-row md:items-center md:gap-6">
          <p className="flex min-w-0 items-center gap-2 text-[15px] font-semibold text-ink dark:text-white">
            <Icon name="pin" className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="sr-only">{t('booking.results.pickup')}: </span>
            <span className="truncate" title={pickupLocationName || undefined}>{pickupLocationName || '—'}</span>
            {dropoffDiffers && (
              <>
                <Icon name="arrowR" className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="sr-only">{t('booking.results.return')}: </span>
                <span className="truncate" title={dropoffLocationName}>{dropoffLocationName}</span>
              </>
            )}
          </p>
          <p className="flex min-w-0 items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <Icon name="calendar" className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="truncate tabular-nums">
              {formatTripDate(pickupDate)}, {formatTime(pickupTime)}
              <span className="px-1.5 text-slate-400" aria-hidden>–</span>
              <span className="sr-only">{t('booking.results.return')}: </span>
              {formatTripDate(dropoffDate)}, {formatTime(dropoffTime)}
            </span>
            <span className="shrink-0 text-slate-400" aria-hidden>·</span>
            <span className="shrink-0 whitespace-nowrap tabular-nums">{t('booking.results.days', { count: days })}</span>
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => navigate('/')}
          className="shrink-0"
          aria-label={t('booking.results.editSearch')}
        >
          <Icon name="edit" className="h-4 w-4" />
          <span className="hidden sm:inline">{t('booking.results.editSearch')}</span>
        </Button>
      </div>
    </div>
  )

  const pageShell = (children) => (
    <>
      {SEOBlock}
      <div className="min-h-screen w-full overflow-x-clip bg-slate-50 text-slate-700 dark:bg-ink dark:text-slate-200">
        {summaryBar}
        <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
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
          <Skeleton className="h-5 w-20" />
          <div className="mt-6 space-y-3">
            {[0, 1].map(i => <Skeleton key={i} className="h-5 w-full" />)}
          </div>
          <div className="mt-8 space-y-3">
            {[0, 1, 2, 3, 4].map(i => <Skeleton key={i} className="h-5 w-full" />)}
          </div>
        </aside>
        <main className="flex min-w-0 flex-col gap-4" aria-busy="true">
          <p className="sr-only" role="status">{t('booking.results.loading')}</p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between" aria-hidden>
            <div>
              <Skeleton className="h-8 w-56" />
              <Skeleton className="mt-2 h-4 w-44" />
            </div>
            <Skeleton className="h-10 w-full rounded-xl sm:w-80" />
          </div>
          <div className="mt-2 flex flex-col gap-4">
            {[0, 1, 2, 3].map(i => <RowSkeleton key={i} />)}
          </div>
        </main>
      </>
    )
  }

  /* Filter controls, shared by desktop sidebar and mobile sheet */
  const renderFilterPanel = (idPrefix, withHeading = true) => (
    <div>
      {withHeading && (
        <div className="mb-2 flex h-8 items-center justify-between">
          <h2 className="text-[17px] font-semibold tracking-tight text-ink dark:text-white">{t('booking.results.filters')}</h2>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="rounded-md text-[13px] font-medium text-slate-600 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-ink hover:decoration-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:text-slate-300 dark:hover:text-white"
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
        <div className="lg:sticky lg:top-[150px]">
          {renderFilterPanel('desk')}
        </div>
      </aside>

      <main className="flex min-w-0 flex-col gap-4">
        {/* Toolbar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-ink dark:text-white" aria-live="polite">
              <span className="tabular-nums">{t('booking.results.title', { count: cars.length })}</span>
              <span className="sr-only"> · {t('seo.cars.h1', { location: pickupLocationName || t('common.global') })}</span>
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t('booking.results.note')}</p>
          </div>
          <div
            role="group"
            aria-label={t('booking.results.sortLabel')}
            className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
          >
            <Segmented
              value={currentSort}
              onChange={handleSortChange}
              options={sortOptions}
              layoutId="results-sort"
            />
          </div>
        </div>

        {/* Mobile: filters button + category quick filter */}
        <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSheetOpen(true)}
            className="shrink-0"
            aria-haspopup="dialog"
          >
            <Icon name="filter" className="h-4 w-4" />
            {t('booking.results.filters')}
            {activeFilterCount > 0 && (
              <span className="grid h-5 min-w-[20px] place-items-center rounded-full bg-ink px-1.5 text-[11px] font-semibold tabular-nums text-white dark:bg-white dark:text-ink">
                {activeFilterCount}
              </span>
            )}
          </Button>
          <span className="h-6 w-px shrink-0 bg-slate-200 dark:bg-white/10" aria-hidden />
          {['ALL', ...availableCategories].map(cat => {
            const isSelected = cat === 'ALL'
              ? (!filters.category || filters.category.length === 0)
              : (filters.category && filters.category.includes(cat))
            const count = categoryCounts[cat] || 0
            if (count === 0 && cat !== 'ALL') return null
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelectCategoryPill(cat)}
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 dark:focus-visible:ring-offset-ink ${
                  isSelected
                    ? 'bg-ink text-white dark:bg-white dark:text-ink'
                    : 'bg-white text-slate-700 ring-1 ring-inset ring-slate-200 hover:ring-slate-300 dark:bg-white/5 dark:text-slate-200 dark:ring-white/10'
                }`}
              >
                {getCategoryLabel(cat)}
                <span className={`tabular-nums ${isSelected ? 'text-white/60 dark:text-ink/50' : 'text-slate-400'}`}>{count}</span>
              </button>
            )
          })}
        </div>

        {/* Quick picks (client-side, from the visible list) */}
        {quickPicks && (
          <div className={`grid gap-3 ${quickPicks.roomiest ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
            <QuickPick
              label={t('booking.results.pick.cheapest')}
              icon="tag"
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

        {/* Car listings */}
        {cars.length === 0 ? (
          <Card className="px-6 py-12 text-center sm:py-16">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300">
              <Icon name={filteredOut ? 'filter' : 'calendar'} className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-[17px] font-semibold tracking-tight text-ink dark:text-white">
              {filteredOut ? t('booking.results.filtered.title') : t('booking.results.empty.title')}
            </h2>
            <p className="mx-auto mt-1.5 max-w-sm text-[15px] text-slate-500 dark:text-slate-400">
              {filteredOut ? t('booking.results.filtered.body') : t('booking.results.empty.body')}
            </p>
            <div className="mt-6">
              {filteredOut ? (
                <Button variant="secondary" onClick={handleResetFilters}>{t('booking.results.filtered.action')}</Button>
              ) : (
                <Button variant="primary" onClick={() => navigate('/')}>{t('booking.results.editSearch')}</Button>
              )}
            </div>
          </Card>
        ) : (
          <ul className="flex flex-col gap-4" aria-label={t('booking.results.title', { count: cars.length })}>
            <AnimatePresence initial={false} mode="popLayout">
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

                return (
                  <motion.li
                    layout={reduceMotion ? false : 'position'}
                    key={cardKey}
                    id={`car-${cardKey}`}
                    tabIndex={-1}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.15 } }}
                    transition={{ duration: 0.2, ease: 'easeOut', layout: { duration: 0.25, ease: [0.2, 0, 0, 1] } }}
                    className={`${cardClass} scroll-mt-40 overflow-hidden transition-colors hover:border-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 dark:hover:border-white/20 dark:focus-visible:ring-offset-ink md:grid md:grid-cols-[200px_minmax(0,1fr)_188px] xl:grid-cols-[256px_minmax(0,1fr)_212px]`}
                  >
                    <article className="contents" aria-label={carName || undefined}>
                      {/* Image */}
                      <div className="p-3 md:py-4 md:pl-4 md:pr-0">
                        <CarStage className="aspect-[16/10] rounded-xl md:aspect-[4/3]">
                          <img
                            src={car.image || imageFallback}
                            alt={`${car.brand || car.Brand} ${car.model || car.Car_Name} - ${t('carList.bookNow')} - HW Rental`}
                            className="absolute inset-0 h-full w-full object-contain p-3 mix-blend-multiply dark:mix-blend-normal"
                            loading={index < 2 ? "eager" : "lazy"}
                            fetchPriority={index < 2 ? "high" : "auto"}
                            decoding="async"
                            width="400"
                            height="300"
                            onError={(e) => {
                              if (!e.target.src.includes('data:image/svg+xml')) {
                                e.target.src = imageFallback
                              }
                            }}
                          />
                          <Badge className="absolute left-2.5 top-2.5 !bg-white/95 ring-1 ring-inset ring-slate-900/5 dark:!bg-ink-800 dark:ring-white/10">
                            {categoryTag}
                          </Badge>
                        </CarStage>
                      </div>

                      {/* Details */}
                      <div className="min-w-0 px-4 pb-4 md:px-5 md:py-5">
                        <h3 className="flex min-w-0 items-baseline gap-2">
                          <span className="truncate text-[17px] font-semibold tracking-tight text-ink dark:text-white" title={carName}>
                            {carName}
                          </span>
                          <span className="shrink-0 text-[13px] text-slate-500 dark:text-slate-400">
                            {t('carList.orSimilar', 'veya benzeri')}
                          </span>
                        </h3>

                        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] leading-5 text-slate-600 dark:text-slate-300">
                          {specs.map((s) => (
                            <li key={s.icon} className="flex items-center gap-1.5 whitespace-nowrap">
                              <Icon name={s.icon} className="h-4 w-4 shrink-0 text-slate-400" />
                              {s.text}
                            </li>
                          ))}
                        </ul>

                        <ul className="mt-4 grid grid-cols-1 gap-x-4 gap-y-1 text-[13px] leading-5 text-slate-700 dark:text-slate-200 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2">
                          {included.map((item) => (
                            <li key={item} className="flex min-w-0 items-start gap-2">
                              <Icon name="check" strokeWidth={2.2} className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                              <span className="min-w-0">{item}</span>
                            </li>
                          ))}
                        </ul>

                        <p className="mt-4 flex min-w-0 items-center gap-1.5 text-[13px] leading-5 text-slate-500 dark:text-slate-400">
                          <Icon name="pin" className="h-4 w-4 shrink-0 text-slate-400" />
                          <span className="truncate">
                            <span className="font-medium text-slate-700 dark:text-slate-200">{pickupLocationName || '—'}</span>
                            <span aria-hidden> · </span>
                            {t('carList.freeShuttle')}
                          </span>
                        </p>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          <Badge tone="positive" icon="check">{t('booking.results.freeCancellation')}</Badge>
                          {isZeroDeposit ? (
                            <Badge tone="positive">{t('booking.results.noDeposit')}</Badge>
                          ) : (
                            <Badge tone="neutral" icon="shield">
                              {t('booking.results.deposit')}
                              <span className="tabular-nums">{moneyText(depositValue)}</span>
                            </Badge>
                          )}
                          <Badge tone="neutral" icon="fuel">{t('booking.results.fuelPolicy')}</Badge>
                        </div>
                      </div>

                      {/* Price + action */}
                      <div className="flex items-end justify-between gap-4 border-t border-slate-100 p-4 dark:border-white/10 md:flex-col md:items-stretch md:border-l md:border-t-0 md:p-5">
                        <div className="min-w-0 md:text-right">
                          <Price value={finalPrice} symbol={currencySymbol} size="xl" className="whitespace-nowrap md:text-[1.75rem] xl:text-[2rem]" />
                          <p className="mt-1.5 text-[13px] text-slate-500 dark:text-slate-400">
                            {t('booking.results.totalFor', { count: days })}
                          </p>
                          <p className="text-[13px] tabular-nums text-slate-500 dark:text-slate-400">
                            {t('booking.results.perDay', { price: moneyText(finalPrice / days) })}
                          </p>
                        </div>

                        <div className="flex w-36 shrink-0 flex-col items-stretch gap-1 md:w-full">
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
                          </Link>
                          <button
                            type="button"
                            className="inline-flex h-8 items-center justify-center rounded-md px-2 text-[13px] font-medium text-slate-600 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-ink hover:decoration-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:text-slate-300 dark:decoration-white/20 dark:hover:text-white"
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

      {/* Mobile filter bottom-sheet */}
      <AnimatePresence>
        {sheetOpen && (
          <div className="fixed inset-0 z-[10020] lg:hidden" role="dialog" aria-modal="true" aria-labelledby="results-sheet-title">
            <motion.div
              className="absolute inset-0 bg-ink/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setSheetOpen(false)}
            />
            <motion.div
              className="absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-2xl bg-white text-slate-700 shadow-[0_-8px_24px_rgba(16,24,40,0.08)] dark:bg-ink-900 dark:text-slate-200"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: reduceMotion ? 0 : 0.28, ease: [0.2, 0, 0, 1] }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, info) => { if (info.offset.y > 120) setSheetOpen(false) }}
            >
              <div className="flex justify-center pt-2">
                <span className="h-1 w-10 rounded-full bg-slate-300 dark:bg-white/20" aria-hidden />
              </div>
              <div className="flex items-center justify-between px-4 pb-1 pt-2">
                <h2 id="results-sheet-title" className="text-[17px] font-semibold tracking-tight text-ink dark:text-white">
                  {t('booking.results.filters')}
                </h2>
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  aria-label={t('carlist.close')}
                  className="grid h-10 w-10 place-items-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <Icon name="x" className="h-5 w-5" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
                {renderFilterPanel('sheet', false)}
              </div>
              <div className="flex gap-3 border-t border-slate-200 p-4 dark:border-white/10">
                <Button variant="secondary" onClick={handleResetFilters} disabled={activeFilterCount === 0}>
                  {t('booking.results.clearAll')}
                </Button>
                <Button variant="primary" onClick={() => setSheetOpen(false)} className="flex-1">
                  {t('carlist.showResults', { count: cars.length })}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}

/* ====================================================================
 * Presentational sub-components
 * ==================================================================== */
const cardClass = 'rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:border-white/10 dark:bg-ink-900'

// Mirrors kit <Button variant="primary"> for a router <Link>.
const primaryLinkClass = 'inline-flex h-11 w-full items-center justify-center rounded-xl bg-brand px-5 text-[15px] font-semibold text-white shadow-[0_1px_0_rgba(255,255,255,0.15)_inset,0_1px_2px_rgba(16,24,40,0.15)] transition-colors hover:bg-brand-600 active:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 dark:focus-visible:ring-offset-ink-900'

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

function FilterGroup({ title, open, onToggle, id, reduceMotion, children }) {
  return (
    <section className="border-t border-slate-200/80 py-4 first:border-t-0 dark:border-white/10">
      <h3>
        <button
          type="button"
          className="flex h-8 w-full items-center justify-between rounded-md text-left text-[15px] font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:text-white"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
        >
          {title}
          <Icon name="chevD" className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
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

function FilterOption({ name, value, label, count, checked, onChange }) {
  return (
    <label className="-mx-2 flex min-h-10 cursor-pointer select-none items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-slate-100/80 dark:hover:bg-white/[0.04]">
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
      <span className="min-w-0 flex-1 truncate text-[15px] text-slate-700 dark:text-slate-200">{label}</span>
      {count != null && <span className="text-[13px] tabular-nums text-slate-400">{count}</span>}
    </label>
  )
}

function QuickPick({ label, icon, name, price, symbol, onClick, ariaLabel }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`${cardClass} flex min-w-0 flex-col items-start gap-1 px-4 py-3 text-left transition-colors hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 dark:hover:border-white/20 dark:focus-visible:ring-offset-ink sm:flex-row sm:items-center sm:justify-between sm:gap-4`}
    >
      <span className="min-w-0 max-w-full">
        <span className="flex items-center gap-1.5 text-[13px] font-medium text-slate-500 dark:text-slate-400">
          <Icon name={icon} className="h-4 w-4 text-slate-400" />
          {label}
        </span>
        <span className="mt-0.5 block truncate text-[15px] font-semibold text-ink dark:text-white">{name}</span>
      </span>
      <Price value={price} symbol={symbol} size="md" className="shrink-0 whitespace-nowrap" />
    </button>
  )
}

function RowSkeleton() {
  return (
    <div className={`${cardClass} overflow-hidden md:grid md:grid-cols-[200px_minmax(0,1fr)_188px] xl:grid-cols-[256px_minmax(0,1fr)_212px]`} aria-hidden>
      <div className="p-3 md:py-4 md:pl-4 md:pr-0">
        <Skeleton className="aspect-[16/10] w-full rounded-xl md:aspect-[4/3]" />
      </div>
      <div className="px-4 pb-4 md:px-5 md:py-5">
        <Skeleton className="h-5 w-1/2" />
        <div className="mt-3 flex flex-wrap gap-3">
          {[0, 1, 2, 3, 4].map(i => <Skeleton key={i} className="h-4 w-14" />)}
        </div>
        <div className="mt-5 grid gap-2 xl:grid-cols-2">
          {[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-4 w-4/5" />)}
        </div>
        <Skeleton className="mt-5 h-4 w-2/3" />
      </div>
      <div className="flex items-end justify-between gap-4 border-t border-slate-100 p-4 dark:border-white/10 md:flex-col md:items-stretch md:border-l md:border-t-0 md:p-5">
        <div className="flex flex-col gap-2 md:items-end">
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-3.5 w-24" />
        </div>
        <Skeleton className="h-11 w-36 rounded-xl md:w-full" />
      </div>
    </div>
  )
}

export default CarList

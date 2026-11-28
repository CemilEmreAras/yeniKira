import { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion'
import { getCars, getLocations } from '../services/api'
import { MonoTag, MagneticButton, EASE } from '../components/ui/hw'
import { useCurrency } from '../context/CurrencyContext'
import SEO from '../components/SEO'

function CarList() {
  const { t } = useTranslation()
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
  const formatDateShort = (dateString) => {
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

  /* ------------------------------------------------------------------
   * Presentation helpers (no business logic below this line)
   * ------------------------------------------------------------------ */
  const sortOptions = [
    { value: 'price-asc', label: t('carList.priceLowToHigh') },
    { value: 'price-desc', label: t('carList.priceHighToLow') },
    { value: 'popular-asc', label: t('carList.mostPopular', 'Most popular') }
  ]
  const currentSort = `${filters.sortBy}-${filters.order}`
  const handleSortChange = (val) => {
    const [sortBy, order] = val.split('-')
    handleFilterChange('sortBy', sortBy)
    handleFilterChange('order', order)
  }
  const activeFilterCount = filters.category.length + filters.transmission.length

  const SEOBlock = (
    <SEO
      title={t('seo.cars.title')}
      description={t('seo.cars.description')}
      keywords={t('seo.cars.keywords')}
    />
  )

  /* Dark itinerary bar: pickup -> dropoff route + ticket chips */
  const itinerary = (
    <section className="relative overflow-hidden bg-ink text-white">
      <div className="hw-grid-dots pointer-events-none absolute inset-0 opacity-30" />
      <div className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full bg-brand/25 blur-[120px]" />
      <div className="pointer-events-none absolute -left-24 bottom-0 h-56 w-56 rounded-full bg-brand-2/10 blur-[100px]" />
      <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-7 sm:px-8 sm:pb-10 sm:pt-9">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <MonoTag index="01">{t('carlist.trip')}</MonoTag>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
            {t('carlist.daysCount', { days })}
          </span>
        </motion.div>

        {/* Route */}
        <div className="mt-6 flex items-center gap-3 sm:gap-6">
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.05 }}
            className="min-w-0 flex-1"
          >
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-brand-2 sm:text-[11px]">
              <span className="h-2 w-2 rounded-full bg-brand-2 shadow-[0_0_12px_rgb(var(--brand-2))]" />
              {t('carlist.pickup')}
            </div>
            <div className="mt-2 line-clamp-2 break-words text-base font-extrabold leading-tight tracking-[-0.02em] sm:text-2xl lg:text-3xl">
              {pickupLocationName || '—'}
            </div>
          </motion.div>

          <div className="relative h-6 w-12 flex-shrink-0 sm:w-auto sm:max-w-[280px] sm:flex-1" aria-hidden>
            <svg className="absolute left-0 top-1/2 h-2 w-full -translate-y-1/2 overflow-visible">
              <motion.line
                x1="0" y1="4" x2="100%" y2="4"
                stroke="rgb(var(--brand-2))"
                strokeOpacity="0.7"
                strokeWidth="2"
                strokeDasharray="6 8"
                strokeLinecap="round"
                initial={{ strokeDashoffset: 0 }}
                animate={{ strokeDashoffset: -28 }}
                transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
              />
            </svg>
            <motion.span
              className="absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-white shadow-[0_0_16px_4px_rgb(var(--brand)/0.8)]"
              initial={{ left: '0%' }}
              animate={{ left: ['0%', '92%'] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: EASE, repeatDelay: 0.4 }}
            />
          </div>

          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.12 }}
            className="min-w-0 flex-1 text-right"
          >
            <div className="flex items-center justify-end gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400 sm:text-[11px]">
              {t('carlist.dropoff')}
              <span className="h-2 w-2 rotate-45 border border-slate-300" />
            </div>
            <div className="mt-2 line-clamp-2 break-words text-base font-extrabold leading-tight tracking-[-0.02em] sm:text-2xl lg:text-3xl">
              {dropoffLocationName || pickupLocationName || '—'}
            </div>
          </motion.div>
        </div>

        {/* Ticket chips + change search */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE, delay: 0.2 }}
          className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3">
            <TicketChip
              label={t('carlist.out')}
              date={pickupDate ? formatDateShort(pickupDate) : '—'}
              time={formatTime(pickupTime)}
            />
            <TicketChip
              label={t('carlist.back')}
              date={dropoffDate ? formatDateShort(dropoffDate) : '—'}
              time={formatTime(dropoffTime)}
            />
          </div>
          <MagneticButton
            onClick={() => navigate('/')}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-5 py-3 text-sm font-bold text-white backdrop-blur transition-colors hover:border-brand-2/60 hover:bg-white/10 sm:w-auto"
          >
            <IconEdit className="h-4 w-4 text-brand-2" />
            {t('carlist.changeSearch')}
          </MagneticButton>
        </motion.div>
      </div>
    </section>
  )

  if (loading) {
    return (
      <>
        {SEOBlock}
        <div className="hw-paper min-h-screen w-full overflow-x-hidden text-slate-900 dark:text-slate-100">
          {itinerary}
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
            <div className="mb-6 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-brand">
              <motion.span
                className="h-2 w-2 rounded-full bg-brand"
                animate={{ opacity: [1, 0.2, 1] }}
                transition={{ duration: 1.2, repeat: Infinity }}
              />
              {t('carlist.searching')}
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map(i => <SkeletonCard key={i} index={i} />)}
            </div>
          </div>
        </div>
      </>
    )
  }

  /* Filter controls, shared by desktop sidebar and mobile sheet */
  const renderFilterPanel = (idPrefix) => (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
          {t('carList.filter')}
        </span>
        <button
          type="button"
          className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand transition-colors hover:text-brand-600 dark:text-brand-2"
          onClick={handleResetFilters}
        >
          {t('carList.reset')}
        </button>
      </div>

      {/* Transmission */}
      <div>
        <button
          type="button"
          className="flex w-full items-center justify-between text-left"
          onClick={() => toggleSection('transmission')}
          aria-expanded={expandedSections.transmission}
        >
          <span className="text-sm font-bold text-slate-900 dark:text-white">{t('carList.transmission')}</span>
          <IconChevron className={`h-4 w-4 text-slate-400 transition-transform duration-300 ${expandedSections.transmission ? 'rotate-180' : ''}`} />
        </button>
        <AnimatePresence initial={false}>
          {expandedSections.transmission && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="overflow-hidden"
            >
              <div className="mt-3 grid grid-cols-2 gap-2">
                {[
                  { value: 'Manual', label: t('common.manual') },
                  { value: 'Automatic', label: t('common.automatic') }
                ].map(opt => {
                  const checked = filters.transmission.includes(opt.value)
                  return (
                    <label
                      key={opt.value}
                      className={`relative flex cursor-pointer select-none items-center justify-center rounded-2xl border px-3 py-2.5 text-xs font-bold transition-colors ${
                        checked
                          ? 'border-brand bg-brand text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-brand/50 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300'
                      }`}
                    >
                      <input
                        type="checkbox"
                        name={`${idPrefix}-transmission`}
                        value={opt.value}
                        checked={checked}
                        onChange={() => handleFilterChange('transmission', opt.value)}
                        className="sr-only"
                      />
                      {opt.label}
                    </label>
                  )
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="h-px bg-slate-200 dark:bg-white/10" />

      {/* Car type */}
      <div>
        <button
          type="button"
          className="flex w-full items-center justify-between text-left"
          onClick={() => toggleSection('carType')}
          aria-expanded={expandedSections.carType}
        >
          <span className="text-sm font-bold text-slate-900 dark:text-white">{t('carList.carType')}</span>
          <IconChevron className={`h-4 w-4 text-slate-400 transition-transform duration-300 ${expandedSections.carType ? 'rotate-180' : ''}`} />
        </button>
        <AnimatePresence initial={false}>
          {expandedSections.carType && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="overflow-hidden"
            >
              <div className="mt-3 flex flex-col gap-1">
                {(availableCategories.length > 0
                  ? availableCategories
                  : ['MINI', 'ECONOMY', 'COMPACT', 'INTERMEDIATE', 'STANDARD']
                ).map(category => {
                  const checked = filters.category.includes(category)
                  return (
                    <label
                      key={category}
                      className="group flex cursor-pointer select-none items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-slate-100 dark:hover:bg-white/[0.04]"
                    >
                      <input
                        type="checkbox"
                        name={`${idPrefix}-carType`}
                        value={category}
                        checked={checked}
                        onChange={() => handleFilterChange('category', category)}
                        className="sr-only"
                      />
                      <span className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md border transition-colors ${
                        checked ? 'border-brand bg-brand text-white' : 'border-slate-300 bg-white dark:border-white/20 dark:bg-transparent'
                      }`}>
                        {checked && <IconCheck className="h-3 w-3" />}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700 group-hover:text-slate-900 dark:text-slate-300 dark:group-hover:text-white">
                        {getCategoryLabel(category)}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {String(categoryCounts[category] || 0).padStart(2, '0')}
                      </span>
                    </label>
                  )
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )

  return (
    <>
      {SEOBlock}
      <div className="hw-paper min-h-screen w-full overflow-x-hidden text-slate-900 transition-colors duration-300 dark:text-slate-100">
        {/* SEO: Hidden H1 for semantic structure */}
        <h1 className="sr-only">
          {t('seo.cars.h1', { location: pickupLocationName || t('common.global') })}
        </h1>

        {itinerary}

        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-10">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
            {/* Desktop sidebar */}
            <aside className="hidden lg:block">
              <motion.div
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7, ease: EASE, delay: 0.1 }}
                className="sticky top-28 rounded-3xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-ink-800"
              >
                {renderFilterPanel('desk')}
              </motion.div>
            </aside>

            <main className="flex min-w-0 flex-col gap-5">
              {/* Results header */}
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <MonoTag index="02" tone="light">{t('carlist.results')}</MonoTag>
                  <h2 className="mt-3 text-[clamp(1.6rem,3.5vw,2.4rem)] font-extrabold leading-[1] tracking-[-0.035em] text-slate-900 dark:text-white">
                    <span className="hw-gradient-text">{cars.length}</span> {t('carList.offersFound')}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSheetOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 dark:border-white/10 dark:bg-ink-800 dark:text-white lg:hidden"
                >
                  <IconSliders className="h-4 w-4 text-brand dark:text-brand-2" />
                  {t('carlist.filters')}
                  {activeFilterCount > 0 && (
                    <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand px-1.5 text-[11px] text-white">
                      {activeFilterCount}
                    </span>
                  )}
                </button>
              </div>

              {/* Pill toolbar: categories + sort */}
              <LayoutGroup id="carlist-toolbar">
                <div className="flex min-w-0 flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-2 dark:border-white/10 dark:bg-ink-800 xl:flex-row xl:items-center xl:justify-between">
                  <div className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
                          onClick={() => handleSelectCategoryPill(cat)}
                          className={`relative flex flex-shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
                            isSelected ? 'text-white' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                          }`}
                        >
                          {isSelected && (
                            <motion.span
                              layoutId="carlist-cat-pill"
                              className="absolute inset-0 rounded-full bg-ink dark:bg-brand"
                              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                            />
                          )}
                          <span className="relative">{getCategoryLabel(cat)}</span>
                          <span className={`relative font-mono text-[10px] ${isSelected ? 'text-brand-2 dark:text-white/80' : 'text-slate-400'}`}>
                            {String(count).padStart(2, '0')}
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  <div className="flex min-w-0 items-center gap-1 overflow-x-auto rounded-full bg-slate-100 p-1 [scrollbar-width:none] dark:bg-white/[0.04] [&::-webkit-scrollbar]:hidden">
                    <span className="hidden flex-shrink-0 px-2 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400 sm:inline">
                      {t('carList.sortBy')}
                    </span>
                    {sortOptions.map(opt => {
                      const active = currentSort === opt.value
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleSortChange(opt.value)}
                          className={`relative flex-shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors sm:text-xs ${
                            active ? 'text-slate-900 dark:text-white' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="carlist-sort-pill"
                              className="absolute inset-0 rounded-full bg-white shadow-sm dark:bg-ink-700"
                              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                            />
                          )}
                          <span className="relative">{opt.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </LayoutGroup>

              {/* Car listings */}
              {cars.length === 0 ? (
                <motion.div
                  key="cars-empty"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, ease: EASE }}
                  className="relative overflow-hidden rounded-[28px] bg-ink px-6 py-14 text-center text-white"
                >
                  <div className="hw-grid-dots pointer-events-none absolute inset-0 opacity-30" />
                  <div className="relative">
                    <svg className="mx-auto h-12 w-40" viewBox="0 0 160 48" fill="none" aria-hidden>
                      <path d="M4 40 C 50 40, 60 8, 156 8" stroke="rgb(var(--brand-2))" strokeOpacity="0.6" strokeWidth="2" strokeDasharray="6 8" strokeLinecap="round" />
                      <circle cx="4" cy="40" r="4" fill="rgb(var(--brand))" />
                      <circle cx="156" cy="8" r="4" stroke="white" strokeOpacity="0.5" strokeWidth="2" />
                    </svg>
                    <h2 className="mt-6 text-2xl font-extrabold tracking-[-0.03em] sm:text-3xl">{t('carList.noCarsFound')}</h2>
                    <p className="mx-auto mt-3 max-w-md text-sm text-slate-400">{t('carList.noCarsMessage')}</p>
                    <button
                      type="button"
                      onClick={() => navigate('/')}
                      className="mt-7 inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-brand-600"
                    >
                      {t('carlist.changeSearch')}
                      <IconArrow className="h-4 w-4" />
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div key="cars-grid" layout className="grid grid-cols-1 gap-5 sm:grid-cols-2">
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
                        !isDominicanRepublic && t('carList.collisionDamageWaiver'),
                        !isDominicanRepublic && t('carList.theftWaiver'),
                        `${t('carList.tax')} & ${t('carList.airportFee')}`
                      ].filter(Boolean)

                      const specs = [
                        { icon: IconSeat, text: `${seats} ${t('carList.seats')}` },
                        { icon: IconBag, text: `${bags} ${t('carList.smallSuitcase')}` },
                        { icon: IconGear, text: transmissionText },
                        { icon: IconFuel, text: fuelText },
                        { icon: IconDoor, text: `${car.doors || car.Doors || 5} ${t('carList.doors')}` },
                        { icon: IconSnow, text: car.air_conditioning || car.AirCondition || 'A/C' }
                      ]

                      return (
                        <motion.article
                          layout
                          key={car._id || car.externalId || index}
                          initial={{ opacity: 0, y: 28, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.25 } }}
                          transition={{ duration: 0.6, ease: EASE, delay: Math.min(index, 8) * 0.06 }}
                          className="group flex min-w-0 flex-col overflow-hidden rounded-[28px] border border-slate-200 bg-white transition-shadow duration-300 hover:shadow-[0_24px_60px_-24px_rgba(15,23,42,0.35)] dark:border-white/10 dark:bg-ink-800 dark:hover:shadow-[0_24px_60px_-24px_rgb(var(--brand)/0.45)]"
                        >
                          {/* Dark stage */}
                          <div className="relative overflow-hidden bg-ink">
                            <div className="hw-grid-dots pointer-events-none absolute inset-0 opacity-25" />
                            <div className="pointer-events-none absolute left-1/2 top-1/2 h-40 w-3/4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand/25 blur-[60px] transition-opacity duration-500 group-hover:opacity-100 sm:opacity-60" />
                            {/* light trail on hover */}
                            <div className="pointer-events-none absolute bottom-7 left-0 h-px w-full origin-left scale-x-0 bg-gradient-to-r from-transparent via-brand-2 to-transparent transition-transform duration-700 ease-out group-hover:scale-x-100" />

                            <div className="relative flex items-start justify-between gap-2 p-4">
                              <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-brand-2">
                                {categoryTag}
                              </span>
                              <div className="flex flex-wrap justify-end gap-1.5">
                                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                                  isZeroDeposit ? 'bg-brand-2/15 text-brand-2' : 'bg-white/[0.08] text-slate-200'
                                }`}>
                                  <IconShield className="h-3 w-3" />
                                  {isZeroDeposit ? t('carlist.zeroDeposit') : t('carlist.secured')}
                                </span>
                                <span className="inline-flex items-center rounded-full bg-brand px-2.5 py-1 text-[10px] font-bold text-white">
                                  {t('carlist.vip')}
                                </span>
                              </div>
                            </div>

                            <div className="relative flex h-[170px] items-center justify-center px-6 pb-4 sm:h-[180px]">
                              <img
                                src={car.image || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2Y1ZjVmNSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMjAiIGZpbGw9IiM5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5BcmHDpyBSZXNtaTwvdGV4dD48L3N2Zz4='}
                                alt={`${car.brand || car.Brand} ${car.model || car.Car_Name} - ${t('carList.bookNow')} - HW Rental`}
                                className="max-h-full max-w-full object-contain transition-transform duration-700 ease-out group-hover:translate-x-2 group-hover:scale-[1.06]"
                                loading={index < 2 ? "eager" : "lazy"}
                                fetchPriority={index < 2 ? "high" : "auto"}
                                width="300"
                                height="200"
                                onError={(e) => {
                                  if (!e.target.src.includes('data:image/svg+xml')) {
                                    e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2Y1ZjVmNSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMjAiIGZpbGw9IiM5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5BcmHDpyBSZXNtaTwvdGV4dD48L3N2Zz4='
                                  }
                                }}
                              />
                            </div>
                          </div>

                          {/* Body */}
                          <div className="flex flex-1 flex-col gap-4 p-5">
                            <div>
                              <h3 className="break-words text-lg font-extrabold leading-tight tracking-[-0.02em] text-slate-900 dark:text-white sm:text-xl">
                                {(car.brand || car.Brand || '').toUpperCase()} {(car.model || car.Car_Name || '').toUpperCase()}
                              </h3>
                              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                {t('carList.orSimilar', 'veya benzeri')}
                              </p>
                            </div>

                            {/* Spec chips */}
                            <div className="flex flex-wrap gap-1.5">
                              {specs.map(({ icon: Icon, text }, i) => (
                                <span
                                  key={i}
                                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300"
                                >
                                  <Icon className="h-3.5 w-3.5 text-brand dark:text-brand-2" />
                                  {text}
                                </span>
                              ))}
                            </div>

                            {/* Included checklist */}
                            <div>
                              <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
                                {t('carList.included', 'Fiyata Dahil')}
                              </div>
                              <ul className="grid grid-cols-1 gap-x-3 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300 min-[420px]:grid-cols-2 sm:grid-cols-1 xl:grid-cols-2">
                                {included.map((item, i) => (
                                  <li key={i} className="flex min-w-0 items-start gap-2">
                                    <span className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand dark:bg-brand-2/15 dark:text-brand-2">
                                      <IconCheck className="h-2.5 w-2.5" />
                                    </span>
                                    <span className="min-w-0 break-words">{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {/* Meta row */}
                            <div className="flex flex-col gap-1.5 rounded-2xl bg-slate-50 p-3 text-[11px] text-slate-500 dark:bg-white/[0.03] dark:text-slate-400">
                              <div className="flex min-w-0 items-center gap-2">
                                <IconPin className="h-3.5 w-3.5 flex-shrink-0 text-brand dark:text-brand-2" />
                                <span className="truncate font-semibold text-slate-700 dark:text-slate-200">{pickupLocationName || '—'}</span>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                                <span>{t('carList.freeShuttle')}</span>
                                <span>
                                  {t('carList.fuelPolicy')}: <strong className="text-slate-700 dark:text-slate-200">{t('carList.sameToSame')}</strong>
                                </span>
                              </div>
                            </div>

                            {/* Price + CTA */}
                            <div className="mt-auto border-t border-dashed border-slate-200 pt-4 dark:border-white/10">
                              <div className="flex items-end justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
                                    {t('carList.priceTotalFor', {
                                      days,
                                      dayUnit: t('carList.days'),
                                      priceForText: t('carList.priceFor').toLowerCase(),
                                      defaultValue: `${days} ${t('carList.days')} ${t('carList.priceFor').toLowerCase()} toplam:`
                                    })}
                                  </div>
                                  <div className="mt-1 break-all text-[1.9rem] font-extrabold leading-none tracking-[-0.04em] text-slate-900 dark:text-white">
                                    {currencySymbol}{finalPrice.toFixed(2)}
                                  </div>
                                </div>
                                <div className="flex-shrink-0 rounded-xl bg-ink px-2.5 py-1.5 text-right font-mono text-[11px] text-white dark:bg-white/10">
                                  <span className="text-brand-2">{currencySymbol}{(finalPrice / days).toFixed(2)}</span>
                                  <span className="text-slate-400"> / {t('carList.day')}</span>
                                </div>
                              </div>

                              <div className="mt-4 flex items-center gap-2">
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
                                  className="group/btn inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-brand px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-brand-600"
                                >
                                  <span>{t('carList.bookNow')}</span>
                                  <IconArrow className="h-4 w-4 transition-transform group-hover/btn:translate-x-1" />
                                </Link>
                                <button
                                  type="button"
                                  title={t('carList.rentalConditions')}
                                  aria-label={t('carList.rentalConditions')}
                                  className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition-colors hover:border-brand hover:text-brand dark:border-white/10 dark:text-slate-400 dark:hover:border-brand-2 dark:hover:text-brand-2"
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
                                  <IconDoc className="h-4 w-4" />
                                </button>
                              </div>
                              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400">
                                <span>{t('carlist.freeCancel')}</span>
                                <span className="h-1 w-1 rotate-45 bg-brand-2" />
                                <span>{t('carlist.instant')}</span>
                              </div>
                            </div>
                          </div>
                        </motion.article>
                      )
                    })}
                  </AnimatePresence>
                </motion.div>
              )}
            </main>
          </div>
        </div>

        {/* Mobile filter bottom-sheet */}
        <AnimatePresence>
          {sheetOpen && (
            <div className="fixed inset-0 z-[10020] lg:hidden" role="dialog" aria-modal="true">
              <motion.div
                className="absolute inset-0 bg-ink/70 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSheetOpen(false)}
              />
              <motion.div
                className="absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-[28px] bg-white text-slate-900 dark:bg-ink-800 dark:text-slate-100"
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ duration: 0.5, ease: EASE }}
                drag="y"
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0, bottom: 0.6 }}
                onDragEnd={(_, info) => { if (info.offset.y > 120) setSheetOpen(false) }}
              >
                <div className="flex justify-center pt-3">
                  <span className="h-1.5 w-12 rounded-full bg-slate-300 dark:bg-white/20" />
                </div>
                <div className="flex items-center justify-between px-5 pb-2 pt-3">
                  <span className="text-lg font-extrabold tracking-[-0.02em]">{t('carlist.filters')}</span>
                  <button
                    type="button"
                    onClick={() => setSheetOpen(false)}
                    aria-label={t('carlist.close')}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-white/10"
                  >
                    <IconClose className="h-4 w-4" />
                  </button>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4 pt-2">
                  {renderFilterPanel('sheet')}
                </div>
                <div className="border-t border-slate-200 p-4 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setSheetOpen(false)}
                    className="w-full rounded-full bg-brand px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-brand-600"
                  >
                    {t('carlist.showResults', { count: cars.length })}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </>
  )
}

/* ====================================================================
 * Presentational sub-components & inline icons
 * ==================================================================== */
function TicketChip({ label, date, time }) {
  return (
    <div className="relative flex min-w-0 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.05] py-2.5 pl-4 pr-4 font-mono">
      <span className="absolute -left-1.5 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-ink" />
      <span className="absolute -right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-ink" />
      <div className="min-w-0">
        <div className="text-[9px] uppercase tracking-[0.22em] text-slate-500">{label}</div>
        <div className="truncate text-xs font-semibold text-white sm:text-sm">{date}</div>
      </div>
      <span className="hidden h-8 border-l border-dashed border-white/15 min-[400px]:block" />
      <div className="hidden text-xs font-semibold text-brand-2 min-[400px]:block sm:text-sm">{time}</div>
    </div>
  )
}

function SkeletonCard({ index }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: EASE, delay: index * 0.07 }}
      className="overflow-hidden rounded-[28px] border border-slate-200 bg-white dark:border-white/10 dark:bg-ink-800"
    >
      <div className="relative h-[220px] overflow-hidden bg-ink">
        <div className="hw-grid-dots absolute inset-0 opacity-25" />
        <motion.div
          className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-brand-2/15 to-transparent"
          initial={{ x: '-100%' }}
          animate={{ x: '250%' }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut', delay: index * 0.1 }}
        />
        <div className="absolute bottom-10 left-1/2 h-14 w-2/3 -translate-x-1/2 rounded-full bg-white/[0.05]" />
      </div>
      <div className="flex flex-col gap-3 p-5">
        <div className="h-5 w-2/3 animate-pulse rounded-full bg-slate-200 dark:bg-white/10" />
        <div className="flex gap-1.5">
          {[0, 1, 2].map(i => <div key={i} className="h-6 w-16 animate-pulse rounded-full bg-slate-100 dark:bg-white/[0.06]" />)}
        </div>
        <div className="h-3 w-1/2 animate-pulse rounded-full bg-slate-100 dark:bg-white/[0.06]" />
        <div className="mt-3 flex items-center justify-between border-t border-dashed border-slate-200 pt-4 dark:border-white/10">
          <div className="h-8 w-28 animate-pulse rounded-xl bg-slate-200 dark:bg-white/10" />
          <div className="h-11 w-32 animate-pulse rounded-full bg-brand/20" />
        </div>
      </div>
    </motion.div>
  )
}

const svgProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true
}
const IconSeat = (p) => <svg {...svgProps} {...p}><path d="M7 4v8a2 2 0 0 0 2 2h7" /><path d="M7 14l-1 6" /><path d="M16 14l1 6" /><path d="M7 18h10" /></svg>
const IconBag = (p) => <svg {...svgProps} {...p}><rect x="5" y="7" width="14" height="13" rx="2" /><path d="M9 7V4h6v3" /><path d="M9 11v5M15 11v5" /></svg>
const IconGear = (p) => <svg {...svgProps} {...p}><circle cx="6" cy="6" r="2" /><circle cx="12" cy="6" r="2" /><circle cx="18" cy="6" r="2" /><path d="M6 8v8M12 8v8M18 8v4H6" /></svg>
const IconFuel = (p) => <svg {...svgProps} {...p}><path d="M4 20V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v15" /><path d="M3 20h12" /><path d="M7 8h4" /><path d="M14 10h2a2 2 0 0 1 2 2v4a1 1 0 0 0 2 0V8l-3-3" /></svg>
const IconDoor = (p) => <svg {...svgProps} {...p}><path d="M5 20V9l6-5h8v16z" /><path d="M5 12h14" /><path d="M15 15h1" /></svg>
const IconSnow = (p) => <svg {...svgProps} {...p}><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" /><path d="M9.5 4.5 12 6l2.5-1.5M9.5 19.5 12 18l2.5 1.5" /></svg>
const IconShield = (p) => <svg {...svgProps} {...p}><path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z" /><path d="M9 12l2 2 4-4" /></svg>
const IconPin = (p) => <svg {...svgProps} {...p}><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>
const IconDoc = (p) => <svg {...svgProps} {...p}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></svg>
const IconArrow = (p) => <svg {...svgProps} {...p}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
const IconCheck = (p) => <svg {...svgProps} strokeWidth={3} {...p}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
const IconChevron = (p) => <svg {...svgProps} {...p}><path d="M6 9l6 6 6-6" /></svg>
const IconEdit = (p) => <svg {...svgProps} {...p}><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></svg>
const IconSliders = (p) => <svg {...svgProps} {...p}><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>
const IconClose = (p) => <svg {...svgProps} {...p}><path d="M6 6l12 12M18 6L6 18" /></svg>

export default CarList

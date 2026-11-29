import { useState, useEffect, useRef, useMemo, forwardRef } from 'react'
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { useLanguage } from '../context/LanguageContext'

import { useNavigate } from 'react-router-dom'
import { createPortal } from 'react-dom'
import { getLocations } from '../services/api'
import { FleetClasses, DriveCTA } from '../components/HomeShowcase'
import { EASE, Reveal, WordReveal, MonoTag, RoadLine, MagneticButton, Marquee, TiltCard, CountUp } from '../components/ui/hw'
import SEO from '../components/SEO'
import DatePicker from 'react-datepicker'
import "react-datepicker/dist/react-datepicker.css"
import { registerLocale } from "react-datepicker"
import enUS from 'date-fns/locale/en-US'
import tr from 'date-fns/locale/tr'
import de from 'date-fns/locale/de'

const isDev = false

registerLocale('en', enUS)
registerLocale('tr', tr)
registerLocale('de', de)

// Custom Input for DatePicker to match existing design
const CustomDateInput = forwardRef(({ value, onClick, placeholder }, ref) => (
  <div
    className="flex items-center justify-between w-full h-9 cursor-pointer min-w-0 whitespace-nowrap overflow-hidden"
    onClick={onClick}
    ref={ref}
  >
    <svg className="flex-shrink-0 mr-2 sm:mr-3 w-4 h-4 sm:w-5 sm:h-5 md:w-5 md:h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="4" width="18" height="18" rx="2" stroke="rgb(var(--brand))" strokeWidth="2" fill="none" />
      <path d="M16 2V6M8 2V6M3 10H21" stroke="rgb(var(--brand))" strokeWidth="2" />
    </svg>
    <span className="flex-1 text-sm sm:text-base font-bold text-slate-900 dark:text-white whitespace-nowrap mx-1.5 sm:mx-2 md:mx-2 text-left font-medium overflow-hidden text-ellipsis">
      {value || placeholder}
    </span>
    <svg className="flex-shrink-0 ml-1.5 sm:ml-2 md:ml-2 w-3 h-3 sm:w-4 sm:h-4 md:w-4 md:h-4" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M6 9L12 15L18 9" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>
))

CustomDateInput.displayName = 'CustomDateInput'

const CustomTimeInput = forwardRef(({ value, onClick, placeholder }, ref) => (
  <div
    className="flex items-center justify-between w-full h-9 cursor-pointer min-w-0 whitespace-nowrap overflow-hidden"
    onClick={onClick}
    ref={ref}
  >
    <span className="flex-1 text-sm sm:text-base font-bold text-slate-900 dark:text-white whitespace-nowrap mx-1.5 sm:mx-2 md:mx-2 text-center font-medium overflow-hidden text-ellipsis">
      {value || placeholder}
    </span>
    <svg className="flex-shrink-0 ml-1.5 sm:ml-2 md:ml-2 w-3 h-3 sm:w-4 sm:h-4 md:w-4 md:h-4" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M6 9L12 15L18 9" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>
))
CustomTimeInput.displayName = 'CustomTimeInput'


function Home() {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const navigate = useNavigate()
  const [locations, setLocations] = useState([])
  const [loading, setLoading] = useState(true)
  // Calculate tomorrow's date (YYYY-MM-DD format)
  const getTomorrowDate = () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    return tomorrow.toISOString().split('T')[0]
  }

  // Calculate 3 days after pickup date
  const getDropoffDate = (pickupDate) => {
    if (!pickupDate) return ''
    const dropoff = new Date(pickupDate)
    dropoff.setDate(dropoff.getDate() + 3)
    return dropoff.toISOString().split('T')[0]
  }

  const tomorrowDate = getTomorrowDate()
  const [searchData, setSearchData] = useState({
    pickupId: '',
    dropoffId: '',
    pickupDate: tomorrowDate, // Tomorrow
    pickupTime: '11:00',
    dropoffDate: getDropoffDate(tomorrowDate), // Pickup date + 3 days
    dropoffTime: '11:00',
    driverCountry: 'Turkey',
    driverAge: '30-65'
  })
  const [pickupSearch, setPickupSearch] = useState('')
  const [_dropoffSearch, setDropoffSearch] = useState('')
  const [showPickupSuggestions, setShowPickupSuggestions] = useState(false)
  const [_showDropoffSuggestions, setShowDropoffSuggestions] = useState(false)
  const [airports, setAirports] = useState([])
  const [airportSearchQuery, setAirportSearchQuery] = useState('')
  const [visibleAirportCount, setVisibleAirportCount] = useState(9)

  // Real-time fuzzy filter for airports
  const filteredAirports = useMemo(() => {
    if (!airportSearchQuery.trim()) return airports
    const q = airportSearchQuery.toLowerCase().trim()
    return airports.filter((airport) => {
      const name = (airport.location_name || airport.Location_Name || '').toLowerCase()
      const addr = (airport.address || airport.Address || '').toLowerCase()
      const country = (airport.country || airport.Country || '').toLowerCase()
      return name.includes(q) || addr.includes(q) || country.includes(q)
    })
  }, [airports, airportSearchQuery])
  const pickupInputRef = useRef(null)
  const dropoffInputRef = useRef(null)
  const pickupSuggestionsRef = useRef(null)
  const dropoffSuggestionsRef = useRef(null)

  useEffect(() => {
    loadLocations() // Single call is enough for both locations and airports
    // Reset to default values when page loads
    const tomorrow = getTomorrowDate()
    setSearchData({
      pickupId: '',
      dropoffId: '',
      pickupDate: tomorrow, // Tomorrow
      pickupTime: '11:00',
      dropoffDate: getDropoffDate(tomorrow), // Pickup date + 3 days
      dropoffTime: '11:00',
      driverCountry: 'Turkey',
      driverAge: '30-65'
    })
    setPickupSearch('')
    setDropoffSearch('')
  }, [])

  // Dil değiştiğinde, pickup location için native uyarı metnini güncel dilde ayarla
  useEffect(() => {
    if (!pickupInputRef.current) return
    const input = pickupInputRef.current.querySelector('input')
    if (!input) return

    // Eğer lokasyon seçili değilse alanı "required" yap ve güncel dilde mesaj ver
    if (!searchData.pickupId) {
      input.required = true
      input.setCustomValidity(t('home.fillRequiredFields'))
      // Alan zaten geçersiz ise, balonu yeni dilde güncelle
      if (!input.checkValidity()) {
        input.reportValidity()
      }
    } else {
      input.setCustomValidity('')
    }
  }, [language, t, searchData.pickupId])

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (pickupInputRef.current && !pickupInputRef.current.contains(event.target) &&
        pickupSuggestionsRef.current && !pickupSuggestionsRef.current.contains(event.target)) {
        setShowPickupSuggestions(false)
      }
      if (dropoffInputRef.current && !dropoffInputRef.current.contains(event.target) &&
        dropoffSuggestionsRef.current && !dropoffSuggestionsRef.current.contains(event.target)) {
        setShowDropoffSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  )

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const mq = window.matchMedia('(max-width: 767px)')
    const onChange = (e) => setIsMobileViewport(e.matches)
    setIsMobileViewport(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Lock page scroll while the full-screen mobile location picker is open
  const mobilePickerOpen = showPickupSuggestions && isMobileViewport
  useEffect(() => {
    if (!mobilePickerOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [mobilePickerOpen])

  const loadLocations = async () => {
    try {
      if (isDev) {
        console.log('📍 Loading locations...')
      }
      const locs = await getLocations()
      if (isDev) {
        console.log('📍 Locations loaded:', locs?.length || 0, 'locations')
      }

      // Tek bir API çağrısından hem locations hem airports state'lerini set et
      setLocations(locs || [])
      setAirports(locs || []) // Aynı veriyi airports'a da set et

      if (isDev) {
        console.log('🛫 Airport locations also set:', locs?.length || 0, 'locations')
      }
    } catch (error) {
      if (isDev) {
        console.error('❌ Error loading locations:', error)
        console.error('❌ Error details:', error.response?.data || error.message)
      }
      setLocations([])
      setAirports([])
    } finally {
      setLoading(false)
    }
  }

  // Translate country name in address based on current language
  const translateCountryInAddress = (address) => {
    if (!address) return address

    // Common country names to check
    const countryMappings = {
      'Turkey': t('countries.Turkey'),
      'Germany': t('countries.Germany'),
      'France': t('countries.France'),
      'Spain': t('countries.Spain'),
      'Italy': t('countries.Italy'),
      'United Kingdom': t('countries.United Kingdom'),
      'UK': t('countries.UK'),
      'USA': t('countries.USA'),
      'United States': t('countries.United States'),
      'Cyprus': t('countries.Cyprus'),
      'Zambia': t('countries.Zambia'),
      'Antigua and Barbuda': t('countries.Antigua and Barbuda'),
      'Antigua': t('countries.Antigua'),
      'Barbuda': t('countries.Barbuda')
    }

    let translatedAddress = address

    // Replace country names (case-insensitive)
    Object.keys(countryMappings).forEach(country => {
      const regex = new RegExp(`\\b${country}\\b`, 'gi')
      translatedAddress = translatedAddress.replace(regex, countryMappings[country])
    })

    return translatedAddress
  }

  // Return flag code based on country abbreviation (ISO 3166-1 alpha-2)
  const _getCountryCode = (location) => {
    // Önce country alanından kısaltmayı al
    let countryCode = (location.country || location.Country || '').toUpperCase().trim()

    // Debug: log first 5 airports' country field
    const airportIndex = airports.indexOf(location)
    if (airportIndex < 5) {
      if (isDev) {
        console.log(`🔍 Airport ${airportIndex + 1} country field:`, {
          country: location.country,
          Country: location.Country,
          countryCode: countryCode,
          locationName: location.location_name || location.Location_Name,
          address: location.address || location.Address
        })
      }
    }

    // If country field exists, use it directly (only 2-letter codes)
    if (countryCode && countryCode.length === 2) {
      return countryCode
    }

    // If country field doesn't exist, extract from name and address using fallback logic
    const name = (location.location_name || location.Location_Name || '').toLowerCase()
    const address = (location.address || location.Address || '').toLowerCase()

    // Country matching (fallback)
    if (name.includes('turkey') || name.includes('istanbul') ||
      name.includes('ankara') || name.includes('izmir') || address.includes('turkey')) {
      return 'TR'
    }
    if (name.includes('germany') || name.includes('almanya') || name.includes('berlin') ||
      name.includes('munich') || address.includes('germany') || address.includes('almanya')) {
      return 'DE'
    }
    if (name.includes('france') || name.includes('fransa') || name.includes('paris') ||
      address.includes('france') || address.includes('fransa')) {
      return 'FR'
    }
    if (name.includes('spain') || name.includes('ispanya') || name.includes('madrid') ||
      name.includes('barcelona') || address.includes('spain') || address.includes('ispanya')) {
      return 'ES'
    }
    if (name.includes('italy') || name.includes('italya') || name.includes('rome') ||
      name.includes('milan') || address.includes('italy') || address.includes('italya')) {
      return 'IT'
    }
    if (name.includes('uk') || name.includes('united kingdom') || name.includes('london') ||
      address.includes('uk') || address.includes('united kingdom')) {
      return 'GB'
    }
    if (name.includes('usa') || name.includes('united states') || name.includes('new york') ||
      name.includes('los angeles') || address.includes('usa') || address.includes('united states')) {
      return 'US'
    }
    if (name.includes('zambia') || address.includes('zambia')) {
      return 'ZM'
    }
    if (name.includes('antigua') || name.includes('barbuda') || address.includes('antigua') || address.includes('barbuda')) {
      return 'AG'
    }
    if (name.includes('cyprus') || name.includes('cypres') || name.includes('larnaca') || name.includes('pafos') ||
      address.includes('cyprus') || address.includes('cypres')) {
      return 'CY'
    }

    // If country field is empty and we couldn't extract from name/address, default flag
    if (!countryCode || countryCode === '') {
      const airportIndex = airports.indexOf(location)
      if (airportIndex < 10) {
        if (isDev) {
          console.warn('⚠️ Country code not found:', {
            index: airportIndex,
            locationName: location.location_name || location.Location_Name,
            address: location.address || location.Address,
            country: location.country,
            Country: location.Country
          })
        }
      }
    }

    // Varsayılan bayrak (null dönebiliriz veya özel bir kod)
    return null
  }

  const handleAirportClick = (airport) => {
    const locationId = airport.location_id || airport.Location_ID
    const today = new Date()
    // Filter starting from tomorrow (pickup: tomorrow, dropoff: tomorrow + 7 days)
    const pickupDateObj = new Date(today)
    pickupDateObj.setDate(pickupDateObj.getDate() + 1) // Yarın

    const dropoffDateObj = new Date(pickupDateObj)
    dropoffDateObj.setDate(dropoffDateObj.getDate() + 7) // Tomorrow + 7 days

    const pickupDate = pickupDateObj.toISOString().split('T')[0]
    const dropoffDate = dropoffDateObj.toISOString().split('T')[0]

    // CarList sayfasına yönlendir
    navigate(`/cars?pickupId=${locationId}&dropoffId=${locationId}&pickupDate=${pickupDate}&dropoffDate=${dropoffDate}&currency=EURO`)
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    // Eğer pickup seçili değilse, native validasyonu tetikle (balon mesaj)
    if (!searchData.pickupId && pickupInputRef.current) {
      const input = pickupInputRef.current.querySelector('input')
      if (input) {
        input.required = true
        input.setCustomValidity(t('home.fillRequiredFields'))
        input.reportValidity()
        return
      }
    }

    // Tarihler eksikse de arama yapma (şimdilik sessizce iptal)
    if (!searchData.pickupDate || !searchData.dropoffDate) {
      return
    }

    // Same location: dropoffId = pickupId (always, checkbox hidden)
    const finalDropoffId = searchData.pickupId
    const finalDropoffSearch = pickupSearch

    const params = new URLSearchParams({
      pickupId: searchData.pickupId,
      dropoffId: finalDropoffId, // Same as pickupId
      pickupDate: searchData.pickupDate,
      dropoffDate: searchData.dropoffDate,
      pickupTime: searchData.pickupTime,
      dropoffTime: searchData.dropoffTime,
      pickupLocationName: pickupSearch,
      dropoffLocationName: finalDropoffSearch // Same as pickupSearch
    })
    navigate(`/cars?${params.toString()}`)
  }

  // Lokasyon filtreleme
  const filterLocations = (searchTerm) => {
    if (!searchTerm || !searchTerm.trim()) {
      // Boş arama terimi için tüm lokasyonları döndür
      return locations
    }

    // If the search term is an exact match for a location (meaning user selected it), show all locations
    const exactMatch = locations.find(loc => {
      let locationName = `${loc.location_name || loc.Location_Name} - ${loc.address || loc.Address || ''}`
      locationName = locationName.replace(/IN_Terminal/gi, 'Airport').replace(/IN Terminal/gi, 'Airport')
      return locationName.toLowerCase() === searchTerm.toLowerCase()
    })

    if (exactMatch) {
      return locations
    }

    const term = searchTerm.toLowerCase()
    return locations.filter(loc => {
      let name = (loc.location_name || loc.Location_Name || '').toLowerCase()
      // Normalize name for matching: replace IN_Terminal with Airport
      name = name.replace(/in_terminal/gi, 'airport').replace(/in terminal/gi, 'airport')
      const address = (loc.address || loc.Address || '').toLowerCase()
      // Check if term matches name, address, or the combined display format
      const combined = `${name} - ${address}`
      return name.includes(term) || address.includes(term) || combined.includes(term)
    })
  }

  const handlePickupSearchChange = (e) => {
    const value = e.target.value
    setPickupSearch(value)
    setShowPickupSuggestions(true)

    // If exact match exists, auto-select
    const exactMatch = locations.find(loc => {
      const fullName = `${loc.location_name || loc.Location_Name} - ${loc.address || loc.Address || ''}`
      return fullName.toLowerCase() === value.toLowerCase()
    })

    if (exactMatch) {
      const locationId = exactMatch.location_id || exactMatch.Location_ID
      // Same location: automatically set dropoff to same as pickup (checkbox hidden)
      setDropoffSearch(value)
      setSearchData({ ...searchData, pickupId: locationId, dropoffId: locationId })
    } else {
      setSearchData({ ...searchData, pickupId: '', dropoffId: '' })
      setDropoffSearch('')
    }
  }

  const handlePickupInputClick = (e) => {
    e.stopPropagation()
    setShowPickupSuggestions(true)
    // Input'a focus ver
    if (pickupInputRef.current) {
      const input = pickupInputRef.current.querySelector('input')
      if (input) {
        input.focus()
      }
    }
  }

  const handlePickupSelect = (location, e) => {
    if (e && e.stopPropagation) e.stopPropagation()
    const locationId = location.location_id || location.Location_ID
    let locationName = `${location.location_name || location.Location_Name} - ${location.address || location.Address || ''}`
    // IN_Terminal yerine airport yaz
    locationName = locationName.replace(/IN_Terminal/gi, 'Airport').replace(/IN Terminal/gi, 'Airport')
    setPickupSearch(locationName)
    // Same location: automatically set dropoff to same as pickup (checkbox hidden)
    setDropoffSearch(locationName)
    const newSearchData = { ...searchData, pickupId: locationId, dropoffId: locationId }
    setSearchData(newSearchData)
    setShowPickupSuggestions(false)

    // Lokasyon seçilince native validasyon hatasını temizle
    if (pickupInputRef.current) {
      const input = pickupInputRef.current.querySelector('input')
      if (input) {
        input.setCustomValidity('')
        // reportValidity, açık olan balonu kapatır
        input.reportValidity()
      }
    }
  }

  // Seçili lokasyonun adını göster - Same location: dropoff always equals pickup
  useEffect(() => {
    if (searchData.pickupId) {
      const selected = locations.find(loc =>
        (loc.location_id || loc.Location_ID) === searchData.pickupId
      )
      if (selected) {
        let locationName = `${selected.location_name || selected.Location_Name} - ${selected.address || selected.Address || ''}`
        // IN_Terminal yerine airport yaz
        locationName = locationName.replace(/IN_Terminal/gi, 'Airport').replace(/IN Terminal/gi, 'Airport')
        setPickupSearch(locationName)
        // Same location: automatically set dropoff to same as pickup (checkbox hidden)
        setDropoffSearch(locationName)
        setSearchData(prev => {
          if (prev.dropoffId !== prev.pickupId) {
            return { ...prev, dropoffId: prev.pickupId }
          }
          return prev
        })
      }
    }
  }, [searchData.pickupId, locations])

  // Handlers for separate date/time updates
  const handlePickupDateChange = (date) => {
    if (!date) return
    // date is a JS Date object
    // Adjust for timezone offset to keep the correct date string
    const offset = date.getTimezoneOffset()
    const adjustedDate = new Date(date.getTime() - (offset * 60 * 1000))
    const dateStr = adjustedDate.toISOString().split('T')[0];

    const newDropoffDate = getDropoffDate(dateStr)
    setSearchData(prev => ({
      ...prev,
      pickupDate: dateStr,
      dropoffDate: newDropoffDate
    }))
  }

  const handleDropoffDateChange = (date) => {
    if (!date) return
    const offset = date.getTimezoneOffset()
    const adjustedDate = new Date(date.getTime() - (offset * 60 * 1000))
    const dateStr = adjustedDate.toISOString().split('T')[0];

    setSearchData(prev => ({
      ...prev,
      dropoffDate: dateStr
    }))
  }

  const handlePickupTimeChange = (date) => {
    if (!date) return
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    const timeStr = `${hours}:${minutes}`

    setSearchData(prev => ({
      ...prev,
      pickupTime: timeStr
    }))
  }

  const handleDropoffTimeChange = (date) => {
    if (!date) return
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    const timeStr = `${hours}:${minutes}`

    setSearchData(prev => ({
      ...prev,
      dropoffTime: timeStr
    }))
  }

  // Helper helper to create Date object from time string for DatePicker
  const getTimeDate = (timeStr) => {
    if (!timeStr) return null;
    const [hours, minutes] = timeStr.split(':');
    const date = new Date();
    date.setHours(parseInt(hours, 10));
    date.setMinutes(parseInt(minutes, 10));
    return date;
  }


  // ---- HW: hero parallax ----
  const heroRef = useRef(null)
  const { scrollYProgress: heroProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const heroImgY = useTransform(heroProgress, [0, 1], [0, 220])
  const heroImgScale = useTransform(heroProgress, [0, 1], [1.05, 1.25])
  const heroFade = useTransform(heroProgress, [0, 0.7], [1, 0])

  const cleanName = (loc) => (loc.location_name || loc.Location_Name || '').replace(/IN_Terminal/gi, 'Airport').replace(/IN Terminal/gi, 'Airport')
  const boardCode = (loc) => cleanName(loc).replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, '').slice(0, 3).toLocaleUpperCase('tr-TR')

  const steps = [
    { n: '01', title: t('home.dedicatedJourneyFeature1Title'), desc: t('home.dedicatedJourneyFeature1Description') },
    { n: '02', title: t('home.dedicatedJourneyFeature2Title'), desc: t('home.dedicatedJourneyFeature2Description') },
    { n: '03', title: t('home.dedicatedJourneyFeature3Title'), desc: t('home.dedicatedJourneyFeature3Description') },
  ]
  const why = [
    { title: t('home.whyChooseUsFeature1Title'), desc: t('home.whyChooseUsFeature1Description'), icon: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20' },
    { title: t('home.whyChooseUsFeature2Title'), desc: t('home.whyChooseUsFeature2Description'), icon: 'M20 12V8H6a2 2 0 0 1 0-4h12v4M4 6v12a2 2 0 0 0 2 2h14v-4M18 12a2 2 0 0 0 0 4h4v-4z' },
    { title: t('home.whyChooseUsFeature3Title'), desc: t('home.whyChooseUsFeature3Description'), icon: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4' },
  ]

  const fieldShell = 'group relative flex h-full flex-col justify-center gap-1 px-5 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.04]'
  const fieldLabel = 'font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400'

  return (
    <>
      <SEO
        title={t('seo.home.title')}
        description={t('seo.home.description')}
        keywords={t('seo.home.keywords')}
      />
      <div className="flex min-h-screen flex-col overflow-x-hidden bg-ink">
        {/* =============== 01 HERO =============== */}
        <section ref={heroRef} className="relative flex min-h-[100svh] flex-col overflow-hidden text-white">
          <motion.div style={{ y: heroImgY, scale: heroImgScale }} className="absolute inset-0">
            <picture>
              <source media="(max-width: 768px)" srcSet="/images/home-hero-mobile-v2.webp" />
              <img src="/images/home-hero-desktop-v2.webp" alt="HW Rental" className="h-full w-full object-cover" loading="eager" width="1920" height="1080" />
            </picture>
          </motion.div>
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/70 to-ink/10" />
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink to-transparent" />
          {/* animated light streaks */}
          <svg className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden>
            {[18, 34, 52, 71, 86].map((y, i) => (
              <motion.line key={i} x1="-10" x2="110" y1={y} y2={y - 6} stroke={i % 2 ? 'rgb(var(--brand-2))' : 'rgb(var(--brand))'} strokeWidth="0.12" strokeDasharray="6 40"
                initial={{ strokeDashoffset: 0 }} animate={{ strokeDashoffset: -92 }} transition={{ duration: 3 + i, repeat: Infinity, ease: 'linear' }} opacity="0.7" />
            ))}
          </svg>

          <motion.div style={{ opacity: heroFade }} className="relative mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-5 pb-10 pt-28 sm:px-8 lg:pt-32">
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, ease: EASE }}>
              <MonoTag index="HW">{t('home.heroPillExecutiveRentals')}</MonoTag>
            </motion.div>
            <h1 className="sr-only">{t('home.title')}</h1>
            <div aria-hidden className="mt-6 max-w-4xl text-[clamp(2.8rem,8.5vw,7.5rem)] font-extrabold leading-[0.9] tracking-[-0.045em]">
              <WordReveal as="div" text={t('showcase.heroLine1')} delay={0.1} />
              <WordReveal as="div" text={t('showcase.heroLine2')} accent={[0, 1, 2]} delay={0.35} />
            </div>
            <Reveal delay={0.6} y={20}>
              <p className="mt-6 max-w-xl text-base text-slate-300 sm:text-lg">{t('showcase.heroSubtitle')}</p>
            </Reveal>
          </motion.div>

          {/* ---- Search "ticket" ---- */}
          <motion.div
            initial={{ opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.1, delay: 0.5, ease: EASE }}
            className="relative z-20 mx-auto w-full max-w-7xl px-3 pb-6 sm:px-8 sm:pb-10"
          >
            <form onSubmit={handleSubmit} className="relative rounded-[28px] bg-white p-2 text-slate-900 shadow-[0_40px_100px_-20px_rgba(0,0,0,0.7)] dark:bg-ink-800 dark:text-white">
              <div className="grid grid-cols-1 divide-y divide-dashed divide-slate-200 dark:divide-white/10 lg:grid-cols-[1.4fr_1fr_1fr_auto] lg:divide-x lg:divide-y-0">
                {/* Location */}
                <div className="relative" ref={pickupInputRef} onClick={handlePickupInputClick}>
                  <div className={`${fieldShell} rounded-t-[22px] lg:rounded-l-[22px] lg:rounded-tr-none`}>
                    <span className={fieldLabel}>{t('home.pickupLocation')}</span>
                    <div className="flex items-center gap-2">
                      <svg className="h-5 w-5 shrink-0 text-brand" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" /></svg>
                      <input
                        type="text"
                        className="w-full min-w-0 border-none bg-transparent p-0 text-base font-bold outline-none placeholder:font-medium placeholder:text-slate-400 focus:shadow-none focus:outline-none"
                        placeholder={loading ? t('home.loading') : t('showcase.wherePlaceholder')}
                        value={loading ? '' : pickupSearch}
                        onChange={handlePickupSearchChange}
                        onFocus={(e) => { if (loading) return; if (isMobileViewport) e.target.blur(); setShowPickupSuggestions(true) }}
                        onClick={handlePickupInputClick}
                        disabled={loading}
                      />
                    </div>
                  </div>
                  <AnimatePresence>
                    {showPickupSuggestions && !loading && locations.length > 0 && !isMobileViewport && (
                      <motion.div
                        ref={pickupSuggestionsRef}
                        initial={{ opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8 }}
                        transition={{ duration: 0.2 }}
                        className="absolute bottom-full left-0 right-0 z-[1000] mb-3 max-h-[320px] overflow-y-auto rounded-2xl border border-white/10 bg-ink-900/95 p-1.5 shadow-2xl backdrop-blur-xl lg:right-auto lg:w-[460px]"
                      >
                        {filterLocations(pickupSearch).map((loc) => (
                          <div
                            key={loc.location_id || loc.Location_ID}
                            className="group flex cursor-pointer items-center gap-3 rounded-xl p-3 text-white transition hover:bg-white/10"
                            onMouseDown={(e) => handlePickupSelect(loc, e)}
                            onClick={(e) => handlePickupSelect(loc, e)}
                          >
                            <span className="grid h-10 w-12 shrink-0 place-items-center rounded-lg bg-brand/15 font-mono text-xs font-bold text-brand-2 transition group-hover:bg-brand group-hover:text-white">{boardCode(loc)}</span>
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold">{cleanName(loc)}</span>
                              <span className="block truncate text-xs text-slate-400">{translateCountryInAddress(loc.address || loc.Address || '')}</span>
                            </span>
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {/* Mobile: full-screen location picker instead of a dropdown */}
                  {isMobileViewport && createPortal(
                    <AnimatePresence>
                      {showPickupSuggestions && !loading && locations.length > 0 && (
                        <motion.div
                          ref={pickupSuggestionsRef}
                          role="dialog"
                          aria-modal="true"
                          aria-label={t('home.pickupLocation')}
                          initial={{ y: '100%' }}
                          animate={{ y: 0 }}
                          exit={{ y: '100%' }}
                          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                          onClick={(e) => e.stopPropagation()}
                          className="fixed inset-0 z-[10070] flex flex-col bg-white text-ink dark:bg-ink dark:text-white"
                        >
                          <div className="flex items-center gap-2 border-b border-slate-100 px-3 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] dark:border-white/10">
                            <button
                              type="button"
                              aria-label="Close"
                              onClick={(e) => { e.stopPropagation(); setShowPickupSuggestions(false) }}
                              className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-slate-600 active:bg-slate-100 dark:text-white/70 dark:active:bg-white/10"
                            >
                              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
                            </button>
                            <label className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-2xl bg-slate-100 px-4 dark:bg-white/10">
                              <svg className="h-5 w-5 shrink-0 text-brand" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" /></svg>
                              <input
                                type="search"
                                autoFocus
                                enterKeyHint="search"
                                className="w-full min-w-0 border-none bg-transparent p-0 text-base font-semibold outline-none placeholder:font-medium placeholder:text-slate-400 focus:shadow-none focus:outline-none"
                                placeholder={t('showcase.wherePlaceholder')}
                                value={pickupSearch}
                                onChange={handlePickupSearchChange}
                              />
                            </label>
                          </div>
                          <div className="flex-1 overflow-y-auto overscroll-contain px-2 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2">
                            {filterLocations(pickupSearch).length === 0 ? (
                              <p className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">{t('home.noLocationsFound', 'No locations found')}</p>
                            ) : filterLocations(pickupSearch).map((loc) => (
                              <button
                                type="button"
                                key={loc.location_id || loc.Location_ID}
                                className="flex w-full items-center gap-3 rounded-2xl p-3 text-left transition active:bg-slate-100 dark:active:bg-white/10"
                                onClick={(e) => handlePickupSelect(loc, e)}
                              >
                                <span className="grid h-11 w-12 shrink-0 place-items-center rounded-xl bg-brand/10 font-mono text-xs font-bold text-brand">{boardCode(loc)}</span>
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-[15px] font-semibold">{cleanName(loc)}</span>
                                  <span className="block truncate text-[13px] text-slate-500 dark:text-slate-400">{translateCountryInAddress(loc.address || loc.Address || '')}</span>
                                </span>
                                <svg className="h-4 w-4 shrink-0 text-slate-300 dark:text-white/30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M9 6l6 6-6 6" /></svg>
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>,
                    document.body
                  )}
                </div>

                {/* Pick-up */}
                <div className={fieldShell}>
                  <span className={fieldLabel}>{t('home.pickupDate')}</span>
                  <div className="flex items-center gap-2">
                    <div className="min-w-0 flex-[1.6]">
                      <DatePicker selected={searchData.pickupDate ? new Date(searchData.pickupDate) : null} onChange={handlePickupDateChange} dateFormat="EEE, dd MMM" minDate={new Date()}
                        customInput={<CustomDateInput placeholder={t('home.selectDate')} />} locale={language} wrapperClassName="w-full" portalId="root" withPortal={isMobileViewport} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <DatePicker selected={getTimeDate(searchData.pickupTime)} onChange={handlePickupTimeChange} showTimeSelect showTimeSelectOnly timeIntervals={30} timeCaption={t('home.time')} timeFormat="HH:mm" dateFormat="HH:mm"
                        customInput={<CustomTimeInput placeholder={t('home.time')} />} locale={language} wrapperClassName="w-full" portalId="root" withPortal={isMobileViewport} />
                    </div>
                  </div>
                </div>

                {/* Return */}
                <div className={fieldShell}>
                  <span className={fieldLabel}>{t('home.returnDate')}</span>
                  <div className="flex items-center gap-2">
                    <div className="min-w-0 flex-[1.6]">
                      <DatePicker selected={searchData.dropoffDate ? new Date(searchData.dropoffDate) : null} onChange={handleDropoffDateChange} dateFormat="EEE, dd MMM" minDate={searchData.pickupDate ? new Date(searchData.pickupDate) : new Date()}
                        customInput={<CustomDateInput placeholder={t('home.selectDate')} />} locale={language} wrapperClassName="w-full" portalId="root" withPortal={isMobileViewport} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <DatePicker selected={getTimeDate(searchData.dropoffTime)} onChange={handleDropoffTimeChange} showTimeSelect showTimeSelectOnly timeIntervals={30} timeCaption={t('home.time')} timeFormat="HH:mm" dateFormat="HH:mm"
                        customInput={<CustomTimeInput placeholder={t('home.time')} />} locale={language} wrapperClassName="w-full" portalId="root" withPortal={isMobileViewport} />
                    </div>
                  </div>
                </div>

                {/* Submit */}
                <div className="flex items-center p-2 lg:pl-3">
                  <MagneticButton type="submit" className="group flex h-14 w-full items-center justify-center gap-3 rounded-[20px] bg-brand px-8 font-bold text-white shadow-[0_14px_40px_-10px_rgb(var(--brand)/0.9)] transition-colors hover:bg-brand-600 lg:h-[72px] lg:w-[72px] lg:rounded-full lg:px-0">
                    <span className="lg:sr-only">{t('home.search')}</span>
                    <svg className="h-6 w-6 transition-transform group-hover:rotate-[-12deg]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                  </MagneticButton>
                </div>
              </div>
              {/* ticket perforations */}
              <span className="absolute -left-3 top-1/2 hidden h-6 w-6 -translate-y-1/2 rounded-full bg-ink lg:block" />
              <span className="absolute -right-3 top-1/2 hidden h-6 w-6 -translate-y-1/2 rounded-full bg-ink lg:block" />
            </form>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 px-2 text-xs text-slate-400">
              {[t('home.zeroHiddenSurcharges'), t('home.freeCancellationFlex'), t('home.supportOnline')].map((x) => (
                <span key={x} className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-brand-2" />{x}</span>
              ))}
            </div>
          </motion.div>
        </section>

        {/* =============== 02 MARQUEE =============== */}
        <section className="border-y border-white/10 bg-ink py-6 text-white">
          <Marquee
            speed={45}
            itemClass="text-2xl sm:text-4xl font-extrabold tracking-tight text-white/80"
            items={(airports.length ? airports.slice(0, 10).map((a) => cleanName(a).replace(/ Airport.*/i, '')) : ['İstanbul', 'Antalya', 'İzmir', 'Ankara', 'Dalaman', 'Bodrum'])}
          />
        </section>

        {/* =============== 03 FLEET =============== */}
        <FleetClasses />

        {/* =============== 04 HOW IT WORKS (sticky) =============== */}
        <section className="hw-paper relative px-5 py-24 text-slate-900 dark:text-white sm:px-8 sm:py-32">
          <div className="hw-grid-dots-light pointer-events-none absolute inset-0 opacity-60 dark:opacity-0" />
          <div className="relative mx-auto grid max-w-7xl gap-14 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="lg:sticky lg:top-32 lg:h-fit">
              <MonoTag index="02" tone="light">{t('home.mobilityProtocol')}</MonoTag>
              <WordReveal text={`${t('home.dedicatedJourneyTitle')} ${t('home.dedicatedJourneyTitleJourney')}`} accent={t('home.dedicatedJourneyTitle').split(' ').length ? [t('home.dedicatedJourneyTitle').split(' ').length, t('home.dedicatedJourneyTitle').split(' ').length + 1] : []}
                className="mt-6 text-[clamp(2.2rem,4.5vw,4rem)] font-extrabold leading-[1] tracking-[-0.035em]" />
              <Reveal delay={0.2}><p className="mt-6 max-w-md text-slate-500 dark:text-slate-400">{t('home.dedicatedJourneyDescription')}</p></Reveal>
              <div className="mt-10 hidden lg:block"><RoadLine height={200} /></div>
            </div>
            <div className="space-y-6">
              {steps.map((s, i) => (
                <Reveal key={s.n} delay={i * 0.08}>
                  <div className="group relative grid grid-cols-[auto_1fr] gap-6 overflow-hidden rounded-[28px] border border-slate-200 bg-white p-7 transition hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgb(var(--brand)/0.45)] dark:border-white/10 dark:bg-white/[0.03] sm:p-9">
                    <span className="text-6xl font-extrabold leading-none tracking-tighter text-transparent [-webkit-text-stroke:1.5px_rgb(var(--brand))] sm:text-7xl">{s.n}</span>
                    <div>
                      <h3 className="text-xl font-bold sm:text-2xl">{s.title}</h3>
                      <p className="mt-2 text-slate-500 dark:text-slate-400">{s.desc}</p>
                    </div>
                    <span className="absolute bottom-0 left-0 h-1 w-0 bg-gradient-to-r from-brand to-brand-2 transition-all duration-700 group-hover:w-full" />
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* =============== 05 WHY US (tilt cards) =============== */}
        <section className="relative overflow-hidden bg-ink px-5 py-24 text-white sm:px-8 sm:py-32">
          <div className="pointer-events-none absolute right-[-200px] top-0 h-[600px] w-[600px] rounded-full bg-brand-2/15 blur-[160px]" />
          <div className="relative mx-auto max-w-7xl">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <MonoTag index="03">{t('home.whyChooseUsSectionBadge')}</MonoTag>
                <WordReveal text={`${t('home.whyChooseUsTitle')} ${t('home.whyChooseUsTitleUs')}`} accent={[t('home.whyChooseUsTitle').split(' ').length]}
                  className="mt-6 text-[clamp(2.2rem,5vw,4.5rem)] font-extrabold leading-[1] tracking-[-0.035em]" />
              </div>
              <Reveal><p className="max-w-sm text-slate-400">{t('home.whyChooseUsDescription')}</p></Reveal>
            </div>
            <div className="mt-14 grid gap-5 md:grid-cols-3">
              {why.map((w, i) => (
                <Reveal key={w.title} delay={i * 0.1}>
                  <TiltCard className="h-full rounded-[28px] border border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.01] p-8">
                    <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand/15 text-brand-2">
                      <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={w.icon} /></svg>
                    </span>
                    <h3 className="mt-8 text-2xl font-bold">{w.title}</h3>
                    <p className="mt-3 text-slate-400">{w.desc}</p>
                    <span className="mt-8 block font-mono text-xs text-slate-600">0{i + 1} / 03</span>
                  </TiltCard>
                </Reveal>
              ))}
            </div>
            <div className="mt-16 grid grid-cols-3 gap-4 border-t border-white/10 pt-10 text-center sm:text-left">
              {[[40, '+', t('home.statCountries')], [100, '+', t('home.statAirports')], [25, 'K+', t('home.statJourneys')]].map(([n, s, l]) => (
                <div key={l}>
                  <CountUp to={n} suffix={s} className="block text-4xl font-extrabold tracking-tight sm:text-6xl" />
                  <span className="mt-1 block text-xs uppercase tracking-widest text-slate-500">{l}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =============== 06 DEPARTURE BOARD (airports) =============== */}
        <section className="hw-paper px-5 py-24 text-slate-900 dark:text-white sm:px-8 sm:py-32">
          <div className="mx-auto max-w-6xl">
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div>
                <MonoTag index="04" tone="light">{t('home.airportsBadge')}</MonoTag>
                <WordReveal text={t('home.airportsTitle')} className="mt-6 text-[clamp(2.2rem,5vw,4.5rem)] font-extrabold leading-[1] tracking-[-0.035em]" />
                <p className="mt-3 text-slate-500 dark:text-slate-400">{t('home.airportsDescription')}</p>
              </div>
              <label className="flex w-full items-center gap-3 rounded-full border border-slate-200 bg-white px-5 py-3 dark:border-white/10 dark:bg-white/5 md:w-80">
                <svg className="h-4 w-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                <input value={airportSearchQuery} onChange={(e) => { setAirportSearchQuery(e.target.value); setVisibleAirportCount(9) }} placeholder={t('home.searchAirportsPlaceholder')}
                  className="w-full border-none bg-transparent p-0 text-sm outline-none focus:shadow-none focus:outline-none" />
              </label>
            </div>

            <div className="mt-10 overflow-hidden rounded-[28px] border border-ink-700 bg-ink text-white shadow-[0_40px_80px_-40px_rgba(7,11,23,0.8)]">
              <div className="grid grid-cols-[64px_1fr_auto] gap-4 border-b border-white/10 px-5 py-4 font-mono text-[10px] uppercase tracking-[0.25em] text-slate-500 sm:grid-cols-[96px_1fr_150px_210px] sm:px-8">
                <span>Code</span><span>{t('home.pickupLocation')}</span><span className="hidden sm:block">{t('showcase.city')}</span><span className="text-right">Status</span>
              </div>
              {loading ? (
                <div className="space-y-px">
                  {[...Array(5)].map((_, i) => <div key={i} className="h-16 animate-pulse bg-white/[0.03]" />)}
                </div>
              ) : filteredAirports.length === 0 ? (
                <div className="px-8 py-14 text-center">
                  <p className="font-semibold">{t('home.noMatchingHubs')}</p>
                  <p className="mt-1 text-sm text-slate-400">{t('home.noMatchingHubsDesc')}</p>
                  <button onClick={() => setAirportSearchQuery('')} className="mt-5 rounded-full border border-white/20 px-5 py-2 text-sm hover:bg-white/10">{t('home.clearSearch')}</button>
                </div>
              ) : (
                <div>
                  {filteredAirports.slice(0, visibleAirportCount).map((a, i) => (
                    <motion.button
                      key={a.location_id || a.Location_ID}
                      initial={{ opacity: 0, rotateX: -80 }}
                      whileInView={{ opacity: 1, rotateX: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.6, delay: (i % 9) * 0.05, ease: EASE }}
                      onClick={() => handleAirportClick(a)}
                      className="group grid w-full grid-cols-[64px_1fr_auto] items-center gap-4 border-b border-white/5 px-5 py-4 text-left transition hover:bg-brand/10 sm:grid-cols-[96px_1fr_150px_210px] sm:px-8"
                      style={{ transformPerspective: 600 }}
                    >
                      <span className="flex gap-0.5 font-mono text-base font-bold text-brand-2 sm:text-lg">
                        {boardCode(a).split('').map((c, k) => <span key={k} className="grid h-8 w-5 place-items-center rounded bg-white/[0.06] sm:w-6">{c}</span>)}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{cleanName(a)}</span>
                        <span className="block truncate text-xs text-slate-500 sm:hidden">{a.city || translateCountryInAddress(a.address || a.Address || '')}</span>
                      </span>
                      <span className="hidden truncate text-sm text-slate-400 sm:block">{a.city || translateCountryInAddress(a.address || a.Address || '')}</span>
                      <span className="flex items-center justify-end gap-2 whitespace-nowrap font-mono text-[11px] uppercase tracking-wider text-emerald-400">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                        <span className="hidden sm:inline">{t('home.viewAvailableCars')}</span>
                        <svg className="h-4 w-4 text-slate-500 transition group-hover:translate-x-1 group-hover:text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                      </span>
                    </motion.button>
                  ))}
                </div>
              )}
              {filteredAirports.length > 9 && (
                <button onClick={() => setVisibleAirportCount(visibleAirportCount >= filteredAirports.length ? 9 : visibleAirportCount + 9)}
                  className="w-full py-4 font-mono text-xs uppercase tracking-[0.25em] text-slate-400 transition hover:bg-white/5 hover:text-white">
                  {visibleAirportCount >= filteredAirports.length ? t('home.showLessAirports') : t('home.showMoreAirports')}
                </button>
              )}
            </div>
          </div>
        </section>

        {/* =============== 07 EDITORIAL GUIDE (SEO) =============== */}
        <section className="bg-white px-5 py-24 text-slate-900 dark:bg-ink-900 dark:text-white sm:px-8">
          <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <MonoTag index="05" tone="light">{t('home.digital100')}</MonoTag>
              <h2 className="mt-6 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{t('home.seoSection.title')}</h2>
              <p className="mt-5 text-slate-500 dark:text-slate-400">{t('home.seoSection.description1')}</p>
            </div>
            <div className="grid gap-8 sm:grid-cols-2">
              {[1, 2, 3].map((k) => (
                <Reveal key={k} delay={k * 0.08} className={k === 3 ? 'sm:col-span-2' : ''}>
                  <div className="border-t-2 border-slate-900 pt-5 dark:border-white">
                    <span className="font-mono text-xs text-brand">0{k}</span>
                    <h3 className="mt-2 text-lg font-bold">{t(`home.seoSection.subtitle${k}`)}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{t(`home.seoSection.text${k}`)}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* =============== 08 CTA =============== */}
        <div className="pt-20">
          <DriveCTA />
        </div>
      </div>
    </>
  )
}

export default Home

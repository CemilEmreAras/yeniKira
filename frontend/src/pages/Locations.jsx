import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion'
import { useNavigate, Link } from 'react-router-dom'
import SEO from '../components/SEO'
import { PageHero, Reveal, WordReveal, MonoTag, Marquee, CountUp, EASE } from '../components/ui/hw'

// Comprehensive location directory with country, region, image and metadata
const LOCATIONS_DATA = {
  'TURKEY': [
    { name: 'Istanbul Airport', country: 'Turkey', region: 'europe', image: '/images/locations/Istanbul, Turkey.webp', icon: 'airplane' },
    { name: 'Antalya Airport', country: 'Turkey', region: 'europe', image: '/images/locations/Antalya, Turkey.webp', icon: 'airplane' },
    { name: 'Dalaman Airport', country: 'Turkey', region: 'europe', image: '/images/locations/Dalaman, Turkey.webp', icon: 'airplane' },
    { name: 'Nevsehir Airport (Cappadocia)', country: 'Turkey', region: 'europe', image: '/images/locations/Cappadocia, Turkey.webp', icon: 'airplane' },
    { name: 'Kayseri Airport', country: 'Turkey', region: 'europe', image: '/images/locations/Kayseri, Turkey.webp', icon: 'airplane' },
    { name: 'Diyarbakir Airport', country: 'Turkey', region: 'europe', image: '/images/locations/Diyarbakir, Turkey.webp', icon: 'airplane' }
  ],
  'USA': [
    { name: 'Miami Airport', country: 'USA', region: 'americas', image: '/images/locations/Miami, USA.webp', icon: 'airplane' },
    { name: 'Orlando Airport', country: 'USA', region: 'americas', image: '/images/locations/Orlando, USA.webp', icon: 'airplane' }
  ],
  'ITALY': [
    { name: 'Naples Airport', country: 'Italy', region: 'europe', image: '/images/locations/Naples, Italy.webp', icon: 'airplane' },
    { name: 'Palermo Airport (Sicily)', country: 'Italy', region: 'europe', image: '/images/locations/Palermo, Italy.webp', icon: 'airplane' }
  ],
  'AUSTRIA': [
    { name: 'Innsbruck Airport (Tyrol)', country: 'Austria', region: 'europe', image: '/images/locations/Tyrol, Austria.webp', icon: 'airplane' }
  ],
  'CYPRUS': [
    { name: 'Larnaca Airport', country: 'Cyprus', region: 'europe', image: '/images/locations/Larnaca, Cyprus.webp', icon: 'airplane' }
  ],
  'GEORGIA': [
    { name: 'Batumi Airport', country: 'Georgia', region: 'europe', image: '/images/locations/Batumi, Georgia.webp', icon: 'airplane' },
    { name: 'Kutaisi Airport', country: 'Georgia', region: 'europe', image: '/images/locations/Kutaisi, Georgia.webp', icon: 'airplane' }
  ],
  'AZERBAIJAN': [
    { name: 'Baku Airport', country: 'Azerbaijan', region: 'europe', image: '/images/locations/Baku, Azerbaijan.webp', icon: 'airplane' }
  ],
  'BULGARIA': [
    { name: 'Sofia Airport', country: 'Bulgaria', region: 'europe', image: '/images/locations/Sofia, Bulgaria.webp', icon: 'airplane' },
    { name: 'Varna Airport', country: 'Bulgaria', region: 'europe', image: '/images/locations/Varna, Bulgaria.webp', icon: 'airplane' }
  ],
  'UAE': [
    { name: 'Dubai Airport', country: 'United Arab Emirates', region: 'mideast_africa', image: '/images/locations/Dubai, United Arab Emirates.webp', icon: 'airplane' }
  ],
  'SAUDI ARABIA': [
    { name: 'Jeddah Airport', country: 'Saudi Arabia', region: 'mideast_africa', image: '/images/locations/Jeddah, Saudi Arabia.webp', icon: 'airplane' },
    { name: 'Medina Airport', country: 'Saudi Arabia', region: 'mideast_africa', image: '/images/locations/Medina, Saudi Arabia.webp', icon: 'airplane' }
  ],
  'MOROCCO': [
    { name: 'Casablanca Airport', country: 'Morocco', region: 'mideast_africa', image: '/images/locations/Casablanca, Morocco.webp', icon: 'airplane' },
    { name: 'Marrakesh Airport', country: 'Morocco', region: 'mideast_africa', image: '/images/locations/Marrakesh, Morocco.webp', icon: 'airplane' },
    { name: 'Rabat Airport', country: 'Morocco', region: 'mideast_africa', image: '/images/locations/Rabat, Morocco.webp', icon: 'airplane' },
    { name: 'Agadir Airport', country: 'Morocco', region: 'mideast_africa', image: '/images/locations/Agadir, Morocco.webp', icon: 'airplane' }
  ],
  'JORDAN': [
    { name: 'Amman Airport', country: 'Jordan', region: 'mideast_africa', image: '/images/locations/Amman, Jordan.webp', icon: 'airplane' }
  ],
  'OMAN': [
    { name: 'Muscat Airport', country: 'Oman', region: 'mideast_africa', image: '/images/locations/Muscat, Oman.webp', icon: 'airplane' },
    { name: 'Salalah Airport', country: 'Oman', region: 'mideast_africa', image: '/images/locations/Salalah, Oman.webp', icon: 'airplane' }
  ],
  'KENYA': [
    { name: 'Mombasa Airport', country: 'Kenya', region: 'mideast_africa', image: '/images/locations/Mombasa, Kenya.webp', icon: 'airplane' },
    { name: 'Nairobi - Jomo Kenyatta Airport', country: 'Kenya', region: 'mideast_africa', image: '/images/locations/Nairobi, Kenya.webp', icon: 'airplane' },
    { name: 'Nairobi - Wilson Airport', country: 'Kenya', region: 'mideast_africa', image: '/images/locations/Nairobi Wilson, Kenya.webp', icon: 'airplane' }
  ],
  'TANZANIA': [
    { name: 'Zanzibar Airport', country: 'Tanzania', region: 'mideast_africa', image: '/images/locations/Zanzibar, Tanzania.webp', icon: 'airplane' }
  ],
  'MAURITIUS': [
    { name: 'Mauritius Airport', country: 'Mauritius', region: 'mideast_africa', image: '/images/locations/Mauritius.webp', icon: 'airplane' }
  ],
  'ZAMBIA': [
    { name: 'Livingstone Airport', country: 'Zambia', region: 'mideast_africa', image: '/images/locations/Livingstone, Zambia.webp', icon: 'airplane' },
    { name: 'Lusaka Airport', country: 'Zambia', region: 'mideast_africa', image: '/images/locations/Lusaka, Zambia.webp', icon: 'airplane' },
    { name: 'Ndola Airport', country: 'Zambia', region: 'mideast_africa', image: '/images/locations/Ndola, Zambia.webp', icon: 'airplane' },
    { name: 'Solwezi Airport', country: 'Zambia', region: 'mideast_africa', image: '/images/locations/Solwezi, Zambia.webp', icon: 'airplane' }
  ],
  'JAPAN': [
    { name: 'Okinawa Airport', country: 'Japan', region: 'asia_oceania', image: '/images/locations/Okinawa, Japan.webp', icon: 'airplane' }
  ],
  'MALAYSIA': [
    { name: 'Kuala Lumpur Airport', country: 'Malaysia', region: 'asia_oceania', image: '/images/locations/Kuala Lumpur, Malaysia.webp', icon: 'airplane' },
    { name: 'Penang Airport', country: 'Malaysia', region: 'asia_oceania', image: '/images/locations/Penang, Malaysia.webp', icon: 'airplane' }
  ],
  'AUSTRALIA': [
    { name: 'Sydney Airport', country: 'Australia', region: 'asia_oceania', image: '/images/locations/Sydney, Australia.webp', icon: 'airplane' },
    { name: 'Hobart Airport', country: 'Australia', region: 'asia_oceania', image: '/images/locations/Hobart, Australia.webp', icon: 'airplane' },
    { name: 'Launceston Airport', country: 'Australia', region: 'asia_oceania', image: '/images/locations/Launceston, Australia.webp', icon: 'airplane' }
  ],
  'NEW ZEALAND': [
    { name: 'Auckland Airport', country: 'New Zealand', region: 'asia_oceania', image: '/images/locations/Auckland, New Zealand.webp', icon: 'airplane' }
  ],
  'SRI LANKA': [
    { name: 'Colombo Airport', country: 'Sri Lanka', region: 'asia_oceania', image: '/images/locations/Colombo, Sri Lanka.webp', icon: 'airplane' }
  ],
  'FIJI': [
    { name: 'Nadi Airport', country: 'Fiji', region: 'asia_oceania', image: '/images/locations/Nadi, Fiji.webp', icon: 'airplane' }
  ],
  'MEXICO': [
    { name: 'Cancun Airport', country: 'Mexico', region: 'americas', image: '/images/locations/Mexico, Cancun.webp', icon: 'airplane' }
  ],
  'BAHAMAS': [
    { name: 'Nassau Airport', country: 'Bahamas', region: 'americas', image: '/images/locations/Nassau, Bahamas.webp', icon: 'airplane' },
    { name: 'Freeport Airport', country: 'Bahamas', region: 'americas', image: '/images/locations/Freeport, Bahamas.webp', icon: 'airplane' }
  ],
  'CURACAO': [
    { name: 'Curacao Airport (Willemstad)', country: 'Curacao', region: 'americas', image: '/images/locations/Willemstad, Curacao.webp', icon: 'airplane' }
  ],
  'BARBADOS': [
    { name: 'Bridgetown Airport', country: 'Barbados', region: 'americas', image: '/images/locations/Bridgetown, Barbados.webp', icon: 'airplane' }
  ],
  'TRINIDAD AND TOBAGO': [
    { name: 'Tobago Airport', country: 'Trinidad and Tobago', region: 'americas', image: '/images/locations/Tobago, Trinidad and Tobago .webp', icon: 'airplane' }
  ],
  'SINT MARTIN': [
    { name: 'Sint Maarten Airport', country: 'Sint Maarten', region: 'americas', image: '/images/locations/Sint Martin.webp', icon: 'airplane' }
  ]
}


// ISO-style country codes shown as mono tags (replaces emoji flags)
const COUNTRY_CODES = {
  'TURKEY': 'TR', 'USA': 'US', 'ITALY': 'IT', 'AUSTRIA': 'AT', 'CYPRUS': 'CY', 'GEORGIA': 'GE',
  'AZERBAIJAN': 'AZ', 'BULGARIA': 'BG', 'UAE': 'AE', 'SAUDI ARABIA': 'SA', 'MOROCCO': 'MA',
  'JORDAN': 'JO', 'OMAN': 'OM', 'KENYA': 'KE', 'TANZANIA': 'TZ', 'MAURITIUS': 'MU', 'ZAMBIA': 'ZM',
  'JAPAN': 'JP', 'MALAYSIA': 'MY', 'AUSTRALIA': 'AU', 'NEW ZEALAND': 'NZ', 'SRI LANKA': 'LK',
  'FIJI': 'FJ', 'MEXICO': 'MX', 'BAHAMAS': 'BS', 'CURACAO': 'CW', 'BARBADOS': 'BB',
  'TRINIDAD AND TOBAGO': 'TT', 'SINT MARTIN': 'SX'
}

const FALLBACK_IMG = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2Y1ZjVmNSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMjAiIGZpbGw9IiM5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5JbWFnZSBub3QgZm91bmQ8L3RleHQ+PC9zdmc+'

const cityOf = (name) => name.replace(/\s*\(.*\)$/, '').split(' - ')[0].replace(/\s*Airport$/, '').trim()

function PlaneIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 15.5v-2l-7.5-4.5V4a1.5 1.5 0 0 0-3 0v5L3 13.5v2l7.5-2.25V18L8.5 19.5V21l3.5-1 3.5 1v-1.5L13.5 18v-4.75L21 15.5Z" />
    </svg>
  )
}

const ArrowIcon = ({ className = 'h-4 w-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
)

function Locations() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [activeRegion, setActiveRegion] = useState('all')

  const regionTabs = useMemo(() => [
    { id: 'all', label: t('locations.allDestinations', 'All Destinations') },
    { id: 'europe', label: t('locations.europeTurkey', 'Europe & Turkey') },
    { id: 'mideast_africa', label: t('locations.mideastAfrica', 'Middle East & Africa') },
    { id: 'americas', label: t('locations.americasCaribbean', 'Americas & Caribbean') },
    { id: 'asia_oceania', label: t('locations.asiaOceania', 'Asia & Oceania') }
  ], [t])

  // Flatten all locations with country key
  const allLocations = useMemo(() => {
    const list = []
    Object.entries(LOCATIONS_DATA).forEach(([countryKey, locations]) => {
      locations.forEach(loc => {
        list.push({
          ...loc,
          countryKey,
          code: COUNTRY_CODES[countryKey] || countryKey.slice(0, 2),
          no: list.length + 1
        })
      })
    })
    return list
  }, [])

  const totalHubsCount = useMemo(() => allLocations.length, [allLocations])

  const cityNames = useMemo(() => [...new Set(allLocations.map(l => cityOf(l.name)))], [allLocations])

  // Filter locations by search query and region
  const filteredLocations = useMemo(() => {
    let result = allLocations
    if (activeRegion !== 'all') {
      result = result.filter(loc => loc.region === activeRegion)
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      result = result.filter(loc =>
        loc.name.toLowerCase().includes(q) ||
        loc.country.toLowerCase().includes(q) ||
        loc.countryKey.toLowerCase().includes(q)
      )
    }
    return result
  }, [allLocations, activeRegion, searchQuery])

  // Navigate to home search with preselected location
  const handleSelectLocation = (location) => {
    navigate(`/?pickupLocation=${encodeURIComponent(location.name)}`)
  }

  const stats = [
    { node: <CountUp to={40} suffix="+" />, label: t('locations.countriesCovered', 'Countries Covered'), detail: t('locations.worldwideReach', 'Worldwide Reach') },
    { node: <CountUp to={totalHubsCount} suffix="+" />, label: t('locations.premierAirportHubs', 'Premier Airport Hubs'), detail: t('locations.expressTerminals', 'Express Terminals') },
    { node: <CountUp to={100} suffix="%" />, label: t('locations.curbsideHandover', 'Curbside Handover'), detail: t('locations.zeroWaitingQueue', 'Zero Waiting Queue') },
    { node: <span>24/7</span>, label: t('locations.flightTracking', 'Flight Tracking'), detail: t('locations.delayProtection', 'Delay Protection') }
  ]

  return (
    <>
      <SEO
        title={t('seo.locations.title')}
        description={t('seo.locations.description')}
        keywords={t('seo.locations.keywords')}
      />

      <div className="min-h-screen overflow-x-clip bg-ink">
        {/* 01 — EDITORIAL HERO + stat ledger */}
        <PageHero
          variant="editorial"
          eyebrow={t('locationsPage.eyebrow', 'Pickup points')}
          title={t('locations.heroTitle')}
          accent={[1]}
          subtitle={t('locations.heroSubtitle')}
          image="/images/locations-hero-desktop-new.webp"
        >
          <dl className="mt-12 grid grid-cols-2 border-t border-white/10 lg:grid-cols-4">
            {stats.map((s, i) => (
              <Reveal
                key={s.label}
                delay={0.35 + i * 0.08}
                className={`border-b border-white/10 py-6 pr-3 lg:border-b-0 ${i % 2 === 1 ? 'border-l pl-4 sm:pl-6' : ''} ${i > 0 ? 'lg:border-l lg:pl-6' : ''}`}
              >
                <dt className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500">{s.detail}</dt>
                <dd className="mt-2 text-[clamp(2rem,4vw,3.25rem)] font-extrabold leading-none tracking-[-0.04em] text-white">{s.node}</dd>
                <dd className="mt-2 text-sm text-slate-400">{s.label}</dd>
              </Reveal>
            ))}
          </dl>
        </PageHero>

        {/* 02 — CITY MARQUEE (two lanes, opposite feel: solid + outline) */}
        <section aria-hidden className="relative border-y border-white/10 bg-ink py-8 text-white">
          <Marquee
            items={cityNames}
            speed={60}
            itemClass="text-[clamp(2rem,5vw,4rem)] font-extrabold tracking-[-0.04em]"
          />
          <Marquee
            items={[...cityNames].reverse()}
            speed={85}
            className="mt-2"
            itemClass="text-[clamp(2rem,5vw,4rem)] font-extrabold tracking-[-0.04em] text-transparent [-webkit-text-stroke:1px_rgba(148,163,184,0.45)]"
          />
        </section>

        {/* 03 — DIRECTORY: filter rail + cards */}
        <section className="hw-paper relative text-slate-900 dark:text-white">
          <div className="hw-grid-dots-light pointer-events-none absolute inset-0 opacity-60 dark:opacity-0" />

          <div className="relative mx-auto max-w-7xl px-5 pt-20 sm:px-8 sm:pt-28">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <MonoTag tone="light" index="02">{t('locationsPage.directoryEyebrow', 'Directory')}</MonoTag>
                <WordReveal
                  text={t('locationsPage.directoryTitle', 'Choose your arrival.')}
                  accent={[2]}
                  className="mt-5 text-[clamp(2.2rem,5vw,4.25rem)] font-extrabold leading-[0.98] tracking-[-0.04em]"
                />
              </div>
              <AnimatePresence mode="wait">
                <motion.p
                  key={filteredLocations.length}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                  className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400"
                >
                  {t('locationsPage.showing', 'Showing {{count}} of {{total}}', { count: filteredLocations.length, total: totalHubsCount })}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>

          {/* Sticky filter rail */}
          <div className="sticky top-14 z-30 mt-10 border-y border-slate-200 bg-[#F4F6FB]/90 backdrop-blur-xl dark:border-white/10 dark:bg-[#0A1020]/90 lg:top-[76px]">
            <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-3 sm:px-8 lg:flex-row lg:items-center">
              <label className="flex min-w-0 items-center gap-3 rounded-full border border-slate-200 bg-white px-4 py-2.5 transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10 dark:border-white/10 dark:bg-white/[0.04] lg:w-[380px] lg:shrink-0">
                <svg className="h-4 w-4 shrink-0 text-brand dark:text-brand-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('locations.searchPlaceholder', 'Search airport or country (e.g. Dubai, Miami, Antalya, Cancun)...')}
                  aria-label={t('locations.searchPlaceholder', 'Search airport or country (e.g. Dubai, Miami, Antalya, Cancun)...')}
                  className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={t('locations.resetAllFilters', 'Reset All Filters')}
                    className="shrink-0 text-slate-400 transition hover:text-slate-700 dark:hover:text-white"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
                      <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </label>

              <LayoutGroup id="loc-regions">
                <div
                  role="tablist"
                  aria-label={t('locationsPage.filterLabel', 'Filter by region')}
                  className="flex min-w-0 gap-1 overflow-x-auto rounded-full border border-slate-200 bg-white p-1 [scrollbar-width:none] dark:border-white/10 dark:bg-white/[0.04] [&::-webkit-scrollbar]:hidden lg:ml-auto"
                >
                  {regionTabs.map((tab) => {
                    const isActive = activeRegion === tab.id
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveRegion(tab.id)}
                        className={`relative shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
                          isActive ? 'text-white' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="loc-region-pill"
                            className="absolute inset-0 rounded-full bg-ink dark:bg-brand"
                            transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                          />
                        )}
                        <span className="relative">{tab.label}</span>
                      </button>
                    )
                  })}
                </div>
              </LayoutGroup>
            </div>
          </div>

          <div className="relative mx-auto max-w-7xl px-5 pb-24 pt-10 sm:px-8 sm:pb-32">
            {filteredLocations.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: EASE }}
                className="mx-auto max-w-md rounded-[28px] border border-dashed border-slate-300 p-10 text-center dark:border-white/15"
              >
                <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/[0.08] text-brand dark:text-brand-2">
                  <PlaneIcon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-extrabold">{t('locations.noMatchingDestinations', 'No Matching Destinations')}</h3>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  {t('locations.noMatchingDestinationsDesc', 'We could not find any hubs matching your search query. Try another city or reset filters.')}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('')
                    setActiveRegion('all')
                  }}
                  className="mt-6 rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-600"
                >
                  {t('locations.resetAllFilters', 'Reset All Filters')}
                </button>
              </motion.div>
            ) : (
              <div className="grid grid-flow-dense grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
                <AnimatePresence mode="popLayout">
                  {filteredLocations.map((loc, idx) => {
                    const wide = idx % 7 === 0
                    return (
                      <motion.button
                        key={loc.name}
                        type="button"
                        layout
                        initial={{ opacity: 0, clipPath: 'inset(18% 0% 0% 0% round 28px)' }}
                        animate={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 28px)' }}
                        exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.25 } }}
                        transition={{ duration: 0.8, delay: Math.min(idx, 8) * 0.04, ease: EASE }}
                        onClick={() => handleSelectLocation(loc)}
                        className={`group relative isolate block w-full overflow-hidden rounded-[28px] bg-ink text-left text-white ring-1 ring-slate-200 transition-shadow duration-500 hover:shadow-[0_30px_70px_-30px_rgb(var(--brand)/0.8)] focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/50 dark:ring-white/10 ${
                          wide ? 'aspect-[4/5] sm:col-span-2 sm:aspect-auto sm:min-h-[380px]' : 'aspect-[4/5]'
                        }`}
                      >
                        <img
                          src={loc.image}
                          alt={loc.name}
                          loading="lazy"
                          className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110"
                          onError={(e) => {
                            e.target.src = FALLBACK_IMG
                          }}
                        />
                        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/30 to-ink/10" />
                        <div className="absolute inset-0 -z-10 bg-ink/40 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

                        {/* top meta */}
                        <div className="absolute inset-x-4 top-4 flex items-start justify-between sm:inset-x-5 sm:top-5">
                          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/70">
                            {t('locationsPage.hub', 'Hub')} {String(loc.no).padStart(2, '0')}
                          </span>
                          <span className="rounded-full border border-white/20 bg-ink/50 px-2.5 py-1 font-mono text-[11px] font-bold tracking-[0.15em] backdrop-blur-md">
                            {loc.code}
                          </span>
                        </div>

                        {/* bottom content */}
                        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-2">
                            {t(`countries.${loc.countryKey}`, loc.country)}
                          </p>
                          <h3 className={`mt-1.5 font-extrabold leading-[1] tracking-[-0.035em] ${wide ? 'text-[clamp(1.75rem,3vw,2.75rem)]' : 'text-2xl'}`}>
                            {cityOf(loc.name)}
                          </h3>
                          <p className="mt-1 text-xs text-white/60">{loc.name}</p>

                          {/* hover reveal (always visible on touch devices) */}
                          <div className="grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] [grid-template-rows:1fr] [@media(hover:hover)]:[grid-template-rows:0fr] [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:[grid-template-rows:1fr] [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-visible:[grid-template-rows:1fr] [@media(hover:hover)]:group-focus-visible:opacity-100">
                            <div className="overflow-hidden">
                              <p className="pt-3 text-sm leading-relaxed text-slate-300">
                                {t('locations.directDeliveryDesc', 'Direct terminal delivery & VIP curbside handover available.')}
                              </p>
                              <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/15 pt-4">
                                <span className="inline-flex items-center gap-2 text-xs font-bold">
                                  <span className="relative flex h-1.5 w-1.5">
                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-2 opacity-70" />
                                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand-2" />
                                  </span>
                                  {t('locations.rentCarAtHub', 'Rent Car at this Hub')}
                                </span>
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-transform duration-500 group-hover:-rotate-45">
                                  <ArrowIcon />
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* light sweep */}
                        <span aria-hidden className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/15 to-transparent opacity-0 transition-all duration-1000 group-hover:left-[120%] group-hover:opacity-100" />
                      </motion.button>
                    )
                  })}
                </AnimatePresence>
              </div>
            )}
          </div>
        </section>

        {/* 04 — PARTNER CTA */}
        <section className="relative overflow-hidden bg-ink py-24 text-white sm:py-32">
          <div className="pointer-events-none absolute -right-40 top-0 h-[420px] w-[420px] rounded-full bg-brand/25 blur-[140px]" />
          <div className="relative mx-auto flex max-w-7xl flex-col gap-10 px-5 sm:px-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <MonoTag index="03">{t('locationsPage.ctaEyebrow', 'Not on the map yet?')}</MonoTag>
              <WordReveal
                text={t('locationsPage.ctaTitle', "Running a fleet in a city we don't cover? Drive with us.")}
                accent={[9, 10, 11]}
                className="mt-6 text-[clamp(2rem,4.5vw,3.75rem)] font-extrabold leading-[1.02] tracking-[-0.035em]"
              />
            </div>
            <Reveal delay={0.2}>
              <Link
                to="/franchise"
                className="group inline-flex items-center gap-3 rounded-full bg-brand px-7 py-4 font-bold text-white transition hover:bg-brand-600"
              >
                {t('locationsPage.ctaButton', 'Become a partner')}
                <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </Reveal>
          </div>
        </section>
      </div>
    </>
  )
}

export default Locations

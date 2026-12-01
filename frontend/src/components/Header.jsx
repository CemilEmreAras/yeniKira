import { Link, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { useCurrency } from '../context/CurrencyContext'
import { useLanguage } from '../context/LanguageContext'
import { isBookingRoute, showBottomNav } from './appShell'
import BrandLogo from './BrandLogo'
import useFocusTrap from '../hooks/useFocusTrap'

const EASE = [0.16, 1, 0.3, 1]

const languageOptions = {
  en: 'English (UK)',
  'en-US': 'English (US)',
  tr: 'Türkçe',
  de: 'Deutsch',
  es: 'Español',
  'es-MX': 'Español (MX)',
  fr: 'Français',
  it: 'Italiano',
  nl: 'Nederlands',
  pt: 'Português',
  'pt-BR': 'Português (BR)',
  pl: 'Polski',
  ar: 'العربية',
  ru: 'Русский',
  zh: '简体中文',
  ko: '한국어',
  th: 'ไทย',
}
const currencies = [
  { code: 'EURO', symbol: '€', label: 'EUR' },
  { code: 'USD', symbol: '$', label: 'USD' },
  { code: 'GBP', symbol: '£', label: 'GBP' },
]

function Header() {
  const { t } = useTranslation()
  const { currency, changeCurrency } = useCurrency()
  const { language, changeLanguage } = useLanguage()
  const [menuOpen, setMenuOpen] = useState(false)
  // Mobile menu: keep keyboard focus inside, Escape closes it
  const menuRef = useFocusTrap(menuOpen, { onEscape: () => setMenuOpen(false) })
  const [localeOpen, setLocaleOpen] = useState(false)
  const [scrolledRaw, setScrolled] = useState(false)
  const [hovered, setHovered] = useState(null)
  const location = useLocation()
  const menuOrigin = showBottomNav(location.pathname) ? '90% 97%' : '92% 4%'

  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 })

  const links = [
    { to: '/', label: t('nav.home') },
    { to: '/about', label: t('nav.about') },
    { to: '/locations', label: t('nav.locations') },
    { to: '/faq', label: t('nav.faq') },
    { to: '/franchise', label: t('nav.franchise') },
    { to: '/contact', label: t('nav.contact') },
  ]
  const tabs = [
    { key: 'home', to: '/', label: t('shell.home'), match: (p) => p === '/', icon: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z' },
    { key: 'locations', to: '/locations', label: t('shell.locations'), match: (p) => p.startsWith('/locations'), icon: 'M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z' },
    { key: 'search', to: '/', label: t('shell.search'), primary: true },
    { key: 'help', to: '/faq', label: t('shell.help'), match: (p) => p.startsWith('/faq') || p.startsWith('/contact'), icon: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01' },
    { key: 'more', label: t('shell.more'), onClick: () => setMenuOpen((v) => !v), icon: 'M4 6h16M4 12h16M4 18h10' },
  ]
  const isActive = (p) => location.pathname === p
  // Booking flow pages have a light background: use a solid bar instead of the transparent gradient
  const solidTop = isBookingRoute(location.pathname)
  // On booking pages the header stays a solid full-width bar (no floating pill)
  const scrolled = scrolledRaw && !solidTop
  const activeKey = hovered ?? links.find((l) => isActive(l.to))?.to
  const currentCurrency = currencies.find((c) => c.code === currency) || currencies[0]

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [menuOpen])

  useEffect(() => {
    if (!localeOpen) return undefined
    const close = (e) => { if (!e.target.closest('[data-locale-menu]')) setLocaleOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [localeOpen])

  const go = (to) => {
    setMenuOpen(false)
    if (to === '/' && typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const localePanel = (
    <div className="grid gap-5 sm:grid-cols-[1fr_auto]">
      <div>
        <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.22em] text-slate-500">{t('showcase.language', 'Language')}</p>
        <div className="grid max-h-64 grid-cols-2 gap-1 overflow-y-auto pr-1">
          {Object.entries(languageOptions).map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => { changeLanguage(code); setLocaleOpen(false) }}
              className={`rounded-lg px-3 py-2 text-left text-sm transition ${language === code ? 'bg-brand text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.22em] text-slate-500">{t('showcase.currency', 'Currency')}</p>
        <div className="flex gap-1 sm:flex-col">
          {currencies.map((c) => (
            <button
              key={c.code}
              type="button"
              onClick={() => { changeCurrency(c.code); setLocaleOpen(false) }}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${currency === c.code ? 'bg-white text-ink font-semibold' : 'text-slate-300 hover:bg-white/10'}`}
            >
              <span className="w-4 text-center">{c.symbol}</span>{c.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )

  return (
    <>
      <header className={`pointer-events-none fixed inset-x-0 top-0 z-[10010] justify-center ${solidTop ? 'hidden lg:flex' : 'flex'}`}>
        <motion.div
          layout
          transition={{ duration: 0.5, ease: EASE }}
          className={`pointer-events-auto relative flex items-center justify-between gap-4 text-white transition-[background-color,border-color,box-shadow] duration-500 ${
            scrolled
              ? 'mt-3 w-[calc(100%-1.5rem)] max-w-6xl rounded-full border border-white/10 bg-ink/75 px-3 py-2 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)] backdrop-blur-xl sm:pl-5'
              : `mt-0 w-full border-b border-white/5 px-5 py-4 sm:px-8 ${solidTop ? 'bg-ink' : 'bg-gradient-to-b from-ink/90 to-ink/0'}`
          }`}
        >
          <Link to="/" onClick={() => go('/')} className="flex shrink-0 items-center" aria-label="HW Rental">
            <motion.span layout className="inline-flex">
              <BrandLogo
                markClassName={scrolled ? 'h-8 w-8' : 'h-9 w-9 sm:h-10 sm:w-10'}
                textClassName={scrolled ? 'text-[19px]' : 'text-[21px] sm:text-[23px]'}
              />
            </motion.span>
          </Link>

          {/* Desktop nav with sliding pill */}
          <nav className="hidden items-center lg:flex" onMouseLeave={() => setHovered(null)}>
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => go(l.to)}
                onMouseEnter={() => setHovered(l.to)}
                className={`relative rounded-full px-4 py-2 text-sm font-medium transition-colors ${isActive(l.to) ? 'text-white' : 'text-white/65 hover:text-white'}`}
              >
                {activeKey === l.to && (
                  <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-white/10" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />
                )}
                <span className="relative">{l.label}</span>
                {isActive(l.to) && <span className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-brand-2" />}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {/* Locale (desktop) */}
            <div className="relative hidden sm:block" data-locale-menu>
              <button
                type="button"
                onClick={() => setLocaleOpen((v) => !v)}
                className="flex h-10 items-center gap-2 rounded-full border border-white/15 px-4 font-mono text-xs uppercase tracking-wider text-white/85 transition hover:border-white/40 hover:text-white"
              >
                {String(language).slice(0, 2)}
                <span className="h-3 w-px bg-white/25" />
                {currentCurrency.symbol}
                <svg className={`h-3 w-3 transition-transform ${localeOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="m6 9 6 6 6-6" /></svg>
              </button>
              <AnimatePresence>
                {localeOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.97 }}
                    transition={{ duration: 0.2 }}
                    className="absolute right-0 top-full mt-3 w-[min(92vw,420px)] origin-top-right rounded-3xl border border-white/10 bg-ink-900/95 p-5 shadow-2xl backdrop-blur-xl"
                  >
                    {localePanel}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link
              to="/"
              onClick={() => go('/')}
              className="hidden h-10 items-center gap-2 rounded-full bg-brand px-5 text-sm font-bold text-white shadow-[0_10px_30px_-10px_rgb(var(--brand)/0.9)] transition hover:bg-brand-600 md:flex"
            >
              {t('showcase.ctaButton')}
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </Link>

            {/* Burger */}
            <button
              type="button"
              aria-label="Menu"
              onClick={() => setMenuOpen((v) => !v)}
              className={`relative h-10 w-10 place-items-center rounded-full border border-white/15 lg:hidden ${showBottomNav(location.pathname) ? 'hidden' : 'grid'}`}
            >
              <motion.span animate={menuOpen ? { rotate: 45, y: 0 } : { rotate: 0, y: -4 }} className="absolute h-[2px] w-4 rounded bg-white" />
              <motion.span animate={menuOpen ? { rotate: -45, y: 0 } : { rotate: 0, y: 4 }} className="absolute h-[2px] w-4 rounded bg-white" />
            </button>
          </div>

          {/* Scroll progress */}
          <motion.span
            style={{ scaleX: progress }}
            className={`absolute bottom-0 left-0 right-0 h-[2px] origin-left bg-gradient-to-r from-brand to-brand-2 ${scrolled ? 'mx-8 rounded-full' : ''}`}
          />
        </motion.div>
      </header>

      {/* Mobile app tab bar */}
      {showBottomNav(location.pathname) && (
        <nav aria-label="App" className="fixed inset-x-0 bottom-0 z-[10008] border-t border-slate-200/80 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden dark:border-white/10 dark:bg-ink/90">
          <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-center px-2">
            {tabs.map((tab) => {
              const active = tab.match ? tab.match(location.pathname) : false
              const inner = tab.primary ? (
                <span className="-mt-7 grid h-14 w-14 place-items-center rounded-2xl bg-brand text-white shadow-[0_12px_24px_-10px_rgb(var(--brand)/0.9)] ring-4 ring-white transition active:scale-90 dark:ring-ink">
                  <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4-4" /></svg>
                </span>
              ) : (
                <span className={`relative grid h-8 w-12 place-items-center rounded-full transition-colors ${active ? 'bg-brand/10 text-brand' : 'text-slate-500 dark:text-slate-400'}`}>
                  <svg className="h-[22px] w-[22px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.1 : 1.7} strokeLinecap="round" strokeLinejoin="round"><path d={tab.icon} /></svg>
                </span>
              )
              const label = <span className={`text-[10.5px] font-semibold leading-none ${active ? 'text-ink dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>{tab.label}</span>
              const cls = 'flex flex-col items-center gap-1 py-1 active:opacity-70'
              return tab.to ? (
                <Link key={tab.key} to={tab.to} onClick={() => go(tab.to)} className={cls} aria-current={active ? 'page' : undefined}>{inner}{label}</Link>
              ) : (
                <button key={tab.key} type="button" onClick={tab.onClick} className={cls} aria-expanded={menuOpen}>{inner}{label}</button>
              )
            })}
          </div>
        </nav>
      )}

      {/* Mobile full-screen menu (opens from the "More" tab when the tab bar is shown) */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ clipPath: `circle(0% at ${menuOrigin})` }}
            animate={{ clipPath: `circle(150% at ${menuOrigin})` }}
            exit={{ clipPath: `circle(0% at ${menuOrigin})` }}
            transition={{ duration: 0.7, ease: EASE }}
            ref={menuRef}
            role="dialog"
            aria-modal="true"
            aria-label={t('shell.more', 'Menu')}
            className="fixed inset-0 z-[10005] flex flex-col overflow-y-auto bg-ink px-6 pb-32 pt-28 text-white lg:hidden"
          >
            <div className="hw-grid-dots pointer-events-none absolute inset-0 opacity-30" />
            <div className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-brand/30 blur-[120px]" />
            <nav className="relative flex flex-col">
              {links.map((l, i) => (
                <motion.div
                  key={l.to}
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + i * 0.06, duration: 0.6, ease: EASE }}
                >
                  <Link to={l.to} onClick={() => go(l.to)} className="group flex items-baseline gap-4 border-b border-white/10 py-4">
                    <span className="font-mono text-xs text-slate-500">0{i + 1}</span>
                    <span className={`text-4xl font-extrabold tracking-tight transition ${isActive(l.to) ? 'hw-gradient-text' : 'group-hover:translate-x-2'}`}>{l.label}</span>
                  </Link>
                </motion.div>
              ))}
            </nav>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }} className="relative mt-10 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
              {localePanel}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

export default Header

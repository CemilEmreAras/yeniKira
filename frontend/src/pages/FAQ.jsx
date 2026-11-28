import { useState, useMemo, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion'
import { Link } from 'react-router-dom'
import SEO from '../components/SEO'
import { PageHero, Reveal, WordReveal, MonoTag, EASE } from '../components/ui/hw'

/* ---------- Inline SVG category icons (no emoji) ---------- */
const ICON_PATHS = {
  'booking-payment': (
    <>
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
      <path d="M2.5 9.5h19M6.5 15h4" />
    </>
  ),
  'prices-fees': (
    <>
      <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z" />
      <circle cx="7.5" cy="7.5" r="1.5" />
    </>
  ),
  'booking-management': (
    <>
      <rect x="3" y="4.5" width="18" height="16" rx="2.5" />
      <path d="M3 9.5h18M8 2.5v4M16 2.5v4M8 14h3" />
    </>
  ),
  'pickup-return': (
    <>
      <path d="M5 16.5h14M3.5 16.5V12l2-5h13l2 5v4.5" />
      <circle cx="7.5" cy="17" r="2" />
      <circle cx="16.5" cy="17" r="2" />
      <path d="M3.5 12h17" />
    </>
  ),
  providers: (
    <>
      <path d="M7 11 3 15l4 4M17 11l4 4-4 4" />
      <path d="M3 15h7.5M21 15h-7.5M12 4v6" />
      <circle cx="12" cy="4" r="1.5" />
    </>
  ),
  insurance: (
    <>
      <path d="M12 2.5 4 5.5v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10v-6l-8-3Z" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>
  ),
  general: (
    <>
      <path d="M12 3v18M5 21h14M6 7h12" />
      <path d="M6 7 3 13.5a3 3 0 0 0 6 0L6 7ZM18 7l-3 6.5a3 3 0 0 0 6 0L18 7Z" />
    </>
  ),
  all: (
    <>
      <rect x="3" y="3" width="7.5" height="7.5" rx="2" />
      <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" />
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" />
      <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" />
    </>
  )
}

function CatIcon({ id, className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {ICON_PATHS[id] || ICON_PATHS.all}
    </svg>
  )
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Highlights search matches inside a string */
function Highlight({ text, q }) {
  if (!q) return text
  const parts = String(text).split(new RegExp(`(${escapeRe(q)})`, 'ig'))
  return parts.map((p, i) =>
    p.toLowerCase() === q.toLowerCase()
      ? <mark key={i} className="rounded bg-brand-2/25 px-0.5 text-inherit dark:bg-brand-2/30">{p}</mark>
      : <span key={i}>{p}</span>
  )
}

function FAQ() {
  const { t } = useTranslation()
  const [activeFaq, setActiveFaq] = useState('payment-process')
  const [activeCategory, setActiveCategory] = useState('all')
  const [query, setQuery] = useState('')
  const searchRef = useRef(null)

  // FAQ Categories and their corresponding translation keys
  const faqCategories = useMemo(() => [
    {
      id: 'booking-payment',
      titleKey: 'faq.category1Title',
      items: [
        { id: 'payment-process', qKey: 'faq.paymentProcessQ', aKey: 'faq.paymentProcessA' },
        { id: 'pay-part', qKey: 'faq.payPartQ', aKey: 'faq.payPartA' },
        { id: 'pay-full', qKey: 'faq.payFullQ', aKey: 'faq.payFullA' },
        { id: 'payment-methods', qKey: 'faq.paymentMethodsQ', aKey: 'faq.paymentMethodsA' }
      ]
    },
    {
      id: 'prices-fees',
      titleKey: 'faq.category2Title',
      items: [
        { id: 'rental-price', qKey: 'faq.rentalPriceQ', aKey: 'faq.rentalPriceA' },
        { id: 'additional-fees', qKey: 'faq.additionalFeesQ', aKey: 'faq.additionalFeesA' },
        { id: 'security-deposit', qKey: 'faq.securityDepositQ', aKey: 'faq.securityDepositA' }
      ]
    },
    {
      id: 'booking-management',
      titleKey: 'faq.category3Title',
      items: [
        { id: 'modify-booking', qKey: 'faq.modifyBookingQ', aKey: 'faq.modifyBookingA' },
        { id: 'cancel-booking', qKey: 'faq.cancelBookingQ', aKey: 'faq.cancelBookingA' },
        { id: 'flight-delayed', qKey: 'faq.flightDelayedQ', aKey: 'faq.flightDelayedA' }
      ]
    },
    {
      id: 'pickup-return',
      titleKey: 'faq.category4Title',
      items: [
        { id: 'documents-required', qKey: 'faq.documentsRequiredQ', aKey: 'faq.documentsRequiredA' },
        { id: 'cash-payment', qKey: 'faq.cashPaymentQ', aKey: 'faq.cashPaymentA' },
        { id: 'additional-driver', qKey: 'faq.additionalDriverQ', aKey: 'faq.additionalDriverA' }
      ]
    },
    {
      id: 'providers',
      titleKey: 'faq.category5Title',
      items: [
        { id: 'rental-service', qKey: 'faq.rentalServiceQ', aKey: 'faq.rentalServiceA' },
        { id: 'contact-issue', qKey: 'faq.contactIssueQ', aKey: 'faq.contactIssueA' }
      ]
    },
    {
      id: 'insurance',
      titleKey: 'faq.category6Title',
      items: [
        { id: 'insurance', qKey: 'faq.insuranceQ', aKey: 'faq.insuranceA' }
      ]
    },
    {
      id: 'general',
      titleKey: 'faq.category7Title',
      items: [
        { id: 'payment-secure', qKey: 'faq.paymentSecureQ', aKey: 'faq.paymentSecureA' },
        { id: 'rental-terms', qKey: 'faq.rentalTermsQ', aKey: 'faq.rentalTermsA' }
      ]
    }
  ], [])

  // Flatten all items for schema
  const allFaqItems = useMemo(() => {
    const list = []
    faqCategories.forEach(cat => {
      cat.items.forEach(item => {
        list.push({
          ...item,
          categoryId: cat.id,
          categoryTitle: t(cat.titleKey),
          question: t(item.qKey),
          answer: t(item.aKey)
        })
      })
    })
    return list
  }, [faqCategories, t])

  const q = query.trim()

  // Live search: keep categories, but only items matching the query
  const searchedCategories = useMemo(() => {
    if (!q) return faqCategories
    const needle = q.toLowerCase()
    return faqCategories
      .map(cat => ({
        ...cat,
        items: cat.items.filter(item =>
          t(item.qKey).toLowerCase().includes(needle) || t(item.aKey).toLowerCase().includes(needle)
        )
      }))
  }, [faqCategories, q, t])

  // Filter categories by active category selection
  const filteredCategories = useMemo(() => {
    const base = searchedCategories.filter(cat => cat.items.length > 0)
    if (activeCategory === 'all') return base
    return base.filter(cat => cat.id === activeCategory)
  }, [searchedCategories, activeCategory])

  const resultCount = filteredCategories.reduce((n, c) => n + c.items.length, 0)
  const countFor = (id) => id === 'all'
    ? searchedCategories.reduce((n, c) => n + c.items.length, 0)
    : (searchedCategories.find(c => c.id === id)?.items.length || 0)

  const toggleFaq = (id) => {
    setActiveFaq(prev => prev === id ? null : id)
  }

  // "/" focuses the search field
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey) return
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      e.preventDefault()
      searchRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const tabs = [{ id: 'all', titleKey: null }, ...faqCategories]
  let runningIndex = 0

  return (
    <>
      <SEO
        title={t('seo.faq.title')}
        description={t('seo.faq.description')}
        keywords={t('seo.faq.keywords')}
        schema={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "mainEntity": allFaqItems.map(item => ({
            "@type": "Question",
            "name": item.question,
            "acceptedAnswer": {
              "@type": "Answer",
              "text": item.answer
            }
          }))
        }}
      />

      <div className="min-h-screen overflow-x-clip bg-ink">
        {/* 01 — HERO with live search */}
        <PageHero
          variant="center"
          eyebrow={t('faqPage.eyebrow', 'Help center')}
          title={t('faq.heroTitle')}
          accent={[2]}
          subtitle={t('faq.heroSubtitle')}
          image="/images/faq-hero-desktop-new.webp"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 1, delay: 0.5, ease: EASE }}
            className="mx-auto mt-10 w-full max-w-2xl"
          >
            <label htmlFor="faq-search" className="sr-only">{t('faqPage.searchLabel', 'Search the FAQ')}</label>
            <div className="hw-glass group relative flex items-center gap-3 rounded-full border border-white/15 p-2 pl-5 shadow-[0_20px_60px_-20px_rgb(var(--brand)/0.6)] transition focus-within:border-brand-2/60">
              <svg className="h-5 w-5 shrink-0 text-brand-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                id="faq-search"
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('faqPage.searchPlaceholder', 'Search questions, e.g. deposit, cancel, driver')}
                className="min-w-0 flex-1 bg-transparent py-2.5 text-[15px] text-white placeholder:text-slate-400 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => { setQuery(''); searchRef.current?.focus() }}
                  className="shrink-0 rounded-full bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/20"
                >
                  {t('faqPage.clear', 'Clear search')}
                </button>
              ) : (
                <kbd className="mr-2 hidden h-8 min-w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 px-2 font-mono text-xs text-slate-300 sm:inline-flex">/</kbd>
              )}
            </div>
            <div className="mt-4 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
              <AnimatePresence mode="wait">
                <motion.span
                  key={resultCount}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="inline-block"
                >
                  {t('faqPage.results', '{{count}} answers', { count: resultCount })}
                </motion.span>
              </AnimatePresence>
            </div>
          </motion.div>
        </PageHero>

        {/* 02 — TABS + ACCORDION */}
        <section className="hw-paper relative text-slate-900 dark:text-white">
          <div className="hw-grid-dots-light pointer-events-none absolute inset-0 opacity-60 dark:opacity-0" />

          {/* Sticky tab rail with animated underline */}
          <div className="sticky top-14 z-30 border-b border-slate-200 bg-[#F4F6FB]/90 backdrop-blur-xl dark:border-white/10 dark:bg-[#0A1020]/90 lg:top-[76px]">
            <div className="mx-auto max-w-6xl px-5 sm:px-8">
              <LayoutGroup id="faq-tabs">
                <div role="tablist" aria-label={t('faqPage.indexLabel', 'Topics')} className="-mb-px flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {tabs.map((tab) => {
                    const isActive = activeCategory === tab.id
                    const count = countFor(tab.id)
                    const disabled = count === 0 && tab.id !== 'all'
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        disabled={disabled}
                        onClick={() => setActiveCategory(tab.id)}
                        className={`relative flex shrink-0 items-center gap-2 whitespace-nowrap px-3 py-4 text-sm font-semibold transition-colors sm:px-4 ${
                          isActive ? 'text-brand dark:text-brand-2' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        } disabled:cursor-not-allowed disabled:opacity-35`}
                      >
                        <CatIcon id={tab.id} />
                        <span>{tab.titleKey ? t(tab.titleKey) : t('faqPage.all', 'All topics')}</span>
                        <span className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${isActive ? 'bg-brand/10 dark:bg-brand-2/15' : 'bg-slate-200/70 dark:bg-white/10'}`}>
                          {count}
                        </span>
                        {isActive && (
                          <motion.span
                            layoutId="faq-tab-underline"
                            className="absolute inset-x-2 bottom-0 h-[3px] rounded-full bg-gradient-to-r from-brand to-brand-2"
                            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          />
                        )}
                      </button>
                    )
                  })}
                </div>
              </LayoutGroup>
            </div>
          </div>

          <div className="relative mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
            <AnimatePresence mode="wait">
              {filteredCategories.length === 0 ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.5, ease: EASE }}
                  className="mx-auto max-w-md py-16 text-center"
                >
                  <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-brand/20 bg-brand/[0.06] text-brand dark:text-brand-2">
                    <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
                      <circle cx="11" cy="11" r="7" />
                      <path d="m20 20-3.5-3.5M8.5 11h5" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-extrabold tracking-tight">{t('faqPage.noResults', 'No answers match "{{q}}".', { q })}</h3>
                  <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t('faqPage.noResultsHint', 'Try a shorter word or browse another topic.')}</p>
                  <button
                    type="button"
                    onClick={() => { setQuery(''); setActiveCategory('all') }}
                    className="mt-6 rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-600"
                  >
                    {t('faqPage.clear', 'Clear search')}
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key={activeCategory}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.5, ease: EASE }}
                  className="space-y-20"
                >
                  {filteredCategories.map((category) => {
                    const catIndex = faqCategories.findIndex(c => c.id === category.id) + 1
                    return (
                      <div key={category.id} className="grid gap-8 lg:grid-cols-[300px_1fr] lg:gap-14">
                        {/* Category heading column */}
                        <div className="lg:sticky lg:top-44 lg:self-start">
                          <MonoTag tone="light" index={String(catIndex).padStart(2, '0')}>
                            {t('faqPage.indexLabel', 'Topics')}
                          </MonoTag>
                          <div className="mt-5 flex items-center gap-4 lg:block">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-ink text-brand-2 shadow-[0_10px_30px_-10px_rgb(var(--brand)/0.7)] dark:bg-white/5 dark:ring-1 dark:ring-white/10 lg:mb-5">
                              <CatIcon id={category.id} className="h-5 w-5" />
                            </div>
                            <h2 className="text-[clamp(1.6rem,3vw,2.25rem)] font-extrabold leading-[1.02] tracking-[-0.035em]">
                              {t(category.titleKey)}
                            </h2>
                          </div>
                          <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                            {category.items.length} {category.items.length === 1 ? t('faq.topicSingular', 'Topic') : t('faq.topicPlural', 'Topics')}
                          </p>
                        </div>

                        {/* Accordion */}
                        <ul className="border-t border-slate-200 dark:border-white/10">
                          {category.items.map((item) => {
                            runningIndex += 1
                            const n = runningIndex
                            const isOpen = activeFaq === item.id
                            return (
                              <li key={item.id} className="relative border-b border-slate-200 dark:border-white/10">
                                <motion.span
                                  aria-hidden
                                  className="absolute -left-px top-0 h-full w-[3px] origin-top rounded-full bg-gradient-to-b from-brand to-brand-2"
                                  initial={false}
                                  animate={{ scaleY: isOpen ? 1 : 0 }}
                                  transition={{ duration: 0.6, ease: EASE }}
                                />
                                <button
                                  type="button"
                                  id={`faq-q-${item.id}`}
                                  aria-expanded={isOpen}
                                  aria-controls={`faq-a-${item.id}`}
                                  onClick={() => toggleFaq(item.id)}
                                  className="group flex w-full items-start gap-4 py-6 pl-4 pr-1 text-left sm:gap-6 sm:py-7 sm:pl-6"
                                >
                                  <span className={`mt-1 shrink-0 font-mono text-xs transition-colors ${isOpen ? 'text-brand dark:text-brand-2' : 'text-slate-400'}`}>
                                    {String(n).padStart(2, '0')}
                                  </span>
                                  <span className={`flex-1 text-[17px] font-bold leading-snug tracking-[-0.01em] transition-colors sm:text-xl ${isOpen ? 'text-slate-900 dark:text-white' : 'text-slate-700 group-hover:text-slate-900 dark:text-slate-300 dark:group-hover:text-white'}`}>
                                    <Highlight text={t(item.qKey)} q={q} />
                                  </span>
                                  <motion.span
                                    animate={{ rotate: isOpen ? 45 : 0 }}
                                    transition={{ duration: 0.5, ease: EASE }}
                                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                      isOpen
                                        ? 'border-brand bg-brand text-white'
                                        : 'border-slate-300 text-slate-500 group-hover:border-brand group-hover:text-brand dark:border-white/15 dark:text-slate-400'
                                    }`}
                                  >
                                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                                      <path d="M12 5v14M5 12h14" />
                                    </svg>
                                  </motion.span>
                                </button>
                                <AnimatePresence initial={false}>
                                  {isOpen && (
                                    <motion.div
                                      id={`faq-a-${item.id}`}
                                      role="region"
                                      aria-labelledby={`faq-q-${item.id}`}
                                      key="answer"
                                      initial={{ height: 0, opacity: 0 }}
                                      animate={{ height: 'auto', opacity: 1 }}
                                      exit={{ height: 0, opacity: 0 }}
                                      transition={{ height: { duration: 0.55, ease: EASE }, opacity: { duration: 0.35 } }}
                                      className="overflow-hidden"
                                    >
                                      <motion.p
                                        initial={{ y: -8 }}
                                        animate={{ y: 0 }}
                                        exit={{ y: -8 }}
                                        transition={{ duration: 0.5, ease: EASE }}
                                        className="max-w-2xl pb-8 pl-[3.25rem] pr-4 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300 sm:pl-[4.5rem] sm:text-base"
                                      >
                                        <Highlight text={t(item.aKey)} q={q} />
                                      </motion.p>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </li>
                            )
                          })}
                        </ul>
                      </div>
                    )
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* 03 — NIGHT SHIFT CTA */}
        <section className="relative overflow-hidden bg-ink py-24 text-white sm:py-32">
          <div className="hw-grid-dots absolute inset-0 opacity-30" />
          {/* light trails */}
          <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full opacity-70" viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden>
            <defs>
              <linearGradient id="faqTrail" x1="0" x2="1">
                <stop offset="0" stopColor="rgb(var(--brand))" stopOpacity="0" />
                <stop offset="0.5" stopColor="rgb(var(--brand-2))" />
                <stop offset="1" stopColor="rgb(var(--brand))" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[40, 80, 120].map((y, i) => (
              <motion.path
                key={y}
                d={`M0 ${y} C 300 ${y - 30}, 900 ${y + 30}, 1200 ${y - 10}`}
                stroke="url(#faqTrail)"
                strokeWidth={i === 1 ? 2 : 1}
                fill="none"
                initial={{ pathLength: 0, opacity: 0 }}
                whileInView={{ pathLength: 1, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 1.8, delay: i * 0.2, ease: EASE }}
              />
            ))}
          </svg>
          <div className="relative mx-auto grid max-w-6xl items-end gap-10 px-5 sm:px-8 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-brand-2">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-2 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-2" />
                </span>
                {t('faqPage.online', 'Support online')}
              </span>
              <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500">{t('faqPage.ctaEyebrow', 'Still stuck?')}</p>
              <WordReveal
                text={t('faqPage.ctaTitle', 'No answer here? Our night shift is awake.')}
                accent={[3]}
                className="mt-3 text-[clamp(2rem,5vw,4rem)] font-extrabold leading-[1] tracking-[-0.035em]"
              />
            </div>
            <Reveal delay={0.2}>
              <p className="text-base leading-relaxed text-slate-400">
                {t('faqPage.ctaText', 'Our multilingual team is ready 24/7 to resolve questions about payments, vehicle delivery or custom requirements.')}
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/contact"
                  className="group inline-flex items-center justify-center gap-2 rounded-full bg-brand px-6 py-3.5 font-bold text-white transition hover:bg-brand-600"
                >
                  {t('faqPage.ctaContact', 'Contact support')}
                  <svg className="h-4 w-4 transition-transform group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </Link>
                <Link
                  to="/cars"
                  className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.04] px-6 py-3.5 font-bold text-white transition hover:bg-white/10"
                >
                  {t('faqPage.ctaBrowse', 'Browse cars')}
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      </div>
    </>
  )
}

export default FAQ

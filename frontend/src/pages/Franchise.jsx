import { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence, LayoutGroup, useScroll, useSpring, useTransform } from 'framer-motion'
import SEO from '../components/SEO'
import { sendFranchiseApplication } from '../services/api'
import { PageHero, Reveal, WordReveal, MonoTag, MagneticButton, TiltCard, Parallax, CountUp } from '../components/ui/hw'

/* ---------- Inline SVG icon set (no emoji) ---------- */
const PATHS = {
  rocket: <><path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2" /><path d="M9 18 6 15c1-4 4-9.5 12-12 0 0 .5 7-12 12" /><circle cx="15" cy="9" r="1.6" /></>,
  signal: <><path d="M5 12a7 7 0 0 1 14 0M8 12a4 4 0 0 1 8 0" /><circle cx="12" cy="12" r="1.5" /><path d="M12 13.5V21" /></>,
  diamond: <><path d="M6 3h12l3 6-9 12L3 9l3-6Z" /><path d="M3 9h18M9 3l3 18 3-18" /></>,
  card: <><rect x="2.5" y="5" width="19" height="14" rx="2.5" /><path d="M2.5 9.5h19M6.5 15h4" /></>,
  chart: <><path d="M3 20h18M6 16l4-5 3 3 5-7" /><path d="M15 7h3v3" /></>,
  shield: <><path d="M12 2.5 4 5.5v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10v-6l-8-3Z" /><path d="m8.5 12 2.5 2.5 4.5-5" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></>,
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />,
  handshake: <><path d="m11 17 2 2a1.5 1.5 0 0 0 2-2l-3-3" /><path d="m14 14 2.5 2.5a1.5 1.5 0 0 0 2-2L13 9l-1.5 1.5a2 2 0 0 1-3-3L12 4l6 6 3-3M3 7l3 3-3 3 5 5" /></>,
  doc: <><path d="M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8l-5-5Z" /><path d="M14 3v5h5M8.5 13h7M8.5 17h5" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  plug: <><path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0V8ZM12 17v4" /></>,
  cap: <><path d="m2 9 10-5 10 5-10 5L2 9Z" /><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5M22 9v5" /></>,
  flag: <><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></>,
  plane: <path d="M21 15.5v-2l-7.5-4.5V4a1.5 1.5 0 0 0-3 0v5L3 13.5v2l7.5-2.25V18L8.5 19.5V21l3.5-1 3.5 1v-1.5L13.5 18v-4.75L21 15.5Z" />,
  api: <><path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  x: <path d="M18 6 6 18M6 6l12 12" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" /></>
}

function Icon({ name, className = 'h-5 w-5', strokeWidth = 1.8 }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {PATHS[name]}
    </svg>
  )
}

/* ---------- Signature: scroll-linked horizontal journey ---------- */
function Journey({ steps, t }) {
  const sectionRef = useRef(null)
  const trackRef = useRef(null)
  const [dims, setDims] = useState({ lg: false, dist: 0, vh: 0 })

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const measure = () => {
      const track = trackRef.current
      setDims({
        lg: mq.matches,
        dist: track ? Math.max(0, track.scrollWidth - window.innerWidth) : 0,
        vh: window.innerHeight
      })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [steps.length])

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] })
  const smooth = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.35 })
  const x = useTransform(smooth, (v) => -v * dims.dist)
  const carLeft = useTransform(smooth, [0, 1], ['0%', '100%'])

  return (
    <section
      ref={sectionRef}
      id="journey"
      className="relative bg-ink text-white"
      style={dims.lg ? { height: dims.dist + dims.vh } : undefined}
    >
      <div className="hw-grid-dots pointer-events-none absolute inset-0 opacity-25" />
      <div className={dims.lg ? 'sticky top-0 flex h-screen flex-col justify-center overflow-hidden' : 'relative py-24'}>
        <motion.div
          ref={trackRef}
          style={dims.lg ? { x } : undefined}
          className="relative flex flex-col gap-6 px-5 sm:px-8 lg:w-max lg:flex-row lg:items-stretch lg:gap-8 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))] lg:pr-[20vw]"
        >
          {/* intro panel */}
          <div className="flex flex-col justify-center lg:w-[min(36rem,42vw)] lg:shrink-0 lg:pr-10">
            <MonoTag index="03">{t('franchise.onboardingBadge', 'Onboarding Process')}</MonoTag>
            <WordReveal
              text={t('franchise.howItWorksTitle')}
              accent={[2]}
              className="mt-6 text-[clamp(2.4rem,5.5vw,5rem)] font-extrabold leading-[0.95] tracking-[-0.04em]"
            />
            <p className="mt-6 hidden items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400 lg:flex">
              <span className="h-px w-10 bg-brand-2" />
              {t('franchisePage.journeyHint', 'Keep scrolling to drive the route')}
            </p>
          </div>

          {/* step cards */}
          {steps.map((s, i) => (
            <Reveal key={s.step} delay={dims.lg ? 0 : i * 0.05} className="lg:w-[400px] lg:shrink-0">
              <article className="group relative flex h-full min-h-[300px] flex-col overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.03] p-7 transition-colors duration-500 hover:border-brand-2/40 hover:bg-white/[0.05] lg:min-h-[440px] lg:p-9">
                <span
                  aria-hidden
                  className="pointer-events-none absolute -right-4 -top-8 select-none text-[11rem] font-extrabold leading-none tracking-[-0.06em] text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.09)] transition-all duration-700 group-hover:[-webkit-text-stroke:1px_rgb(var(--brand-2)/0.35)]"
                >
                  {String(s.step).padStart(2, '0')}
                </span>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-2">
                    {t('franchise.stepPrefix', 'Step')} {String(s.step).padStart(2, '0')}
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500">
                    KM {String((s.step - 1) * 120).padStart(3, '0')}
                  </span>
                </div>
                <div className="mt-auto pt-16">
                  <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-white shadow-[0_15px_40px_-12px_rgb(var(--brand)/0.9)]">
                    <Icon name={s.icon} className="h-6 w-6" />
                  </div>
                  <h3 className="text-2xl font-extrabold leading-tight tracking-[-0.03em]">{s.title}</h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-slate-400">{s.desc}</p>
                </div>
              </article>
            </Reveal>
          ))}

          {/* finish card */}
          <Reveal className="lg:w-[400px] lg:shrink-0">
            <div className="relative flex h-full min-h-[260px] flex-col justify-end overflow-hidden rounded-[28px] bg-gradient-to-br from-brand to-brand-2 p-7 text-white lg:min-h-[440px] lg:p-9">
              <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.12)_0_2px,transparent_2px_28px)] opacity-60" />
              <div className="relative">
                <Icon name="flag" className="h-10 w-10" strokeWidth={2} />
                <h3 className="mt-6 text-3xl font-extrabold tracking-[-0.03em]">{t('franchisePage.finish', 'Fleet live')}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-white/85">
                  {t('franchisePage.finishText', 'From the first form to the first booking, your fleet joins the network.')}
                </p>
              </div>
            </div>
          </Reveal>
        </motion.div>

        {/* route progress: road with a moving car marker */}
        {dims.lg && (
          <div className="relative mx-auto mt-12 w-full max-w-7xl px-8">
            <div className="relative h-px w-full bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.25)_0_12px,transparent_12px_22px)]">
              <motion.div style={{ width: carLeft }} className="absolute left-0 top-0 h-px bg-gradient-to-r from-brand to-brand-2" />
              <motion.div style={{ left: carLeft }} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2">
                <span className="block h-3 w-3 rounded-full bg-brand-2 shadow-[0_0_20px_4px_rgb(var(--brand-2)/0.6)]" />
              </motion.div>
            </div>
            <div className="mt-4 flex justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500">
              {steps.map((s) => <span key={s.step}>{String(s.step).padStart(2, '0')}</span>)}
              <span className="text-brand-2">{t('franchisePage.finish', 'Fleet live')}</span>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

function Franchise() {
  const { t, i18n } = useTranslation()
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    companyName: '',
    location: '',
    fleetSize: '',
    privacyAccepted: false
  })

  const [loading, setLoading] = useState(false)
  const [submitSuccess, setSubmitSuccess] = useState(false)
  const [submitError, setSubmitError] = useState(null)

  // Quick fleet size pill options
  const fleetOptions = [
    { label: `1 - 10 ${t('franchise.vehiclesUnit', 'Vehicles')}`, value: '1-10' },
    { label: `10 - 25 ${t('franchise.vehiclesUnit', 'Vehicles')}`, value: '10-25' },
    { label: `25 - 50 ${t('franchise.vehiclesUnit', 'Vehicles')}`, value: '25-50' },
    { label: `50+ ${t('franchise.fleetUnit', 'Fleet')}`, value: '50+' },
  ]

  // Handle HTML5 validation messages
  const handleInvalid = (e) => {
    if (e.target.validity.valueMissing) {
      e.target.setCustomValidity(t('reservation.fillRequiredFields') || 'Lütfen bu alanı doldurun.')
    } else if (e.target.type === 'email' && (e.target.validity.typeMismatch || e.target.validity.patternMismatch)) {
      e.target.setCustomValidity(t('reservation.invalidEmail') || 'Geçerli bir e-posta adresi girin.')
    } else {
      e.target.setCustomValidity(t('reservation.fillRequiredFields') || 'Lütfen bu alanı doldurun.')
    }
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
    if (submitSuccess) setSubmitSuccess(false)
    if (submitError) setSubmitError(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setSubmitSuccess(false)
    setSubmitError(null)

    try {
      const response = await sendFranchiseApplication({
        ...formData,
        language: i18n.language
      })

      if (response && response.success) {
        setSubmitSuccess(true)
        setFormData({
          fullName: '',
          email: '',
          companyName: '',
          location: '',
          fleetSize: '',
          privacyAccepted: false
        })
      } else {
        setSubmitError(response?.message || t('common.error', 'An error occurred.'))
      }
    } catch (error) {
      console.error('Error:', error)
      setSubmitError(t('contact.connectionError', 'A connection error occurred. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  // Business Model Features Data
  const businessModels = [
    { title: t('franchise.businessModel1'), icon: 'rocket', tag: t('franchise.tagTurnkeyTech', 'Turnkey Tech') },
    { title: t('franchise.businessModel2'), icon: 'signal', tag: t('franchise.tagFlightSync', 'Flight Sync') },
    { title: t('franchise.businessModel3'), icon: 'diamond', tag: t('franchise.tagZeroDeskQueue', 'Zero Desk Queue') },
    { title: t('franchise.businessModel4'), icon: 'card', tag: t('franchise.tagInstantPayout', 'Instant Payout') },
    { title: t('franchise.businessModel5'), icon: 'chart', tag: t('franchise.tagDynamicPricing', 'Dynamic Pricing') },
    { title: t('franchise.businessModel6'), icon: 'shield', tag: t('franchise.tagGlobalBrand', 'Global Brand') },
  ]

  // Key Features Data
  const whyPartnerFeatures = [
    { title: t('franchise.feature1Title'), desc: t('franchise.feature1Description'), icon: 'globe' },
    { title: t('franchise.feature2Title'), desc: t('franchise.feature2Description'), icon: 'bolt' },
    { title: t('franchise.feature3Title'), desc: t('franchise.feature3Description'), icon: 'chart' },
    { title: t('franchise.feature4Title'), desc: t('franchise.feature4Description'), icon: 'handshake' },
    { title: t('franchise.feature5Title'), desc: t('franchise.feature5Description'), icon: 'shield' },
  ]

  // Roadmap Steps
  const roadmapSteps = [
    { step: 1, title: t('franchise.step1Title'), desc: t('franchise.step1Description'), icon: 'doc' },
    { step: 2, title: t('franchise.step2Title'), desc: t('franchise.step2Description'), icon: 'search' },
    { step: 3, title: t('franchise.step3Title'), desc: t('franchise.step3Description'), icon: 'plug' },
    { step: 4, title: t('franchise.step4Title'), desc: t('franchise.step4Description'), icon: 'cap' },
    { step: 5, title: t('franchise.step5Title'), desc: t('franchise.step5Description'), icon: 'rocket' },
  ]

  // Offers Data
  const offersList = [
    t('franchise.offer1'),
    t('franchise.offer2'),
    t('franchise.offer3'),
    t('franchise.offer4'),
    t('franchise.offer5'),
    t('franchise.offer6'),
    t('franchise.offer7'),
  ]

  // Requirements Data
  const basicRequirementsList = [
    t('franchise.basicRequirement1'),
    t('franchise.basicRequirement2'),
    t('franchise.basicRequirement3'),
    t('franchise.basicRequirement4'),
    t('franchise.basicRequirement5'),
  ]

  // FAQ List
  const faqItems = [
    { id: 'exclusive', q: t('franchise.faq1Question'), a: t('franchise.faq1Answer') },
    { id: 'xml', q: t('franchise.faq2Question'), a: t('franchise.faq2Answer') },
    { id: 'payments', q: t('franchise.faq3Question'), a: t('franchise.faq3Answer') },
    { id: 'timeline', q: t('franchise.faq4Question'), a: t('franchise.faq4Answer') },
  ]

  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

  const metrics = [
    { value: <CountUp to={40} suffix="+" />, title: t('franchise.metricHubsTitle', 'Premier Hubs'), sub: t('franchise.metricHubsSub', 'Curbside Handover') },
    { value: <CountUp to={250} suffix="K+" />, title: t('franchise.metricTravelersTitle', 'Global Travelers'), sub: t('franchise.metricTravelersSub', 'Verified Demand') },
    { value: <span>0€</span>, title: t('franchise.metricFeeTitle', 'Zero Franchise Fee'), sub: t('franchise.metricFeeSub', '100% Performance Model') },
    { value: <span>24/7</span>, title: t('franchise.metricTelematicsTitle', 'Live Telematics'), sub: t('franchise.metricTelematicsSub', 'Flight Tail Sync') },
  ]

  const inputCls = 'w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5 text-[15px] text-white placeholder:text-slate-500 transition focus:border-brand-2/60 focus:bg-white/[0.07] focus:outline-none focus:ring-4 focus:ring-brand/20'
  const labelCls = 'mb-2 block font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400'

  return (
    <>
      <SEO
        title={t('seo.franchise.title')}
        description={t('seo.franchise.description')}
        keywords={t('seo.franchise.keywords')}
      />

      <div className="min-h-screen overflow-x-clip bg-ink text-slate-900 dark:text-slate-100">
        {/* 01 — SPLIT HERO */}
        <PageHero
          variant="split"
          eyebrow={t('franchisePage.eyebrow', 'Partner program')}
          title={t('franchise.heroTitle')}
          accent={[2]}
          subtitle={t('franchise.heroSubtitle')}
          image="/images/franchise-hero-desktop-new.webp"
        >
          <Reveal delay={0.4}>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-500">{t('franchise.heroDescription')}</p>
          </Reveal>
          <Reveal delay={0.5} className="mt-9 flex flex-col gap-3 sm:flex-row">
            <MagneticButton
              onClick={() => scrollTo('application-form')}
              className="group inline-flex items-center justify-center gap-3 rounded-full bg-brand px-7 py-4 font-bold text-white shadow-[0_20px_50px_-15px_rgb(var(--brand)/0.9)] transition-colors hover:bg-brand-600"
            >
              {t('franchise.applyNow')}
              <Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-1" strokeWidth={2.4} />
            </MagneticButton>
            <button
              type="button"
              onClick={() => scrollTo('business-model')}
              className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.04] px-7 py-4 font-bold text-white transition hover:bg-white/10"
            >
              {t('franchise.exploreBusinessModel', 'Explore Business Model')}
            </button>
          </Reveal>
        </PageHero>

        {/* 02 — METRICS: oversized counters */}
        <section className="relative border-y border-white/10 bg-ink text-white">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="flex items-center gap-4 border-b border-white/10 py-5">
              <MonoTag index="01">{t('franchisePage.metricsEyebrow', 'By the numbers')}</MonoTag>
              <span className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
            </div>
            <dl className="grid grid-cols-2 lg:grid-cols-4">
              {metrics.map((m, i) => (
                <Reveal
                  key={m.title}
                  delay={i * 0.08}
                  className={`py-8 sm:py-10 ${i % 2 === 1 ? 'border-l border-white/10 pl-4 sm:pl-8' : 'pr-3'} ${i > 1 ? 'border-t border-white/10 lg:border-t-0' : ''} ${i === 2 ? 'lg:border-l lg:pl-8' : ''}`}
                >
                  <dd className="text-[clamp(2.4rem,6vw,4.75rem)] font-extrabold leading-none tracking-[-0.05em]">
                    <span className="hw-gradient-text">{m.value}</span>
                  </dd>
                  <dt className="mt-4 text-sm font-bold">{m.title}</dt>
                  <dd className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500">{m.sub}</dd>
                </Reveal>
              ))}
            </dl>
          </div>
        </section>

        {/* 03 — INTRODUCTION (paper, editorial) */}
        <section className="hw-paper relative py-24 sm:py-32">
          <div className="hw-grid-dots-light pointer-events-none absolute inset-0 opacity-60 dark:opacity-0" />
          <div className="relative mx-auto grid max-w-7xl gap-14 px-5 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:items-center">
            <div>
              <MonoTag tone="light" index="02">{t('franchise.strategicExpansionBadge', 'Strategic Expansion')}</MonoTag>
              <WordReveal
                text={t('franchise.introductionTitle')}
                accent={[0]}
                className="mt-6 text-[clamp(2.2rem,5vw,4.25rem)] font-extrabold leading-[0.98] tracking-[-0.04em] text-slate-900 dark:text-white"
              />
              <Reveal delay={0.15}>
                <p className="mt-8 text-lg leading-relaxed text-slate-700 dark:text-slate-200">{t('franchise.introductionText1')}</p>
                <p className="mt-5 text-base leading-relaxed text-slate-500 dark:text-slate-400">{t('franchise.introductionText2')}</p>
              </Reveal>
              <div className="mt-10 grid gap-px overflow-hidden rounded-3xl border border-slate-200 bg-slate-200 dark:border-white/10 dark:bg-white/10 sm:grid-cols-2">
                {[
                  { icon: 'plane', title: t('franchise.callout1Title', 'Curbside Handover'), desc: t('franchise.callout1Desc', 'Terminal gate customer meetings without desk rental overheads.') },
                  { icon: 'api', title: t('franchise.callout2Title', 'Full Telematics API'), desc: t('franchise.callout2Desc', 'Real-time reservation dispatch, flight delay tracking and instant check-in.') }
                ].map((c, i) => (
                  <Reveal key={c.title} delay={0.2 + i * 0.1} className="bg-white p-6 dark:bg-[#0D1428]">
                    <Icon name={c.icon} className="h-6 w-6 text-brand dark:text-brand-2" />
                    <h4 className="mt-4 font-bold text-slate-900 dark:text-white">{c.title}</h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{c.desc}</p>
                  </Reveal>
                ))}
              </div>
            </div>

            <Reveal delay={0.1} className="relative">
              <Parallax src="/images/franchise/office.webp" alt="" amount={60} className="aspect-[4/5] rounded-[32px] sm:aspect-[5/5]" />
              <div className="absolute inset-x-4 bottom-4 rounded-3xl hw-glass bg-ink/60 p-5 text-white sm:inset-x-6 sm:bottom-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-2">{t('franchise.overlayBadge', 'Fleet Hub Standard')}</div>
                    <div className="mt-1.5 font-bold leading-snug">{t('franchise.overlayTitle', 'Centralized Dispatch & VIP Curbside Protocol')}</div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-brand-2/30 bg-brand-2/10 px-2.5 py-1 text-[11px] font-bold text-brand-2">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-2" />
                    {t('franchise.overlayStatus', 'Active 24/7')}
                  </span>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 04 — SIGNATURE: horizontal journey */}
        <Journey steps={roadmapSteps} t={t} />

        {/* 05 — WHY PARTNER (paper, hover-fill rows) */}
        <section className="hw-paper relative py-24 sm:py-32">
          <div className="relative mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.85fr_1.15fr]">
            <div className="lg:sticky lg:top-32 lg:self-start">
              <MonoTag tone="light" index="04">{t('franchise.competitiveEdgeBadge', 'Unrivaled Competitive Edge')}</MonoTag>
              <WordReveal
                text={t('franchise.whyPartnerTitle')}
                accent={[3, 4]}
                className="mt-6 text-[clamp(2.2rem,4.5vw,3.75rem)] font-extrabold leading-[1] tracking-[-0.04em] text-slate-900 dark:text-white"
              />
              <Reveal delay={0.2} className="mt-10 rounded-3xl bg-ink p-7 text-white">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-2/15 text-brand-2"><Icon name="bolt" /></span>
                  <h3 className="text-lg font-extrabold">{t('franchise.instantLaunchTitle', 'Instant Launch')}</h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-400">
                  {t('franchise.instantLaunchDesc', 'Your fleet is active across global booking distribution within 48 hours of verification.')}
                </p>
                <button
                  type="button"
                  onClick={() => scrollTo('application-form')}
                  className="group mt-6 inline-flex items-center gap-2 text-sm font-bold text-brand-2"
                >
                  {t('franchise.applyNow')}
                  <Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-1" strokeWidth={2.4} />
                </button>
              </Reveal>
            </div>

            <ol className="border-t border-slate-200 dark:border-white/10">
              {whyPartnerFeatures.map((f, i) => (
                <Reveal as="li" key={f.title} delay={i * 0.06} className="group relative overflow-hidden border-b border-slate-200 dark:border-white/10">
                  <span aria-hidden className="absolute inset-0 origin-left scale-x-0 bg-ink transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100 dark:bg-white/[0.04]" />
                  <div className="relative grid grid-cols-[auto_1fr] gap-5 px-2 py-8 sm:grid-cols-[auto_auto_1fr] sm:gap-8 sm:px-5">
                    <span className="font-mono text-xs text-slate-400 transition-colors group-hover:text-brand-2">{String(i + 1).padStart(2, '0')}</span>
                    <span className="hidden h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 text-brand transition-colors group-hover:border-white/10 group-hover:text-brand-2 dark:border-white/10 dark:text-brand-2 sm:flex">
                      <Icon name={f.icon} />
                    </span>
                    <div>
                      <h3 className="text-xl font-extrabold tracking-[-0.02em] text-slate-900 transition-colors group-hover:text-white dark:text-white">{f.title}</h3>
                      <p className="mt-2 text-[15px] leading-relaxed text-slate-500 transition-colors group-hover:text-slate-400 dark:text-slate-400">{f.desc}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* 06 — BUSINESS MODEL (dark, tilt cards) */}
        <section id="business-model" className="relative overflow-hidden bg-ink py-24 text-white sm:py-32">
          <div className="pointer-events-none absolute -right-40 top-10 h-[480px] w-[480px] rounded-full bg-brand/25 blur-[150px]" />
          <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <MonoTag index="05">{t('franchise.architectureBadge', 'Architecture & Economics')}</MonoTag>
                <WordReveal
                  text={t('franchise.businessModelTitle')}
                  accent={[2]}
                  className="mt-6 text-[clamp(2.2rem,5vw,4.25rem)] font-extrabold leading-[0.98] tracking-[-0.04em]"
                />
              </div>
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500">{t('franchise.hwrentalStandard', 'HW Rental Standard')}</span>
            </div>
            <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {businessModels.map((m, i) => (
                <Reveal key={m.tag} delay={(i % 3) * 0.08}>
                  <TiltCard className="h-full rounded-[28px] border border-white/10 bg-white/[0.03] p-7">
                    <div className="flex items-center justify-between">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.06] text-brand-2 ring-1 ring-white/10">
                        <Icon name={m.icon} />
                      </span>
                      <span className="rounded-full border border-brand-2/25 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-brand-2">{m.tag}</span>
                    </div>
                    <p className="mt-10 text-lg font-bold leading-snug">{m.title}</p>
                    <span className="mt-6 block font-mono text-[11px] text-slate-600">/{String(i + 1).padStart(2, '0')}</span>
                  </TiltCard>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* 07 — OFFERS / REQUIREMENTS + PARTNER Q&A (paper) */}
        <section className="hw-paper relative py-24 sm:py-32">
          <div className="hw-grid-dots-light pointer-events-none absolute inset-0 opacity-60 dark:opacity-0" />
          <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
            <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
              <Reveal className="rounded-[28px] border border-slate-200 bg-white p-7 dark:border-white/10 dark:bg-white/[0.03] sm:p-10">
                <MonoTag tone="light">{t('franchisePage.offersEyebrow', 'What you get')}</MonoTag>
                <h2 className="mt-5 text-3xl font-extrabold tracking-[-0.03em] text-slate-900 dark:text-white">{t('franchise.whatWeOfferTitle')}</h2>
                <ul className="mt-8 grid gap-x-8 gap-y-4 sm:grid-cols-2">
                  {offersList.map((o) => (
                    <li key={o} className="flex items-start gap-3 text-[15px] text-slate-600 dark:text-slate-300">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                        <Icon name="check" className="h-3 w-3" strokeWidth={3} />
                      </span>
                      {o}
                    </li>
                  ))}
                </ul>
              </Reveal>
              <Reveal delay={0.1} className="rounded-[28px] bg-ink p-7 text-white sm:p-10">
                <MonoTag>{t('franchisePage.requirementsEyebrow', 'What we need')}</MonoTag>
                <h2 className="mt-5 text-3xl font-extrabold tracking-[-0.03em]">{t('franchise.basicRequirementsTitle')}</h2>
                <ol className="mt-8 space-y-4">
                  {basicRequirementsList.map((r, i) => (
                    <li key={r} className="flex items-start gap-4 border-b border-white/10 pb-4 text-[15px] text-slate-300 last:border-0 last:pb-0">
                      <span className="font-mono text-xs text-brand-2">{String(i + 1).padStart(2, '0')}</span>
                      {r}
                    </li>
                  ))}
                </ol>
              </Reveal>
            </div>

            <div className="mt-24">
              <MonoTag tone="light" index="06">{t('franchise.partnerInquiriesBadge', 'Partner Inquiries')}</MonoTag>
              <WordReveal
                text={t('franchise.faqTitle')}
                accent={[2]}
                className="mt-6 text-[clamp(2rem,4vw,3.25rem)] font-extrabold leading-[1] tracking-[-0.04em] text-slate-900 dark:text-white"
              />
              <div className="mt-10 grid gap-px overflow-hidden rounded-[28px] border border-slate-200 bg-slate-200 dark:border-white/10 dark:bg-white/10 md:grid-cols-2">
                {faqItems.map((f, i) => (
                  <Reveal key={f.id} delay={i * 0.06} className="bg-[#F4F6FB] p-7 dark:bg-[#0A1020] sm:p-9">
                    <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand dark:text-brand-2">Q{String(i + 1).padStart(2, '0')}</span>
                    <h3 className="mt-3 text-lg font-extrabold leading-snug text-slate-900 dark:text-white">{f.q}</h3>
                    <p className="mt-3 text-[15px] leading-relaxed text-slate-500 dark:text-slate-400">{f.a}</p>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 08 — APPLICATION FORM (glass panel on night) */}
        <section id="application-form" className="relative scroll-mt-20 overflow-hidden bg-ink py-24 text-white sm:py-32">
          <div className="hw-grid-dots pointer-events-none absolute inset-0 opacity-25" />
          <div className="pointer-events-none absolute -left-40 bottom-0 h-[520px] w-[520px] rounded-full bg-brand/30 blur-[160px]" />
          <div className="pointer-events-none absolute -right-20 top-10 h-[360px] w-[360px] rounded-full bg-brand-2/15 blur-[140px]" />

          <div className="relative mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
            <div className="lg:pt-6">
              <MonoTag index="07">{t('franchise.globalPartnerDeskBadge', 'Global Partner Desk')}</MonoTag>
              <WordReveal
                text={t('franchise.applicationFormTitle')}
                accent={[1]}
                className="mt-6 text-[clamp(2.2rem,4.5vw,3.75rem)] font-extrabold leading-[1] tracking-[-0.04em]"
              />
              <Reveal delay={0.15}>
                <p className="mt-6 max-w-md text-base leading-relaxed text-slate-400">
                  {t('franchise.formSubtitle', 'Connect your fleet to our global booking infrastructure and capture high-margin airport travelers with zero upfront software fee.')}
                </p>
                <ul className="mt-8 space-y-3">
                  {[
                    t('franchise.formBullet1', 'Zero Franchise / Entry Fee'),
                    t('franchise.formBullet2', 'Weekly Automated Direct Payouts'),
                    t('franchise.formBullet3', '24/7 Dedicated Partner Dispatch Desk')
                  ].map((b) => (
                    <li key={b} className="flex items-center gap-3 text-sm font-semibold text-slate-200">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-2/15 text-brand-2">
                        <Icon name="check" className="h-3.5 w-3.5" strokeWidth={3} />
                      </span>
                      {b}
                    </li>
                  ))}
                </ul>
                <p className="mt-10 flex flex-wrap items-center gap-2 text-sm text-slate-400">
                  <Icon name="mail" className="h-4 w-4 text-brand-2" />
                  {t('franchise.directInquiries', 'Direct Partner Inquiries:')}
                  <a href="mailto:info@hwrental.com" className="font-bold text-white underline decoration-brand-2/50 underline-offset-4 hover:decoration-brand-2">info@hwrental.com</a>
                </p>
              </Reveal>
            </div>

            <Reveal delay={0.1}>
              <div className="hw-glass rounded-[32px] p-6 shadow-[0_40px_120px_-40px_rgb(var(--brand)/0.6)] sm:p-9">
                <form onSubmit={handleSubmit} className="space-y-6">
                  <AnimatePresence>
                    {submitSuccess && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-5 text-sm font-semibold text-emerald-300"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                          <Icon name="check" className="h-4 w-4" strokeWidth={3} />
                        </span>
                        <div>
                          <div>{t('franchise.applicationSuccess') || 'Başvurunuz başarıyla alındı!'}</div>
                          <div className="mt-0.5 text-xs font-normal text-emerald-300/80">
                            {t('franchise.applicationSuccessSubtitle', 'Our fleet partnership director will review your dossier within 24 hours.')}
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {submitError && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-semibold text-red-300"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-500 text-white">
                          <Icon name="x" className="h-4 w-4" strokeWidth={3} />
                        </span>
                        <span>{submitError}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Fleet Size Selector Chips */}
                  <div>
                    <span className={labelCls}>{t('franchise.formFleetSize')} *</span>
                    <LayoutGroup id="fleet-size">
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {fleetOptions.map((opt, idx) => {
                          const active = formData.fleetSize === opt.value
                          return (
                            <button
                              key={idx}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setFormData(prev => ({ ...prev, fleetSize: opt.value }))}
                              className={`relative rounded-2xl border px-3 py-3 text-center text-xs font-bold transition-colors ${
                                active ? 'border-transparent text-white' : 'border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                              }`}
                            >
                              {active && (
                                <motion.span
                                  layoutId="fleet-size-pill"
                                  className="absolute inset-0 rounded-2xl bg-gradient-to-r from-brand to-brand-2"
                                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                                />
                              )}
                              <span className="relative">{opt.label}</span>
                            </button>
                          )
                        })}
                      </div>
                    </LayoutGroup>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="fullName" className={labelCls}>{t('franchise.formFullName')} *</label>
                      <input
                        type="text"
                        id="fullName"
                        name="fullName"
                        value={formData.fullName}
                        onChange={handleChange}
                        onInvalid={handleInvalid}
                        onInput={(e) => e.target.setCustomValidity('')}
                        required
                        placeholder={t('franchise.placeholderFullName')}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label htmlFor="email" className={labelCls}>{t('franchise.formEmail')} *</label>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        onInvalid={handleInvalid}
                        onInput={(e) => e.target.setCustomValidity('')}
                        required
                        placeholder={t('franchise.placeholderEmail')}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label htmlFor="companyName" className={labelCls}>{t('franchise.formCompanyName')} *</label>
                      <input
                        type="text"
                        id="companyName"
                        name="companyName"
                        value={formData.companyName}
                        onChange={handleChange}
                        onInvalid={handleInvalid}
                        onInput={(e) => e.target.setCustomValidity('')}
                        required
                        placeholder={t('franchise.placeholderCompanyName')}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label htmlFor="location" className={labelCls}>{t('franchise.formLocation')} *</label>
                      <input
                        type="text"
                        id="location"
                        name="location"
                        value={formData.location}
                        onChange={handleChange}
                        onInvalid={handleInvalid}
                        onInput={(e) => e.target.setCustomValidity('')}
                        required
                        placeholder={t('franchise.placeholderLocation')}
                        className={inputCls}
                      />
                    </div>
                  </div>

                  {/* Privacy Checkbox */}
                  <label className="flex cursor-pointer select-none items-start gap-3 text-sm leading-relaxed text-slate-400">
                    <input
                      type="checkbox"
                      name="privacyAccepted"
                      checked={formData.privacyAccepted}
                      onChange={handleChange}
                      required
                      onInvalid={handleInvalid}
                      onInput={(e) => e.target.setCustomValidity('')}
                      className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-white/20 bg-white/5 accent-brand"
                    />
                    <span>
                      {t('franchise.formPrivacyAccept')}{' '}
                      <Link to="/privacy" className="font-semibold text-brand-2 underline underline-offset-4 transition-colors hover:text-white">
                        {t('franchise.privacyPolicy')}
                      </Link>{' '}
                      *
                    </span>
                  </label>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="group flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-brand text-base font-bold text-white shadow-[0_20px_50px_-15px_rgb(var(--brand)/0.9)] transition hover:bg-brand-600 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <svg className="h-5 w-5 animate-spin text-white" viewBox="0 0 24 24" fill="none" aria-hidden>
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                        </svg>
                        <span>{t('franchise.submitting') || 'İşleniyor...'}</span>
                      </>
                    ) : (
                      <>
                        <span>{t('franchise.submitApplication')}</span>
                        <Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-1" strokeWidth={2.4} />
                      </>
                    )}
                  </button>
                </form>
              </div>
            </Reveal>
          </div>
        </section>
      </div>
    </>
  )
}

export default Franchise

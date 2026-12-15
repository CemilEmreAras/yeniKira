import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LANGS } from '../seo/langs'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence, useInView, useScroll, useSpring, useTransform } from 'framer-motion'
import SEO from '../components/SEO'
import { EASE, Reveal, WordReveal, MonoTag, RoadLine, MagneticButton, Marquee, TiltCard, CountUp, PageHero } from '../components/ui/hw'

/* ---------- inline icons ---------- */
const Svg = ({ children, className = 'h-5 w-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
)
const ICONS = [
  <Svg key="0"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="M9 12l2 2 4-4" /></Svg>,
  <Svg key="1"><rect x="2" y="4" width="20" height="16" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></Svg>,
  <Svg key="2"><circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></Svg>,
  <Svg key="3"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></Svg>,
  <Svg key="4"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></Svg>,
  <Svg key="5"><polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" /></Svg>,
]
const ArrowRight = ({ className = 'h-4 w-4' }) => (
  <Svg className={className}><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></Svg>
)

const pad = (n) => String(n).padStart(2, '0')
const lastWords = (s, n = 1) => {
  const len = String(s || '').split(' ').length
  return Array.from({ length: Math.min(n, len) }, (_, i) => len - 1 - i)
}

/* ---------- Stats: speedometer gauges ---------- */
function Gauge({ fill = 0.5 }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-60px' })
  return (
    <svg ref={ref} viewBox="0 0 120 66" className="h-auto w-full max-w-[150px]" aria-hidden>
      <path d="M10 60 A50 50 0 0 1 110 60" stroke="rgba(255,255,255,0.08)" strokeWidth="6" fill="none" strokeLinecap="round" />
      <motion.path
        d="M10 60 A50 50 0 0 1 110 60"
        stroke="url(#hwgauge)"
        strokeWidth="6"
        fill="none"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={inView ? { pathLength: fill } : {}}
        transition={{ duration: 1.8, ease: EASE, delay: 0.15 }}
      />
      <motion.line
        x1="60" y1="60" x2="60" y2="22"
        stroke="white" strokeWidth="2" strokeLinecap="round"
        style={{ originX: 0.5, originY: 1 }}
        initial={{ rotate: -90 }}
        animate={inView ? { rotate: -90 + 180 * fill } : {}}
        transition={{ duration: 1.8, ease: EASE, delay: 0.15 }}
      />
      <circle cx="60" cy="60" r="4" fill="rgb(var(--brand-2))" />
      <defs>
        <linearGradient id="hwgauge" x1="0" y1="0" x2="120" y2="0" gradientUnits="userSpaceOnUse">
          <stop stopColor="rgb(var(--brand))" />
          <stop offset="1" stopColor="rgb(var(--brand-2))" />
        </linearGradient>
      </defs>
    </svg>
  )
}

/* ---------- Values: one chapter ---------- */
function Chapter({ index, item, isActive, onActive, last, t }) {
  const ref = useRef(null)
  const inView = useInView(ref, { margin: '-45% 0px -45% 0px' })
  useEffect(() => { if (inView) onActive(index) }, [inView, index, onActive])
  return (
    <div ref={ref} className="grid grid-cols-[40px_1fr] gap-4 sm:grid-cols-[52px_1fr] sm:gap-7">
      <div className="flex flex-col items-center">
        <motion.div
          animate={{ scale: isActive ? 1 : 0.86 }}
          transition={{ duration: 0.5, ease: EASE }}
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-bold transition-colors duration-500 sm:h-[52px] sm:w-[52px] sm:text-sm ${
            isActive ? 'border-brand-2 bg-brand text-white shadow-[0_0_30px_rgb(var(--brand)/0.6)]' : 'border-white/15 bg-ink-800 text-slate-400'
          }`}
        >
          {pad(index + 1)}
        </motion.div>
        {!last && <RoadLine height={220} className="mt-3 h-[200px] sm:h-[220px]" />}
      </div>
      <div className={`min-h-[200px] pb-12 pt-1 transition-opacity duration-500 sm:min-h-[220px] ${isActive ? 'opacity-100' : 'opacity-35'}`}>
        <div className="flex flex-wrap items-center gap-3">
          <span className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors duration-500 ${isActive ? 'border-brand-2/40 bg-brand-2/10 text-brand-2' : 'border-white/10 text-slate-500'}`}>
            {ICONS[index]}
          </span>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-2">{t(item.tagKey)}</span>
        </div>
        <h3 className="mt-4 text-[clamp(1.5rem,3vw,2.25rem)] font-extrabold leading-[1.05] tracking-[-0.03em]">{t(item.titleKey)}</h3>
        <p className="mt-3 max-w-md text-base leading-relaxed text-slate-400">{t(item.descKey)}</p>
      </div>
    </div>
  )
}

/* ---------- Values: sticky road storytelling (signature) ---------- */
function ValuesRoad({ items, t }) {
  const ref = useRef(null)
  const [active, setActive] = useState(0)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start center', 'end center'] })
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 24 })
  const carX = useTransform(p, [0, 1], ['-22%', '22%'])
  const carScale = useTransform(p, [0, 0.5, 1], [0.92, 1.05, 0.96])
  const laneX = useTransform(p, [0, 1], ['0%', '-50%'])
  const km = useTransform(p, (v) => `${String(Math.round(v * 600)).padStart(3, '0')} km`)
  const item = items[active]

  return (
    <div ref={ref} className="relative grid gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
      {/* sticky visual */}
      <div className="lg:sticky lg:top-24 lg:h-[calc(100vh-8rem)] lg:min-h-[520px] lg:self-start">
        <div className="relative flex h-full flex-col overflow-hidden rounded-[32px] border border-white/10 bg-gradient-to-b from-ink-800 to-ink p-5 sm:p-8">
          <div className="hw-grid-dots absolute inset-0 opacity-30" />
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand/30 blur-[100px]" />

          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500">{t('aboutX.chapter')}</div>
              <div className="relative mt-1 h-[clamp(4rem,9vw,7rem)] overflow-hidden">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div
                    key={active}
                    initial={{ y: '100%', opacity: 0 }}
                    animate={{ y: '0%', opacity: 1 }}
                    exit={{ y: '-100%', opacity: 0 }}
                    transition={{ duration: 0.6, ease: EASE }}
                    className="hw-gradient-text text-[clamp(4rem,9vw,7rem)] font-extrabold leading-none tracking-[-0.05em]"
                  >
                    {pad(active + 1)}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
            <div className="text-right">
              <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500">{t('aboutX.milestone')}</div>
              <motion.div className="mt-2 font-mono text-lg font-bold text-white sm:text-xl">{km}</motion.div>
              <div className="mt-1 font-mono text-xs text-slate-500">/ {pad(items.length)}</div>
            </div>
          </div>

          {/* car on the road */}
          <div className="relative mt-6 flex flex-1 items-end">
            <div className="absolute inset-x-0 bottom-[14%] h-px bg-white/10" />
            <div className="absolute inset-x-0 bottom-[9%] overflow-hidden">
              <motion.div style={{ x: laneX }} className="flex w-[200%] gap-6">
                {Array.from({ length: 24 }).map((_, i) => (
                  <span key={i} className="h-[3px] flex-1 rounded-full bg-brand-2/50" />
                ))}
              </motion.div>
            </div>
            <motion.img
              src="/images/about-hero-car.webp"
              alt={t('about.certifiedFleet')}
              loading="lazy"
              style={{ x: carX, scale: carScale }}
              className="relative mx-auto w-[88%] max-w-[560px] object-contain drop-shadow-[0_30px_40px_rgba(0,0,0,0.6)]"
            />
          </div>

          <div className="relative mt-6 min-h-[64px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.4, ease: EASE }}
              >
                <div className="text-lg font-bold text-white sm:text-xl">{t(item.titleKey)}</div>
                <div className="mt-1 font-mono text-[11px] uppercase tracking-[0.2em] text-brand-2">{t(item.tagKey)}</div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="relative mt-5 h-1 overflow-hidden rounded-full bg-white/10">
            <motion.div style={{ scaleX: p }} className="absolute inset-0 origin-left rounded-full bg-gradient-to-r from-brand to-brand-2" />
          </div>
        </div>
      </div>

      {/* chapters */}
      <div className="lg:pt-[12vh]">
        {items.map((it, i) => (
          <Chapter key={it.titleKey} index={i} item={it} isActive={active === i} onActive={setActive} last={i === items.length - 1} t={t} />
        ))}
      </div>
    </div>
  )
}

/* ---------- CTA headlight streaks ---------- */
const STREAKS = [
  { top: '18%', w: '40%', d: 3.2, delay: 0 },
  { top: '34%', w: '25%', d: 2.4, delay: 1.1 },
  { top: '58%', w: '55%', d: 4.1, delay: 0.5 },
  { top: '72%', w: '30%', d: 2.8, delay: 1.8 },
  { top: '86%', w: '45%', d: 3.6, delay: 0.9 },
]

function About() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  const stats = [
    { to: 40, suffix: '+', fill: 0.4, label: t('about.statCountries', 'Countries Covered'), detail: t('about.statCountriesDetail', 'Global Network') },
    { to: 500, suffix: '+', fill: 0.72, label: t('about.statHubs', 'Airport & City Hubs'), detail: t('about.statHubsDetail', 'Express Terminals') },
    { to: 99, suffix: '.4%', fill: 0.994, label: t('about.statReliability', 'Trip Reliability Rate'), detail: t('about.statReliabilityDetail', 'Verified Quality') },
    { to: 24, suffix: '/7', fill: 1, label: t('about.statCare', 'VIP Concierge Care'), detail: t('about.statCareDetail', { n: LANGS.length, defaultValue: '{{n}} Languages' }) },
  ]

  const pillars = [1, 2, 3].map((n) => ({ title: t(`about.pillar${n}Title`), desc: t(`about.pillar${n}Desc`) }))

  const benefits = [1, 2, 3, 4, 5, 6].map((n) => ({
    titleKey: `about.benefit${n}Title`,
    descKey: `about.benefit${n}Description`,
    tagKey: `about.benefitTag${n}`,
  }))

  const heroTitle = t('aboutX.heroTitle')
  const ctaTitle = t('about.seamlessExperience', 'Experience Seamless Car Rental with HW Move')

  return (
    <>
      <SEO title={t('seo.about.title')} description={t('seo.about.description')} keywords={t('seo.about.keywords')} />

      <div className="min-h-screen overflow-x-clip bg-ink text-white">
        {/* 01 — HERO (editorial) */}
        <PageHero
          variant="editorial"
          eyebrow={t('about.heroTitle')}
          title={heroTitle}
          accent={lastWords(heroTitle, 2)}
          subtitle={t('about.heroSubtitle')}
          image="/images/about-hero-desktop-new.webp"
        >
          <Reveal delay={0.45} className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-2 shadow-[0_0_12px_rgb(var(--brand-2))]" />
              {t('aboutX.heroBadge')}
            </span>
            <span className="inline-flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500">
              <span className="relative flex h-8 w-5 justify-center rounded-full border border-white/20">
                <motion.span
                  className="mt-1.5 h-1.5 w-1 rounded-full bg-brand-2"
                  animate={{ y: [0, 10, 0], opacity: [1, 0.2, 1] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                />
              </span>
              {t('aboutX.scrollHint')}
            </span>
          </Reveal>
        </PageHero>

        {/* 02 — STATS: instrument cluster */}
        <section className="relative border-y border-white/10 bg-ink py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <Reveal className="flex flex-wrap items-end justify-between gap-4">
              <MonoTag index="01">{t('aboutX.statsTag')}</MonoTag>
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500">HW / 2025 — {new Date().getFullYear()}</span>
            </Reveal>
            <div className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-[28px] border border-white/10 bg-white/10 lg:grid-cols-4">
              {stats.map((s, i) => (
                <Reveal key={s.label} delay={i * 0.08} y={24} className="flex flex-col items-center bg-ink px-3 py-8 text-center sm:px-6 sm:py-10">
                  <Gauge fill={s.fill} />
                  <CountUp
                    to={s.to}
                    suffix={s.suffix}
                    className="mt-2 block text-[clamp(2rem,5vw,3.5rem)] font-extrabold leading-none tracking-[-0.04em] text-white"
                  />
                  <div className="mt-3 text-sm font-bold text-slate-200">{s.label}</div>
                  <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">{s.detail}</div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* 03 — MANIFESTO (paper) */}
        <section className="hw-paper relative py-20 text-slate-900 dark:text-white sm:py-28">
          <div className="hw-grid-dots-light absolute inset-0 opacity-60 dark:opacity-20" />
          <div className="relative mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="lg:sticky lg:top-28">
                <MonoTag index="02" tone="light">{t('aboutX.manifestoTag')}</MonoTag>
                <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                  {t('about.enterpriseArchitecture', 'Enterprise Architecture')}
                </p>
              </div>
            </div>
            <div className="lg:col-span-8">
              <WordReveal
                as="h2"
                text={t('about.mobilityStandard', 'The HW Move Standard')}
                accent={lastWords(t('about.mobilityStandard', 'The HW Move Standard'))}
                className="text-[clamp(2.4rem,6vw,5rem)] font-extrabold leading-[0.95] tracking-[-0.04em]"
              />
              <Reveal delay={0.15}>
                <p className="mt-8 text-lg leading-relaxed text-slate-700 first-letter:float-left first-letter:mr-3 first-letter:text-[4.5rem] first-letter:font-extrabold first-letter:leading-[0.8] first-letter:text-brand dark:text-slate-300 sm:text-xl">
                  {t('about.introductionText')}
                </p>
              </Reveal>

              <div className="mt-14">
                <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand">{t('aboutX.pillarsTag')}</div>
                <div className="mt-5 border-t border-slate-200 dark:border-white/10">
                  {pillars.map((pl, i) => (
                    <Reveal key={pl.title} delay={i * 0.08} y={20}>
                      <div className="group grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 border-b border-slate-200 py-6 transition-colors hover:border-brand/40 dark:border-white/10 sm:grid-cols-[64px_1fr_1.3fr_auto] sm:items-center sm:gap-x-8">
                        <span className="font-mono text-sm text-brand">{pad(i + 1)}</span>
                        <h3 className="text-xl font-extrabold tracking-[-0.02em] transition-transform duration-500 group-hover:translate-x-2">{pl.title}</h3>
                        <p className="col-start-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400 sm:col-start-auto">{pl.desc}</p>
                        <span className="hidden h-10 w-10 items-center justify-center rounded-full border border-slate-300 text-slate-500 transition-all duration-500 group-hover:rotate-[-45deg] group-hover:border-brand group-hover:bg-brand group-hover:text-white dark:border-white/15 sm:flex">
                          <ArrowRight />
                        </span>
                      </div>
                    </Reveal>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 04 — VALUES: sticky road storytelling */}
        <section className="relative bg-ink py-20 sm:py-28">
          <div className="pointer-events-none absolute left-0 top-1/3 h-96 w-96 -translate-x-1/2 rounded-full bg-brand-2/10 blur-[140px]" />
          <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
            <div className="mb-14 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
              <div>
                <MonoTag index="03">{t('aboutX.valuesTag')}</MonoTag>
                <WordReveal
                  as="h2"
                  text={t('about.whyTitle')}
                  accent={lastWords(t('about.whyTitle'))}
                  className="mt-6 text-[clamp(2.4rem,6vw,5rem)] font-extrabold leading-[0.95] tracking-[-0.04em]"
                />
              </div>
              <Reveal delay={0.2}>
                <p className="max-w-sm text-base text-slate-400">{t('about.whySubtitle')}</p>
              </Reveal>
            </div>
            <ValuesRoad items={benefits} t={t} />
          </div>
        </section>

        {/* 05 — FLEET PROMISE (paper) */}
        <section className="hw-paper relative overflow-hidden py-20 text-slate-900 dark:text-white sm:py-24">
          <Marquee
            items={benefits.map((b) => t(b.tagKey))}
            speed={45}
            itemClass="text-[clamp(1.6rem,4vw,3rem)] font-extrabold tracking-[-0.03em] text-slate-300 dark:text-white/15"
          />
          <div className="mx-auto mt-14 grid max-w-7xl gap-5 px-5 sm:px-8 md:grid-cols-2">
            <Reveal>
              <TiltCard className="h-full rounded-[28px] border border-slate-200 bg-white p-7 shadow-[0_20px_60px_-30px_rgba(7,11,23,0.25)] dark:border-white/10 dark:bg-white/[0.03] sm:p-9">
                <div className="flex items-center justify-between">
                  <MonoTag index="04" tone="light">{t('aboutX.fleetTag')}</MonoTag>
                  <span className="relative flex h-3 w-3">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-2 opacity-60" />
                    <span className="relative inline-flex h-3 w-3 rounded-full bg-brand-2" />
                  </span>
                </div>
                <h3 className="mt-8 text-[clamp(1.6rem,3vw,2.4rem)] font-extrabold leading-[1.02] tracking-[-0.03em]">{t('about.certifiedFleet')}</h3>
                <p className="mt-3 font-mono text-xs uppercase tracking-[0.18em] text-brand">{t('about.multiStageInspection')}</p>
              </TiltCard>
            </Reveal>
            <Reveal delay={0.1}>
              <TiltCard className="h-full rounded-[28px] border border-white/10 bg-ink p-7 text-white sm:p-9">
                <div className="hw-grid-dots absolute inset-0 rounded-[28px] opacity-30" />
                <div className="relative">
                  <span className="inline-flex items-center gap-2 rounded-full border border-brand-2/30 bg-brand-2/10 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-brand-2">
                    {t('about.terminalReady')}
                  </span>
                  <h3 className="mt-8 text-[clamp(1.6rem,3vw,2.4rem)] font-extrabold leading-[1.02] tracking-[-0.03em]">{t('about.expressDispatch')}</h3>
                  <p className="mt-3 max-w-md text-slate-400">{t('about.skipCounterQueue')}</p>
                </div>
              </TiltCard>
            </Reveal>
          </div>
        </section>

        {/* 06 — CTA: headlights */}
        <section className="relative overflow-hidden bg-ink py-24 sm:py-32">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            {STREAKS.map((s, i) => (
              <motion.span
                key={i}
                className="absolute left-0 h-px bg-gradient-to-r from-transparent via-brand-2 to-transparent"
                style={{ top: s.top, width: s.w }}
                initial={{ x: '-100%' }}
                animate={{ x: ['-100%', '260%'] }}
                transition={{ duration: s.d, delay: s.delay, repeat: Infinity, ease: 'linear' }}
              />
            ))}
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[radial-gradient(ellipse_at_bottom,rgb(var(--brand)/0.35),transparent_70%)]" />
          </div>
          <div className="relative mx-auto max-w-5xl px-5 text-center sm:px-8">
            <MonoTag index="05">{t('aboutX.ctaTag')}</MonoTag>
            <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500">{t('about.journeyBegins', 'Your Journey Begins Here')}</p>
            <WordReveal
              as="h2"
              text={ctaTitle}
              accent={lastWords(ctaTitle, 2)}
              className="mt-4 text-[clamp(2.2rem,6vw,5rem)] font-extrabold leading-[0.98] tracking-[-0.04em]"
            />
            <Reveal delay={0.2}>
              <p className="mx-auto mt-6 max-w-xl text-lg text-slate-400">{t('about.ctaDescription')}</p>
            </Reveal>
            <Reveal delay={0.3} className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <MagneticButton
                onClick={() => navigate('/')}
                className="inline-flex w-full items-center justify-center gap-3 rounded-full bg-brand px-8 py-4 font-bold text-white shadow-[0_10px_40px_-10px_rgb(var(--brand)/0.8)] transition-colors hover:bg-brand-600 sm:w-auto"
              >
                {t('about.searchCars', 'Search Available Cars')}
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15"><ArrowRight /></span>
              </MagneticButton>
              <Link
                to="/franchise"
                className="inline-flex w-full items-center justify-center rounded-full border border-white/15 bg-white/[0.04] px-8 py-4 font-bold text-white transition-colors hover:border-white/30 hover:bg-white/10 sm:w-auto"
              >
                {t('about.becomePartner', 'Become a Fleet Partner')}
              </Link>
            </Reveal>
            <p className="mt-8 font-mono text-[11px] uppercase tracking-[0.2em] text-brand-2">{t('aboutX.ctaHint')}</p>
          </div>
        </section>
      </div>
    </>
  )
}

export default About

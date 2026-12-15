import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LANGS } from '../seo/langs'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import SEO from '../components/SEO'
import { sendContactForm } from '../services/api'
import { EASE, Reveal, WordReveal, MonoTag, MagneticButton, TiltCard, PageHero } from '../components/ui/hw'

/* ---------- inline icons ---------- */
const Svg = ({ children, className = 'h-5 w-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
)
const IconMail = (p) => <Svg {...p}><rect x="2" y="4" width="20" height="16" rx="2" /><path d="M22 6l-10 7L2 6" /></Svg>
const IconPin = (p) => <Svg {...p}><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></Svg>
const IconBolt = (p) => <Svg {...p}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></Svg>
const IconUser = (p) => <Svg {...p}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></Svg>
const IconTag = (p) => <Svg {...p}><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" /><line x1="7" y1="7" x2="7.01" y2="7" /></Svg>
const IconCheck = (p) => <Svg {...p}><polyline points="20 6 9 17 4 12" /></Svg>
const IconX = (p) => <Svg {...p}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></Svg>
const IconArrow = (p) => <Svg {...p}><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></Svg>
const IconCopy = (p) => <Svg {...p}><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></Svg>
const IconPlus = (p) => <Svg {...p}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></Svg>
const IconCar = (p) => (
  <Svg {...p}>
    <path d="M5 17h14M3 17v-4l2.5-5h13L21 13v4" />
    <circle cx="7.5" cy="17.5" r="1.8" />
    <circle cx="16.5" cy="17.5" r="1.8" />
  </Svg>
)

const stripStar = (s) => String(s || '').replace(/\s*\*\s*$/, '')
const lastWords = (s, n = 1) => {
  const len = String(s || '').split(' ').length
  return Array.from({ length: Math.min(n, len) }, (_, i) => len - 1 - i)
}

/* ---------- Live HQ clock ---------- */
function HqClock({ label }) {
  // Starts after mount: the prerendered page shows a placeholder instead of the build time
  const [now, setNow] = useState(null)
  useEffect(() => {
    const first = setTimeout(() => setNow(new Date()), 0)
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => { clearTimeout(first); clearInterval(id) }
  }, [])
  let time = '--:--:--'
  if (now) try {
    time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(now)
  } catch {
    time = now.toLocaleTimeString()
  }
  return (
    <div className="flex items-center gap-3">
      <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500">{label}</span>
      <span className="font-mono text-sm font-bold tabular-nums text-white">{time}</span>
    </div>
  )
}

/* ---------- Signal bars ---------- */
function SignalBars() {
  return (
    <span className="flex h-4 items-end gap-[3px]" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <motion.span
          key={i}
          className="w-[3px] rounded-full bg-brand-2"
          animate={{ height: ['30%', '100%', '45%', '80%', '30%'] }}
          transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.18, ease: 'easeInOut' }}
        />
      ))}
    </span>
  )
}

/* ---------- Form route progress (signature) ---------- */
function RouteProgress({ steps, label, doneLabel }) {
  const done = steps.filter(Boolean).length
  const pct = (done / steps.length) * 100
  const complete = done === steps.length
  return (
    <div className="mb-8">
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">{complete ? doneLabel : label}</span>
        <span className={`font-mono text-xs font-bold tabular-nums ${complete ? 'text-brand-2' : 'text-slate-300'}`}>{Math.round(pct)}%</span>
      </div>
      <div className="relative mt-4 h-10">
        <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.18)_0_10px,transparent_10px_20px)]" />
        <motion.div
          className="absolute left-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-gradient-to-r from-brand to-brand-2 shadow-[0_0_16px_rgb(var(--brand-2)/0.7)]"
          animate={{ width: `${pct}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        />
        {steps.map((ok, i) => (
          <span
            key={i}
            className={`absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border transition-colors duration-500 ${
              ok ? 'border-brand-2 bg-brand-2' : 'border-white/25 bg-ink'
            }`}
            style={{ left: `${((i + 1) / steps.length) * 100}%` }}
          />
        ))}
        <motion.div
          className="absolute top-1/2 -translate-y-1/2"
          animate={{ left: `${pct}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        >
          <motion.span
            className={`-ml-5 flex h-10 w-10 items-center justify-center rounded-full border text-white ${complete ? 'border-brand-2 bg-brand' : 'border-white/20 bg-ink-700'}`}
            animate={complete ? { scale: [1, 1.15, 1] } : { scale: 1 }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            <IconCar className="h-5 w-5" />
          </motion.span>
        </motion.div>
      </div>
    </div>
  )
}

function Contact() {
  const { t, i18n } = useTranslation()
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
    privacyAccepted: false
  })

  const [loading, setLoading] = useState(false)
  const [submitSuccess, setSubmitSuccess] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [copiedEmail, setCopiedEmail] = useState(false)
  const [activeFaq, setActiveFaq] = useState(null)

  // Quick subject chips (values unchanged — sent to backend as subject)
  const subjectPills = [
    { label: t('contactX.pillReservation'), value: 'Reservation & Vehicle Booking' },
    { label: t('contactX.pillFlight'), value: 'Airport & Flight Handover' },
    { label: t('contactX.pillBilling'), value: 'Billing & Deposit Refund' },
    { label: t('contactX.pillCorporate'), value: 'Corporate & Partnership' },
  ]

  // Contact quick FAQs
  const quickFaqs = [
    {
      q: t('contact.quickFaq1Q', 'Uçuşum gecikirse veya rötar yaparsa ne yapmalıyım?'),
      a: t('contact.quickFaq1A', 'Rezervasyon esnasında uçuş kodunuzu belirttiyseniz, sistemimiz uçağınızı canlı takip eder. Rötar durumunda aracınız ek ücret yansıtılmaksızın inişinize kadar terminal kapısında bekletilir.')
    },
    {
      q: t('contact.quickFaq2Q', 'Havalimanında aracı nasıl teslim alırım?'),
      a: t('contact.quickFaq2A', 'Gelen yolcu çıkış kapısında HW Move karşılama görevlimiz isim tabelasıyla sizi karşılar. Banko kuyruğunda beklemeden doğrudan araç başına geçip anahtarınızı 2 dakikada teslim alırsınız.')
    },
    {
      q: t('contact.quickFaq3Q', 'Depozito blokesi ne zaman çözülür?'),
      a: t('contact.quickFaq3A', 'Araç teslim kontrolü tamamlandıktan sonra bloke edilen depozito tutarı bankanıza anında iade talimatı olarak iletilir. Bankanıza bağlı olarak 1-3 iş günü içinde yansır.')
    },
    {
      q: t('contact.quickFaq4Q', 'Rezervasyonumu iptal edebilir miyim?'),
      a: t('contact.quickFaq4A', 'Teslimat saatine 24 saat kalana kadar ücretsiz iptal ve tam iade hakkına sahipsiniz. İptal talebinizi WhatsApp veya destek e-postamız üzerinden iletebilirsiniz.')
    }
  ]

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

  const handleCopyEmail = () => {
    if (typeof window !== 'undefined' && window.navigator?.clipboard) {
      window.navigator.clipboard.writeText('info@hwmove.com')
      setCopiedEmail(true)
      setTimeout(() => setCopiedEmail(false), 2500)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setSubmitSuccess(false)
    setSubmitError(null)

    try {
      const response = await sendContactForm({
        ...formData,
        language: i18n.language
      })

      if (response && response.success) {
        setSubmitSuccess(true)
        setFormData({
          name: '',
          email: '',
          subject: '',
          message: '',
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

  const scrollToForm = () => {
    document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // Presentation only: progress of the form "route"
  const routeSteps = [
    formData.name.trim().length > 1,
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email),
    formData.subject.trim().length > 0,
    formData.message.trim().length > 9,
    formData.privacyAccepted,
  ]

  const heroTitle = t('contactX.heroTitle')

  const signals = [
    { v: t('contact.stat1Value', '< 15 Min'), l: t('contact.statAvgResponse', 'Avg. Response Time') },
    { v: t('contact.stat2Value', '40+ Hubs'), l: t('contact.statCurbside', 'Curbside Terminals') },
    { v: t('contact.stat3Value', { n: LANGS.length, defaultValue: '{{n}} Languages' }), l: t('contact.statNativeConcierge', 'Native Concierge') },
    { v: t('contact.stat4Value', '100% Care'), l: t('contact.statTailTracked', 'Tail-Number Tracked') },
  ]

  const assurances = [
    { title: t('contact.liveFlightTrackingTitle'), desc: t('contact.liveFlightTrackingDesc') },
    { title: t('contact.skipCounterQueuesTitle'), desc: t('contact.skipCounterQueuesDesc') },
    { title: t('contact.transparentTermsTitle'), desc: t('contact.transparentTermsDesc') },
  ]

  const inputCls = 'w-full rounded-2xl border border-white/10 bg-white/[0.04] py-3.5 pl-12 pr-4 text-sm font-medium text-white placeholder-slate-500 transition-all focus:border-brand-2/70 focus:bg-white/[0.07] focus:outline-none focus:ring-4 focus:ring-brand-2/10'
  const labelCls = 'mb-2 block font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400'
  const iconCls = 'pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-brand-2'
  const Star = () => <span className="text-brand-2"> *</span>

  return (
    <>
      <SEO
        title={t('seo.contact.title')}
        description={t('seo.contact.description')}
        keywords={t('seo.contact.keywords')}
      />

      <div className="min-h-screen overflow-x-clip bg-ink text-white">
        {/* 01 — HERO (split) */}
        <PageHero
          variant="split"
          eyebrow={t('contact.heroTitle')}
          title={heroTitle}
          accent={lastWords(heroTitle, 2)}
          subtitle={t('contact.heroSubtitle')}
          image="/images/contact-hero-desktop-new.webp"
        >
          <Reveal delay={0.4} className="mt-8 space-y-6">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-slate-300">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-2 opacity-70" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-2" />
                </span>
                {t('contactX.online')}
              </span>
              <HqClock label={t('contactX.localTime')} />
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <MagneticButton
                onClick={scrollToForm}
                className="inline-flex items-center justify-center gap-3 rounded-full bg-brand px-6 py-3.5 font-bold text-white transition-colors hover:bg-brand-600"
              >
                {t('contactX.jumpToForm')}
                <IconArrow className="h-4 w-4 rotate-90" />
              </MagneticButton>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex min-w-0 items-center justify-center gap-3 rounded-full border border-white/15 bg-white/[0.04] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:border-brand-2/50"
              >
                <IconMail className="h-4 w-4 text-brand-2" />
                <span className="truncate">info@hwmove.com</span>
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
                  {copiedEmail ? t('contactX.copied') : t('contactX.copyEmail')}
                </span>
              </button>
            </div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500">{t('contactX.heroBadge')}</p>
          </Reveal>
        </PageHero>

        {/* SIGNAL STRIP */}
        <section className="border-y border-white/10 bg-ink-900">
          <div className="mx-auto grid max-w-7xl grid-cols-2 lg:grid-cols-4">
            {signals.map((s, i) => (
              <Reveal
                key={s.l}
                delay={i * 0.07}
                y={16}
                className={`flex items-center gap-4 px-5 py-6 sm:px-8 ${i % 2 === 1 ? 'border-l border-white/10' : ''} ${i > 1 ? 'border-t border-white/10 lg:border-t-0' : ''} ${i === 2 ? 'lg:border-l' : ''}`}
              >
                <SignalBars />
                <div className="min-w-0">
                  <div className="text-lg font-extrabold tracking-[-0.02em] text-white sm:text-xl">{s.v}</div>
                  <div className="truncate font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">{s.l}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* 02 — CHANNELS (paper) */}
        <section className="hw-paper relative py-20 text-slate-900 dark:text-white sm:py-28">
          <div className="hw-grid-dots-light absolute inset-0 opacity-60 dark:opacity-20" />
          <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
            <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
              <div>
                <MonoTag index="01" tone="light">{t('contactX.channelsTag')}</MonoTag>
                <WordReveal
                  as="h2"
                  text={t('contact.getInTouchTitle')}
                  accent={lastWords(t('contact.getInTouchTitle'))}
                  className="mt-6 text-[clamp(2.4rem,6vw,5rem)] font-extrabold leading-[0.95] tracking-[-0.04em]"
                />
              </div>
              <Reveal delay={0.15}>
                <p className="max-w-sm font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">{t('contact.directAccess', 'Direct Access Channels')}</p>
              </Reveal>
            </div>

            <div className="mt-14 grid gap-5 md:grid-cols-3">
              {/* Email */}
              <Reveal>
                <TiltCard className="flex h-full flex-col rounded-[28px] border border-slate-200 bg-white p-7 shadow-[0_20px_60px_-30px_rgba(7,11,23,0.25)] dark:border-white/10 dark:bg-white/[0.03]">
                  <div className="flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white"><IconMail /></span>
                    <span className="font-mono text-[11px] text-slate-400">A</span>
                  </div>
                  <div className="mt-8 font-mono text-[11px] uppercase tracking-[0.2em] text-brand">{t('contact.executiveDesk', 'Executive Desk')}</div>
                  <h3 className="mt-2 text-2xl font-extrabold tracking-[-0.03em]">{t('contact.officialEmail', 'Official Email')}</h3>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{t('contact.emailDesc')}</p>
                  <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-2 pl-4 dark:border-white/10 dark:bg-white/[0.04]">
                    <a href="mailto:info@hwmove.com" className="min-w-0 truncate text-sm font-bold hover:text-brand">info@hwmove.com</a>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-ink px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-white transition-colors hover:bg-brand dark:bg-white/10"
                    >
                      {copiedEmail ? <IconCheck className="h-3.5 w-3.5" /> : <IconCopy className="h-3.5 w-3.5" />}
                      {copiedEmail ? t('contactX.copied') : t('contactX.copyEmail')}
                    </button>
                  </div>
                </TiltCard>
              </Reveal>

              {/* Operations */}
              <Reveal delay={0.08}>
                <TiltCard className="flex h-full flex-col rounded-[28px] border border-white/10 bg-ink p-7 text-white">
                  <div className="hw-grid-dots absolute inset-0 rounded-[28px] opacity-30" />
                  <div className="relative flex h-full flex-col">
                    <div className="flex items-center justify-between">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-brand-2/30 bg-brand-2/10 text-brand-2"><IconPin /></span>
                      <span className="font-mono text-[11px] text-slate-500">B</span>
                    </div>
                    <div className="mt-8 font-mono text-[11px] uppercase tracking-[0.2em] text-brand-2">{t('contact.emeaHubs', 'EMEA Hubs')}</div>
                    <h3 className="mt-2 text-2xl font-extrabold tracking-[-0.03em]">{t('contact.centralOperations', 'Central Operations')}</h3>
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-400">{t('contact.emeaHubsDesc')}</p>
                    <div className="mt-6 flex flex-wrap gap-2">
                      {['IST', 'SAW', 'FRA'].map((code) => (
                        <span key={code} className="rounded-full border border-white/15 px-3 py-1 font-mono text-xs font-bold tracking-[0.15em]">{code}</span>
                      ))}
                    </div>
                    <div className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-slate-300">
                      <span className="h-2 w-2 rounded-full bg-brand-2 shadow-[0_0_10px_rgb(var(--brand-2))]" />
                      {t('contact.attendantsActive', 'Curbside Attendants Active')}
                    </div>
                  </div>
                </TiltCard>
              </Reveal>

              {/* Response */}
              <Reveal delay={0.16}>
                <TiltCard className="flex h-full flex-col rounded-[28px] border border-brand/20 bg-gradient-to-br from-brand to-brand-800 p-7 text-white">
                  <div className="flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15"><IconBolt /></span>
                    <span className="font-mono text-[11px] text-white/60">C</span>
                  </div>
                  <div className="mt-8 font-mono text-[11px] uppercase tracking-[0.2em] text-white/70">{t('contact.statAvgResponse', 'Avg. Response Time')}</div>
                  <div className="mt-2 text-[clamp(2.6rem,5vw,3.75rem)] font-extrabold leading-none tracking-[-0.04em]">{t('contact.stat1Value', '< 15 Min')}</div>
                  <p className="mt-4 flex-1 text-sm leading-relaxed text-white/75">{t('contact.sendMessageDesc')}</p>
                  <button
                    type="button"
                    onClick={scrollToForm}
                    className="mt-6 inline-flex items-center justify-between rounded-2xl bg-white px-4 py-3 text-sm font-bold text-ink transition-transform hover:-translate-y-0.5"
                  >
                    {t('contactX.jumpToForm')}
                    <IconArrow className="h-4 w-4" />
                  </button>
                </TiltCard>
              </Reveal>
            </div>
          </div>
        </section>

        {/* 03 — FORM on night road */}
        <section id="contact-form" className="relative scroll-mt-20 overflow-hidden bg-ink py-20 sm:py-28">
          <div className="hw-grid-dots absolute inset-0 opacity-30" />
          <div className="pointer-events-none absolute -right-32 top-10 h-[420px] w-[420px] rounded-full bg-brand/25 blur-[140px]" />
          <div className="pointer-events-none absolute -left-40 bottom-0 h-[360px] w-[360px] rounded-full bg-brand-2/10 blur-[140px]" />

          <div className="relative mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:gap-16">
            {/* left: promise */}
            <div className="lg:col-span-5">
              <div className="lg:sticky lg:top-28">
                <MonoTag index="02">{t('contact.assuranceBadge', 'HW Move Assurance')}</MonoTag>
                <WordReveal
                  as="h2"
                  text={t('contact.curbsidePromiseTitle')}
                  accent={lastWords(t('contact.curbsidePromiseTitle'))}
                  className="mt-6 text-[clamp(2.2rem,4.5vw,3.75rem)] font-extrabold leading-[0.98] tracking-[-0.04em]"
                />
                <Reveal delay={0.15}><p className="mt-5 max-w-md text-slate-400">{t('contact.introText1')}</p></Reveal>

                <ol className="mt-10 space-y-6">
                  {assurances.map((a, i) => (
                    <Reveal key={a.title} as="li" delay={0.1 + i * 0.08} y={20} className="flex gap-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-brand-2/30 bg-brand-2/10 text-brand-2">
                        <IconCheck className="h-4 w-4" />
                      </span>
                      <div>
                        <h4 className="font-bold text-white">{a.title}</h4>
                        <p className="mt-1 text-sm leading-relaxed text-slate-400">{a.desc}</p>
                      </div>
                    </Reveal>
                  ))}
                </ol>

                <Reveal delay={0.35} className="mt-10 rounded-3xl border border-brand/30 bg-brand/10 p-5">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <IconBolt className="h-4 w-4 text-brand-2" />
                    {t('contact.urgentAlertTitle')}
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{t('contact.urgentAlertDesc')}</p>
                </Reveal>
              </div>
            </div>

            {/* right: glass form */}
            <Reveal delay={0.1} className="lg:col-span-7">
              <div className="hw-glass relative rounded-[32px] border border-white/10 p-5 sm:p-8 md:p-10">
                <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-2">{t('contactX.formTag')}</div>
                    <h3 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] sm:text-3xl">{t('contact.sendMessageTitle')}</h3>
                    <p className="mt-2 text-sm text-slate-400">{t('contact.sendMessageDesc')}</p>
                  </div>
                </div>

                <RouteProgress steps={routeSteps} label={t('contactX.progressLabel')} doneLabel={t('contactX.progressDone')} />

                {/* Quick subject chips */}
                <div className="mb-7">
                  <span className={labelCls}>{t('contact.quickSubjectSelector')}</span>
                  <div className="flex flex-wrap gap-2">
                    {subjectPills.map((pill) => {
                      const on = formData.subject === pill.value
                      return (
                        <button
                          key={pill.value}
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, subject: pill.value }))}
                          className={`relative rounded-full border px-4 py-2 text-xs font-semibold transition-colors duration-300 ${
                            on ? 'border-brand-2 text-white' : 'border-white/10 text-slate-300 hover:border-white/30'
                          }`}
                        >
                          {on && (
                            <motion.span
                              layoutId="contact-pill"
                              className="absolute inset-0 rounded-full bg-brand"
                              transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                            />
                          )}
                          <span className="relative">{pill.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <AnimatePresence>
                    {submitSuccess && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-3 rounded-2xl border border-brand-2/30 bg-brand-2/10 p-4 text-sm font-semibold text-white"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-2 text-ink"><IconCheck className="h-4 w-4" /></span>
                        <div>
                          <div>{t('contact.successMessage') || 'Mesajınız başarıyla iletildi!'}</div>
                          <div className="mt-0.5 text-xs font-normal text-slate-300">
                            {t('contact.successSubtitle', 'Our concierge desk has received your ticket and will follow up shortly.')}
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
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-500 text-white"><IconX className="h-4 w-4" /></span>
                        <span>{submitError}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="name" className={labelCls}>{stripStar(t('contact.formFullName'))}<Star /></label>
                      <div className="group relative">
                        <IconUser className={iconCls} />
                        <input
                          type="text"
                          id="name"
                          name="name"
                          value={formData.name}
                          onChange={handleChange}
                          onInvalid={handleInvalid}
                          onInput={(e) => e.target.setCustomValidity('')}
                          required
                          placeholder={t('contact.placeholderName')}
                          className={inputCls}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="email" className={labelCls}>{stripStar(t('contact.formEmail'))}<Star /></label>
                      <div className="group relative">
                        <IconMail className={iconCls} />
                        <input
                          type="email"
                          id="email"
                          name="email"
                          value={formData.email}
                          onChange={handleChange}
                          onInvalid={handleInvalid}
                          onInput={(e) => e.target.setCustomValidity('')}
                          required
                          placeholder={t('contact.placeholderEmail')}
                          className={inputCls}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="subject" className={labelCls}>{stripStar(t('contact.formSubject'))}<Star /></label>
                    <div className="group relative">
                      <IconTag className={iconCls} />
                      <input
                        type="text"
                        id="subject"
                        name="subject"
                        value={formData.subject}
                        onChange={handleChange}
                        onInvalid={handleInvalid}
                        onInput={(e) => e.target.setCustomValidity('')}
                        required
                        placeholder={t('contact.placeholderSubject')}
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="message" className={labelCls}>{stripStar(t('contact.formMessage'))}<Star /></label>
                    <textarea
                      id="message"
                      name="message"
                      value={formData.message}
                      onChange={handleChange}
                      onInvalid={handleInvalid}
                      onInput={(e) => e.target.setCustomValidity('')}
                      required
                      rows="5"
                      placeholder={t('contact.placeholderMessage')}
                      className={`${inputCls} min-h-[140px] resize-y !pl-4`}
                    />
                  </div>

                  <label className="flex cursor-pointer select-none items-start gap-3 pt-1 text-sm leading-relaxed text-slate-400">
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
                      {t('contact.formPrivacyAccept')}{' '}
                      <Link to="/privacy" className="font-semibold text-brand-2 underline underline-offset-4 hover:text-white">
                        {t('contact.privacyPolicy')}
                      </Link>{' '}
                      <span className="text-brand-2">*</span>
                    </span>
                  </label>

                  <MagneticButton
                    type="submit"
                    disabled={loading}
                    strength={0.12}
                    className="group flex h-14 w-full items-center justify-center gap-3 rounded-full bg-brand font-bold text-white shadow-[0_10px_40px_-10px_rgb(var(--brand)/0.8)] transition-colors hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <svg className="h-5 w-5 animate-spin text-white" viewBox="0 0 24 24" fill="none" aria-hidden>
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                        </svg>
                        <span>{t('contact.sending') || 'İletiliyor...'}</span>
                      </>
                    ) : (
                      <>
                        <span>{t('contact.sendMessage') || 'Mesajı Gönder'}</span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition-transform group-hover:translate-x-1">
                          <IconArrow className="h-4 w-4" />
                        </span>
                      </>
                    )}
                  </MagneticButton>
                </form>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 04 — FAQ TEASER (paper) */}
        <section className="hw-paper relative py-20 text-slate-900 dark:text-white sm:py-28">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <MonoTag index="03" tone="light">{t('contactX.faqTag')}</MonoTag>
              <WordReveal
                as="h2"
                text={t('contact.faqSectionTitle')}
                accent={lastWords(t('contact.faqSectionTitle'))}
                className="mt-6 text-[clamp(2rem,4.5vw,3.5rem)] font-extrabold leading-[1] tracking-[-0.04em]"
              />
              <div className="mt-10 border-t border-slate-200 dark:border-white/10">
                {quickFaqs.map((faq, idx) => {
                  const isOpen = activeFaq === idx
                  return (
                    <Reveal key={idx} delay={idx * 0.06} y={16} className="border-b border-slate-200 dark:border-white/10">
                      <button
                        type="button"
                        onClick={() => setActiveFaq(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="group flex w-full items-center gap-4 py-5 text-left sm:gap-6 sm:py-6"
                      >
                        <span className={`font-mono text-xs transition-colors ${isOpen ? 'text-brand' : 'text-slate-400'}`}>{String(idx + 1).padStart(2, '0')}</span>
                        <span className="flex-1 text-base font-bold transition-colors group-hover:text-brand sm:text-lg">{faq.q}</span>
                        <motion.span
                          animate={{ rotate: isOpen ? 45 : 0 }}
                          transition={{ duration: 0.35, ease: EASE }}
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            isOpen ? 'border-brand bg-brand text-white' : 'border-slate-300 text-slate-500 dark:border-white/15 dark:text-slate-400'
                          }`}
                        >
                          <IconPlus className="h-4 w-4" />
                        </motion.span>
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.35, ease: EASE }}
                            className="overflow-hidden"
                          >
                            <p className="pb-6 pl-9 pr-12 text-sm leading-relaxed text-slate-600 dark:text-slate-400 sm:pl-12 sm:text-base">{faq.a}</p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </Reveal>
                  )
                })}
              </div>
            </div>

            <div className="lg:col-span-5">
              <Reveal delay={0.15} className="lg:sticky lg:top-28">
                <Link
                  to="/faq"
                  className="group relative block overflow-hidden rounded-[32px] bg-ink p-8 text-white sm:p-10"
                >
                  <div className="hw-grid-dots absolute inset-0 opacity-40" />
                  <div className="pointer-events-none absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-brand/40 blur-[90px] transition-transform duration-700 group-hover:scale-125" />
                  <div className="relative">
                    <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-2">{t('contact.faqSectionBadge', 'Self-Service Assistance')}</span>
                    <h3 className="mt-6 text-[clamp(1.8rem,3.5vw,2.75rem)] font-extrabold leading-[1] tracking-[-0.04em]">{t('contactX.faqMoreTitle')}</h3>
                    <p className="mt-4 text-slate-400">{t('contactX.faqMoreDesc')}</p>
                    <span className="mt-10 inline-flex items-center gap-3 rounded-full bg-white px-5 py-3 text-sm font-bold text-ink transition-colors group-hover:bg-brand-2">
                      {t('contactX.faqMoreCta')}
                      <IconArrow className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}

export default Contact

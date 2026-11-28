import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'

// HW Rental ana sayfa vitrini: araç sınıfları + kapanış çağrısı (CTA)
// Görseller scripts/generate-art.cjs ile üretilir (public/images/mock-cars).

const CLASSES = [
  { key: 'economy', img: 'economy', models: 'Fiat Egea · Renault Clio', seats: 5, bags: 2, from: 28, accent: '#2EC4B6' },
  { key: 'compact', img: 'compact', models: 'Toyota Corolla · VW Golf', seats: 5, bags: 3, from: 34, accent: '#5E80FF' },
  { key: 'suv', img: 'suv', models: 'Dacia Duster · Peugeot 3008', seats: 5, bags: 4, from: 48, accent: '#3FBF7F' },
  { key: 'premium', img: 'premium', models: 'BMW 5 · Mercedes E', seats: 5, bags: 3, from: 110, accent: '#C9A45C' },
  { key: 'van', img: 'van', models: 'Ford Tourneo · VW Transporter', seats: 9, bags: 6, from: 85, accent: '#9B7BFF' },
  { key: 'sedan', img: 'sedan', models: 'Honda Civic · Hyundai Elantra', seats: 5, bags: 3, from: 40, accent: '#8A94B8' },
]

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
)
const SEAT = 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'
const BAG = 'M6 7h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2'

const scrollToSearch = () => window.scrollTo({ top: 0, behavior: 'smooth' })

export function FleetClasses() {
  const { t } = useTranslation()
  return (
    <section className="relative overflow-hidden bg-ink py-20 sm:py-28 px-4 sm:px-6 lg:px-8 text-white">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[900px] -translate-x-1/2 rounded-full bg-brand/25 blur-[140px]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:28px_28px]" />

      <div className="relative mx-auto max-w-7xl">
        <div className="mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-2">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-2 animate-pulse" />
              {t('showcase.eyebrow')}
            </span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
              {t('showcase.title')}{' '}
              <span className="bg-gradient-to-r from-brand-400 to-brand-2 bg-clip-text text-transparent">{t('showcase.titleAccent')}</span>
            </h2>
            <p className="mt-3 max-w-xl text-slate-400">{t('showcase.subtitle')}</p>
          </div>
          <button
            onClick={scrollToSearch}
            className="group inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold transition hover:border-brand-2/60 hover:bg-white/10"
          >
            {t('showcase.cta')}
            <span className="transition-transform group-hover:-translate-y-0.5">↑</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CLASSES.map((c, i) => (
            <motion.button
              key={c.key}
              onClick={scrollToSearch}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.6, delay: i * 0.07, ease: [0.16, 1, 0.3, 1] }}
              className="group relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] text-left transition duration-500 hover:-translate-y-1.5 hover:border-white/25"
              style={{ '--accent': c.accent }}
            >
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent opacity-0 transition group-hover:opacity-100" />
              <div className="relative aspect-[5/3] overflow-hidden">
                <img
                  src={`/images/mock-cars/${c.img}.webp`}
                  alt={t(`showcase.classes.${c.key}`)}
                  loading="lazy"
                  width="800"
                  height="480"
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.06]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-transparent" />
                <span className="absolute left-4 top-4 rounded-full bg-black/40 px-3 py-1 text-[11px] font-bold uppercase tracking-wider backdrop-blur" style={{ color: c.accent }}>
                  {t(`showcase.classes.${c.key}`)}
                </span>
              </div>
              <div className="flex items-end justify-between gap-4 p-5 pt-2">
                <div>
                  <p className="text-sm text-slate-400">{c.models}</p>
                  <div className="mt-3 flex gap-2 text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1"><Icon d={SEAT} /> {c.seats}</span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1"><Icon d={BAG} /> {c.bags}</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[11px] uppercase tracking-wider text-slate-500">{t('showcase.from')}</p>
                  <p className="text-2xl font-extrabold">
                    €{c.from}
                    <span className="text-sm font-medium text-slate-400">/{t('showcase.day')}</span>
                  </p>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  )
}

export function DriveCTA() {
  const { t } = useTranslation()
  const stats = [
    { v: '7/24', l: t('showcase.stat1') },
    { v: '0 €', l: t('showcase.stat2') },
    { v: '72', l: t('showcase.stat3') },
  ]
  return (
    <section className="relative px-4 pb-20 pt-4 sm:px-6 lg:px-8 bg-ink">
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.98 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand via-brand-600 to-brand-2 p-8 sm:p-14 text-white shadow-[0_40px_120px_-30px_rgb(var(--brand)/0.7)]"
      >
        <svg className="pointer-events-none absolute -right-20 -top-10 h-[140%] opacity-25" viewBox="0 0 400 400" fill="none">
          {[...Array(9)].map((_, i) => (
            <path key={i} d={`M${-40 + i * 40} 420 Q 200 ${200 - i * 12} ${440 - i * 10} ${-20 + i * 8}`} stroke="white" strokeWidth="1.5" />
          ))}
        </svg>
        <div className="relative grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <h2 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">{t('showcase.ctaTitle')}</h2>
            <p className="mt-4 max-w-lg text-white/80 sm:text-lg">{t('showcase.ctaText')}</p>
            <button
              onClick={scrollToSearch}
              className="mt-8 inline-flex items-center gap-3 rounded-full bg-white px-7 py-4 font-bold text-brand-700 shadow-xl transition hover:-translate-y-0.5 hover:shadow-2xl"
            >
              {t('showcase.ctaButton')}
              <span className="grid h-7 w-7 place-items-center rounded-full bg-brand text-white">→</span>
            </button>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {stats.map((s) => (
              <div key={s.l} className="rounded-2xl border border-white/20 bg-white/10 p-4 text-center backdrop-blur">
                <p className="text-2xl font-extrabold sm:text-3xl">{s.v}</p>
                <p className="mt-1 text-[11px] leading-tight text-white/75 sm:text-xs">{s.l}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </section>
  )
}

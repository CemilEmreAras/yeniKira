/* =====================================================================
 * HW Rental — Booking UI kit
 * Shared, restrained building blocks for the search → checkout → confirmation flow.
 * Design rules: BOOKING.md (frontend root). Keep it calm, precise, information-first.
 * ===================================================================== */
import { motion, AnimatePresence, useSpring, useTransform } from 'framer-motion'
import { useEffect } from 'react'
import useFocusTrap from '../../hooks/useFocusTrap'

/* ---------------- Icons (24px grid, 1.6 stroke, round caps) ---------------- */
const P = {
  seat: 'M7 18v-5a5 5 0 0 1 10 0v5M5 18h14M8 22v-4M16 22v-4M12 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  bag: 'M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M5 7h14a1 1 0 0 1 1 1v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a1 1 0 0 1 1-1zM9 11v6M15 11v6',
  gear: 'M6 4v16M12 4v16M18 4v8M6 12h12',
  fuel: 'M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M3 21h13M15 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3M7 8h5',
  snow: 'M12 2v20M4.9 6.5l14.2 11M19.1 6.5 4.9 17.5M9 4l3 2 3-2M9 20l3-2 3 2',
  door: 'M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16M3 21h18M14 12h.01',
  check: 'M5 12.5 10 17l9-10',
  x: 'M6 6l12 12M18 6 6 18',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-5M12 8h.01',
  shield: 'M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10zM8.5 12l2.5 2.5 4.5-5',
  calendar: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 10h16M8 2v4M16 2v4',
  pin: 'M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 7v5l3 2',
  card: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M7 15h4',
  lock: 'M6 11h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1zM8 11V7a4 4 0 0 1 8 0v4',
  user: 'M20 21a8 8 0 0 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10z',
  plane: 'M10.5 21 13 14l7 1.5a1.5 1.5 0 0 0 0-3L13 14 10.5 3h-2L10 12l-5 1-2-2H2l1.5 3L2 17h1l2-2 5 1-1.5 5z',
  arrowR: 'M5 12h14M13 6l6 6-6 6',
  arrowL: 'M19 12H5M11 18l-6-6 6-6',
  chevD: 'm6 9 6 6 6-6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  road: 'M4 20 8 4M20 20 16 4M12 6v2M12 11v2M12 16v2',
  baby: 'M9 12h.01M15 12h.01M10 16c.6.5 1.3.7 2 .7s1.4-.2 2-.7M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 3c-1.5 2-1 4 1 4',
  nav: 'M3 11 22 2l-9 19-2-8z',
  driver: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM4.5 9.5 10 11M19.5 9.5 14 11M12 14v8',
  tag: 'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7.5 7.5h.01',
  phone: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z',
  mail: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 6l-10 7L2 6',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  filter: 'M3 5h18M6 12h12M10 19h4',
  sparkle: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6',
  print: 'M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z',
  download: 'M12 3v12M7 10l5 5 5-5M5 21h14',
}
export function Icon({ name, className = 'h-4 w-4', strokeWidth = 1.6, title }) {
  const d = P[name]
  if (!d) return null
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden={title ? undefined : true} role={title ? 'img' : undefined}>
      {title && <title>{title}</title>}
      <path d={d} />
    </svg>
  )
}

/* ---------------- Money ---------------- */
/** Formats with tabular figures; splits decimals smaller for a refined price look. */
export function Price({ value, symbol = '€', className = '', decimals = 2, size = 'md' }) {
  const n = Number.isFinite(Number(value)) ? Number(value) : 0
  const [int, dec] = n.toFixed(decimals).split('.')
  const intFmt = Number(int).toLocaleString('en-US')
  const sizes = { sm: 'text-sm', md: 'text-base', lg: 'text-2xl', xl: 'text-[2rem] leading-none' }
  return (
    <span className={`font-semibold tabular-nums tracking-tight text-ink dark:text-white ${sizes[size] || ''} ${className}`}>
      <span className="mr-0.5 align-top text-[0.62em] font-medium opacity-70">{symbol}</span>
      {intFmt}
      {decimals > 0 && <span className="text-[0.62em] font-medium opacity-70">.{dec}</span>}
    </span>
  )
}

/** Number that springs to its new value (for totals that change with selections). */
export function AnimatedNumber({ value, format = (v) => v.toFixed(2), className = '' }) {
  const spring = useSpring(Number(value) || 0, { stiffness: 140, damping: 22 })
  const text = useTransform(spring, (v) => format(v))
  useEffect(() => { spring.set(Number(value) || 0) }, [value, spring])
  return <motion.span className={`tabular-nums ${className}`}>{text}</motion.span>
}

/* ---------------- Surfaces ---------------- */
export function Card({ children, className = '', as: Tag = 'div', ...rest }) {
  return (
    <Tag className={`rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:border-white/10 dark:bg-ink-900 ${className}`} {...rest}>
      {children}
    </Tag>
  )
}

/** Section inside checkout: number + title + optional aside, then content. */
export function Section({ id, step, title, subtitle, aside, children, className = '' }) {
  return (
    <Card as="section" id={id} className={`scroll-mt-28 p-5 sm:p-7 ${className}`}>
      <header className="mb-5 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          {step != null && (
            <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink text-[11px] font-semibold text-white dark:bg-white dark:text-ink">{step}</span>
          )}
          <div>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink dark:text-white">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
          </div>
        </div>
        {aside}
      </header>
      {children}
    </Card>
  )
}

/* ---------------- Badges ---------------- */
const tones = {
  neutral: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200',
  positive: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15 dark:bg-emerald-500/10 dark:text-emerald-300',
  brand: 'bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand/15 dark:bg-brand/15 dark:text-brand-200',
  warning: 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-200',
  danger: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/15 dark:bg-red-500/10 dark:text-red-300',
  ink: 'bg-ink text-white dark:bg-white dark:text-ink',
}
export function Badge({ tone = 'neutral', icon, children, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${tones[tone]} ${className}`}>
      {icon && <Icon name={icon} className="h-3.5 w-3.5" strokeWidth={2} />}
      {children}
    </span>
  )
}

/* ---------------- Buttons ---------------- */
const btn = {
  primary: 'bg-brand text-white hover:bg-brand-600 active:bg-brand-700 shadow-[0_1px_0_rgba(255,255,255,0.15)_inset,0_1px_2px_rgba(16,24,40,0.15)]',
  dark: 'bg-ink text-white hover:bg-ink-800 dark:bg-white dark:text-ink dark:hover:bg-slate-100',
  secondary: 'bg-white text-ink ring-1 ring-inset ring-slate-300 hover:bg-slate-50 dark:bg-white/5 dark:text-white dark:ring-white/15 dark:hover:bg-white/10',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-ink dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white',
}
export function Button({ variant = 'primary', size = 'md', className = '', children, ...rest }) {
  const sizes = { sm: 'h-9 px-3.5 text-sm', md: 'h-11 px-5 text-[15px]', lg: 'h-12 px-6 text-base' }
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${btn[variant]} ${sizes[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

/* ---------------- Form fields ---------------- */
export const inputClass =
  'block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-[15px] text-ink placeholder:text-slate-400 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10 disabled:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-white aria-[invalid=true]:border-red-500 aria-[invalid=true]:ring-red-500/10'

export function Field({ label, htmlFor, hint, error, required, children, className = '' }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
          {label}
          {required && <span className="ml-0.5 text-slate-400">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 flex items-center gap-1 text-[13px] text-red-600"><Icon name="info" className="h-3.5 w-3.5" />{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-[13px] text-slate-500 dark:text-slate-400">{hint}</p>
      ) : null}
    </div>
  )
}

/* ---------------- Selection controls ---------------- */
/** Large selectable card (radio/checkbox semantics are provided by the caller's hidden input). */
export function SelectCard({ selected, onClick, children, className = '', disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={`relative w-full rounded-2xl border bg-white p-4 text-left transition-all dark:bg-white/[0.03] ${
        selected
          ? 'border-ink shadow-[0_0_0_1px_#070B17] dark:border-white dark:shadow-[0_0_0_1px_#fff]'
          : 'border-slate-200 hover:border-slate-400 dark:border-white/10 dark:hover:border-white/30'
      } ${disabled ? 'opacity-50' : ''} ${className}`}
    >
      {children}
    </button>
  )
}

export function CheckDot({ checked, round = false }) {
  return (
    <span className={`grid h-5 w-5 shrink-0 place-items-center border transition-colors ${round ? 'rounded-full' : 'rounded-md'} ${checked ? 'border-ink bg-ink text-white dark:border-white dark:bg-white dark:text-ink' : 'border-slate-300 bg-white dark:border-white/20 dark:bg-transparent'}`}>
      <AnimatePresence>
        {checked && (
          <motion.svg initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} transition={{ duration: 0.15 }} className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
            <path d={P.check} />
          </motion.svg>
        )}
      </AnimatePresence>
    </span>
  )
}

/** Segmented control with sliding thumb. options: [{value,label}] */
export function Segmented({ value, onChange, options, layoutId = 'seg', className = '' }) {
  return (
    <div className={`inline-flex rounded-xl bg-slate-100 p-1 dark:bg-white/5 ${className}`} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`relative rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${value === o.value ? 'text-ink dark:text-white' : 'text-slate-500 hover:text-ink dark:text-slate-400 dark:hover:text-white'}`}
        >
          {value === o.value && (
            <motion.span layoutId={layoutId} className="absolute inset-0 rounded-lg bg-white shadow-[0_1px_3px_rgba(16,24,40,0.12)] dark:bg-white/15" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />
          )}
          <span className="relative whitespace-nowrap">{o.label}</span>
        </button>
      ))}
    </div>
  )
}

/* ---------------- Trip timeline (pickup → return) ---------------- */
/** pickup/ret: { label, place, date, time } */
function TimelineRow({ dot, data, last, compact }) {
  return (
    <div className="relative flex gap-3">
      <div className="flex flex-col items-center">
        <span className={`mt-1 h-2.5 w-2.5 rounded-full ${dot}`} />
        {!last && <span className="my-1 w-px flex-1 bg-slate-300 dark:bg-white/15" />}
      </div>
      <div className={last ? '' : compact ? 'pb-3' : 'pb-5'}>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{data.label}</p>
        <p className="text-[15px] font-semibold text-ink dark:text-white">{data.date}{data.time ? <span className="font-normal text-slate-500 dark:text-slate-400"> · {data.time}</span> : null}</p>
        {data.place && <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">{data.place}</p>}
      </div>
    </div>
  )
}

export function TripTimeline({ pickup, ret, compact = false }) {
  return (
    <div>
      <TimelineRow dot="bg-ink ring-4 ring-ink/10 dark:bg-white dark:ring-white/10" data={pickup} compact={compact} />
      <TimelineRow dot="border-2 border-ink bg-white dark:border-white dark:bg-ink" data={ret} compact={compact} last />
    </div>
  )
}

/* ---------------- Summary rows ---------------- */
export function SummaryRow({ label, value, muted, strong, className = '' }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 py-1.5 text-sm ${className}`}>
      <span className={muted ? 'text-slate-500 dark:text-slate-400' : 'text-slate-700 dark:text-slate-200'}>{label}</span>
      <span className={`tabular-nums ${strong ? 'text-base font-semibold text-ink dark:text-white' : 'font-medium text-ink dark:text-white'}`}>{value}</span>
    </div>
  )
}

/* ---------------- Car image stage ---------------- */
/** Neutral, photo-friendly stage (works for real white-background product shots). */
export function CarStage({ src, alt, className = '', onError, children }) {
  return (
    <div className={`relative overflow-hidden bg-[linear-gradient(180deg,#F6F7F9_0%,#ECEFF3_100%)] dark:bg-[linear-gradient(180deg,#121a2e_0%,#0c1222_100%)] ${className}`}>
      <span className="pointer-events-none absolute inset-x-[12%] bottom-[14%] h-[10%] rounded-[50%] bg-black/10 blur-md dark:bg-black/40" />
      {src && <img src={src} alt={alt} loading="lazy" onError={onError} className="relative h-full w-full object-contain p-3 mix-blend-multiply dark:mix-blend-normal" />}
      {children}
    </div>
  )
}

/* ---------------- Skeleton ---------------- */
export function Skeleton({ className = '' }) {
  return <span className={`block animate-pulse rounded-lg bg-slate-200/80 dark:bg-white/10 ${className}`} />
}

/* =====================================================================
 * v2 — "Bold & app-like" additions (see BOOKING.md § v2)
 * ===================================================================== */

/** Per-class colour personality. Soft, photo-friendly stage tints + a matching accent dot. */
export const CLASS_TONES = {
  economy: { stage: 'from-[#FFF4E6] to-[#FBE7CF]', dot: 'bg-amber-500', text: 'text-amber-800', chip: 'bg-amber-100/80 text-amber-900' },
  compact: { stage: 'from-[#EAF2FF] to-[#D8E6FF]', dot: 'bg-brand', text: 'text-brand-700', chip: 'bg-brand-100/80 text-brand-800' },
  sedan: { stage: 'from-[#EEF0F4] to-[#DFE3EA]', dot: 'bg-slate-500', text: 'text-slate-700', chip: 'bg-slate-200/80 text-slate-800' },
  suv: { stage: 'from-[#E8F5EE] to-[#D3ECDF]', dot: 'bg-emerald-600', text: 'text-emerald-800', chip: 'bg-emerald-100/80 text-emerald-900' },
  premium: { stage: 'from-[#F3EEE6] to-[#E6DCCB]', dot: 'bg-[#9A7B4F]', text: 'text-[#6B5232]', chip: 'bg-[#EADFCB] text-[#5A4428]' },
  van: { stage: 'from-[#F1ECFB] to-[#E2D8F6]', dot: 'bg-violet-500', text: 'text-violet-800', chip: 'bg-violet-100/80 text-violet-900' },
}
/** Map any category label (EN/TR, any case) to a tone key. */
export function toneFor(category = '') {
  const c = String(category).toLowerCase()
  if (/prem|lux|l[üu]ks|exec/.test(c)) return CLASS_TONES.premium
  if (/suv|4x4|jeep/.test(c)) return CLASS_TONES.suv
  if (/van|mini ?van|minib|kombi|people/.test(c)) return CLASS_TONES.van
  if (/compact|kompakt|orta|mid|intermediate|hatch/.test(c)) return CLASS_TONES.compact
  if (/sedan|standard|full/.test(c)) return CLASS_TONES.sedan
  return CLASS_TONES.economy
}

/** Tinted stage for a car photo. Car can "break out" of the bottom edge with `bleed`. */
export function ToneStage({ src, alt, category, className = '', imgClassName = '', onError, children }) {
  const tone = toneFor(category)
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${tone.stage} dark:from-white/[0.06] dark:to-white/[0.02] ${className}`}>
      {/* horizon line + floor shadow give the photo a place to stand */}
      <span className="pointer-events-none absolute inset-x-0 bottom-[22%] h-px bg-black/[0.06]" />
      <span className="pointer-events-none absolute inset-x-[14%] bottom-[16%] h-[9%] rounded-[50%] bg-black/15 blur-md" />
      {src && <img src={src} alt={alt} loading="lazy" onError={onError} className={`relative h-full w-full object-contain p-3 ${imgClassName}`} />}
      {children}
    </div>
  )
}

/**
 * Dark band that continues the site header on booking pages (desktop + tablet).
 * Content below can overlap it with a negative margin (e.g. `-mt-16`).
 */
export function TripBand({ children, className = '' }) {
  return (
    <div className={`relative overflow-hidden bg-ink text-white ${className}`}>
      {/* faint road markings: a hand-drawn feel instead of generic blobs */}
      <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full opacity-[0.07]" preserveAspectRatio="none" viewBox="0 0 1200 96" aria-hidden>
        <path d="M0 70 H1200" stroke="#fff" strokeWidth="2" strokeDasharray="38 26" />
        <path d="M0 92 H1200" stroke="#fff" strokeWidth="1" />
      </svg>
      <div className="relative">{children}</div>
    </div>
  )
}

/** Mobile app bar (replaces the site header on booking pages below lg). */
export function AppBar({ title, subtitle, onBack, right, backLabel = "Back", className = "" }) {
  return (
    <div className={`sticky top-0 z-40 border-b border-white/10 bg-ink/95 pt-[env(safe-area-inset-top)] text-white backdrop-blur-xl lg:hidden ${className}`}>
      <div className="flex h-14 items-center gap-2 px-2">
        {onBack ? (
          <button type="button" onClick={onBack} aria-label={backLabel} className="grid h-10 w-10 shrink-0 place-items-center rounded-full transition active:scale-90 active:bg-white/10">
            <Icon name="arrowL" className="h-5 w-5" strokeWidth={2} />
          </button>
        ) : <span className="w-2" />}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold leading-tight">{title}</p>
          {subtitle && <p className="truncate text-xs text-white/60">{subtitle}</p>}
        </div>
        {right && <div className="flex shrink-0 items-center gap-1 pr-1">{right}</div>}
      </div>
    </div>
  )
}

/** Bottom sheet with grab handle and drag-to-dismiss (mobile); centred dialog look on ≥sm. */
export function Sheet({ open, onClose, title, children, footer, labelledBy = 'sheet-title' }) {
  const panelRef = useFocusTrap(open, { onEscape: onClose })

  // Keep the page behind from scrolling while the sheet is open
  useEffect(() => {
    if (!open) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [open])

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[10060]" role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="absolute inset-0 bg-ink/50 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div
            ref={panelRef}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 420, damping: 40 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => { if (info.offset.y > 120 || info.velocity.y > 600) onClose?.() }}
            className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-[28px] bg-white shadow-[0_-20px_60px_-20px_rgba(7,11,23,0.4)] dark:bg-ink-900"
          >
            <div className="flex justify-center pb-1 pt-3"><span className="h-1.5 w-10 rounded-full bg-slate-300 dark:bg-white/20" /></div>
            {title && (
              <div className="flex items-center justify-between px-5 pb-3 pt-1">
                <h2 id={labelledBy} className="text-lg font-semibold tracking-tight text-ink dark:text-white">{title}</h2>
                <button type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 transition active:scale-90 dark:bg-white/10 dark:text-white">
                  <Icon name="x" className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
            )}
            <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-5">{children}</div>
            {footer && <div className="border-t border-slate-100 px-5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] dark:border-white/10">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

/** Tap feedback for app-like touch targets. Append to clickable cards/buttons. */
export const pressable = 'transition-transform duration-150 active:scale-[0.985]'

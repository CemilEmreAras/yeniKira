// Admin UI kit: small, consistent building blocks (Tailwind).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import useFocusTrap from '../hooks/useFocusTrap'

const cx = (...c) => c.filter(Boolean).join(' ')

// ---------- Icons ----------
const PATHS = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  ticket: 'M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4zM9 6v12',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  refresh: 'M20 11a8 8 0 0 0-14.9-3.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.9 3.9L20 16M20 20v-4h-4',
  logout: 'M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3',
  x: 'M6 6l12 12M18 6 6 18',
  check: 'M5 12.5 10 17.5 19 7',
  alert: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  phone: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z',
  mail: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3 7l9 6 9-6',
  chat: 'M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z',
  copy: 'M9 9h10v10H9zM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1',
  download: 'M12 3v12M7 10l5 5 5-5M4 20h16',
  plus: 'M12 5v14M5 12h14',
  trash: 'M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3',
  send: 'M22 2 11 13M22 2l-7 20-4-9-9-4z',
  car: 'M5 17h14M3 13l2-6a2 2 0 0 1 1.9-1.4h10.2A2 2 0 0 1 19 7l2 6v4a1 1 0 0 1-1 1h-1M3 13v4a1 1 0 0 0 1 1h1M7 17.5a1.5 1.5 0 1 0 0-.01M17 17.5a1.5 1.5 0 1 0 0-.01',
  pin: 'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21zM12 11.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  calendar: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4',
  wallet: 'M3 7a2 2 0 0 1 2-2h14v4M3 7v11a2 2 0 0 0 2 2h16V9H5a2 2 0 0 1-2-2zM16 14.5h.01',
  trend: 'M3 17 9 11l4 4 8-8M15 7h6v6',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  note: 'M4 4h16v12l-4 4H4zM16 20v-4h4',
  chevronR: 'M9 6l6 6-6 6',
  chevronL: 'M15 6l-6 6 6 6',
  chevronD: 'M6 9l6 6 6-6',
  arrowUp: 'M12 19V5M5 12l7-7 7 7',
  arrowDown: 'M12 5v14M19 12l-7 7-7-7',
  filter: 'M3 5h18l-7 8v6l-4 2v-8z',
  key: 'M15 7a4 4 0 1 1-3.9 4.9L3 20v-3l2-2h2v-2h2l2.1-2.1A4 4 0 0 1 15 7zM16 8h.01',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  eyeOff: 'M3 3l18 18M10.6 10.6a3 3 0 0 0 4.2 4.2M9.9 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  file: 'M14 3H6v18h12V7zM14 3v4h4M9 13h6M9 17h6',
  upload: 'M12 16V4M7 9l5-5 5 5M4 20h16'
}

export function Icon({ name, className = 'h-4 w-4', strokeWidth = 1.8 }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name] || ''} />
    </svg>
  )
}

// ---------- Button ----------
const BTN = {
  primary: 'bg-brand text-white hover:bg-brand-600 shadow-[0_1px_2px_rgba(16,24,40,0.12)]',
  dark: 'bg-ink text-white hover:bg-ink-700',
  secondary: 'bg-white text-ink ring-1 ring-inset ring-slate-200 hover:bg-slate-50',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-ink',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  dangerSoft: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200 hover:bg-red-100'
}
const SIZES = { sm: 'h-8 px-3 text-[13px] gap-1.5', md: 'h-10 px-4 text-sm gap-2', lg: 'h-11 px-5 text-sm gap-2' }

export function Button({ variant = 'secondary', size = 'md', icon, iconRight, loading = false, className = '', children, ...props }) {
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || loading}
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-xl font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        BTN[variant],
        SIZES[size],
        className
      )}
    >
      {loading ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />
      ) : icon ? (
        <Icon name={icon} className="h-4 w-4" />
      ) : null}
      {children}
      {iconRight && !loading && <Icon name={iconRight} className="h-4 w-4" />}
    </button>
  )
}

export function IconButton({ icon, label, className = '', ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={cx(
        'grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-40',
        className
      )}
    >
      <Icon name={icon} className="h-[18px] w-[18px]" />
    </button>
  )
}

// ---------- Surfaces ----------
export function Card({ className = '', children, ...props }) {
  return (
    <section {...props} className={cx('rounded-2xl bg-white ring-1 ring-slate-200/70 shadow-[0_1px_2px_rgba(16,24,40,0.04)]', className)}>
      {children}
    </section>
  )
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={cx('flex items-start justify-between gap-3 px-5 pt-5', className)}>
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold tracking-tight text-ink">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[13px] text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

const TONES = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  red: 'bg-red-50 text-red-700 ring-red-600/15',
  amber: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  blue: 'bg-brand-50 text-brand-700 ring-brand/20',
  slate: 'bg-slate-100 text-slate-600 ring-slate-500/15',
  violet: 'bg-violet-50 text-violet-700 ring-violet-600/15'
}
const DOTS = { green: 'bg-emerald-500', red: 'bg-red-500', amber: 'bg-amber-500', blue: 'bg-brand', slate: 'bg-slate-400', violet: 'bg-violet-500' }

export function Badge({ tone = 'slate', dot = false, className = '', children }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-semibold ring-1 ring-inset', TONES[tone], className)}>
      {dot && <span className={cx('h-1.5 w-1.5 rounded-full', DOTS[tone])} />}
      {children}
    </span>
  )
}

/** KPI card */
export function Stat({ label, value, hint, icon, tone = 'blue', delta, children }) {
  const iconTone = {
    blue: 'bg-brand-50 text-brand',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
    violet: 'bg-violet-50 text-violet-600'
  }[tone]
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[12.5px] font-medium text-slate-500 sm:text-[13px]">{label}</p>
        {icon && (
          <span className={cx('hidden h-9 w-9 place-items-center rounded-xl sm:grid', iconTone)}>
            <Icon name={icon} className="h-[18px] w-[18px]" />
          </span>
        )}
      </div>
      <p className="mt-2 truncate text-[20px] font-semibold leading-none tracking-tight text-ink tabular-nums sm:text-[26px]">{value}</p>
      <div className="mt-2 flex min-h-[20px] flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-slate-500 sm:text-[12.5px]">
        {delta !== undefined && delta !== null && Number.isFinite(delta) && (
          <span className={cx('inline-flex items-center gap-0.5 font-semibold', delta >= 0 ? 'text-emerald-600' : 'text-red-600')}>
            <Icon name={delta >= 0 ? 'arrowUp' : 'arrowDown'} className="h-3.5 w-3.5" strokeWidth={2.2} />
            %{Math.abs(delta).toFixed(0)}
          </span>
        )}
        {hint && <span>{hint}</span>}
      </div>
      {children}
    </Card>
  )
}

// ---------- Inputs ----------
export function Segmented({ value, onChange, options, size = 'md', className = '' }) {
  return (
    <div role="tablist" className={cx('inline-flex rounded-xl bg-slate-100 p-1', className)}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cx(
              'inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
              size === 'sm' ? 'h-7 px-2.5 text-[12.5px]' : 'h-8 px-3 text-[13px]',
              active ? 'bg-white text-ink shadow-[0_1px_3px_rgba(16,24,40,0.12)]' : 'text-slate-500 hover:text-ink'
            )}
          >
            {o.label}
            {o.count !== undefined && (
              <span className={cx('rounded-full px-1.5 text-[11px] tabular-nums', active ? 'bg-slate-100 text-slate-600' : 'bg-white/70 text-slate-500')}>{o.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export function Select({ value, onChange, options, label, className = '' }) {
  return (
    <label className={cx('relative inline-flex', className)}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full appearance-none rounded-xl bg-white pl-3 pr-9 text-sm font-medium text-ink ring-1 ring-inset ring-slate-200 transition hover:ring-slate-300 focus:outline-none focus:ring-2 focus:ring-brand"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <Icon name="chevronD" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
    </label>
  )
}

export function Field({ label, hint, error, children, htmlFor }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-semibold text-slate-700">{label}</label>
      {children}
      {error ? <p className="mt-1 text-[12.5px] text-red-600">{error}</p> : hint ? <p className="mt-1 text-[12.5px] text-slate-500">{hint}</p> : null}
    </div>
  )
}

export const inputClass =
  'h-10 w-full rounded-xl bg-white px-3 text-sm text-ink ring-1 ring-inset ring-slate-200 placeholder:text-slate-400 transition hover:ring-slate-300 focus:outline-none focus:ring-2 focus:ring-brand'

export function SearchInput({ value, onChange, placeholder = 'Ara…', inputRef, className = '' }) {
  return (
    <label className={cx('relative block', className)}>
      <span className="sr-only">{placeholder}</span>
      <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cx(inputClass, 'pl-9 pr-10')}
      />
      {!value && (
        <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-500 sm:block">/</kbd>
      )}
    </label>
  )
}

export function Toggle({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx(
        'relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:opacity-40',
        checked ? 'bg-brand' : 'bg-slate-300'
      )}
    >
      <span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
    </button>
  )
}

export function Checkbox({ checked, onChange, label }) {
  return (
    <label className="inline-flex cursor-pointer select-none items-center gap-2 text-[13px] font-medium text-slate-600">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 rounded border-slate-300 accent-brand" />
      {label}
    </label>
  )
}

// ---------- Feedback ----------
export function EmptyState({ icon = 'sparkle', title, body, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-500">
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <p className="mt-4 text-[15px] font-semibold text-ink">{title}</p>
      {body && <p className="mt-1 max-w-sm text-[13.5px] leading-relaxed text-slate-500">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Skeleton({ className = '' }) {
  return <div className={cx('animate-pulse rounded-lg bg-slate-200/70', className)} />
}

export function CopyButton({ text, label = 'Kopyala', className = '' }) {
  const [done, setDone] = useState(false)
  const toast = useToast()
  const copy = async () => {
    try {
      await window.navigator.clipboard.writeText(text)
      setDone(true)
      toast.success('Kopyalandı')
      window.setTimeout(() => setDone(false), 1500)
    } catch {
      toast.error('Kopyalanamadı')
    }
  }
  return (
    <IconButton icon={done ? 'check' : 'copy'} label={label} onClick={copy} className={cx('h-7 w-7', className)} />
  )
}

// ---------- Toasts ----------
const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const idRef = useRef(0)
  const remove = useCallback((id) => setItems((xs) => xs.filter((t) => t.id !== id)), [])
  const push = useCallback((tone, message) => {
    const id = ++idRef.current
    setItems((xs) => [...xs.slice(-3), { id, tone, message }])
    window.setTimeout(() => remove(id), tone === 'error' ? 6000 : 3500)
  }, [remove])
  const api = useMemo(() => ({
    success: (m) => push('success', m),
    error: (m) => push('error', m),
    info: (m) => push('info', m)
  }), [push])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[10100] flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:items-end lg:pr-6">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8 }}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl bg-ink px-4 py-3 text-sm text-white shadow-[0_12px_32px_-12px_rgba(7,11,23,0.6)]"
            >
              <span className={cx('mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full', t.tone === 'error' ? 'bg-red-500' : t.tone === 'success' ? 'bg-emerald-500' : 'bg-brand')}>
                <Icon name={t.tone === 'error' ? 'x' : t.tone === 'success' ? 'check' : 'sparkle'} className="h-3 w-3" strokeWidth={3} />
              </span>
              <span className="min-w-0 flex-1 leading-snug">{t.message}</span>
              <button type="button" onClick={() => remove(t.id)} className="text-white/50 hover:text-white" aria-label="Kapat">
                <Icon name="x" className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext) || { success() {}, error() {}, info() {} }

// ---------- Overlays ----------
function useLockScroll(active) {
  useEffect(() => {
    if (!active) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [active])
}

/** Right-side panel on desktop, full-height sheet on mobile */
export function Drawer({ open, onClose, title, subtitle, headerExtra, footer, children, width = 'max-w-xl' }) {
  const ref = useFocusTrap(open, { onEscape: onClose })
  useLockScroll(open)
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[10050]" role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div
            ref={ref}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 40 }}
            className={cx('absolute inset-y-0 right-0 flex w-full flex-col bg-slate-50 shadow-[-24px_0_60px_-30px_rgba(7,11,23,0.45)]', width)}
          >
            <div className="flex items-start gap-3 border-b border-slate-200/70 bg-white px-5 py-4">
              <div className="min-w-0 flex-1">
                <div className="text-[17px] font-semibold tracking-tight text-ink">{title}</div>
                {subtitle && <div className="mt-0.5 text-[13px] text-slate-500">{subtitle}</div>}
                {headerExtra}
              </div>
              <IconButton icon="x" label="Kapat" onClick={onClose} />
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">{children}</div>
            {footer && <div className="border-t border-slate-200/70 bg-white px-5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export function ConfirmDialog({ open, title, body, confirmLabel = 'Onayla', tone = 'primary', loading = false, onConfirm, onCancel }) {
  const ref = useFocusTrap(open, { onEscape: loading ? undefined : onCancel })
  useLockScroll(open)
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[10080] grid place-items-center p-4" role="alertdialog" aria-modal="true" aria-label={title}>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-ink/50" onClick={loading ? undefined : onCancel} />
          <motion.div
            ref={ref}
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-xl', tone === 'danger' ? 'bg-red-50 text-red-600' : 'bg-brand-50 text-brand')}>
                <Icon name={tone === 'danger' ? 'alert' : 'sparkle'} className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[16px] font-semibold text-ink">{title}</h2>
                {body && <div className="mt-1.5 text-[14px] leading-relaxed text-slate-600">{body}</div>}
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="secondary" onClick={onCancel} disabled={loading}>Vazgeç</Button>
              <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export { cx }

// Lightweight SVG charts for the admin panel (no chart library).
import { useEffect, useRef, useState } from 'react'
import { cx } from './ui'

function useWidth() {
  const ref = useRef(null)
  const [width, setWidth] = useState(600)
  useEffect(() => {
    const el = ref.current
    if (!el || !window.ResizeObserver) return undefined
    const ro = new window.ResizeObserver(([entry]) => setWidth(Math.max(240, Math.round(entry.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width]
}

const niceMax = (v) => {
  if (!(v > 0)) return 1
  const exp = Math.pow(10, Math.floor(Math.log10(v)))
  const f = v / exp
  const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10
  return nf * exp
}

/**
 * Grouped bar chart for 1–2 series over time.
 * @param {{ label: string, values: number[] }[]} series
 * @param {string[]} labels
 */
export function BarChart({ labels, series, height = 260, format = (v) => v, colors = ['#2F5BFF', '#10B981'] }) {
  const [ref, width] = useWidth()
  const [hover, setHover] = useState(null)
  const pad = { top: 16, right: 8, bottom: 34, left: 56 }
  const innerW = width - pad.left - pad.right
  const innerH = height - pad.top - pad.bottom
  const max = niceMax(Math.max(0, ...series.flatMap((s) => s.values)) * 1.08)
  const n = labels.length || 1
  const band = innerW / n
  const groupW = Math.min(band * 0.7, 64)
  const barW = groupW / series.length
  const y = (v) => pad.top + innerH - (Math.max(0, v) / max) * innerH
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max)
  const labelEvery = Math.ceil(n / Math.max(1, Math.floor(innerW / 64)))

  return (
    <div ref={ref} className="relative w-full select-none">
      <svg width={width} height={height} role="img" aria-label="Zaman içinde gelir ve kâr">
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} stroke="#E2E8F0" strokeDasharray={i === 0 ? '' : '3 4'} />
            <text x={pad.left - 10} y={y(t) + 4} textAnchor="end" className="fill-slate-400 text-[11px]">{format(t, true)}</text>
          </g>
        ))}
        {labels.map((lab, i) => {
          const x0 = pad.left + band * i + (band - groupW) / 2
          return (
            <g key={lab + i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={pad.left + band * i} y={pad.top} width={band} height={innerH} fill={hover === i ? '#F1F5F9' : 'transparent'} />
              {series.map((s, si) => {
                const v = s.values[i] || 0
                const h = (Math.max(0, v) / max) * innerH
                return v > 0 ? (
                  <rect key={si} x={x0 + barW * si + 1} y={y(v)} width={Math.max(2, barW - 2)} height={h} rx={Math.min(6, barW / 3)} fill={colors[si]} opacity={hover === null || hover === i ? 1 : 0.45} />
                ) : null
              })}
              {i % labelEvery === 0 && (
                <text x={pad.left + band * i + band / 2} y={height - 12} textAnchor="middle" className="fill-slate-500 text-[11px]">{lab}</text>
              )}
            </g>
          )
        })}
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute top-2 z-10 min-w-[160px] rounded-xl bg-ink px-3 py-2 text-[12.5px] text-white shadow-xl"
          style={{ left: Math.min(Math.max(pad.left + band * hover + band / 2 - 80, 0), width - 170) }}
        >
          <p className="font-semibold">{labels[hover]}</p>
          {series.map((s, si) => (
            <p key={si} className="mt-1 flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-white/70"><span className="h-2 w-2 rounded-full" style={{ background: colors[si] }} />{s.label}</span>
              <span className="font-semibold tabular-nums">{format(s.values[hover] || 0)}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  )
}

/** Small area sparkline */
export function Sparkline({ values = [], color = '#2F5BFF', height = 40 }) {
  const [ref, width] = useWidth()
  if (values.length < 2) return <div ref={ref} style={{ height }} />
  const max = Math.max(...values, 1)
  const min = Math.min(...values, 0)
  const step = width / (values.length - 1)
  const pts = values.map((v, i) => [i * step, height - 2 - ((v - min) / (max - min || 1)) * (height - 4)])
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')
  const area = `${line} L${width},${height} L0,${height} Z`
  const id = `spark-${color.replace('#', '')}`
  return (
    <div ref={ref} className="w-full">
      <svg width={width} height={height} aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.22" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#${id})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </div>
  )
}

/** Ranked horizontal bars */
export function BarList({ items, format = (v) => v, onSelect, selected, empty = 'Veri yok' }) {
  const max = Math.max(...items.map((i) => i.value), 0)
  if (!items.length) return <p className="py-6 text-center text-[13px] text-slate-500">{empty}</p>
  return (
    <ul className="space-y-1.5">
      {items.map((it) => {
        const active = selected === it.key
        const Tag = onSelect ? 'button' : 'div'
        return (
          <li key={it.key}>
            <Tag
              type={onSelect ? 'button' : undefined}
              onClick={onSelect ? () => onSelect(it.key) : undefined}
              className={cx('relative flex w-full items-center gap-3 overflow-hidden rounded-xl px-3 py-2 text-left', onSelect && 'transition hover:bg-slate-50', active && 'ring-2 ring-brand')}
            >
              <span className="absolute inset-y-1 left-1 rounded-lg bg-brand-50" style={{ width: `calc(${max > 0 ? (it.value / max) * 100 : 0}% - 8px)` }} />
              <span className="relative min-w-0 flex-1 truncate text-[13.5px] font-medium text-ink">{it.label}</span>
              {it.meta && <span className="relative shrink-0 text-[12px] text-slate-500">{it.meta}</span>}
              <span className="relative shrink-0 text-[13.5px] font-semibold tabular-nums text-ink">{format(it.value)}</span>
            </Tag>
          </li>
        )
      })}
    </ul>
  )
}

/** Donut with legend */
export function Donut({ items, format = (v) => v, size = 148, colors = ['#2F5BFF', '#10B981', '#F59E0B', '#8B5CF6', '#94A3B8'] }) {
  const total = items.reduce((s, i) => s + Math.max(0, i.value), 0)
  const r = size / 2 - 12
  const c = 2 * Math.PI * r
  let acc = 0
  return (
    <div className="flex flex-wrap items-center gap-5">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Dağılım">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#F1F5F9" strokeWidth="16" />
        {total > 0 && items.map((it, i) => {
          const frac = Math.max(0, it.value) / total
          const dash = frac * c
          const el = (
            <circle key={it.key} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colors[i % colors.length]} strokeWidth="16"
              strokeDasharray={`${dash} ${c - dash}`} strokeDashoffset={-acc} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
          )
          acc += dash
          return el
        })}
        <text x="50%" y="48%" textAnchor="middle" className="fill-ink text-[15px] font-semibold">{format(total, true)}</text>
        <text x="50%" y="62%" textAnchor="middle" className="fill-slate-400 text-[11px]">toplam</text>
      </svg>
      <ul className="min-w-0 flex-1 space-y-2">
        {items.map((it, i) => (
          <li key={it.key} className="flex items-center gap-2 text-[13px]">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colors[i % colors.length] }} />
            <span className="min-w-0 flex-1 truncate text-slate-600">{it.label}</span>
            <span className="font-semibold tabular-nums text-ink">{total > 0 ? `%${Math.round((it.value / total) * 100)}` : '–'}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

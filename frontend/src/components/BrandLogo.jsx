// HW Drive logo: "Speed" mark (italic HW with motion lines) + italic uppercase wordmark.
// The wordmark is live text so it renders in the site's own font (Plus Jakarta Sans).
import { useId } from 'react'

export function BrandMark({ className = 'h-9 w-9' }) {
  const gid = `hwd-${useId().replace(/:/g, '')}`
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2F5BFF" />
          <stop offset="1" stopColor="#1836B8" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gid})`} />
      <g stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".55">
        <path d="M6 25h7M4 32h8M6 39h7" />
      </g>
      <g transform="skewX(-14) translate(6.5 0)" fill="#fff">
        <path d="M15 19h5.2v10.4h8.4V19h5.2v26h-5.2V34.2h-8.4V45H15z" />
        <path d="M35.5 19h5.1l2.6 16.5L46.6 19h4.6l3.4 16.5L57.2 19h5.1l-5.2 26h-4.8L49 28.6 45.7 45h-4.8z" transform="translate(-0.5 0) scale(.9 1)" />
      </g>
    </svg>
  )
}

export default function BrandLogo({ className = '', markClassName = 'h-9 w-9', textClassName = 'text-[22px]', tone = 'light' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandMark className={`shrink-0 ${markClassName}`} />
      <span
        lang="en"
        className={`whitespace-nowrap font-extrabold italic leading-none tracking-[0.01em] ${tone === 'light' ? 'text-white' : 'text-ink'} ${textClassName}`}
      >
        HW <span className={tone === 'light' ? 'text-brand-300' : 'text-brand'}>DRIVE</span>
      </span>
    </span>
  )
}

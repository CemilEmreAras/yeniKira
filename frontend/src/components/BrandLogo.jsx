// HW Rental logo: "Road H" mark + wordmark.
// The wordmark is live text so it renders in the site's own font (Plus Jakarta Sans).

export function BrandMark({ className = 'h-9 w-9' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="16" fill="#2F5BFF" />
      <path d="M13 51h9.5l3.6-38h-6.2z" fill="#fff" />
      <path d="M51 51h-9.5l-3.6-38h6.2z" fill="#fff" />
      <path d="M23.9 35h16.2l-.5-6.2H24.4z" fill="#fff" />
      <path d="M31.2 40h1.6l.4 6.5h-2.4z" fill="#fff" opacity=".85" />
      <path d="M31.5 15h1l.25 8h-1.5z" fill="#fff" opacity=".6" />
    </svg>
  )
}

export default function BrandLogo({ className = '', markClassName = 'h-9 w-9', textClassName = 'text-[22px]', tone = 'light' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandMark className={`shrink-0 ${markClassName}`} />
      <span className={`whitespace-nowrap font-extrabold leading-none tracking-[-0.035em] ${tone === 'light' ? 'text-white' : 'text-ink'} ${textClassName}`}>
        HW <span className="font-medium opacity-75">Rental</span>
      </span>
    </span>
  )
}

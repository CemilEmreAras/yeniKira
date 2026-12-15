// Language <-> URL mapping used by the router, the SEO tags, the prerender script and the sitemap.
// English lives at the root (x-default); every other language has its own path prefix (/de/about).

export const SITE_URL = 'https://www.hwmove.com'

export const LANGS = [
  { code: 'en', slug: '', hreflang: 'en' },
  { code: 'en-US', slug: 'en-us', hreflang: 'en-us' },
  { code: 'tr', slug: 'tr', hreflang: 'tr' },
  { code: 'de', slug: 'de', hreflang: 'de' },
  { code: 'es', slug: 'es', hreflang: 'es' },
  { code: 'es-MX', slug: 'es-mx', hreflang: 'es-mx' },
  { code: 'fr', slug: 'fr', hreflang: 'fr' },
  { code: 'it', slug: 'it', hreflang: 'it' },
  { code: 'nl', slug: 'nl', hreflang: 'nl' },
  { code: 'pt', slug: 'pt', hreflang: 'pt' },
  { code: 'pt-BR', slug: 'pt-br', hreflang: 'pt-br' },
  { code: 'pl', slug: 'pl', hreflang: 'pl' },
  { code: 'ru', slug: 'ru', hreflang: 'ru' },
  { code: 'ar', slug: 'ar', hreflang: 'ar' },
  { code: 'zh', slug: 'zh', hreflang: 'zh-cn' },
  { code: 'ko', slug: 'ko', hreflang: 'ko' },
  { code: 'th', slug: 'th', hreflang: 'th' }
]

// Public pages that are prerendered and listed in the sitemap.
export const PUBLIC_ROUTES = [
  { path: '/', priority: '1.0', changefreq: 'daily' },
  { path: '/locations', priority: '0.9', changefreq: 'weekly' },
  { path: '/about', priority: '0.7', changefreq: 'monthly' },
  { path: '/faq', priority: '0.8', changefreq: 'monthly' },
  { path: '/contact', priority: '0.7', changefreq: 'monthly' },
  { path: '/franchise', priority: '0.6', changefreq: 'monthly' },
  { path: '/terms', priority: '0.3', changefreq: 'yearly', sitemap: false },
  { path: '/privacy', priority: '0.3', changefreq: 'yearly', sitemap: false },
  { path: '/pre-sale-agreement', priority: '0.3', changefreq: 'yearly', sitemap: false },
  { path: '/delivery-return-policy', priority: '0.3', changefreq: 'yearly', sitemap: false }
]

const BY_SLUG = new Map(LANGS.filter((l) => l.slug).map((l) => [l.slug, l]))
const BY_CODE = new Map(LANGS.map((l) => [l.code.toLowerCase(), l]))

/** Language entry for an i18n code ('de', 'pt-BR', 'zh-CN' ...), falling back to English. */
export const langByCode = (code) => {
  const c = String(code || 'en').toLowerCase()
  return BY_CODE.get(c) || BY_CODE.get(c.split('-')[0]) || LANGS[0]
}

/** Split a pathname into its language prefix and the rest: '/de/about' -> { lang, slug: 'de', rest: '/about' } */
export const splitLangPath = (pathname = '/') => {
  const m = String(pathname).match(/^\/([a-z]{2}(?:-[a-z]{2})?)(?=\/|$)(.*)$/i)
  if (m && BY_SLUG.has(m[1].toLowerCase())) {
    return { lang: BY_SLUG.get(m[1].toLowerCase()), slug: m[1].toLowerCase(), rest: m[2] || '/' }
  }
  return { lang: LANGS[0], slug: '', rest: pathname || '/' }
}

/** Path of `path` in language `code`: ('de', '/about') -> '/de/about', ('en', '/') -> '/' */
export const pathForLang = (code, path = '/') => {
  const { slug } = langByCode(code)
  const clean = path === '/' ? '' : path.replace(/\/+$/, '')
  if (!slug) return clean || '/'
  return `/${slug}${clean}`
}

export const urlForLang = (code, path = '/') => `${SITE_URL}${pathForLang(code, path)}`

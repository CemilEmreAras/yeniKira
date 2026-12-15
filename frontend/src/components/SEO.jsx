import { Helmet } from 'react-helmet-async'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { LANGS, SITE_URL, urlForLang } from '../seo/langs'

function SEO({ 
  title, 
  description, 
  keywords, 
  image, 
  type = 'website',
  noindex = false,
  schema = null
}) {
  const { i18n } = useTranslation()
  const location = useLocation()

  // location.pathname is the page without its language prefix (the router basename)
  const pagePath = location.pathname === '/' ? '/' : location.pathname.replace(/\/+$/, '')
  const lang = i18n.language || 'en'
  const currentUrl = urlForLang(lang, pagePath)
  const siteUrl = SITE_URL

  // Default values
  const defaultTitle = 'HW Move - Car Rental Platform'
  const defaultDescription = 'Rent a car with HW Move. Find the perfect vehicle for your journey with competitive prices and reliable service.'
  // 1200x630 JPG: shown in link previews (WhatsApp, LinkedIn, X ... do not all show WebP)
  const defaultImage = `${siteUrl}/images/og-image.jpg`
  
  const hasBrandInTitle = title && /hw ?(rental|move)/i.test(title)
  const seoTitle = title
    ? (hasBrandInTitle ? title : `${title} | HW Move`)
    : defaultTitle
  const seoDescription = description || defaultDescription
  const seoImage = image || defaultImage
  const seoKeywords = keywords || 'car rental, rent a car, vehicle rental, car hire, mobility, hw move'

  return (
    <Helmet>
      {/* Basic Meta Tags */}
      <html lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} />
      <title>{seoTitle}</title>
      <meta name="description" content={seoDescription} />
      <meta name="keywords" content={seoKeywords} />
      {!noindex && <link rel="canonical" href={currentUrl} />}
      
      {/* Robots */}
      {noindex && <meta name="robots" content="noindex, nofollow" />}
      {!noindex && <meta name="robots" content="index, follow" />}
      
      {/* Open Graph / Facebook */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={currentUrl} />
      <meta property="og:title" content={seoTitle} />
      <meta property="og:description" content={seoDescription} />
      <meta property="og:image" content={seoImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:locale" content={{
        en: 'en_GB',
        'en-GB': 'en_GB',
        'en-US': 'en_US',
        de: 'de_DE',
        es: 'es_ES',
        'es-MX': 'es_MX',
        fr: 'fr_FR',
        it: 'it_IT',
        nl: 'nl_NL',
        pt: 'pt_PT',
        'pt-BR': 'pt_BR',
        pl: 'pl_PL',
        tr: 'tr_TR',
        ar: 'ar_SA',
        ru: 'ru_RU',
        zh: 'zh_CN',
        ko: 'ko_KR',
        th: 'th_TH'
      }[lang] || 'en_US'} />
      <meta property="og:site_name" content="HW Move" />
      
      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={currentUrl} />
      <meta name="twitter:title" content={seoTitle} />
      <meta name="twitter:description" content={seoDescription} />
      <meta name="twitter:image" content={seoImage} />
      
      {/* Additional Meta Tags */}
      <meta name="author" content="HW Move" />
      
      {/* Alternate Languages: every language version of this page, English at the root */}
      {!noindex && LANGS.map((l) => (
        <link key={l.code} rel="alternate" hrefLang={l.hreflang} href={urlForLang(l.code, pagePath)} />
      ))}
      {!noindex && <link rel="alternate" hrefLang="x-default" href={urlForLang('en', pagePath)} />}

      {/* Structured Data (JSON-LD) */}
      {schema && (
        <script type="application/ld+json">
          {JSON.stringify(schema).replace(/</g, '\\u003c')}
        </script>
      )}
    </Helmet>
  )
}

export default SEO

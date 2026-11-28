import { Helmet } from 'react-helmet-async'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'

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
  
  const siteUrl = 'https://www.hwrental.com'
  const cleanPathname = location.pathname === '/' ? '/' : location.pathname.replace(/\/+$/, '')
  const searchParams = new URLSearchParams(location.search)
  const queryLang = searchParams.get('lang')
  const lang = i18n.language || 'en'
  const baseUrl = `${siteUrl}${cleanPathname}`
  const currentUrl = queryLang ? `${baseUrl}?lang=${encodeURIComponent(queryLang)}` : baseUrl
  
  // Default values
  const defaultTitle = 'HW Rental - Car Rental Platform'
  const defaultDescription = 'Rent a car with HW Rental. Find the perfect vehicle for your journey with competitive prices and reliable service.'
  const defaultImage = `${siteUrl}/images/home-hero-desktop-v2.webp`
  
  const hasBrandInTitle = title && /hw ?rental/i.test(title)
  const seoTitle = title
    ? (hasBrandInTitle ? title : `${title} | HW Rental`)
    : defaultTitle
  const seoDescription = description || defaultDescription
  const seoImage = image || defaultImage
  const seoKeywords = keywords || 'car rental, rent a car, vehicle rental, car hire, mobility, hw rental'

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
      <meta property="og:site_name" content="HW Rental" />
      
      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={currentUrl} />
      <meta name="twitter:title" content={seoTitle} />
      <meta name="twitter:description" content={seoDescription} />
      <meta name="twitter:image" content={seoImage} />
      
      {/* Additional Meta Tags */}
      <meta name="author" content="HW Rental" />
      
      {/* Alternate Languages */}
      {!noindex && (
        <>
          <link rel="alternate" hrefLang="en-gb" href={`${baseUrl}?lang=en`} />
          <link rel="alternate" hrefLang="en-us" href={`${baseUrl}?lang=en-US`} />
          <link rel="alternate" hrefLang="de" href={`${baseUrl}?lang=de`} />
          <link rel="alternate" hrefLang="es" href={`${baseUrl}?lang=es`} />
          <link rel="alternate" hrefLang="es-mx" href={`${baseUrl}?lang=es-MX`} />
          <link rel="alternate" hrefLang="fr" href={`${baseUrl}?lang=fr`} />
          <link rel="alternate" hrefLang="it" href={`${baseUrl}?lang=it`} />
          <link rel="alternate" hrefLang="nl" href={`${baseUrl}?lang=nl`} />
          <link rel="alternate" hrefLang="pt" href={`${baseUrl}?lang=pt`} />
          <link rel="alternate" hrefLang="pt-br" href={`${baseUrl}?lang=pt-BR`} />
          <link rel="alternate" hrefLang="pl" href={`${baseUrl}?lang=pl`} />
          <link rel="alternate" hrefLang="tr" href={`${baseUrl}?lang=tr`} />
          <link rel="alternate" hrefLang="ar" href={`${baseUrl}?lang=ar`} />
          <link rel="alternate" hrefLang="ru" href={`${baseUrl}?lang=ru`} />
          <link rel="alternate" hrefLang="zh-cn" href={`${baseUrl}?lang=zh`} />
          <link rel="alternate" hrefLang="ko" href={`${baseUrl}?lang=ko`} />
          <link rel="alternate" hrefLang="th" href={`${baseUrl}?lang=th`} />
          <link rel="alternate" hrefLang="x-default" href={baseUrl} />
        </>
      )}

      {/* Structured Data (JSON-LD) */}
      {schema && (
        <script type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      )}
    </Helmet>
  )
}

export default SEO

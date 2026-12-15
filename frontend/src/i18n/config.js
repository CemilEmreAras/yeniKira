import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { splitLangPath } from '../seo/langs'

// English (fallback) and Turkish ship with the main bundle. The other languages are
// split into their own files and downloaded only when a visitor picks them.
import enTranslations from './locales/en.json'
import trTranslations from './locales/tr.json'

const lazyLocales = import.meta.glob(['./locales/*.json', '!./locales/en.json', '!./locales/tr.json'])
// Booking-flow texts (search results, checkout, payment, confirmation) for the other languages
const lazyBookingTexts = import.meta.glob('./extra/l10n/*.json')
// Language code -> booking text file (regional variants share the base language)
const BOOKING_FILE = {
  de: 'de', es: 'es', 'es-MX': 'es', fr: 'fr', it: 'it', nl: 'nl', pt: 'pt', 'pt-BR': 'pt',
  pl: 'pl', ar: 'ar', ru: 'ru', zh: 'zh', 'zh-CN': 'zh', ko: 'ko', th: 'th'
}

// Language code -> locale file name (without .json)
const LOCALE_FILE = {
  'en-US': 'en-US', de: 'de', es: 'es', 'es-MX': 'es-MX', fr: 'fr', it: 'it', nl: 'nl',
  pt: 'pt', 'pt-BR': 'pt-BR', pl: 'pl', ar: 'ar', ru: 'ru', zh: 'zh', 'zh-CN': 'zh', ko: 'ko', th: 'th'
}

export const LANGUAGE_STORAGE_KEY = 'hwrental_language'

// The language comes from the URL prefix (/de/about); English lives at the root.
const initialLng = typeof window !== 'undefined' ? splitLangPath(window.location.pathname).lang.code : 'en'

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: enTranslations },
      'en-GB': { translation: enTranslations },
      tr: { translation: trTranslations }
    },
    partialBundledLanguages: true,
    fallbackLng: 'en',
    defaultNS: 'translation',
    interpolation: {
      escapeValue: false
    },
    lng: initialLng
  })

// HW Move: sayfaya özel ek metinler (src/i18n/extra/*.json -> { en: {...}, tr: {...} })
// Diğer diller İngilizceye düşer (fallbackLng: 'en').
const extras = import.meta.glob('./extra/*.json', { eager: true })
for (const mod of Object.values(extras)) {
  const data = mod.default || mod
  const add = (lng, bundle) => bundle && i18n.addResourceBundle(lng, 'translation', bundle, true, true)
  add('en', data.en); add('en-GB', data.en); add('en-US', data.en); add('tr', data.tr)
}

const loading = new Map()
const ensureLocale = (lng) => {
  const file = LOCALE_FILE[lng]
  const loader = file && lazyLocales[`./locales/${file}.json`]
  if (!loader || loading.has(lng)) return loading.get(lng)
  const bookingLoader = BOOKING_FILE[lng] && lazyBookingTexts[`./extra/l10n/${BOOKING_FILE[lng]}.json`]
  const p = Promise.all([loader(), bookingLoader ? bookingLoader() : null])
    .then(([mod, booking]) => {
      // deep=true, overwrite=false: keep the HW Move extra texts already added for en-US
      i18n.addResourceBundle(lng, 'translation', mod.default || mod, true, false)
      // HW Move booking texts take precedence over the older site-wide translations
      if (booking) i18n.addResourceBundle(lng, 'translation', booking.default || booking, true, true)
      // Re-emit so components re-render with the newly loaded texts
      if (i18n.language === lng) i18n.changeLanguage(lng)
    })
    .catch(() => { loading.delete(lng) })
  loading.set(lng, p)
  return p
}

i18n.on('languageChanged', ensureLocale)
// Remember the visitor's language so a later visit to the root opens it again
i18n.on('languageChanged', (lng) => {
  try { if (typeof window !== 'undefined') window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lng) } catch { /* private mode */ }
})
ensureLocale(i18n.language)

/** Load a language's texts (resolves when they are available). Used before rendering a page. */
export const loadLanguage = (lng) => ensureLocale(lng) || Promise.resolve()

export default i18n

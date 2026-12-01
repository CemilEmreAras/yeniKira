import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'

// English (fallback) and Turkish ship with the main bundle. The other languages are
// split into their own files and downloaded only when a visitor picks them.
import enTranslations from './locales/en.json'
import trTranslations from './locales/tr.json'

const lazyLocales = import.meta.glob(['./locales/*.json', '!./locales/en.json', '!./locales/tr.json'])

// Language code -> locale file name (without .json)
const LOCALE_FILE = {
  'en-US': 'en-US', de: 'de', es: 'es', 'es-MX': 'es-MX', fr: 'fr', it: 'it', nl: 'nl',
  pt: 'pt', 'pt-BR': 'pt-BR', pl: 'pl', ar: 'ar', ru: 'ru', zh: 'zh', 'zh-CN': 'zh', ko: 'ko', th: 'th'
}

i18n
  .use(LanguageDetector)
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
    detection: {
      order: ['querystring', 'localStorage'],
      lookupQuerystring: 'lang',
      caches: ['localStorage'],
      lookupLocalStorage: 'hwrental_language'
    }
  })

// HW Rental: sayfaya özel ek metinler (src/i18n/extra/*.json -> { en: {...}, tr: {...} })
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
  const p = loader()
    .then((mod) => {
      // deep=true, overwrite=false: keep the HW Rental extra texts already added for en-US
      i18n.addResourceBundle(lng, 'translation', mod.default || mod, true, false)
      // Re-emit so components re-render with the newly loaded texts
      if (i18n.language === lng) i18n.changeLanguage(lng)
    })
    .catch(() => { loading.delete(lng) })
  loading.set(lng, p)
  return p
}

i18n.on('languageChanged', ensureLocale)
ensureLocale(i18n.language)

export default i18n

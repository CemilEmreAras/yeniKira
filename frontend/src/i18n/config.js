import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'

import enTranslations from './locales/en.json'
import enUSTranslations from './locales/en-US.json'
import trTranslations from './locales/tr.json'
import deTranslations from './locales/de.json'
import itTranslations from './locales/it.json'
import esTranslations from './locales/es.json'
import esMXTranslations from './locales/es-MX.json'
import frTranslations from './locales/fr.json'
import nlTranslations from './locales/nl.json'
import ptTranslations from './locales/pt.json'
import ptBRTranslations from './locales/pt-BR.json'
import plTranslations from './locales/pl.json'
import arTranslations from './locales/ar.json'
import ruTranslations from './locales/ru.json'
import zhTranslations from './locales/zh.json'
import koTranslations from './locales/ko.json'
import thTranslations from './locales/th.json'

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: {
        translation: enTranslations
      },
      'en-GB': {
        translation: enTranslations
      },
      'en-US': {
        translation: enUSTranslations
      },
      de: {
        translation: deTranslations
      },
      es: {
        translation: esTranslations
      },
      'es-MX': {
        translation: esMXTranslations
      },
      fr: {
        translation: frTranslations
      },
      it: {
        translation: itTranslations
      },
      nl: {
        translation: nlTranslations
      },
      pt: {
        translation: ptTranslations
      },
      'pt-BR': {
        translation: ptBRTranslations
      },
      pl: {
        translation: plTranslations
      },
      tr: {
        translation: trTranslations
      },
      ar: {
        translation: arTranslations
      },
      ru: {
        translation: ruTranslations
      },
      zh: {
        translation: zhTranslations
      },
      'zh-CN': {
        translation: zhTranslations
      },
      ko: {
        translation: koTranslations
      },
      th: {
        translation: thTranslations
      }
    },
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

export default i18n

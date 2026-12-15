import { createContext, useContext } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { pathForLang } from '../seo/langs'
import { LangNavContext } from './LangNavContext'

const LanguageContext = createContext()

export function LanguageProvider({ children }) {
  const { i18n } = useTranslation()
  const location = useLocation()
  const onNavigate = useContext(LangNavContext)

  // Switching language moves to the same page under the new language prefix (/about -> /de/about).
  const changeLanguage = (newLanguage) => {
    if (newLanguage === i18n.language) return
    const path = pathForLang(newLanguage, location.pathname) + location.search + location.hash
    if (typeof window !== 'undefined') window.history.pushState(null, '', path)
    i18n.changeLanguage(newLanguage)
    onNavigate(path)
  }

  const value = {
    language: i18n.language,
    changeLanguage
  }

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
}

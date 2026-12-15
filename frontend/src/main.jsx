import React from 'react'
import ReactDOM from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import App from './App'
import i18n, { loadLanguage, LANGUAGE_STORAGE_KEY } from './i18n/config'
import { langByCode, pathForLang, splitLangPath } from './seo/langs'
import 'react-datepicker/dist/react-datepicker.css'
import './index.css'

/**
 * A visitor who lands on an English (unprefixed) URL but uses another language is moved to the same
 * page in their language: an old ?lang=de link, a language they picked before, or the browser
 * language. English browsers (and search engine crawlers) stay on the English page.
 * Returns true when the URL was changed.
 */
function moveToPreferredLanguage() {
  const { slug, rest } = splitLangPath(window.location.pathname)
  if (slug || rest.startsWith('/admin')) return false

  const params = new URLSearchParams(window.location.search)
  let wanted = params.get('lang')
  params.delete('lang')
  if (!wanted) {
    try { wanted = window.localStorage.getItem(LANGUAGE_STORAGE_KEY) } catch { /* private mode */ }
  }
  if (!wanted && !/^en\b/i.test(window.navigator.language || 'en')) wanted = window.navigator.language

  const lang = langByCode(wanted)
  const query = params.toString()
  const target = pathForLang(lang.code, rest) + (query ? `?${query}` : '') + window.location.hash
  if (target === window.location.pathname + window.location.search + window.location.hash) return false
  window.history.replaceState(null, '', target)
  return true
}

async function boot() {
  const moved = moveToPreferredLanguage()
  const { lang } = splitLangPath(window.location.pathname)
  if (i18n.language !== lang.code) await i18n.changeLanguage(lang.code)
  await loadLanguage(lang.code)

  const root = document.getElementById('root')
  const app = (
    <React.StrictMode>
      <HelmetProvider>
        <App />
      </HelmetProvider>
    </React.StrictMode>
  )
  // Prerendered pages already contain the HTML: attach to it instead of drawing again.
  // Mismatches between the prerendered HTML and the first browser render are kept for checks
  // (window.__hydrationIssues); React then redraws that part itself.
  if (root.hasChildNodes() && !moved) {
    window.__hydrationIssues = []
    ReactDOM.hydrateRoot(root, app, {
      onRecoverableError: (err) => window.__hydrationIssues.push(String(err?.message || err).slice(0, 200))
    })
  }
  else {
    root.textContent = ''
    ReactDOM.createRoot(root).render(app)
  }
}

boot()

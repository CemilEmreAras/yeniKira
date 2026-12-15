// Build-time renderer: turns a page URL into HTML (used by scripts/prerender.mjs, never shipped to browsers).
import React from 'react'
import { renderToPipeableStream } from 'react-dom/server'
import { Writable } from 'node:stream'
import { HelmetProvider } from 'react-helmet-async'
import { StaticRouter } from 'react-router-dom'
import i18n, { loadLanguage } from './i18n/config'
import { AppTree } from './App'
import { splitLangPath } from './seo/langs'

export { LANGS, PUBLIC_ROUTES, SITE_URL, pathForLang, urlForLang } from './seo/langs'

export async function render(url) {
  const { lang, slug } = splitLangPath(url)
  if (i18n.language !== lang.code) await i18n.changeLanguage(lang.code)
  await loadLanguage(lang.code)

  const helmetContext = {}
  const app = (
    <React.StrictMode>
      <HelmetProvider context={helmetContext}>
        <StaticRouter basename={slug ? `/${slug}` : undefined} location={url}>
          <AppTree />
        </StaticRouter>
      </HelmetProvider>
    </React.StrictMode>
  )

  // Wait for every lazy page to load so the HTML is complete.
  const html = await new Promise((resolve, reject) => {
    let out = ''
    const sink = new Writable({
      write(chunk, _enc, cb) { out += chunk; cb() },
      final(cb) { resolve(out); cb() }
    })
    const stream = renderToPipeableStream(app, {
      onAllReady() { stream.pipe(sink) },
      onShellError: reject,
      onError(err) { reject(err) }
    })
  })

  return { html, helmet: helmetContext.helmet }
}

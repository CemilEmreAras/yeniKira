// Writes a ready-made HTML file for every public page in every language, plus the sitemap.
// Runs after `vite build` and `vite build --ssr` (see the "build" script in package.json).
//
//   dist/index.html            English home (prerendered)
//   dist/about/index.html      English about
//   dist/de/index.html         German home ... and so on for every language
//   dist/app.html              empty shell for the pages that are not prerendered (booking flow)
//   dist/sitemap.xml           every prerendered page with its language alternates
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const server = await import(pathToFileURL(path.join(root, 'dist-ssr', 'entry-server.js')).href)
const { render, LANGS, PUBLIC_ROUTES, pathForLang, urlForLang } = server

const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
if (!template.includes('<!--seo-start-->') || !template.includes('<div id="root"></div>')) {
  throw new Error('index.html is missing the <!--seo-start--> markers or the empty #root element')
}
// Pages that are not prerendered (search results, checkout, payment) get the empty shell.
fs.writeFileSync(path.join(dist, 'app.html'), template)
// Unknown addresses get a real 404 status from Vercel with this page; the app then shows the
// "wrong turn" page in the visitor's language.
fs.writeFileSync(path.join(dist, '404.html'), template.replace('<head>', '<head>\n  <meta name="robots" content="noindex" />'))

const fill = (html, helmet) => {
  const head = [helmet.title, helmet.meta, helmet.link, helmet.script].map((h) => h.toString()).join('\n  ')
  const htmlAttrs = helmet.htmlAttributes.toString()
  return template
    .replace(/<html[^>]*>/, `<html ${htmlAttrs}>`)
    .replace(/<!--seo-start-->[\s\S]*?<!--seo-end-->/, head)
    .replace('<div id="root"></div>', `<div id="root">${html}</div>`)
}

let count = 0
for (const lang of LANGS) {
  for (const route of PUBLIC_ROUTES) {
    const url = pathForLang(lang.code, route.path)
    const { html, helmet } = await render(url)
    const file = url === '/' ? path.join(dist, 'index.html') : path.join(dist, ...url.split('/').filter(Boolean), 'index.html')
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, fill(html, helmet))
    count++
  }
}

// Sitemap: the pages worth ranking, each listing all of its language versions.
const today = new Date().toISOString().slice(0, 10)
const alternates = (p) => [
  ...LANGS.map((l) => `    <xhtml:link rel="alternate" hreflang="${l.hreflang}" href="${urlForLang(l.code, p)}"/>`),
  `    <xhtml:link rel="alternate" hreflang="x-default" href="${urlForLang('en', p)}"/>`
].join('\n')
const entries = []
for (const route of PUBLIC_ROUTES.filter((r) => r.sitemap !== false)) {
  for (const lang of LANGS) {
    entries.push(`  <url>
    <loc>${urlForLang(lang.code, route.path)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
${alternates(route.path)}
  </url>`)
  }
}
fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>
`)

fs.rmSync(path.join(root, 'dist-ssr'), { recursive: true, force: true })
console.log(`prerendered ${count} pages, sitemap with ${entries.length} URLs`)
// The renderer keeps timers (animations, i18n) alive; the work is done.
process.exit(0)

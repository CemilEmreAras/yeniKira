import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { MonoTag, WordReveal } from './ui/hw'

// Yasal sayfalar için ortak düzen: koyu başlık bandı + yapışkan içindekiler + okunaklı metin.
// İçindekiler listesi, içerikteki <h2> başlıklarından otomatik oluşturulur ve okunan bölüm vurgulanır.
export default function LegalLayout({ title, children }) {
  const { t } = useTranslation()
  const bodyRef = useRef(null)
  const [toc, setToc] = useState([])
  const [active, setActive] = useState(0)

  useEffect(() => {
    const heads = [...(bodyRef.current?.querySelectorAll('h2') || [])]
    heads.forEach((h, i) => { h.id = `sec-${i + 1}` })
    const raf = window.requestAnimationFrame(() => setToc(heads.map((h) => h.textContent)))
    const io = new window.IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number(e.target.id.split('-')[1]) - 1)),
      { rootMargin: '-30% 0px -60% 0px' }
    )
    heads.forEach((h) => io.observe(h))
    return () => { io.disconnect(); window.cancelAnimationFrame(raf) }
  }, [children])

  return (
    <div className="hw-paper min-h-screen">
      <section className="relative overflow-hidden bg-ink px-5 pb-16 pt-36 text-white sm:px-8">
        <div className="hw-grid-dots pointer-events-none absolute inset-0 opacity-30" />
        <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-brand/30 blur-[120px]" />
        <div className="relative mx-auto max-w-6xl">
          <MonoTag index="§">{t('footer.legal')}</MonoTag>
          <WordReveal as="h1" text={title} className="mt-6 max-w-4xl text-[clamp(2.2rem,5vw,4.2rem)] font-extrabold leading-[1] tracking-[-0.035em]" />
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <nav className="sticky top-28 space-y-1 border-l border-slate-200 dark:border-white/10">
            {toc.map((label, i) => (
              <a
                key={i}
                href={`#sec-${i + 1}`}
                onClick={(e) => { e.preventDefault(); document.getElementById(`sec-${i + 1}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}
                className={`relative block py-1.5 pl-4 text-sm transition ${active === i ? 'font-semibold text-brand' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'}`}
              >
                {active === i && <motion.span layoutId="toc-bar" className="absolute -left-px top-0 h-full w-0.5 bg-brand" />}
                <span className="mr-2 font-mono text-[10px] opacity-60">{String(i + 1).padStart(2, '0')}</span>
                {label}
              </a>
            ))}
          </nav>
        </aside>
        <motion.article
          ref={bodyRef}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="hw-legal rounded-[28px] border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-ink-900 sm:p-12"
        >
          {children}
        </motion.article>
      </div>
    </div>
  )
}

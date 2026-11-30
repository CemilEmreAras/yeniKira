import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import BrandLogo from './BrandLogo'

const EASE = [0.16, 1, 0.3, 1]
const toTop = () => typeof window !== 'undefined' && window.scrollTo({ top: 0, behavior: 'smooth' })

function FooterLink({ to, children, onClick }) {
  return (
    <Link to={to} onClick={onClick} className="group relative inline-flex items-center gap-2 py-1 text-slate-400 transition-colors hover:text-white">
      <span className="h-px w-0 bg-brand-2 transition-all duration-300 group-hover:w-4" />
      {children}
    </Link>
  )
}

function Footer() {
  const { t } = useTranslation()
  const year = new Date().getFullYear()

  const quick = [
    { to: '/', label: t('nav.home'), onClick: toTop },
    { to: '/about', label: t('nav.about') },
    { to: '/locations', label: t('nav.locations') },
    { to: '/faq', label: t('nav.faq') },
    { to: '/franchise', label: t('nav.franchise') },
    { to: '/contact', label: t('nav.contact') },
  ]
  const legal = [
    { to: '/terms', label: t('footer.termsAndConditions') },
    { to: '/privacy', label: t('footer.privacyPolicy') },
    { to: '/pre-sale-agreement', label: t('footer.preSaleAgreement') },
    { to: '/delivery-return-policy', label: t('footer.deliveryReturnPolicy') },
  ]

  return (
    <footer className="relative overflow-hidden bg-ink text-white">
      <div className="h-px w-full bg-gradient-to-r from-transparent via-brand/60 to-transparent" />
      <div className="hw-grid-dots pointer-events-none absolute inset-0 opacity-25" />

      <div className="relative mx-auto max-w-7xl px-5 pt-16 sm:px-8 sm:pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr_1fr_1.1fr]">
          <div>
            <Link to="/" onClick={toTop} className="inline-block">
              <BrandLogo markClassName="h-11 w-11" textClassName="text-[26px]" />
              <span className="sr-only">HW Rental</span>
            </Link>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-slate-400">{t('footer.description')}</p>
            <div className="mt-6 flex gap-2">
              {[
                { href: 'https://www.instagram.com/hwrental/', label: 'Instagram', d: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm5 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm5.5-1.5h.01' },
                { href: 'https://www.linkedin.com/company/hw-rental', label: 'LinkedIn', d: 'M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2zM4 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4z' },
              ].map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label}
                  className="grid h-11 w-11 place-items-center rounded-full border border-white/10 text-slate-300 transition hover:-translate-y-1 hover:border-brand-2/60 hover:text-white">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={s.d} /></svg>
                </a>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.22em] text-slate-500">{t('footer.quickLinks')}</p>
            <ul className="space-y-1.5 text-sm">{quick.map((l) => <li key={l.to}><FooterLink {...l}>{l.label}</FooterLink></li>)}</ul>
          </div>

          <div>
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.22em] text-slate-500">{t('footer.legal')}</p>
            <ul className="space-y-1.5 text-sm">{legal.map((l) => <li key={l.to}><FooterLink {...l}>{l.label}</FooterLink></li>)}</ul>
          </div>

          <div>
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.22em] text-slate-500">{t('footer.contact')}</p>
            <a href="mailto:info@hwrental.com" className="group block rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-brand/50">
              <span className="block font-mono text-[10px] uppercase tracking-widest text-slate-500">E-mail</span>
              <span className="mt-1 flex items-center justify-between font-semibold">info@hwrental.com
                <svg className="h-4 w-4 transition group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </span>
            </a>
            <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <span className="block font-mono text-[10px] uppercase tracking-widest text-slate-500">HQ</span>
              <span className="mt-1 block font-semibold">İzmir, Türkiye</span>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-white/10 py-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <span>{t('footer.copyright', { year })}</span>
          <span className="flex items-center gap-4">
            <span>{t('footer.developedBy')} <a href="https://www.hwyazilim.com/" target="_blank" rel="noopener noreferrer" className="text-slate-300 hover:text-white">HW Yazılım</a></span>
            <button type="button" onClick={toTop} aria-label="Top" className="grid h-9 w-9 place-items-center rounded-full bg-white/5 text-white transition hover:-translate-y-1 hover:bg-brand">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
            </button>
          </span>
        </div>
      </div>

      {/* Giant wordmark */}
      <motion.div
        initial={{ y: '40%', opacity: 0 }}
        whileInView={{ y: '0%', opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.4, ease: EASE }}
        aria-hidden
        className="pointer-events-none select-none px-2 text-center font-extrabold leading-[0.75] tracking-[-0.06em]"
      >
        <span className="block translate-y-[14%] whitespace-nowrap bg-gradient-to-b from-white/[0.16] to-white/0 bg-clip-text text-[16vw] text-transparent">HW Rental</span>
      </motion.div>
    </footer>
  )
}

export default Footer

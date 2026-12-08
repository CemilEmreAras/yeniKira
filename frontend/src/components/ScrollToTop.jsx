import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'

export default function ScrollToTop() {
  const { pathname } = useLocation()
  const { t } = useTranslation()
  const [scrollProgress, setScrollProgress] = useState(0)
  const [isVisible, setIsVisible] = useState(false)

  // Route change reset
  useEffect(() => {
    // instant: the site's smooth scroll-behavior would otherwise animate (and can be interrupted)
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname])

  // Track scroll depth across all pages
  useEffect(() => {
    const handleScroll = () => {
      const scrollTotal = document.documentElement.scrollHeight - document.documentElement.clientHeight
      if (scrollTotal > 0) {
        const currentProgress = (window.scrollY / scrollTotal) * 100
        setScrollProgress(Math.min(100, Math.max(0, currentProgress)))
        setIsVisible(window.scrollY > 280)
      } else {
        setIsVisible(false)
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // The admin panel has its own layout; no floating back-to-top button there
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return null

  // Radius = 19, Circumference = 2 * PI * 19 ≈ 119.38
  const circumference = 119.38
  const strokeDashoffset = circumference - (circumference * scrollProgress) / 100

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.button
          type="button"
          initial={{ opacity: 0, scale: 0.7, y: 24 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.7, y: 24 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          onClick={handleScrollToTop}
          aria-label={t('common.backToTop', 'Başa Dön')}
          title={t('common.backToTop', 'Başa Dön')}
          className="fixed bottom-6 right-6 hidden lg:flex z-[9990] w-12 h-12 rounded-full bg-slate-900/95 text-white border border-white/20 shadow-[0_8px_30px_rgb(var(--brand)/0.45)] backdrop-blur-xl items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-95 group overflow-hidden"
        >
          {/* Circular Progress SVG */}
          <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none p-0.5" viewBox="0 0 44 44">
            <circle
              cx="22"
              cy="22"
              r="19"
              fill="none"
              stroke="rgba(255, 255, 255, 0.12)"
              strokeWidth="2.5"
            />
            <circle
              cx="22"
              cy="22"
              r="19"
              fill="none"
              stroke="url(#scrollGradientFab)"
              strokeWidth="2.8"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-100 ease-out"
            />
            <defs>
              <linearGradient id="scrollGradientFab" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="rgb(var(--brand))" />
                <stop offset="100%" stopColor="#EF4444" />
              </linearGradient>
            </defs>
          </svg>

          {/* Up Chevron Icon */}
          <svg
            className="w-4 h-4 text-white group-hover:text-brand group-hover:-translate-y-0.5 transition-all duration-200 relative z-10"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="18 15 12 9 6 15" />
          </svg>
        </motion.button>
      )}
    </AnimatePresence>
  )
}

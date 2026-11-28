import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import SEO from '../components/SEO'
import { MonoTag, WordReveal, Reveal, MagneticButton, EASE } from '../components/ui/hw'

/** Spinning wheel that stands in for the "0" of 404 */
function Wheel({ className = '' }) {
  return (
    <motion.svg
      viewBox="0 0 100 100"
      className={className}
      animate={{ rotate: 360 }}
      transition={{ duration: 6, ease: 'linear', repeat: Infinity }}
      aria-hidden
    >
      <defs>
        <linearGradient id="nfWheel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="rgb(var(--brand))" />
          <stop offset="1" stopColor="rgb(var(--brand-2))" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="44" fill="none" stroke="url(#nfWheel)" strokeWidth="9" />
      <circle cx="50" cy="50" r="31" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" />
      {[0, 72, 144, 216, 288].map((a) => (
        <rect key={a} x="47.5" y="20" width="5" height="26" rx="2.5" fill="rgba(255,255,255,0.85)" transform={`rotate(${a} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="8" fill="rgb(var(--brand-2))" />
      <circle cx="50" cy="50" r="3" fill="#070B17" />
    </motion.svg>
  )
}

const TRAILS = [
  { top: '18%', w: '38%', d: 3.2, delay: 0, o: 0.55 },
  { top: '31%', w: '22%', d: 2.4, delay: 1.1, o: 0.35 },
  { top: '46%', w: '30%', d: 4.1, delay: 0.5, o: 0.4 },
  { top: '58%', w: '18%', d: 2.8, delay: 2, o: 0.3 }
]

function NotFound() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  // subtle mouse parallax
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 60, damping: 18 })
  const sy = useSpring(my, { stiffness: 60, damping: 18 })
  const roadX = useTransform(sx, (v) => v * -18)
  const textX = useTransform(sx, (v) => v * 10)
  const textY = useTransform(sy, (v) => v * 8)

  const onMove = (e) => {
    mx.set(e.clientX / window.innerWidth - 0.5)
    my.set(e.clientY / window.innerHeight - 0.5)
  }

  const exits = [
    { to: '/locations', label: t('notFoundPage.locations', 'Locations') },
    { to: '/faq', label: t('notFoundPage.faq', 'FAQ') },
    { to: '/contact', label: t('notFoundPage.contact', 'Contact') }
  ]

  return (
    <>
      <SEO
        title={t('notFoundPage.seoTitle', '404 - Wrong turn')}
        description={t('notFound.description', 'The page you are looking for does not exist or has been moved.')}
        noindex={true}
      />
      <section
        onMouseMove={onMove}
        className="relative flex min-h-[100svh] flex-col overflow-hidden bg-ink text-white"
      >
        <div className="hw-grid-dots absolute inset-0 opacity-30" />
        <div className="pointer-events-none absolute left-1/2 top-[48%] h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-brand/25 blur-[150px]" />

        {/* light trails streaking past */}
        {TRAILS.map((tr, i) => (
          <motion.span
            key={i}
            aria-hidden
            className="pointer-events-none absolute left-0 h-px rounded-full bg-gradient-to-r from-transparent via-brand-2 to-transparent"
            style={{ top: tr.top, width: tr.w, opacity: tr.o }}
            initial={{ x: '-100%' }}
            animate={{ x: ['-100%', '360%'] }}
            transition={{ duration: tr.d, delay: tr.delay, repeat: Infinity, repeatDelay: 1.5, ease: [0.45, 0, 0.55, 1] }}
          />
        ))}

        {/* content */}
        <motion.div style={{ x: textX, y: textY }} className="relative z-10 mx-auto w-full max-w-4xl px-5 pt-32 text-center sm:px-8 sm:pt-36">
          <Reveal y={20}>
            <MonoTag>{t('notFoundPage.eyebrow', 'Error 404 / Road closed')}</MonoTag>
          </Reveal>

          <motion.div
            initial={{ opacity: 0, scale: 0.9, filter: 'blur(12px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
            transition={{ duration: 1.2, ease: EASE }}
            className="mt-6 flex items-center justify-center gap-[0.04em] text-[clamp(6rem,24vw,15rem)] font-extrabold leading-none tracking-[-0.06em]"
            aria-label="404"
          >
            <span className="hw-gradient-text">4</span>
            <Wheel className="mx-[0.02em] h-[0.78em] w-[0.78em]" />
            <span className="hw-gradient-text">4</span>
          </motion.div>

          <WordReveal
            as="h1"
            text={t('notFoundPage.title', 'Wrong turn.')}
            accent={[1]}
            delay={0.3}
            className="mt-2 text-[clamp(2.2rem,6vw,4.5rem)] font-extrabold leading-[1] tracking-[-0.04em]"
          />
          <Reveal delay={0.5}>
            <p className="mx-auto mt-5 max-w-lg text-base text-slate-400 sm:text-lg">
              {t('notFoundPage.text', "This road ends here. The page you are looking for has moved or never existed. Let's get you back on the highway.")}
            </p>
          </Reveal>

          <Reveal delay={0.65} className="mt-9 flex flex-col items-center gap-6">
            <MagneticButton
              onClick={() => navigate('/')}
              className="group inline-flex items-center gap-3 rounded-full bg-brand px-7 py-4 font-bold text-white shadow-[0_20px_50px_-15px_rgb(var(--brand)/0.9)] transition-colors hover:bg-brand-600"
            >
              <svg className="h-4 w-4 transition-transform group-hover:-translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M19 12H5M11 18l-6-6 6-6" />
              </svg>
              {t('notFoundPage.home', 'Back to the highway')}
            </MagneticButton>

            <div className="flex flex-col items-center gap-3">
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500">{t('notFoundPage.or', 'Or take another exit')}</span>
              <div className="flex flex-wrap justify-center gap-2">
                {exits.map((ex) => (
                  <Link
                    key={ex.to}
                    to={ex.to}
                    className="group inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-brand-2/50 hover:text-white"
                  >
                    {ex.label}
                    <svg className="h-3.5 w-3.5 text-brand-2 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M7 17 17 7M8 7h9v9" />
                    </svg>
                  </Link>
                ))}
              </div>
            </div>
          </Reveal>
        </motion.div>

        {/* the road that ends */}
        <motion.div style={{ x: roadX }} className="relative mt-auto h-[34vh] min-h-[220px] w-full" aria-hidden>
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1000 400" preserveAspectRatio="none">
            <defs>
              <linearGradient id="nfRoad" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0" stopColor="#0E1530" />
                <stop offset="1" stopColor="#0A1020" stopOpacity="0.4" />
              </linearGradient>
              <linearGradient id="nfEdge" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0" stopColor="rgb(var(--brand-2))" />
                <stop offset="1" stopColor="rgb(var(--brand))" stopOpacity="0.2" />
              </linearGradient>
            </defs>
            <path d="M-40 400 L455 60 L545 60 L1040 400 Z" fill="url(#nfRoad)" />
            <motion.path
              d="M-40 400 L455 60"
              stroke="url(#nfEdge)" strokeWidth="2" fill="none" vectorEffect="non-scaling-stroke"
              initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, ease: EASE, delay: 0.4 }}
            />
            <motion.path
              d="M1040 400 L545 60"
              stroke="url(#nfEdge)" strokeWidth="2" fill="none" vectorEffect="non-scaling-stroke"
              initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, ease: EASE, delay: 0.4 }}
            />
            <motion.path
              d="M500 400 L500 66"
              stroke="rgba(255,255,255,0.7)" strokeWidth="3" fill="none" strokeDasharray="22 18" vectorEffect="non-scaling-stroke"
              animate={{ strokeDashoffset: [0, -40] }}
              transition={{ duration: 0.6, ease: 'linear', repeat: Infinity }}
            />
          </svg>

          {/* barrier at the end of the road */}
          <div className="absolute left-1/2 top-[15%] -translate-x-1/2 -translate-y-full">
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1.3, ease: EASE }}
            className="flex flex-col items-center"
          >
            <span className="mb-2 rounded-md border border-brand-2/40 bg-ink/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.25em] text-brand-2 shadow-[0_0_30px_rgb(var(--brand-2)/0.35)] backdrop-blur">
              {t('notFoundPage.sign', 'Road ends')}
            </span>
            <span className="h-3 w-28 rounded-sm bg-[repeating-linear-gradient(135deg,rgb(var(--brand-2))_0_8px,#ffffff_8px_16px)] shadow-[0_0_24px_rgb(var(--brand-2)/0.6)] sm:w-36" />
            <span className="flex w-24 justify-between sm:w-32">
              <span className="h-3 w-1 bg-white/60" />
              <span className="h-3 w-1 bg-white/60" />
            </span>
            <motion.span
              className="mt-1 h-1.5 w-1.5 rounded-full bg-brand-2"
              animate={{ opacity: [1, 0.2, 1] }}
              transition={{ duration: 1.1, repeat: Infinity }}
            />
          </motion.div>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink to-transparent" />
        </motion.div>
      </section>
    </>
  )
}

export default NotFound

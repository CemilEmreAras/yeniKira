/* =====================================================================
 * HW Move UI kiti — "Night Drive" tasarım dili
 * Tüm sayfalar bu parçaları kullanır. Tasarım kuralları: DESIGN.md
 * ===================================================================== */
import { useEffect, useRef, useState } from 'react'
import { motion, useInView, useScroll, useTransform, useSpring, useMotionValue } from 'framer-motion'

export const EASE = [0.16, 1, 0.3, 1]

/** Görünür olunca yukarı kayarak beliren kapsayıcı */
export function Reveal({ children, delay = 0, y = 40, className = '', as = 'div', once = true }) {
  const M = motion[as] || motion.div
  return (
    <M
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, margin: '-80px' }}
      transition={{ duration: 0.9, delay, ease: EASE }}
      className={className}
    >
      {children}
    </M>
  )
}

/** Kelime kelime maskeli başlık animasyonu. accent: vurgulanacak kelime indexleri */
export function WordReveal({ text = '', accent = [], className = '', as = 'h2', delay = 0, accentClass = 'hw-gradient-text' }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-60px' })
  const Tag = as
  return (
    <Tag ref={ref} className={className}>
      {String(text).split(' ').map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
          <motion.span
            className={`inline-block ${accent.includes(i) ? accentClass : ''}`}
            initial={{ y: '110%', rotate: 4 }}
            animate={inView ? { y: '0%', rotate: 0 } : {}}
            transition={{ duration: 1, delay: delay + i * 0.06, ease: EASE }}
          >
            {w}&nbsp;
          </motion.span>
        </span>
      ))}
    </Tag>
  )
}

/** Küçük mono etiket: "01 / FİLO" gibi */
export function MonoTag({ index, children, tone = 'dark', className = '' }) {
  const color = tone === 'dark' ? 'text-brand-2 border-white/10 bg-white/[0.04]' : 'text-brand border-brand/15 bg-brand/[0.06]'
  return (
    <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-[0.2em] ${color} ${className}`}>
      {index && <span className="opacity-60">{index}</span>}
      {index && <span className="h-px w-4 bg-current opacity-40" />}
      {children}
    </span>
  )
}

/** Kaydırdıkça kendini çizen kesikli yol çizgisi (dikey). Bölümleri bağlamak için */
export function RoadLine({ className = '', height = 240 }) {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end center'] })
  const len = useSpring(scrollYProgress, { stiffness: 80, damping: 20 })
  return (
    <svg ref={ref} className={className} width="4" height={height} viewBox={`0 0 4 ${height}`} fill="none" aria-hidden>
      <motion.path d={`M2 0 V${height}`} stroke="url(#hwroad)" strokeWidth="2" strokeDasharray="10 10" style={{ pathLength: len }} />
      <defs>
        <linearGradient id="hwroad" x1="0" y1="0" x2="0" y2={height} gradientUnits="userSpaceOnUse">
          <stop stopColor="rgb(var(--brand))" />
          <stop offset="1" stopColor="rgb(var(--brand-2))" />
        </linearGradient>
      </defs>
    </svg>
  )
}

/** Fareye hafifçe yapışan buton */
export function MagneticButton({ children, className = '', onClick, type = 'button', strength = 0.25, ...rest }) {
  const ref = useRef(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 200, damping: 15 })
  const sy = useSpring(y, { stiffness: 200, damping: 15 })
  const move = (e) => {
    const r = ref.current.getBoundingClientRect()
    x.set((e.clientX - r.left - r.width / 2) * strength)
    y.set((e.clientY - r.top - r.height / 2) * strength)
  }
  return (
    <motion.button
      ref={ref}
      type={type}
      onClick={onClick}
      onMouseMove={move}
      onMouseLeave={() => { x.set(0); y.set(0) }}
      style={{ x: sx, y: sy }}
      whileTap={{ scale: 0.96 }}
      className={className}
      {...rest}
    >
      {children}
    </motion.button>
  )
}

/** Sonsuz kayan şerit (şehirler, avantajlar) */
export function Marquee({ items = [], speed = 40, className = '', itemClass = '' }) {
  const row = [...items, ...items]
  return (
    <div className={`relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)] ${className}`}>
      <motion.div
        className="flex w-max gap-10"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: speed, ease: 'linear', repeat: Infinity }}
      >
        {row.map((it, i) => (
          <span key={i} className={`flex shrink-0 items-center gap-10 whitespace-nowrap ${itemClass}`}>
            {it}
            <span className="h-1.5 w-1.5 rotate-45 bg-brand-2" />
          </span>
        ))}
      </motion.div>
    </div>
  )
}

/** Fareyle eğilen, kenarı ışıldayan kart */
export function TiltCard({ children, className = '', max = 6 }) {
  const ref = useRef(null)
  const rx = useMotionValue(0)
  const ry = useMotionValue(0)
  const [glow, setGlow] = useState({ x: 50, y: 50 })
  const move = (e) => {
    const r = ref.current.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    ry.set((px - 0.5) * max * 2)
    rx.set(-(py - 0.5) * max * 2)
    setGlow({ x: px * 100, y: py * 100 })
  }
  return (
    <motion.div
      ref={ref}
      onMouseMove={move}
      onMouseLeave={() => { rx.set(0); ry.set(0) }}
      style={{ rotateX: useSpring(rx, { stiffness: 150, damping: 15 }), rotateY: useSpring(ry, { stiffness: 150, damping: 15 }), transformPerspective: 900 }}
      className={`group relative ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: `radial-gradient(420px circle at ${glow.x}% ${glow.y}%, rgb(var(--brand-2)/0.16), transparent 45%)` }}
      />
      {children}
    </motion.div>
  )
}

/** Paralaks arka plan görseli */
export function Parallax({ src, alt = '', className = '', amount = 120, imgClass = '' }) {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [-amount, amount])
  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <motion.img src={src} alt={alt} style={{ y }} className={`absolute inset-0 h-[calc(100%+240px)] w-full -top-[120px] object-cover ${imgClass}`} />
    </div>
  )
}

/** Sayaç: görünür olunca 0'dan hedefe sayar */
export function CountUp({ to = 100, suffix = '', prefix = '', duration = 1.6, className = '' }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })
  // Starts at the final value so the prerendered HTML (and search engines) see the real number;
  // the count from 0 plays when the number scrolls into view.
  const [v, setV] = useState(to)
  useEffect(() => {
    if (!inView) return undefined
    let raf
    const start = window.performance.now()
    const tick = (t) => {
      const p = Math.min(1, (t - start) / (duration * 1000))
      setV(Math.round(to * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = window.requestAnimationFrame(tick)
    }
    raf = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(raf)
  }, [inView, to, duration])
  return <span ref={ref} className={className}>{prefix}{v}{suffix}</span>
}

/**
 * Alt sayfa kahramanı (hero) — tüm iç sayfalar farklı varyantla kullanabilir.
 * variant: 'split' (solda metin, sağda görsel kart) | 'center' | 'editorial' (dev başlık, altta görsel şerit)
 */
export function PageHero({ eyebrow, title, accent = [], subtitle, image, variant = 'split', children }) {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [0, 160])
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.12])
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0])
  const imgY = useTransform(scrollYProgress, [0, 1], [0, 80])

  if (variant === 'editorial') {
    return (
      <section ref={ref} className="relative overflow-hidden bg-ink pt-32 text-white sm:pt-40">
        <div className="hw-grid-dots absolute inset-0 opacity-40" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          {eyebrow && <MonoTag>{eyebrow}</MonoTag>}
          <WordReveal as="h1" text={title} accent={accent} className="mt-6 max-w-5xl text-[clamp(2.6rem,7vw,6.5rem)] font-extrabold leading-[0.95] tracking-[-0.04em]" />
          {subtitle && <Reveal delay={0.3}><p className="mt-6 max-w-xl text-lg text-slate-400">{subtitle}</p></Reveal>}
          {children}
        </div>
        {image && (
          <motion.div style={{ opacity: fade }} className="relative mt-14 h-[38vh] min-h-[260px] overflow-hidden">
            <motion.img src={image} alt="" style={{ y, scale }} className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-b from-ink via-transparent to-ink" />
          </motion.div>
        )}
      </section>
    )
  }

  if (variant === 'center') {
    return (
      <section ref={ref} className="relative flex min-h-[78vh] items-center overflow-hidden bg-ink text-white">
        {image && <motion.img src={image} alt="" style={{ y, scale }} className="absolute inset-0 h-full w-full object-cover opacity-70" />}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_10%,#070B17_75%)]" />
        <motion.div style={{ opacity: fade }} className="relative mx-auto max-w-4xl px-5 pt-24 text-center sm:px-8">
          {eyebrow && <MonoTag>{eyebrow}</MonoTag>}
          <WordReveal as="h1" text={title} accent={accent} className="mt-6 text-[clamp(2.4rem,6vw,5.5rem)] font-extrabold leading-[0.98] tracking-[-0.035em]" />
          {subtitle && <Reveal delay={0.3}><p className="mx-auto mt-6 max-w-xl text-lg text-slate-300">{subtitle}</p></Reveal>}
          {children}
        </motion.div>
      </section>
    )
  }

  // split
  return (
    <section ref={ref} className="relative overflow-hidden bg-ink pb-16 pt-32 text-white sm:pt-36 lg:pb-24">
      <div className="pointer-events-none absolute -left-40 top-20 h-[480px] w-[480px] rounded-full bg-brand/30 blur-[140px]" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1.15fr_1fr]">
        <div>
          {eyebrow && <MonoTag>{eyebrow}</MonoTag>}
          <WordReveal as="h1" text={title} accent={accent} className="mt-6 text-[clamp(2.4rem,5.5vw,5rem)] font-extrabold leading-[0.98] tracking-[-0.035em]" />
          {subtitle && <Reveal delay={0.3}><p className="mt-6 max-w-lg text-lg text-slate-400">{subtitle}</p></Reveal>}
          {children}
        </div>
        {image && (
          <motion.div
            initial={{ clipPath: 'inset(12% 12% 12% 12% round 32px)', opacity: 0 }}
            animate={{ clipPath: 'inset(0% 0% 0% 0% round 32px)', opacity: 1 }}
            transition={{ duration: 1.4, ease: EASE, delay: 0.2 }}
            className="relative aspect-[4/5] overflow-hidden rounded-[32px] border border-white/10 lg:aspect-[4/4.6]"
          >
            <motion.img src={image} alt="" style={{ y: imgY, scale: 1.15 }} className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
          </motion.div>
        )}
      </div>
    </section>
  )
}

import { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import './LoadingOverlay.css'

function LoadingOverlay({
  pickupLocation: propPickup,
  dropoffLocation: propDropoff,
  pickupDate: propPickupDate,
  dropoffDate: propDropoffDate,
  days: propDays
}) {
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()
  const [progress, setProgress] = useState(12)

  // Resolve location & date metadata from props or searchParams
  const pickupLocation = propPickup || searchParams.get('pickupLocationName') || searchParams.get('pickupId') || ''
  const dropoffLocation = propDropoff || searchParams.get('dropoffLocationName') || searchParams.get('dropoffId') || ''
  const pickupDate = propPickupDate || searchParams.get('pickupDate') || ''
  const dropoffDate = propDropoffDate || searchParams.get('dropoffDate') || ''
  const days = propDays || searchParams.get('days') || null

  // Dynamic sequential steps reflecting live automotive telematics
  const steps = useMemo(() => [
    {
      icon: '🛰️',
      title: t('loading.step1Title', 'Scanning global fleet telematics & available cars...'),
      subtitle: t('loading.step1Subtitle', 'Cross-referencing 500+ airport hubs & city hubs')
    },
    {
      icon: '🚗',
      title: t('loading.step2Title', 'Matching verified curbside delivery vehicles...'),
      subtitle: t('loading.step2Subtitle', 'Syncing tail-number flight tracking & express key handover')
    },
    {
      icon: '💎',
      title: t('loading.step3Title', 'Locking in direct partner rates & zero deposit options...'),
      subtitle: t('loading.step3Subtitle', 'Applying zero-hidden-fee transparent pricing guarantee')
    },
    {
      icon: '✨',
      title: t('loading.step4Title', 'Finalizing top-tier vehicle selection...'),
      subtitle: t('loading.step4Subtitle', 'Curating and sorting matched fleet by best value')
    }
  ], [t])

  // Realistic progressive step simulation
  useEffect(() => {
    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 95) return 95
        const increment = Math.max(1, Math.floor(Math.random() * 6))
        return Math.min(prev + increment, 95)
      })
    }, 180)

    return () => clearInterval(progressInterval)
  }, [])

  // Derived current step index from progress percentage
  const currentStepIndex = progress >= 75 ? 3 : progress >= 50 ? 2 : progress >= 25 ? 1 : 0
  const activeStep = steps[currentStepIndex] || steps[0]

  // Date range display text
  const dateRangeText = pickupDate && dropoffDate && pickupDate !== dropoffDate
    ? `${pickupDate} - ${dropoffDate}`
    : pickupDate || dropoffDate || ''

  return (
    <div className="fixed inset-0 z-[9999] bg-[#070B14] text-white flex flex-col items-center justify-between overflow-hidden select-none">
      {/* 1. Cinematic Ambient Backdrops */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-brand/20 via-[#0B1222]/80 to-[#050811] pointer-events-none" />
      <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[600px] h-[350px] bg-gradient-to-b from-brand/25 via-brand-2/15 to-transparent rounded-full blur-[120px] pointer-events-none" />
      
      {/* Futuristic Animated Highway Floor Grid */}
      <div className="loading-highway-grid" />

      {/* 2. Top Header Bar with Live Telematics Status */}
      <div className="relative z-10 w-full max-w-[1200px] mx-auto px-4 sm:px-6 pt-6 sm:pt-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img
            src="/images/logo-navbar.svg"
            alt="HW Rental"
            className="h-7 sm:h-8 w-auto object-contain filter drop-shadow-[0_2px_12px_rgb(var(--brand)/0.4)]"
          />
          <span className="hidden sm:inline-block w-px h-4 bg-white/20" />
          <span className="hidden sm:inline-block text-[11px] font-mono tracking-widest uppercase text-slate-400">
            {t('loading.engineTitle', 'Fleet Dispatch Engine')}
          </span>
        </div>

        {/* Live Network Pulse Indicator */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/80 backdrop-blur-md border border-white/10 shadow-lg text-xs font-mono">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="text-slate-300 font-medium text-[11px]">
            {t('loading.liveSync', 'Live Sync')}
          </span>
          <span className="text-emerald-400 font-bold text-[10px]">99.4%</span>
        </div>
      </div>

      {/* 3. Central Stage: Itinerary + Vehicle Podium + Live Pipeline */}
      <div className="relative z-10 w-full max-w-[560px] mx-auto px-4 py-4 flex flex-col items-center justify-center my-auto">
        
        {/* Optional Search Context Pill (Shows what user is searching) */}
        {pickupLocation && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mb-5 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/[0.06] backdrop-blur-xl border border-white/15 text-xs text-slate-200 shadow-[0_4px_20px_rgba(0,0,0,0.4)] max-w-full truncate"
          >
            <span className="text-brand font-bold text-sm">📍</span>
            <span className="font-semibold text-white truncate">{pickupLocation}</span>
            {dropoffLocation && dropoffLocation !== pickupLocation && (
              <>
                <span className="text-slate-400">➔</span>
                <span className="font-semibold text-white truncate">{dropoffLocation}</span>
              </>
            )}
            {dateRangeText && (
              <>
                <span className="text-slate-500">•</span>
                <span className="text-slate-300 font-mono text-[11px]">{dateRangeText}</span>
              </>
            )}
            {days && (
              <span className="px-2 py-0.5 rounded-full bg-brand/20 text-brand text-[10px] font-bold">
                {days} {t('carList.days', 'Days')}
              </span>
            )}
          </motion.div>
        )}

        {/* Futuristic Vehicle Video Capsule */}
        <div className="relative w-full max-w-[340px] sm:max-w-[380px] rounded-3xl p-1 bg-gradient-to-b from-brand/40 via-white/10 to-transparent shadow-[0_15px_50px_rgb(var(--brand)/0.22)] mb-6">
          <div className="relative rounded-[22px] bg-slate-950/90 backdrop-blur-2xl overflow-hidden border border-white/10 p-4 sm:p-5 flex items-center justify-center min-h-[160px] sm:min-h-[180px]">
            {/* Ambient Backlight */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgb(var(--brand)/0.18)_0%,transparent_75%)] pointer-events-none" />

            {/* Laser Scanner Line Sweeping across the stage */}
            <div className="scanner-beam absolute left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-brand to-transparent shadow-[0_0_12px_rgb(var(--brand))] pointer-events-none z-20" />

            {/* Animated Luxury Executive Vehicle SVG */}
            <div className="relative z-10 w-full max-w-[300px] flex flex-col items-center justify-center py-2">
              <svg
                viewBox="0 0 360 130"
                className="w-full h-auto drop-shadow-[0_12px_25px_rgb(var(--brand)/0.28)]"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="hwrentalBodyGrad" x1="30" y1="30" x2="330" y2="95" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#1E293B" />
                    <stop offset="50%" stopColor="#0F172A" />
                    <stop offset="100%" stopColor="#1E293B" />
                  </linearGradient>
                  <linearGradient id="hwrentalAccentGrad" x1="25" y1="70" x2="335" y2="70" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="rgb(var(--brand-2))" />
                    <stop offset="55%" stopColor="rgb(var(--brand))" />
                    <stop offset="100%" stopColor="#FBBF24" />
                  </linearGradient>
                  <linearGradient id="hwrentalGlassGrad" x1="115" y1="30" x2="235" y2="62" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#0F172A" stopOpacity="0.85" />
                  </linearGradient>
                  <linearGradient id="headlightBeam" x1="322" y1="68" x2="360" y2="75" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FDE047" stopOpacity="0.7" />
                    <stop offset="100%" stopColor="rgb(var(--brand))" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Headlight Beam */}
                <polygon points="318,64 360,55 360,86 318,74" fill="url(#headlightBeam)" />

                {/* Speed / Road Streaks */}
                <line className="road-streak-1" x1="260" y1="108" x2="335" y2="108" stroke="rgb(var(--brand))" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.65" />
                <line className="road-streak-2" x1="280" y1="114" x2="345" y2="114" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.35" />
                <line x1="24" y1="104" x2="336" y2="104" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" strokeLinecap="round" />

                {/* Sleek Coupe / Sedan Body */}
                <path
                  d="M36 82 L44 62 C48 54 62 50 86 48 L128 30 C150 22 188 22 218 32 L258 48 L302 54 C318 57 328 65 328 76 L326 86 C326 90 322 92 316 92 L292 92 C290 74 276 62 258 62 C240 62 226 74 224 92 L130 92 C128 74 114 62 96 62 C78 62 64 74 62 92 L44 92 C38 92 34 88 36 82 Z"
                  fill="url(#hwrentalBodyGrad)"
                  stroke="url(#hwrentalAccentGrad)"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />

                {/* Cabin Windows */}
                <path
                  d="M104 49 L134 34 C153 27 183 27 208 35 L242 49 Z"
                  fill="url(#hwrentalGlassGrad)"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
                <line x1="173" y1="30" x2="170" y2="49" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />

                {/* Dynamic Side Character Line */}
                <path
                  d="M72 68 Q175 62 296 68"
                  stroke="url(#hwrentalAccentGrad)"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeOpacity="0.85"
                />

                {/* Rear Tail-light & Front LED Headlight */}
                <path d="M40 64 L52 62" stroke="rgb(var(--brand-2))" strokeWidth="3.2" strokeLinecap="round" />
                <path d="M306 62 L322 66" stroke="#FDE047" strokeWidth="3" strokeLinecap="round" />

                {/* Rear Wheel */}
                <g className="car-wheel-spin">
                  <circle cx="96" cy="84" r="19" fill="#090D16" stroke="#334155" strokeWidth="3.5" />
                  <circle cx="96" cy="84" r="12" fill="none" stroke="rgb(var(--brand))" strokeWidth="1.6" strokeOpacity="0.85" />
                  <line x1="96" y1="72" x2="96" y2="96" stroke="#CBD5E1" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="84" y1="84" x2="108" y2="84" stroke="#CBD5E1" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="87.5" y1="75.5" x2="104.5" y2="92.5" stroke="#94A3B8" strokeWidth="1.3" strokeLinecap="round" />
                  <line x1="104.5" y1="75.5" x2="87.5" y2="92.5" stroke="#94A3B8" strokeWidth="1.3" strokeLinecap="round" />
                  <circle cx="96" cy="84" r="3.5" fill="rgb(var(--brand))" />
                </g>

                {/* Front Wheel */}
                <g className="car-wheel-spin">
                  <circle cx="258" cy="84" r="19" fill="#090D16" stroke="#334155" strokeWidth="3.5" />
                  <circle cx="258" cy="84" r="12" fill="none" stroke="rgb(var(--brand))" strokeWidth="1.6" strokeOpacity="0.85" />
                  <line x1="258" y1="72" x2="258" y2="96" stroke="#CBD5E1" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="246" y1="84" x2="270" y2="84" stroke="#CBD5E1" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="249.5" y1="75.5" x2="266.5" y2="92.5" stroke="#94A3B8" strokeWidth="1.3" strokeLinecap="round" />
                  <line x1="266.5" y1="75.5" x2="249.5" y2="92.5" stroke="#94A3B8" strokeWidth="1.3" strokeLinecap="round" />
                  <circle cx="258" cy="84" r="3.5" fill="rgb(var(--brand))" />
                </g>
              </svg>
            </div>

            {/* Stage Ground Glow */}
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-48 h-3 bg-brand/30 rounded-full blur-md pointer-events-none" />
          </div>
        </div>

        {/* Dynamic Animated Status Step */}
        <div className="w-full text-center mb-6 min-h-[70px] flex flex-col items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStepIndex}
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center"
            >
              <div className="inline-flex items-center gap-2 mb-2">
                <span className="text-lg">{activeStep.icon}</span>
                <h2 className="text-base sm:text-lg md:text-xl font-bold tracking-tight text-white drop-shadow-sm">
                  {activeStep.title}
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 font-normal max-w-md">
                {activeStep.subtitle}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* 4. High-Tech Laser Progress Bar + Live Percentage */}
        <div className="w-full max-w-[460px] space-y-2.5">
          <div className="flex items-center justify-between text-xs font-mono">
            <div className="flex items-center gap-2 text-slate-400">
              <span className="w-1.5 h-1.5 rounded-full bg-brand animate-ping" />
              <span>{t('loading.dispatchIndex', 'Dispatch Index')}</span>
            </div>
            <div className="font-bold text-brand text-sm">
              {progress}%
            </div>
          </div>

          {/* Progress Track */}
          <div className="relative w-full h-3 rounded-full bg-slate-900/90 border border-white/15 p-0.5 overflow-hidden shadow-inner backdrop-blur-md">
            <motion.div
              className="relative h-full rounded-full bg-gradient-to-r from-brand-500 via-brand to-brand-2 shadow-[0_0_18px_rgb(var(--brand)/0.8)]"
              style={{ width: `${progress}%` }}
              transition={{ ease: "easeOut", duration: 0.2 }}
            >
              {/* Leading Spark */}
              <div className="progress-spark absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white shadow-[0_0_8px_#ffffff]" />
            </motion.div>
          </div>

          {/* Step Pipeline Dots */}
          <div className="grid grid-cols-4 gap-1.5 pt-1">
            {steps.map((_, idx) => (
              <div
                key={idx}
                className={`h-1 rounded-full transition-all duration-300 ${
                  idx <= currentStepIndex
                    ? 'bg-brand shadow-[0_0_8px_rgb(var(--brand)/0.6)]'
                    : 'bg-white/10'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* 5. Bottom Guarantee Assurance Pods */}
      <div className="relative z-10 w-full max-w-[800px] mx-auto px-4 pb-6 sm:pb-8">
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 text-xs text-slate-400">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 backdrop-blur-md">
            <span className="text-emerald-400 font-bold">✓</span>
            <span className="text-slate-300 font-medium">
              {t('home.zeroHiddenSurcharges', 'Zero Hidden Surcharges')}
            </span>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 backdrop-blur-md">
            <span className="text-brand font-bold">⚡</span>
            <span className="text-slate-300 font-medium">
              {t('loading.airportCurbsidePriority', 'Airport Curbside Priority')}
            </span>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 backdrop-blur-md">
            <span className="text-blue-400 font-bold">🛡️</span>
            <span className="text-slate-300 font-medium">
              {t('loading.dedicatedConcierge', '24/7 Dedicated Concierge')}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoadingOverlay

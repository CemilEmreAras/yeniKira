import { useState, useEffect } from 'react'
import { useParams, Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { getReservation } from '../services/api'
import { motion } from 'framer-motion'
import { EASE, MonoTag, WordReveal } from '../components/ui/hw'
import SEO from '../components/SEO'

const isDev = false

function ReservationConfirmation() {
  const { t } = useTranslation()
  const { reservationNumber } = useParams()
  const location = useLocation()
  const [reservation, setReservation] = useState(location.state?.reservation || null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Eğer state'den rezervasyon geldiyse, API'ye gerek yok
    if (location.state?.reservation) {
      setReservation(location.state.reservation)
      setLoading(false)
      return
    }

    // State yoksa, önce localStorage'dan kontrol et
    const savedReservation = localStorage.getItem(`reservation_${reservationNumber}`)
    if (savedReservation) {
      try {
        setReservation(JSON.parse(savedReservation))
        setLoading(false)
        return
      } catch (e) {
        if (isDev) {
          console.error('LocalStorage rezervasyon parse hatası:', e)
        }
      }
    }

    // LocalStorage'da da yoksa API'den çek
    fetchReservation()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reservationNumber, location.state])

  const fetchReservation = async () => {
    try {
      // API service fonksiyonunu kullan (production'da doğru URL'i kullanır)
      const reservationData = await getReservation(reservationNumber)
      setReservation(reservationData)
      // API'den geldiyse localStorage'a kaydet
      localStorage.setItem(`reservation_${reservationNumber}`, JSON.stringify(reservationData))
    } catch (error) {
      if (isDev) {
        console.error('Rezervasyon bilgileri yüklenirken hata:', error)
      }
      // API hatası varsa, localStorage'dan tekrar dene
      const savedReservation = localStorage.getItem(`reservation_${reservationNumber}`)
      if (savedReservation) {
        try {
          setReservation(JSON.parse(savedReservation))
        } catch (e) {
          if (isDev) {
            console.error('LocalStorage rezervasyon parse hatası:', e)
          }
        }
      }
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="hw-paper min-h-[70vh]">
        <SEO title={t('reservationConfirmation.title')} noindex={true} />
        <div className="mx-auto flex max-w-xl flex-col items-center gap-5 px-5 py-28 text-center">
          <div className="relative h-1 w-48 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
            <motion.span
              className="absolute inset-y-0 left-0 w-1/3 rounded-full bg-gradient-to-r from-brand to-brand-2"
              animate={{ x: ['-100%', '300%'] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            />
          </div>
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">{t('reservationConfirmation.loading')}</div>
        </div>
      </div>
    )
  }

  if (!reservation) {
    return (
      <div className="hw-paper min-h-[70vh]">
        <SEO title={t('reservationConfirmation.title')} noindex={true} />
        <div className="mx-auto max-w-xl px-5 py-28 text-center">
          <p className="text-lg font-semibold text-red-600 dark:text-red-400">{t('reservationConfirmation.notFound')}</p>
          <Link to="/" className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3.5 font-bold text-white no-underline transition-colors hover:bg-brand-600">
            {t('reservationConfirmation.backToHome')}
          </Link>
        </div>
      </div>
    )
  }

  const car = reservation.car

  // Araç kategorisi (group_str) ve şanzıman / koltuk bilgilerini API'den gelen veriye göre ve i18n ile hazırla
  const categoryRaw = (car.group_str || car.groupStr || car.Group_Str || car.category || '').trim().toUpperCase()
  const categoryMap = {
    'STANDARD': t('common.standard'),
    'MINI': t('common.mini'),
    'ECONOMY': t('common.economy'),
    'COMPACT': t('common.compact'),
    'INTERMEDIATE': t('common.intermediate'),
    'MIDSIZE': t('common.midsize')
  }
  const categoryTag = categoryMap[categoryRaw] || categoryRaw.charAt(0) + categoryRaw.slice(1).toLowerCase() || t('common.standard')

  const transmissionStr = (car.transmission || car.Transmission || '').toLowerCase()
  const isManual = transmissionStr.includes('manuel') || transmissionStr.includes('manual') || transmissionStr === 'm'
  const transmissionText = isManual ? t('common.manual') : t('common.automatic')

  const seats = car.seats || car.Seats || car.chairs || car.Chairs || 5

  const refNo = reservation.externalRezId || reservation.reservationNumber
  const statusCls =
    reservation.status === 'pending' ? 'border-brand-2/40 bg-brand-2/10 text-brand-700 dark:text-brand-2' :
      reservation.status === 'confirmed' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' :
        reservation.status === 'cancelled' ? 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400' :
          'border-brand/30 bg-brand/10 text-brand dark:text-brand-300'
  const fmt = (v) => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  return (
    <div className="hw-paper min-h-[80vh] pb-20 text-slate-900 dark:text-slate-100 print:bg-white">
      <SEO title={t('reservationConfirmation.title')} noindex={true} />

      {/* ============ Gece bandı: kutlama ============ */}
      <section className="relative overflow-hidden bg-ink pb-36 pt-14 text-center text-white sm:pt-16 print:hidden">
        <div className="hw-grid-dots absolute inset-0 opacity-40" aria-hidden="true" />
        <div className="pointer-events-none absolute left-1/2 top-10 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-brand/30 blur-[130px]" aria-hidden="true" />
        {/* Işık izleri patlaması */}
        <div className="pointer-events-none absolute left-1/2 top-[108px] sm:top-[116px]" aria-hidden="true">
          {Array.from({ length: 12 }).map((_, i) => (
            <motion.span
              key={i}
              className="absolute left-0 top-0 h-px w-16 origin-left bg-gradient-to-r from-brand-2 to-transparent"
              style={{ rotate: i * 30 }}
              initial={{ scaleX: 0, opacity: 0, x: 0 }}
              animate={{ scaleX: [0, 1, 0.6], opacity: [0, 1, 0], x: [40, 70, 110] }}
              transition={{ duration: 1.3, delay: 0.9 + (i % 3) * 0.05, ease: EASE }}
            />
          ))}
        </div>

        <div className="relative mx-auto max-w-3xl px-5">
          {/* Çizilerek beliren onay işareti */}
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 16 }}
            className="relative mx-auto h-24 w-24 sm:h-28 sm:w-28"
          >
            <motion.span
              className="absolute inset-0 rounded-full bg-brand/30"
              initial={{ scale: 1, opacity: 0.8 }}
              animate={{ scale: 1.9, opacity: 0 }}
              transition={{ duration: 1.6, delay: 0.9, ease: 'easeOut' }}
              aria-hidden="true"
            />
            <svg viewBox="0 0 120 120" className="relative h-full w-full" fill="none" aria-hidden="true">
              <defs>
                <linearGradient id="hwConfCheck" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
                  <stop stopColor="rgb(var(--brand))" />
                  <stop offset="1" stopColor="rgb(var(--brand-2))" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="54" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
              <motion.circle
                cx="60" cy="60" r="54"
                stroke="url(#hwConfCheck)" strokeWidth="6" strokeLinecap="round"
                transform="rotate(-90 60 60)"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.9, ease: EASE, delay: 0.1 }}
              />
              <motion.path
                d="M38 62l15 15 30-33"
                stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.55, ease: EASE, delay: 0.75 }}
              />
            </svg>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.8, ease: EASE }} className="mt-7">
            <MonoTag index="OK">{t('reservationConfirmationPage.eyebrow')}</MonoTag>
          </motion.div>
          <WordReveal
            as="h1"
            text={t('reservationConfirmation.title')}
            accent={[String(t('reservationConfirmation.title')).split(' ').length - 1]}
            delay={0.7}
            className="mt-5 text-[clamp(2.1rem,6vw,4.4rem)] font-extrabold leading-[1] tracking-[-0.035em]"
          />
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.1, duration: 0.8 }}
            className="mx-auto mt-5 max-w-lg text-base text-slate-400"
          >
            {t('reservationConfirmationPage.subtitle')}
          </motion.p>
        </div>
      </section>

      {/* ============ Bilet ============ */}
      <div className="relative mx-auto -mt-24 max-w-5xl px-4 sm:px-6 print:mt-0">
        <motion.div
          initial={{ opacity: 0, y: 60, rotateX: 12 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          transition={{ duration: 1.1, ease: EASE, delay: 0.9 }}
          style={{ transformPerspective: 1200 }}
          className="relative grid overflow-hidden rounded-[28px] bg-white shadow-[0_50px_100px_-50px_rgba(7,11,23,0.55)] md:grid-cols-[minmax(0,1fr)_280px] dark:bg-ink-800"
        >
          {/* Ana bölüm */}
          <div className="min-w-0 p-5 sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-slate-400">HW Rental · {t('reservationConfirmationPage.ticket')}</span>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand dark:text-brand-2">{t('reservationConfirmation.carInformation')}</span>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-[200px_minmax(0,1fr)] sm:items-center">
              <div className="relative flex h-[130px] items-center justify-center overflow-hidden rounded-3xl bg-ink">
                <div className="hw-grid-dots absolute inset-0 opacity-40" aria-hidden="true" />
                <div className="absolute inset-x-6 bottom-4 h-6 rounded-[50%] bg-brand-2/30 blur-xl" aria-hidden="true" />
                <motion.img
                  initial={{ x: -50, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ duration: 1, ease: EASE, delay: 1.3 }}
                  src={(() => {
                    // Backend'den gelen image field'ını direkt kullan (artık direkt https://t1.trvcar.com/ formatında)
                    if (car.image && car.image.trim() !== '' && !car.image.includes('data:image/svg+xml')) {
                      // Backend artık direkt https://t1.trvcar.com/{image_path} formatında URL döndürüyor
                      const imageUrl = car.image;

                      // Resim URL'ini logla (sadece development)
                      if (isDev) {
                        console.log(`🖼️ ReservationConfirmation: ${car.brand || car.Brand} ${car.model || car.Car_Name}`)
                        console.log(`  🔗 Image URL:`, imageUrl)
                      }

                      return imageUrl;
                    }

                    // Hiç resim yoksa placeholder
                    if (isDev) {
                      console.warn(`⚠️ ReservationConfirmation: ${car.brand || car.Brand} ${car.model || car.Car_Name} - Resim yok, placeholder kullanılıyor`)
                    }
                    return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2Y1ZjVmNSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMjAiIGZpbGw9IiM5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5BcmHDpyBSZXNtaTwvdGV4dD48L3N2Zz4=';
                  })()}
                  alt={`${car.brand || car.Brand} ${car.model || car.Car_Name}`}
                  className="relative max-h-full max-w-full object-contain p-3 drop-shadow-[0_18px_22px_rgba(0,0,0,0.5)]"
                  onError={(e) => {
                    if (!e.target.src.includes('data:image/svg+xml')) {
                      e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2Y1ZjVmNSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMjAiIGZpbGw9IiM5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5BcmHDpyBSZXNtaTwvdGV4dD48L3N2Zz4=';
                    }
                  }}
                />
              </div>
              <div className="min-w-0">
                <h2 className="m-0 text-2xl font-extrabold tracking-[-0.03em] text-slate-900 dark:text-white">
                  {(car.brand || car.Brand)} {(car.model || car.Car_Name)} <span className="text-slate-400">{car.year || new Date().getFullYear()}</span>
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[categoryTag, transmissionText, `${seats} ${t('reservationConfirmation.seats')}`].map((chip, i) => (
                    <span key={i} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
                      {chip}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Rota */}
            <div className="mt-7 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3 sm:gap-5">
              <div className="min-w-0">
                <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">{t('reservationConfirmation.pickupLocation')}</div>
                <div className="mt-1 break-words text-base font-extrabold tracking-[-0.02em] text-slate-900 sm:text-lg dark:text-white">{reservation.pickupLocation?.city}</div>
                <div className="break-words text-xs text-slate-500 dark:text-slate-400">{reservation.pickupLocation?.address}</div>
                <div className="mt-2 inline-block rounded-lg bg-ink px-2.5 py-1 font-mono text-[12px] font-semibold text-white dark:bg-white/10">
                  {new Date(reservation.pickupDate).toLocaleDateString('en-US')}
                </div>
              </div>
              <div className="flex w-12 items-center pt-6 sm:w-24" aria-hidden="true">
                <span className="h-2 w-2 shrink-0 rounded-full border-2 border-brand" />
                <motion.svg className="h-2 flex-1" viewBox="0 0 60 4" preserveAspectRatio="none">
                  <motion.line
                    x1="0" y1="2" x2="60" y2="2" stroke="rgb(var(--brand))" strokeWidth="1.5" strokeDasharray="4 4"
                    initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1, delay: 1.4, ease: EASE }}
                  />
                </motion.svg>
                <span className="h-2 w-2 shrink-0 rounded-full bg-brand" />
              </div>
              <div className="min-w-0 text-right">
                <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
                  {!reservation.dropoffLocation?.sameLocation ? t('reservationConfirmation.dropoffLocation') : t('reservationConfirmation.dropoffDate')}
                </div>
                {!reservation.dropoffLocation?.sameLocation ? (
                  <>
                    <div className="mt-1 break-words text-base font-extrabold tracking-[-0.02em] text-slate-900 sm:text-lg dark:text-white">{reservation.dropoffLocation?.city}</div>
                    <div className="break-words text-xs text-slate-500 dark:text-slate-400">{reservation.dropoffLocation?.address}</div>
                  </>
                ) : (
                  <div className="mt-1 break-words text-base font-extrabold tracking-[-0.02em] text-slate-900 sm:text-lg dark:text-white">{reservation.pickupLocation?.city}</div>
                )}
                <div className="mt-2 inline-block rounded-lg bg-ink px-2.5 py-1 font-mono text-[12px] font-semibold text-white dark:bg-white/10">
                  {new Date(reservation.dropoffDate).toLocaleDateString('en-US')}
                </div>
              </div>
            </div>

            {/* Detay ızgarası */}
            <div className="mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-3xl border border-slate-200 bg-slate-200 sm:grid-cols-2 dark:border-white/10 dark:bg-white/10">
              {[
                [t('reservationConfirmation.pickupDate'), new Date(reservation.pickupDate).toLocaleDateString('en-US')],
                [t('reservationConfirmation.dropoffDate'), new Date(reservation.dropoffDate).toLocaleDateString('en-US')],
                [t('reservationConfirmation.fullName'), `${reservation.user.firstName} ${reservation.user.lastName}`],
                [t('reservationConfirmation.email'), reservation.user.email],
                [t('reservationConfirmation.phone'), reservation.user.phone],
                [t('reservationConfirmation.pickupLocation'), `${reservation.pickupLocation?.city}, ${reservation.pickupLocation?.address}`],
                ...(!reservation.dropoffLocation?.sameLocation
                  ? [[t('reservationConfirmation.dropoffLocation'), `${reservation.dropoffLocation?.city}, ${reservation.dropoffLocation?.address}`]]
                  : []),
              ].map(([label, value], i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, ease: EASE, delay: 0.05 * i }}
                  className="min-w-0 bg-white px-4 py-3.5 dark:bg-ink-800"
                >
                  <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">{label}</div>
                  <div className="mt-1 break-words text-sm font-semibold text-slate-900 dark:text-white">{value}</div>
                </motion.div>
              ))}
            </div>
            <div className="mt-3 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
              {t('reservationConfirmation.personalInformation')} · {t('reservationConfirmation.reservationDetails')}
            </div>
          </div>

          {/* Perforasyon (masaüstü dikey, mobil yatay) */}
          <div className="pointer-events-none absolute inset-y-0 right-[280px] hidden w-0 md:block" aria-hidden="true">
            <span className="hw-paper absolute -left-3 -top-3 h-6 w-6 rounded-full" />
            <span className="hw-paper absolute -bottom-3 -left-3 h-6 w-6 rounded-full" />
            <span className="absolute inset-y-6 left-0 border-l-2 border-dashed border-slate-200 dark:border-white/15" />
          </div>
          <div className="relative md:hidden" aria-hidden="true">
            <span className="hw-paper absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full" />
            <span className="hw-paper absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full" />
            <div className="mx-6 border-t-2 border-dashed border-slate-200 dark:border-white/15" />
          </div>

          {/* Koçan (stub) */}
          <div className="relative flex flex-col gap-5 overflow-hidden bg-ink p-5 text-white sm:p-7">
            <div className="hw-grid-dots pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />
            <div className="relative">
              <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-slate-400">{t('reservationConfirmation.reservationNo')}</div>
              <div className="mt-1 break-all font-mono text-xl font-bold text-brand-2">{refNo}</div>
            </div>
            <div className="relative">
              <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-slate-400">{t('reservationConfirmation.status')}</div>
              <span className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${statusCls}`}>
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {reservation.status === 'pending' && t('reservationConfirmation.statusPending')}
                {reservation.status === 'confirmed' && t('reservationConfirmation.statusConfirmed')}
                {reservation.status === 'cancelled' && t('reservationConfirmation.statusCancelled')}
                {reservation.status === 'completed' && t('reservationConfirmation.statusCompleted')}
              </span>
            </div>

            <div className="relative space-y-3 border-t border-white/10 pt-4">
              <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-slate-400">{t('reservationConfirmation.paymentInformation')}</div>
              {reservation.basePrice && (
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-slate-400">{t('reservationConfirmation.carRental')}</span>
                  <strong className="font-mono">{reservation.currency} {fmt(reservation.basePrice)}</strong>
                </div>
              )}
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-slate-400">{t('reservationConfirmation.totalAmount')}</span>
                <strong className="font-mono">{reservation.currency} {fmt(reservation.totalPrice || 0)}</strong>
              </div>
              {reservation.paymentAmount && (
                <div className="rounded-2xl bg-gradient-to-br from-brand to-brand-600 p-4">
                  <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/70">{t('reservationConfirmation.amountToPay')}</div>
                  <div className="mt-1 text-2xl font-extrabold tracking-[-0.03em]">{reservation.currency} {fmt(reservation.paymentAmount)}</div>
                  {reservation.paymentAmount < (reservation.totalPrice || 0) && (
                    <small className="mt-1 block text-xs text-white/70">
                      ({t('reservationConfirmation.partialPaymentNote')})
                    </small>
                  )}
                </div>
              )}
            </div>

            {/* Barkod motifi */}
            <div className="relative mt-auto flex h-10 items-end gap-[3px] opacity-70" aria-hidden="true">
              {String(refNo || 'HWRENTAL').split('').concat(String(refNo || 'HW').split('')).slice(0, 28).map((ch, i) => (
                <span key={i} className="block bg-white" style={{ width: (ch.charCodeAt(0) % 3) + 1, height: `${55 + (ch.charCodeAt(0) * (i + 3)) % 45}%` }} />
              ))}
            </div>
          </div>
        </motion.div>

        {/* Not */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE, delay: 1.4 }}
          className="mt-6 flex items-start gap-3 rounded-3xl border border-brand/20 bg-brand/[0.06] p-5 dark:border-brand-2/20 dark:bg-brand-2/[0.05]"
        >
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand text-white" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 6h16v12H4zM4 7l8 6 8-6" /></svg>
          </span>
          <p className="m-0 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            <strong className="text-slate-900 dark:text-white">{t('reservationConfirmation.note')}:</strong>{' '}
            {
              (reservation.extras?.extendedCancellation || reservation.extras?.selected?.extendedCancellation)
                ? `Your reservation confirmation has been sent to ${reservation.user.email}. You can cancel your reservation free of charge even during the final 72 hours before the vehicle pick-up time.`
                : t('reservationConfirmation.noteText', { email: reservation.user.email })
            }
          </p>
        </motion.div>

        {/* Eylemler */}
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row print:hidden">
          <Link to="/" className="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-7 py-3.5 text-center font-bold text-white no-underline transition-colors hover:bg-brand-600">
            {t('reservationConfirmation.backToHome')}
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6l6 6-6 6" /></svg>
          </Link>
          <button
            onClick={() => window.print()}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-7 py-3.5 font-bold text-slate-900 transition-colors hover:border-slate-400 dark:border-white/15 dark:bg-white/[0.04] dark:text-white dark:hover:border-white/30"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z" /></svg>
            {t('reservationConfirmation.print')}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ReservationConfirmation

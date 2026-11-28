import React from 'react';
import { useLocation, useSearchParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import SEO from '../components/SEO';
import { EASE, MonoTag } from '../components/ui/hw';

/* ---------- Animasyonlu illüstrasyonlar (yalnızca sunum) ---------- */

// Başarılı: kart yoldan geçip onay noktasına varır, halka ve onay işareti çizilir
function SuccessArt() {
    return (
        <svg viewBox="0 0 320 180" className="h-auto w-full max-w-[320px]" fill="none" aria-hidden="true">
            <defs>
                <linearGradient id="hwPrOk" x1="0" y1="0" x2="320" y2="0" gradientUnits="userSpaceOnUse">
                    <stop stopColor="rgb(var(--brand))" />
                    <stop offset="1" stopColor="rgb(var(--brand-2))" />
                </linearGradient>
                <radialGradient id="hwPrGlow" cx="0.5" cy="0.5" r="0.5">
                    <stop stopColor="rgb(var(--brand-2))" stopOpacity="0.45" />
                    <stop offset="1" stopColor="rgb(var(--brand-2))" stopOpacity="0" />
                </radialGradient>
            </defs>
            {/* Yol */}
            <path d="M10 150 H310" stroke="rgba(255,255,255,0.12)" strokeWidth="2" />
            <motion.path
                d="M10 150 H310" stroke="url(#hwPrOk)" strokeWidth="2.5" strokeDasharray="12 10"
                initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease: EASE }}
            />
            {/* Işık parlaması */}
            <motion.circle cx="230" cy="78" r="70" fill="url(#hwPrGlow)"
                initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 1, delay: 1.1 }} style={{ transformOrigin: '230px 78px' }} />
            {/* Onay halkası */}
            <circle cx="230" cy="78" r="44" stroke="rgba(255,255,255,0.08)" strokeWidth="5" />
            <motion.circle cx="230" cy="78" r="44" stroke="url(#hwPrOk)" strokeWidth="5" strokeLinecap="round"
                transform="rotate(-90 230 78)"
                initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, delay: 0.9, ease: EASE }} />
            <motion.path d="M212 79l12 12 25-27" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"
                initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, delay: 1.6, ease: EASE }} />
            {/* Kart: yoldan kayarak gelir */}
            <motion.g initial={{ x: -180, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 1.1, delay: 0.3, ease: EASE }}>
                <rect x="40" y="96" width="92" height="58" rx="10" fill="#0F1830" stroke="rgba(255,255,255,0.18)" />
                <rect x="40" y="108" width="92" height="10" fill="rgba(255,255,255,0.1)" />
                <rect x="52" y="130" width="34" height="6" rx="3" fill="url(#hwPrOk)" />
                <rect x="52" y="140" width="20" height="4" rx="2" fill="rgba(255,255,255,0.25)" />
                <circle cx="116" cy="138" r="7" fill="rgb(var(--brand-2))" fillOpacity="0.7" />
                {/* Hız izleri */}
                <motion.path d="M10 112 H32 M18 124 H34 M6 136 H30" stroke="rgb(var(--brand-2))" strokeWidth="2" strokeLinecap="round"
                    initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0] }} transition={{ duration: 1.1, delay: 0.3 }} />
            </motion.g>
            {/* Kıvılcımlar */}
            {[[284, 30], [292, 92], [178, 26], [186, 120]].map(([cx, cy], i) => (
                <motion.circle key={i} cx={cx} cy={cy} r="3" fill="rgb(var(--brand-2))"
                    initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1.4, 1], opacity: [0, 1, 0.6] }}
                    transition={{ duration: 0.7, delay: 1.8 + i * 0.08 }} style={{ transformOrigin: `${cx}px ${cy}px` }} />
            ))}
        </svg>
    );
}

// Başarısız: kart bariyere takılır, sarsılır; X işareti çizilir
function FailArt() {
    return (
        <svg viewBox="0 0 320 180" className="h-auto w-full max-w-[320px]" fill="none" aria-hidden="true">
            <path d="M10 150 H310" stroke="rgba(255,255,255,0.12)" strokeWidth="2" strokeDasharray="12 10" />
            {/* Bariyer */}
            <motion.g initial={{ rotate: -70 }} animate={{ rotate: 0 }} transition={{ duration: 0.8, delay: 0.2, ease: EASE }} style={{ transformOrigin: '196px 110px' }}>
                <rect x="196" y="104" width="110" height="12" rx="6" fill="#16213F" stroke="rgba(255,255,255,0.18)" />
                {[0, 1, 2, 3].map((i) => (
                    <rect key={i} x={208 + i * 26} y="104" width="12" height="12" fill="#dc2626" fillOpacity="0.85" />
                ))}
            </motion.g>
            <rect x="188" y="100" width="16" height="52" rx="4" fill="#0F1830" stroke="rgba(255,255,255,0.18)" />
            {/* Kart: bariyere çarpar ve sarsılır */}
            <motion.g
                initial={{ x: -170, opacity: 0 }}
                animate={{ x: [-170, 0, -10, 4, -3, 0], opacity: 1 }}
                transition={{ duration: 1.4, delay: 0.4, ease: 'easeOut', times: [0, 0.5, 0.62, 0.74, 0.86, 1] }}
            >
                <rect x="82" y="96" width="92" height="58" rx="10" fill="#0F1830" stroke="rgba(255,255,255,0.18)" />
                <rect x="82" y="108" width="92" height="10" fill="rgba(255,255,255,0.1)" />
                <rect x="94" y="130" width="34" height="6" rx="3" fill="rgba(255,255,255,0.3)" />
                <rect x="94" y="140" width="20" height="4" rx="2" fill="rgba(255,255,255,0.2)" />
            </motion.g>
            {/* X rozeti */}
            <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 1.3 }} style={{ transformOrigin: '128px 56px' }}>
                <circle cx="128" cy="56" r="30" fill="#dc2626" fillOpacity="0.15" stroke="#dc2626" strokeWidth="4" />
                <motion.path d="M117 45l22 22M139 45l-22 22" stroke="#f87171" strokeWidth="6" strokeLinecap="round"
                    initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 1.55, ease: EASE }} />
            </motion.g>
        </svg>
    );
}

const PaymentResult = () => {
    const { t } = useTranslation();
    const location = useLocation();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const isSuccess = location.pathname === '/payment-success';
    const oid = searchParams.get('oid');
    const rezId = searchParams.get('rezId');
    const reason = searchParams.get('reason');

    const formatReason = (rawReason) => {
        if (!rawReason) return t('paymentResult.failedMessage', 'Ödeme işlemi banka tarafından onaylanmadı.');

        const lower = rawReason.toLowerCase();
        if (lower.includes('3d user enrollment') || lower.includes('3d authentication') || lower.includes('3d verification') || lower.includes('3dstatus')) {
            return t('paymentResult.s3dStepFail', '3D Secure doğrulaması tamamlanamadı veya iptal edildi.');
        }
        if (lower.includes('ip restriction')) {
            return t('paymentResult.ipRestriction', 'Banka sistemi IP kısıtlaması nedeniyle ödeme reddedildi.');
        }

        return t('paymentResult.failedMessage', 'Ödeme işlemi banka tarafından onaylanmadı.');
    };

    return (
        <div className="relative flex min-h-[80vh] items-center justify-center overflow-hidden bg-ink px-4 py-14 text-white sm:px-6">
            <SEO
                title={isSuccess ? t('paymentResult.successTitle', 'Payment Confirmed') : t('paymentResult.failedTitle', 'Payment Failed')}
                noindex={true}
            />
            <div className="hw-grid-dots pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
            <div
                className={`pointer-events-none absolute left-1/2 top-1/3 h-[460px] w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[140px] ${isSuccess ? 'bg-brand/35' : 'bg-red-600/20'}`}
                aria-hidden="true"
            />

            <motion.div
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, ease: EASE }}
                className="relative w-full max-w-[520px] overflow-hidden rounded-[28px] border border-white/10 bg-ink-800/80 backdrop-blur-xl"
            >
                <div className={`h-1 w-full ${isSuccess ? 'bg-gradient-to-r from-brand to-brand-2' : 'bg-red-600'}`} />
                <div className="px-6 pb-8 pt-7 text-center sm:px-9">
                    <div className="flex justify-center">
                        <MonoTag index={isSuccess ? 'OK' : 'ERR'}>
                            {isSuccess ? t('paymentResultPage.eyebrowSuccess') : t('paymentResultPage.eyebrowFail')}
                        </MonoTag>
                    </div>

                    <div className="mx-auto mt-6 flex justify-center">
                        {isSuccess ? <SuccessArt /> : <FailArt />}
                    </div>

                    {isSuccess ? (
                        <>
                            <motion.h1
                                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.5, ease: EASE }}
                                className="mt-6 text-[clamp(1.6rem,5vw,2.3rem)] font-extrabold leading-[1.05] tracking-[-0.035em]"
                            >
                                {t('paymentResult.successTitle', 'Ödeme ve Rezervasyon Onaylandı!')}
                            </motion.h1>

                            <motion.p
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.7 }}
                                className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-slate-400"
                            >
                                {t('paymentResult.successMessage', 'Ödemeniz 3D Secure ile başarıyla alındı ve rezervasyonunuz oluşturuldu.')}
                            </motion.p>

                            {(rezId || oid) && (
                                <motion.div
                                    initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.9, ease: EASE }}
                                    className="relative mt-7 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-left"
                                >
                                    {rezId && (
                                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-1.5">
                                            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">{t('paymentResult.rezIdLabel', 'Rezervasyon No:')}</span>
                                            <strong className="break-all font-mono text-sm text-brand-2">{rezId}</strong>
                                        </div>
                                    )}
                                    {rezId && oid && <div className="my-1.5 border-t border-dashed border-white/10" />}
                                    {oid && (
                                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-1.5">
                                            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">{t('paymentResult.orderCodeLabel', 'İşlem / Sipariş Kodu:')}</span>
                                            <strong className="break-all font-mono text-sm text-white">{oid}</strong>
                                        </div>
                                    )}
                                </motion.div>
                            )}

                            <motion.button
                                onClick={() => navigate('/')}
                                whileTap={{ scale: 0.97 }}
                                className="group mt-7 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-brand px-6 py-3.5 text-[15px] font-bold text-white transition-colors hover:bg-brand-600"
                            >
                                {t('paymentResult.backToHome', 'Ana Sayfaya Dön')}
                                <svg viewBox="0 0 24 24" className="h-4 w-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6l6 6-6 6" /></svg>
                            </motion.button>
                        </>
                    ) : (
                        <>
                            <motion.h1
                                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.5, ease: EASE }}
                                className="mt-6 text-[clamp(1.5rem,5vw,2.1rem)] font-extrabold leading-[1.05] tracking-[-0.035em]"
                            >
                                {t('paymentResult.failedTitle', 'Ödeme Tamamlanamadı')}
                            </motion.h1>

                            <motion.div
                                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.8, ease: EASE }}
                                className="mt-6 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-left text-sm leading-relaxed text-red-300"
                            >
                                {formatReason(reason)}
                                {reason && <span className="mt-1.5 block break-words font-mono text-[11px] text-slate-500">{reason}</span>}
                            </motion.div>

                            <p className="mx-auto mt-5 max-w-sm text-sm leading-relaxed text-slate-400">
                                {t('paymentResult.failedSubText', 'Rezervasyon oluşturulamadı lütfen tekrar deneyiniz')}
                            </p>

                            <motion.button
                                onClick={() => navigate(-1)}
                                whileTap={{ scale: 0.97 }}
                                className="group mt-7 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-white/15 bg-white px-6 py-3.5 text-[15px] font-bold text-ink transition-colors hover:bg-brand-50"
                            >
                                <svg viewBox="0 0 24 24" className="h-4 w-4 transition-transform group-hover:-translate-x-1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5m6-6l-6 6 6 6" /></svg>
                                {t('paymentResult.backToPayment', 'Ödeme Ekranına Geri Dön')}
                            </motion.button>
                        </>
                    )}
                </div>
            </motion.div>
        </div>
    );
};

export default PaymentResult;

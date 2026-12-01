import React from 'react';
import { Link, useLocation, useSearchParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import SEO from '../components/SEO';
import { Icon, Button, TripBand, AppBar, pressable } from '../components/booking/kit';

/* ---------- Result mark: circle + glyph, drawn once (~450ms) on the dark band ---------- */
function ResultMark({ success }) {
    const reduce = useReducedMotion();
    const draw = (delay, duration) => (reduce ? { initial: false } : {
        initial: { pathLength: 0 },
        animate: { pathLength: 1 },
        transition: { duration, delay, ease: [0.65, 0, 0.35, 1] },
    });
    const tone = success ? 'text-emerald-400' : 'text-red-400';
    const fill = success ? 'fill-emerald-400/10' : 'fill-red-400/10';
    return (
        <svg viewBox="0 0 48 48" className={`h-14 w-14 lg:h-16 lg:w-16 ${tone}`} fill="none" aria-hidden="true">
            <circle cx="24" cy="24" r="22" className={fill} />
            <motion.circle cx="24" cy="24" r="22" stroke="currentColor" strokeWidth="2" transform="rotate(-90 24 24)" {...draw(0.05, 0.3)} />
            {success ? (
                <motion.path d="M15.5 24.5 21 30l11.5-12" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" {...draw(0.3, 0.22)} />
            ) : (
                <motion.path d="M18 18l12 12M30 18 18 30" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" {...draw(0.3, 0.22)} />
            )}
        </svg>
    );
}

/** Label / value line inside the result card. */
function DetailRow({ label, children }) {
    return (
        <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
            <span className="text-[13px] font-medium text-slate-500 dark:text-slate-400">{label}</span>
            <span className="min-w-0 break-all text-ink sm:text-right dark:text-white">{children}</span>
        </div>
    );
}

const fadeUp = (delay, y = 10) => ({
    initial: { opacity: 0, y },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.3, delay, ease: [0.22, 1, 0.36, 1] },
});

const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 dark:focus-visible:ring-offset-ink';
const secondaryLink = `inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white px-6 text-base font-semibold text-ink no-underline ring-1 ring-inset ring-slate-300 transition-colors hover:bg-slate-50 dark:bg-white/5 dark:text-white dark:ring-white/15 dark:hover:bg-white/10 ${focusRing} ${pressable}`;

const PaymentResult = () => {
    const { t } = useTranslation();
    const location = useLocation();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const isSuccess = location.pathname === '/payment-success';
    const oid = searchParams.get('oid');
    const rezId = searchParams.get('rezId');
    // The backend sends a short code (never raw bank text), so the message cannot be spoofed via the URL.
    const code = searchParams.get('code');

    const reasonText = () => {
        switch (code) {
            case 'THREE_D_FAILED':
                return t('paymentResult.s3dStepFail', '3D Secure doğrulaması tamamlanamadı veya iptal edildi.');
            case 'VERIFY_FAILED':
            case 'ERROR':
                return t('paymentResult.verifyFailed', 'Ödemenizi doğrulayamadık. Kartınızdan çekim yapıldıysa ekibimiz sizinle iletişime geçecek.');
            default:
                return t('paymentResult.failedMessage', 'Ödeme işlemi banka tarafından onaylanmadı.');
        }
    };

    // "Try again" goes back to the checkout page saved before paying (not to the bank's page).
    const tryAgain = () => {
        let url = null;
        try { url = sessionStorage.getItem('hw_checkout_url'); } catch { /* storage unavailable */ }
        navigate(url && url.startsWith('/reservation') ? url : '/cars');
    };

    // App bar back: previous page when there is in-app history, otherwise home.
    const goBack = () => {
        if (location.key && location.key !== 'default') navigate(-1);
        else navigate('/');
    };

    return (
        <div className="min-h-[80vh] bg-slate-50 pb-12 text-slate-700 lg:pb-24 dark:bg-ink dark:text-slate-300">
            <SEO
                title={isSuccess ? t('paymentResult.successTitle', 'Payment Confirmed') : t('paymentResult.failedTitle', 'Payment Failed')}
                noindex={true}
            />

            <AppBar
                title={t('booking.confirm.payment.appBarTitle')}
                subtitle={isSuccess ? t('booking.confirm.payment.appBarSuccess') : t('booking.confirm.payment.appBarFail')}
                onBack={goBack}
            />

            {/* ============ Band ============ */}
            <TripBand className="pb-28 pt-8 sm:pt-10 lg:pb-36 lg:pt-14">
                <div className="mx-auto flex max-w-[640px] flex-col items-center px-4 text-center sm:px-6">
                    <ResultMark success={isSuccess} />
                    <motion.p
                        {...fadeUp(0.2, 6)}
                        className={`mt-5 text-[13px] font-semibold uppercase tracking-[0.14em] ${isSuccess ? 'text-emerald-300' : 'text-red-300'}`}
                    >
                        {isSuccess ? t('booking.confirm.payment.successEyebrow') : t('booking.confirm.payment.failEyebrow')}
                    </motion.p>
                    <motion.h1 {...fadeUp(0.28)} className="mt-2 text-[32px] font-semibold leading-[1.08] tracking-tight text-white sm:text-[40px] lg:text-[44px]">
                        {isSuccess ? t('booking.confirm.payment.successTitle') : t('booking.confirm.payment.failTitle')}
                    </motion.h1>
                    <motion.p {...fadeUp(0.34, 6)} className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-white/70">
                        {isSuccess ? t('booking.confirm.payment.successText') : t('booking.confirm.payment.failText')}
                    </motion.p>
                </div>
            </TripBand>

            {/* ============ Card ============ */}
            <div className="mx-auto max-w-[640px] px-4 sm:px-6">
                <motion.div
                    {...fadeUp(0.18, 24)}
                    className="relative -mt-20 rounded-3xl bg-white p-5 shadow-[0_24px_60px_-30px_rgba(7,11,23,0.35)] sm:p-7 lg:-mt-24 dark:bg-ink-900"
                >
                    {isSuccess ? (
                        <>
                            {(rezId || oid) && (
                                <div className="divide-y divide-slate-100 rounded-2xl bg-slate-50 px-4 dark:divide-white/5 dark:bg-white/5">
                                    {rezId && (
                                        <DetailRow label={t('booking.confirm.refLabel')}>
                                            <span className="font-mono text-[22px] font-semibold tracking-[0.06em] tabular-nums">{rezId}</span>
                                        </DetailRow>
                                    )}
                                    {oid && (
                                        <DetailRow label={String(t('paymentResult.orderCodeLabel', 'İşlem / Sipariş Kodu:')).replace(/:\s*$/, '')}>
                                            <span className="font-mono text-sm text-slate-600 dark:text-slate-300">{oid}</span>
                                        </DetailRow>
                                    )}
                                </div>
                            )}

                            <div className={`flex flex-col gap-3 ${rezId || oid ? 'mt-6' : ''}`}>
                                <Button
                                    variant="primary"
                                    onClick={() => navigate('/')}
                                    className={`!h-14 w-full !rounded-2xl !text-base ${pressable}`}
                                >
                                    {t('paymentResult.backToHome', 'Ana Sayfaya Dön')}
                                    {<Icon name="arrowR" className="h-4 w-4" strokeWidth={2} />}
                                </Button>
                            </div>
                        </>
                    ) : (
                        <>
                            <div
                                role="alert"
                                className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50/80 p-4 dark:border-red-500/15 dark:bg-red-500/[0.08]"
                            >
                                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-red-600 shadow-[0_1px_2px_rgba(16,24,40,0.06)] dark:bg-red-500/15 dark:text-red-300">
                                    <Icon name="info" className="h-[18px] w-[18px]" />
                                </span>
                                <div className="min-w-0 pt-0.5">
                                    <p className="text-[13px] font-semibold text-red-700 dark:text-red-300">{t('booking.confirm.payment.reasonLabel')}</p>
                                    <p className="mt-0.5 text-[15px] leading-relaxed text-red-900 dark:text-red-100">{reasonText()}</p>
                                </div>
                            </div>

                            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                                <Button variant="primary" onClick={tryAgain} className={`!h-14 w-full !rounded-2xl !text-base sm:flex-1 ${pressable}`}>
                                    <Icon name="arrowL" className="h-4 w-4" strokeWidth={2} />
                                    {t('booking.confirm.payment.tryAgain')}
                                </Button>
                                <Link to="/contact" className={`${secondaryLink} sm:flex-1`}>
                                    <Icon name="phone" className="h-4 w-4" />
                                    {t('booking.confirm.payment.contactSupport')}
                                </Link>
                            </div>

                            <p className="mx-auto mt-5 max-w-sm text-center text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">
                                {t('booking.confirm.payment.help')}
                            </p>
                        </>
                    )}
                </motion.div>
            </div>
        </div>
    );
};

export default PaymentResult;

import React from 'react';
import { Link, useLocation, useSearchParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import SEO from '../components/SEO';
import { Icon, Card, Button, SummaryRow } from '../components/booking/kit';

/* ---------- Simple result mark: circle + glyph, drawn once (~400ms) ---------- */
function ResultMark({ success }) {
    const reduce = useReducedMotion();
    const draw = (delay, duration) => (reduce ? { initial: false } : {
        initial: { pathLength: 0 },
        animate: { pathLength: 1 },
        transition: { duration, delay, ease: [0.65, 0, 0.35, 1] },
    });
    const tone = success ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400';
    const fill = success ? 'fill-emerald-50 dark:fill-emerald-500/10' : 'fill-red-50 dark:fill-red-500/10';
    return (
        <svg viewBox="0 0 48 48" className={`h-12 w-12 ${tone}`} fill="none" aria-hidden="true">
            <circle cx="24" cy="24" r="22" className={fill} />
            <motion.circle cx="24" cy="24" r="22" stroke="currentColor" strokeWidth="2" transform="rotate(-90 24 24)" {...draw(0, 0.25)} />
            {success ? (
                <motion.path d="M15.5 24.5 21 30l11.5-12" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" {...draw(0.2, 0.2)} />
            ) : (
                <motion.path d="M18 18l12 12M30 18 18 30" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" {...draw(0.2, 0.2)} />
            )}
        </svg>
    );
}

const fadeUp = (delay) => ({
    initial: { opacity: 0, y: 6 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.25, delay, ease: 'easeOut' },
});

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
        <div className="min-h-[80vh] bg-slate-50 px-4 pb-20 pt-10 text-slate-700 sm:px-6 sm:pt-16 dark:bg-ink dark:text-slate-300">
            <SEO
                title={isSuccess ? t('paymentResult.successTitle', 'Payment Confirmed') : t('paymentResult.failedTitle', 'Payment Failed')}
                noindex={true}
            />

            <div className="mx-auto max-w-[720px]">
                <Card className="px-5 py-8 text-center sm:px-10 sm:py-10">
                    <div className="flex justify-center">
                        <ResultMark success={isSuccess} />
                    </div>

                    {isSuccess ? (
                        <>
                            <motion.h1 {...fadeUp(0.15)} className="mt-5 text-[28px] font-semibold leading-8 tracking-tight text-ink dark:text-white">
                                {t('booking.confirm.payment.successTitle')}
                            </motion.h1>
                            <motion.p {...fadeUp(0.2)} className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                                {t('booking.confirm.payment.successText')}
                            </motion.p>

                            {(rezId || oid) && (
                                <motion.div {...fadeUp(0.25)} className="mx-auto mt-7 max-w-md rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-2 text-left dark:border-white/10 dark:bg-white/5">
                                    {rezId && (
                                        <SummaryRow
                                            muted
                                            label={t('booking.confirm.refLabel')}
                                            value={<span className="break-all font-mono font-semibold tracking-wide">{rezId}</span>}
                                        />
                                    )}
                                    {oid && (
                                        <SummaryRow
                                            muted
                                            label={String(t('paymentResult.orderCodeLabel', 'İşlem / Sipariş Kodu:')).replace(/:\s*$/, '')}
                                            value={<span className="break-all font-mono">{oid}</span>}
                                        />
                                    )}
                                </motion.div>
                            )}

                            <motion.div {...fadeUp(0.3)} className="mt-8 flex justify-center">
                                <Button variant="primary" onClick={() => navigate('/')} className="w-full sm:w-auto sm:min-w-[220px]">
                                    {t('paymentResult.backToHome', 'Ana Sayfaya Dön')}
                                    <Icon name="arrowR" className="h-4 w-4" />
                                </Button>
                            </motion.div>
                        </>
                    ) : (
                        <>
                            <motion.h1 {...fadeUp(0.15)} className="mt-5 text-[28px] font-semibold leading-8 tracking-tight text-ink dark:text-white">
                                {t('booking.confirm.payment.failTitle')}
                            </motion.h1>
                            <motion.p {...fadeUp(0.2)} className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                                {t('booking.confirm.payment.failText')}
                            </motion.p>

                            <motion.div
                                {...fadeUp(0.25)}
                                role="alert"
                                className="mx-auto mt-7 flex max-w-md items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-left dark:border-red-500/20 dark:bg-red-500/10"
                            >
                                <Icon name="info" className="mt-0.5 h-[18px] w-[18px] shrink-0 text-red-600 dark:text-red-400" />
                                <div className="min-w-0">
                                    <p className="text-[13px] font-medium text-red-700 dark:text-red-300">{t('booking.confirm.payment.reasonLabel')}</p>
                                    <p className="mt-0.5 text-sm leading-relaxed text-red-800 dark:text-red-200">{formatReason(reason)}</p>
                                    {reason && <p className="mt-2 break-words font-mono text-[11px] leading-snug text-red-700/60 dark:text-red-300/50">{reason}</p>}
                                </div>
                            </motion.div>

                            <motion.div {...fadeUp(0.3)} className="mx-auto mt-8 flex max-w-md flex-col gap-3 sm:flex-row">
                                <Button variant="primary" onClick={() => navigate(-1)} className="w-full sm:flex-1">
                                    <Icon name="arrowL" className="h-4 w-4" />
                                    {t('booking.confirm.payment.tryAgain')}
                                </Button>
                                <Link
                                    to="/contact"
                                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white px-5 text-[15px] font-semibold text-ink no-underline ring-1 ring-inset ring-slate-300 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 sm:flex-1 dark:bg-white/5 dark:text-white dark:ring-white/15 dark:hover:bg-white/10 dark:focus-visible:ring-offset-ink"
                                >
                                    <Icon name="phone" className="h-4 w-4" />
                                    {t('booking.confirm.payment.contact')}
                                </Link>
                            </motion.div>

                            <p className="mx-auto mt-5 max-w-md text-[13px] text-slate-500 dark:text-slate-400">
                                {t('booking.confirm.payment.help')}
                            </p>
                        </>
                    )}
                </Card>
            </div>
        </div>
    );
};

export default PaymentResult;

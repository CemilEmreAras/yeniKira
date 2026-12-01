import React, { useState, useEffect, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { initQnbPayment } from '../services/api';

const QNBPaymentForm = ({ reservationData, totalAmount, currency, onClose, onError }) => {
    const { t, i18n } = useTranslation();
    const currentLang = i18n.language || 'tr';

    const [cardHolder, setCardHolder] = useState('');
    const [cardNumber, setCardNumber] = useState('');
    const [expiry, setExpiry] = useState('');
    const [cvc, setCvc] = useState('');
    const [isFlipped, setIsFlipped] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const uid = useId();
    const ids = { title: `${uid}-title`, holder: `${uid}-holder`, number: `${uid}-number`, expiry: `${uid}-expiry`, cvc: `${uid}-cvc` };
    const amountLabel = Number.isFinite(Number(totalAmount)) ? Number(totalAmount).toFixed(2) : '';

    // Escape closes the modal, but never while the payment request is running
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && onClose && !loading) {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose, loading]);

    const messageForError = (err) => {
        switch (err?.code) {
            case 'PRICE_CHANGED':
                return t('qnbPayment.priceChanged', {
                    defaultValue: 'The price has changed to {{amount}}. Please close this window and review your booking before paying.',
                    amount: `${getCurrencySymbol(err.currency || currency)}${Number(err.dueNow || 0).toFixed(2)}`
                });
            case 'RATE_LIMITED':
                return t('qnbPayment.tooManyAttempts', 'Too many payment attempts. Please wait a few minutes and try again.');
            case 'CAR_UNAVAILABLE':
                return t('qnbPayment.carUnavailable', 'This car is no longer available for your dates. Please choose another car.');
            case 'RETURN_BEFORE_PICKUP':
            case 'INVALID_DATES':
            case 'PICKUP_IN_PAST':
                return t('qnbPayment.invalidDates', 'Please check your pickup and return dates.');
            case 'COUPON_INVALID':
                return t('qnbPayment.couponInvalid', 'Your coupon is no longer valid. Please remove it and try again.');
            case 'INVALID_CUSTOMER':
                return t('qnbPayment.invalidCustomer', 'Please check your name, email and phone number.');
            case 'INVALID_CARD':
                return t('qnbPayment.invalidCard', 'Please check your card details.');
            case 'PAYMENT_NOT_CONFIGURED':
                return t('qnbPayment.notAvailable', 'Online payment is not available right now. Please contact us to complete your booking.');
            case 'BANK_UNREACHABLE':
            case 'BANK_BAD_RESPONSE':
                return t('qnbPayment.bankUnreachable', 'We could not reach the bank. Please try again in a moment.');
            case 'NETWORK_ERROR':
                return t('qnbPayment.networkError', 'Connection problem. Please check your internet connection and try again.');
            default:
                return t('qnbPayment.initError', 'Payment could not be started. Please try again.');
        }
    };

    // Format Card Number (adds spaces every 4 digits)
    const handleCardNumberChange = (e) => {
        let val = e.target.value.replace(/\D/g, '');
        if (val.length > 16) val = val.slice(0, 16);
        const formatted = val.replace(/(\d{4})/g, '$1 ').trim();
        setCardNumber(formatted);
    };

    // Format Expiry (MM/YY)
    const handleExpiryChange = (e) => {
        let val = e.target.value.replace(/\D/g, '');
        if (val.length > 4) val = val.slice(0, 4);
        if (val.length >= 3) {
            val = `${val.slice(0, 2)}/${val.slice(2)}`;
        }
        setExpiry(val);
    };

    // Format CVC
    const handleCvcChange = (e) => {
        let val = e.target.value.replace(/\D/g, '');
        if (val.length > 4) val = val.slice(0, 4);
        setCvc(val);
    };

    // Card Type Detector
    const getCardType = (number) => {
        const cleaned = number.replace(/\s/g, '');
        if (/^4/.test(cleaned)) return 'VISA';
        if (/^5[1-5]|^2[2-7]/.test(cleaned)) return 'MASTERCARD';
        if (/^9792/.test(cleaned) || /^65/.test(cleaned)) return 'TROY';
        if (/^3[47]/.test(cleaned)) return 'AMEX';
        return 'CREDIT CARD';
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMessage('');

        const rawCardNumber = cardNumber.replace(/\s/g, '');
        if (rawCardNumber.length < 15) {
            setErrorMessage(t('qnbPayment.invalidCardNumber', 'Lütfen geçerli bir kart numarası giriniz.'));
            return;
        }

        const [expMonth, expYear] = expiry.split('/');
        if (!expMonth || !expYear || parseInt(expMonth, 10) < 1 || parseInt(expMonth, 10) > 12) {
            setErrorMessage(t('qnbPayment.invalidExpiry', 'Lütfen geçerli bir son kullanma tarihi giriniz (AA/YY).'));
            return;
        }

        if (cvc.length < 3) {
            setErrorMessage(t('qnbPayment.invalidCvc', 'Lütfen 3 haneli güvenlik kodunu (CVC) giriniz.'));
            return;
        }

        setLoading(true);

        try {
            // Remember where to come back to if the payment fails.
            try { sessionStorage.setItem('hw_checkout_url', window.location.pathname + window.location.search); } catch { /* storage unavailable */ }

            const response = await initQnbPayment({
                reservationData,
                amount: totalAmount,
                currency: currency || 'EUR',
                lang: currentLang,
                cardData: {
                    cardNumber: rawCardNumber,
                    expMonth,
                    expYear,
                    cvc,
                    cardHolder,
                    installment: ''
                }
            });

            if (response.success && response.htmlContent) {
                document.open();
                document.write(response.htmlContent);
                document.close();
            } else if (response.success && response.vposUrl && response.fields) {
                // Dynamic HTML form submission to QNB Gateway
                const form = document.createElement('form');
                form.method = 'POST';
                form.action = response.vposUrl;

                Object.keys(response.fields).forEach((key) => {
                    const input = document.createElement('input');
                    input.type = 'hidden';
                    input.name = key;
                    input.value = response.fields[key];
                    form.appendChild(input);
                });

                document.body.appendChild(form);
                form.submit();
            } else {
                throw new Error(response.error || t('qnbPayment.initError', 'QNB VPOS oturumu oluşturulamadı'));
            }
        } catch (err) {
            setErrorMessage(messageForError(err));
            setLoading(false);
            if (onError) onError(err);
        }
    };

    const getCurrencySymbol = (curr) => {
        if (curr === 'TRY' || curr === 'TL' || curr === '949') return '₺';
        if (curr === 'USD') return '$';
        if (curr === 'GBP') return '£';
        return '€';
    };

    return (
        <div role="dialog" aria-modal="true" aria-labelledby={ids.title} className="relative w-full max-w-[500px] max-h-[calc(100dvh-1.25rem)] overflow-y-auto mx-auto rounded-3xl bg-[#070B14]/95 backdrop-blur-2xl border border-white/10 shadow-[0_32px_90px_-15px_rgba(0,0,0,0.9)] text-white p-4 sm:p-5 overflow-x-hidden">
            {/* Ambient Top Glow & Accent Line */}
            <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-36 bg-brand/15 blur-3xl rounded-full pointer-events-none" />
            <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-brand to-transparent pointer-events-none" />

            {/* Header with Amount & Close (X) Button */}
            <div className="relative z-10 flex items-center justify-between gap-2.5 mb-3.5 sm:mb-4">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand/20 to-brand-2/10 border border-brand/30 flex items-center justify-center text-brand shrink-0 shadow-[0_0_16px_rgb(var(--brand)/0.18)]">
                        <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                            <rect x="2" y="5" width="20" height="14" rx="2.5" strokeWidth="1.9" />
                            <path strokeLinecap="round" strokeWidth="1.9" d="M2 10h20" />
                        </svg>
                    </div>
                    <div className="min-w-0">
                        <h3 id={ids.title} className="m-0 text-sm sm:text-base font-extrabold text-white tracking-tight truncate">
                            {t('qnbPayment.headerTitle', '3D Secure Credit Card Payment')}
                        </h3>
                        <div className="inline-flex items-center gap-1.5">
                            <span className="text-xs font-bold text-brand tabular-nums">
                                {getCurrencySymbol(currency)}{amountLabel}
                            </span>
                        </div>
                    </div>
                </div>

                {onClose && (
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        aria-label={t('common.close', 'Close')}
                        className="disabled:opacity-40 disabled:cursor-not-allowed w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/[0.05] hover:bg-red-500 border border-white/10 hover:border-red-500 text-slate-300 hover:text-white flex items-center justify-center text-sm transition-all cursor-pointer shrink-0"
                    >
                        ✕
                    </button>
                )}
            </div>

            {/* Executive Virtual Credit Card Visual */}
            <div
                className="relative rounded-2xl p-4 sm:p-5 mb-3.5 sm:mb-4 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.65)] transition-all duration-500 min-h-[142px] sm:min-h-[154px] overflow-hidden border border-white/15"
                style={{
                    background: isFlipped
                        ? 'linear-gradient(135deg, #111827 0%, #1e1b4b 55%, #0f172a 100%)'
                        : 'linear-gradient(135deg, #18181b 0%, #271512 45%, #7c2d12 80%, #ea580c 100%)'
                }}
            >
                {/* Luxury Metallic Sheen & Glow */}
                <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-brand/30 blur-2xl pointer-events-none" />
                <div className="absolute -bottom-12 -left-10 w-36 h-36 rounded-full bg-white/[0.06] blur-2xl pointer-events-none" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.14),transparent_55%)] pointer-events-none" />

                {!isFlipped ? (
                    <div className="relative z-10 flex flex-col justify-between min-h-[108px] sm:min-h-[114px]">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                {/* Realistic EMV Chip */}
                                <div className="w-9 h-6 sm:w-10 sm:h-7 rounded-md bg-gradient-to-br from-amber-200 via-yellow-400 to-amber-600 border border-amber-100/50 relative shadow-inner overflow-hidden">
                                    <div className="absolute top-1/2 inset-x-0 h-px bg-amber-900/30" />
                                    <div className="absolute inset-y-0 left-1/3 w-px bg-amber-900/25" />
                                    <div className="absolute inset-y-0 right-1/3 w-px bg-amber-900/25" />
                                    <div className="absolute inset-1.5 rounded-[2px] border border-amber-900/25" />
                                </div>
                                {/* Contactless NFC Icon */}
                                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-white/60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                                    <path d="M8.5 16.5a5 5 0 0 1 0-9" />
                                    <path d="M12 19a8.5 8.5 0 0 1 0-14" />
                                    <path d="M15.5 21.5a12 12 0 0 1 0-19" />
                                </svg>
                            </div>
                            <span className="px-2 py-0.5 rounded-lg bg-white/10 border border-white/15 backdrop-blur-md text-[11px] sm:text-xs font-extrabold italic tracking-wider text-white">
                                {getCardType(cardNumber)}
                            </span>
                        </div>

                        <div className="my-2">
                            <span className="block text-[9px] uppercase tracking-[0.16em] text-white/60 mb-0.5">
                                {t('qnbPayment.cardNumberLabel', 'Card Number')}
                            </span>
                            <div className="font-mono tabular-nums font-semibold text-white whitespace-nowrap text-[clamp(14px,4.2vw,18px)] tracking-[0.1em] sm:tracking-[0.14em] drop-shadow-sm">
                                {cardNumber || '•••• •••• •••• ••••'}
                            </div>
                        </div>

                        <div className="flex items-end justify-between gap-3">
                            <div className="min-w-0">
                                <span className="block text-[8px] sm:text-[9px] uppercase tracking-[0.15em] text-white/60">
                                    {t('qnbPayment.cardHolderLabel', 'Cardholder Name')}
                                </span>
                                <div className="text-xs sm:text-sm font-bold uppercase tracking-wide text-white truncate max-w-[185px] sm:max-w-[220px]">
                                    {cardHolder || t('qnbPayment.namePlaceholder', 'YOUR NAME')}
                                </div>
                            </div>
                            <div className="text-right shrink-0">
                                <span className="block text-[8px] sm:text-[9px] uppercase tracking-[0.15em] text-white/60">
                                    {t('qnbPayment.expiryLabel', 'Expiry Date')}
                                </span>
                                <div className="font-mono tabular-nums text-xs sm:text-sm font-bold text-white">
                                    {expiry || 'MM/YY'}
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    /* Card Back View */
                    <div className="relative z-10 pt-0.5">
                        <div className="bg-black/90 h-8 sm:h-9 -mx-4 sm:-mx-5 mb-3.5 border-y border-white/10" />
                        <div className="flex items-center gap-2">
                            <div className="flex-1 h-8 rounded-md bg-slate-200/90 flex items-center px-2.5">
                                <div className="w-full h-2.5 bg-[repeating-linear-gradient(45deg,#cbd5e1,#cbd5e1_4px,#e2e8f0_4px,#e2e8f0_8px)] rounded-sm opacity-80" />
                            </div>
                            <div className="w-16 sm:w-20 h-8 rounded-md bg-white flex items-center justify-center shadow-inner">
                                <span className="font-mono text-slate-900 font-extrabold italic tracking-widest text-sm">
                                    {cvc || '•••'}
                                </span>
                            </div>
                        </div>
                        <p className="text-[10px] sm:text-[11px] text-white/70 mt-2.5 text-center m-0">
                            {t('qnbPayment.cvcHint', 'Your security code is the 3-digit number on the back of your card.')}
                        </p>
                    </div>
                )}
            </div>

            {/* Error Banner */}
            {errorMessage && (
                <div role="alert" className="relative z-10 bg-red-500/15 border border-red-500/40 text-red-200 px-3 py-2 rounded-xl text-xs mb-3 flex items-center gap-2">
                    <span>⚠️</span>
                    <span>{errorMessage}</span>
                </div>
            )}

            {/* Input Form */}
            <form onSubmit={handleSubmit} noValidate className="relative z-10 space-y-2.5 sm:space-y-3">
                <div>
                    <label htmlFor={ids.holder} className="block text-[11px] sm:text-xs font-semibold text-slate-300 mb-1">
                        {t('qnbPayment.cardHolderLabel', 'Cardholder Name')}
                    </label>
                    <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.9">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                        </span>
                        <input
                            type="text"
                            id={ids.holder}
                            name="cc-name"
                            autoComplete="cc-name"
                            placeholder={t('qnbPayment.cardHolderPlaceholder', 'Your Name')}
                            value={cardHolder}
                            onChange={(e) => setCardHolder(e.target.value)}
                            onFocus={() => setIsFlipped(false)}
                            required
                            className="w-full pl-9 pr-3 py-2 sm:py-2.5 bg-white/[0.04] hover:bg-white/[0.06] border border-white/10 hover:border-white/20 focus:border-brand focus:bg-white/[0.07] focus:ring-2 focus:ring-brand/20 rounded-xl text-white text-base sm:text-sm outline-none transition-all placeholder:text-slate-500"
                        />
                    </div>
                </div>

                <div>
                    <label htmlFor={ids.number} className="block text-[11px] sm:text-xs font-semibold text-slate-300 mb-1">
                        {t('qnbPayment.cardNumberLabel', 'Card Number')}
                    </label>
                    <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.9">
                                <rect x="2" y="5" width="20" height="14" rx="2.5" />
                                <path strokeLinecap="round" d="M2 10h20" />
                            </svg>
                        </span>
                        <input
                            type="text"
                            id={ids.number}
                            name="cc-number"
                            autoComplete="cc-number"
                            inputMode="numeric"
                            placeholder="0000 0000 0000 0000"
                            value={cardNumber}
                            onChange={handleCardNumberChange}
                            onFocus={() => setIsFlipped(false)}
                            required
                            className="w-full pl-9 pr-3 py-2 sm:py-2.5 bg-white/[0.04] hover:bg-white/[0.06] border border-white/10 hover:border-white/20 focus:border-brand focus:bg-white/[0.07] focus:ring-2 focus:ring-brand/20 rounded-xl text-white font-mono tabular-nums text-base sm:text-sm tracking-wider outline-none transition-all placeholder:text-slate-500"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                    <div>
                        <label htmlFor={ids.expiry} className="block text-[11px] sm:text-xs font-semibold text-slate-300 mb-1">
                            {t('qnbPayment.expiryLabel', 'Expiry Date')}
                        </label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.9">
                                    <rect x="3" y="4" width="18" height="18" rx="2.5" />
                                    <path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18" />
                                </svg>
                            </span>
                            <input
                                type="text"
                                id={ids.expiry}
                                name="cc-exp"
                                autoComplete="cc-exp"
                                inputMode="numeric"
                                placeholder="MM/YY"
                                value={expiry}
                                onChange={handleExpiryChange}
                                onFocus={() => setIsFlipped(false)}
                                required
                                className="w-full pl-9 pr-3 py-2 sm:py-2.5 bg-white/[0.04] hover:bg-white/[0.06] border border-white/10 hover:border-white/20 focus:border-brand focus:bg-white/[0.07] focus:ring-2 focus:ring-brand/20 rounded-xl text-white font-mono tabular-nums text-base sm:text-sm outline-none transition-all placeholder:text-slate-500"
                            />
                        </div>
                    </div>
                    <div>
                        <label htmlFor={ids.cvc} className="block text-[11px] sm:text-xs font-semibold text-slate-300 mb-1">
                            {t('qnbPayment.cvcLabel', 'CVC / CVV')}
                        </label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.9">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                </svg>
                            </span>
                            <input
                                type="password"
                                id={ids.cvc}
                                name="cc-csc"
                                autoComplete="cc-csc"
                                inputMode="numeric"
                                placeholder="123"
                                value={cvc}
                                onChange={handleCvcChange}
                                onFocus={() => setIsFlipped(true)}
                                onBlur={() => setIsFlipped(false)}
                                required
                                className="w-full pl-9 pr-3 py-2 sm:py-2.5 bg-white/[0.04] hover:bg-white/[0.06] border border-white/10 hover:border-white/20 focus:border-brand focus:bg-white/[0.07] focus:ring-2 focus:ring-brand/20 rounded-xl text-white font-mono tabular-nums text-base sm:text-sm outline-none transition-all placeholder:text-slate-500"
                            />
                        </div>
                    </div>
                </div>

                <div className="flex flex-row gap-2.5 pt-1.5">
                    {onClose && (
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={loading}
                            className="disabled:opacity-40 disabled:cursor-not-allowed flex-1 py-2.5 sm:py-3 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap"
                        >
                            {t('qnbPayment.cancelButton', 'Cancel')}
                        </button>
                    )}
                    <button
                        type="submit"
                        disabled={loading}
                        className={`flex-[2] py-2.5 sm:py-3 px-4 rounded-xl text-white text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 border-0 whitespace-nowrap ${
                            loading
                                ? 'bg-slate-600 cursor-not-allowed'
                                : 'bg-gradient-to-r from-brand to-brand-2 hover:from-brand-600 hover:to-brand shadow-[0_10px_25px_rgb(var(--brand)/0.35)] hover:shadow-[0_12px_30px_rgb(var(--brand)/0.5)] cursor-pointer'
                        }`}
                    >
                        {loading ? (
                            <>
                                <span
                                    className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"
                                />
                                {t('qnbPayment.redirecting', 'Redirecting...')}
                            </>
                        ) : (
                            <>
                                <span>{t('qnbPayment.payButton', 'Pay')} ({getCurrencySymbol(currency)}{amountLabel})</span>
                                <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m-6-6l6 6-6 6" />
                                </svg>
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default QNBPaymentForm;

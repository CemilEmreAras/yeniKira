import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import useFocusTrap from '../hooks/useFocusTrap';

const CookieConsent = () => {
  const { t } = useTranslation();
  // Decided after the first render so it matches the prerendered HTML (which never has the banner)
  const [isVisible, setIsVisible] = useState(false);
  useEffect(() => {
    let needed = false;
    try { needed = !localStorage.getItem('cookie-consent'); } catch { /* storage blocked: no banner */ }
    if (!needed) return undefined;
    const id = setTimeout(() => setIsVisible(true), 0);
    return () => clearTimeout(id);
  }, []);
  const [showManage, setShowManage] = useState(false);
  const manageRef = useFocusTrap(showManage, { onEscape: () => setShowManage(false) });
  const [preferences, setPreferences] = useState({
    analytics: true,
    marketing: true,
  });

  const updateGoogleConsent = (consents) => {
    if (window.gtag) {
      window.gtag('consent', 'update', {
        'ad_storage': consents.marketing ? 'granted' : 'denied',
        'ad_user_data': consents.marketing ? 'granted' : 'denied',
        'ad_personalization': consents.marketing ? 'granted' : 'denied',
        'analytics_storage': consents.analytics ? 'granted' : 'denied'
      });
    }
  };

  useEffect(() => {
    try {
      const consent = localStorage.getItem('cookie-consent');
      if (consent) {
        const parsedConsent = JSON.parse(consent);
        updateGoogleConsent(parsedConsent);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleAcceptAll = () => {
    const consentData = { analytics: true, marketing: true };
    localStorage.setItem('cookie-consent', JSON.stringify(consentData));
    updateGoogleConsent(consentData);
    setIsVisible(false);
  };

  const handleDeclineAll = () => {
    const consentData = { analytics: false, marketing: false };
    localStorage.setItem('cookie-consent', JSON.stringify(consentData));
    updateGoogleConsent(consentData);
    setIsVisible(false);
  };

  const handleSavePreferences = () => {
    localStorage.setItem('cookie-consent', JSON.stringify(preferences));
    updateGoogleConsent(preferences);
    setIsVisible(false);
  };

  if (!isVisible) return null;

  const Toggle = ({ on, onClick, locked = false, label }) => (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={locked}
      onClick={onClick}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? 'bg-brand' : 'bg-slate-200 dark:bg-white/15'} ${locked ? 'opacity-60' : ''}`}
    >
      <motion.span
        animate={{ x: on ? 22 : 2 }}
        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        className="absolute left-0 top-[2px] h-6 w-6 rounded-full bg-white shadow-[0_1px_3px_rgba(7,11,23,0.25)]"
      />
    </button>
  );

  const rows = [
    { key: 'necessary', on: true, locked: true },
    { key: 'analytics', on: preferences.analytics, onClick: () => setPreferences((p) => ({ ...p, analytics: !p.analytics })) },
    { key: 'marketing', on: preferences.marketing, onClick: () => setPreferences((p) => ({ ...p, marketing: !p.marketing })) },
  ];

  const press = 'transition-transform duration-150 active:scale-[0.97]';

  return (
    <AnimatePresence>
      {/* Banner: compact dark card above the mobile tab bar, wide strip on desktop */}
      <motion.div
        key="cookie-banner"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        role="region"
        aria-label={t('cookieConsent.title')}
        className="fixed inset-x-3 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] z-[9999] mx-auto max-w-4xl sm:inset-x-6 lg:bottom-6"
      >
        <div className="rounded-3xl bg-ink p-4 text-white shadow-[0_24px_60px_-20px_rgba(7,11,23,0.6)] ring-1 ring-white/10 sm:p-5 md:flex md:items-center md:gap-6 md:p-6">
          <div className="flex items-start gap-3 md:flex-1">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-white/10 text-brand-300">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.5A9 9 0 1 1 11.5 3a3 3 0 0 0 3.5 3.5 3 3 0 0 0 3.5 3.5 3 3 0 0 0 2.5 2.5Z" />
                <path d="M8.5 9.5h.01M9.5 15h.01M14.5 14.5h.01" strokeWidth="2.6" />
              </svg>
            </span>
            <div className="min-w-0">
              <h3 className="text-[15px] font-semibold leading-tight">{t('cookieConsent.title')}</h3>
              <p className="mt-1 line-clamp-3 text-[13px] leading-snug text-white/65 md:line-clamp-none">{t('cookieConsent.description')}</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 md:mt-0 md:flex md:shrink-0 md:items-center">
            <button
              type="button"
              onClick={() => setShowManage(true)}
              className={`col-span-2 order-last h-9 text-[13px] font-medium text-white/60 underline-offset-4 hover:text-white hover:underline md:order-none md:col-span-1 md:px-3 ${press}`}
            >
              {t('cookieConsent.manage')}
            </button>
            <button
              type="button"
              onClick={handleDeclineAll}
              className={`h-12 rounded-2xl bg-white/10 px-5 text-sm font-semibold text-white ring-1 ring-inset ring-white/15 transition-colors hover:bg-white/15 ${press}`}
            >
              {t('cookieConsent.decline')}
            </button>
            <button
              type="button"
              onClick={handleAcceptAll}
              className={`h-12 rounded-2xl bg-brand px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-600 ${press}`}
            >
              {t('cookieConsent.accept')}
            </button>
          </div>
        </div>
      </motion.div>

      {/* Preferences: bottom sheet on mobile, centred dialog on desktop */}
      {showManage && (
        <motion.div
          key="cookie-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setShowManage(false)}
          className="fixed inset-0 z-[10060] bg-ink/50 backdrop-blur-[2px]"
        />
      )}
      {showManage && (
        <motion.div
          key="cookie-sheet"
          ref={manageRef}
          role="dialog"
          aria-modal="true"
          aria-label={t('cookieConsent.manage')}
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-0 bottom-0 z-[10061] mx-auto max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] bg-white px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 text-ink sm:bottom-6 sm:rounded-[28px] sm:px-6 sm:pb-6 dark:bg-ink-900 dark:text-white"
        >
          <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden dark:bg-white/15" />
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">{t('cookieConsent.manage')}</h3>
            <button
              type="button"
              onClick={() => setShowManage(false)}
              aria-label="Close"
              className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-white/70"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </div>

          <div className="mt-4 divide-y divide-slate-100 rounded-2xl bg-slate-50 px-4 dark:divide-white/5 dark:bg-white/5">
            {rows.map((r) => (
              <div key={r.key} className="flex items-center justify-between gap-4 py-4">
                <div className="min-w-0">
                  <h4 className="text-[15px] font-semibold">{t(`cookieConsent.${r.key}`)}</h4>
                  <p className="mt-0.5 text-[13px] leading-snug text-slate-500 dark:text-slate-400">{t(`cookieConsent.${r.key}Desc`)}</p>
                </div>
                <Toggle on={r.on} locked={r.locked} onClick={r.onClick} label={t(`cookieConsent.${r.key}`)} />
              </div>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleDeclineAll}
              className={`h-12 rounded-2xl bg-slate-100 text-sm font-semibold text-ink dark:bg-white/10 dark:text-white ${press}`}
            >
              {t('cookieConsent.decline')}
            </button>
            <button
              type="button"
              onClick={handleSavePreferences}
              className={`h-12 rounded-2xl bg-ink text-sm font-semibold text-white dark:bg-brand ${press}`}
            >
              {t('cookieConsent.save')}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CookieConsent;

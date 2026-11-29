import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';

const CookieConsent = () => {
  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState(() => {
    try {
      return !localStorage.getItem('cookie-consent');
    } catch {
      return false;
    }
  });
  const [showManage, setShowManage] = useState(false);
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

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] left-4 right-4 lg:bottom-6 sm:left-6 sm:right-6 z-[9999] max-w-4xl mx-auto"
      >
        <div className="bg-white/90 backdrop-blur-xl border border-gray-100 shadow-2xl rounded-2xl sm:rounded-3xl p-5 sm:p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-5 sm:gap-6">
          <div className="flex-1 text-center md:text-left">
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              {t('cookieConsent.title')}
            </h3>
            <p className="text-gray-600 text-sm leading-relaxed">
              {t('cookieConsent.description')}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => setShowManage(!showManage)}
              className="text-gray-500 text-sm font-medium hover:text-gray-900 transition-colors"
            >
              {t('cookieConsent.manage')}
            </button>
            <button
              onClick={handleDeclineAll}
              className="px-6 py-3 rounded-full border border-gray-200 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition-all"
            >
              {t('cookieConsent.decline')}
            </button>
            <button
              onClick={handleAcceptAll}
              className="px-8 py-3 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#e85a24] shadow-lg shadow-brand-200 transition-all"
            >
              {t('cookieConsent.accept')}
            </button>
          </div>
        </div>

        {showManage && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="fixed inset-x-4 bottom-4 max-h-[85vh] overflow-y-auto md:absolute md:inset-x-0 md:bottom-full md:mb-4 md:max-h-none bg-white border border-gray-100 shadow-2xl rounded-2xl md:rounded-3xl p-5 md:p-6 z-[10000]"
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-gray-900">{t('cookieConsent.necessary')}</h4>
                  <p className="text-xs text-gray-500">{t('cookieConsent.necessaryDesc')}</p>
                </div>
                <div className="w-10 h-6 bg-gray-200 rounded-full flex items-center px-1">
                  <div className="w-4 h-4 bg-white rounded-full translate-x-4 shadow-sm" />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-gray-900">{t('cookieConsent.analytics')}</h4>
                  <p className="text-xs text-gray-500">{t('cookieConsent.analyticsDesc')}</p>
                </div>
                <button
                  onClick={() => setPreferences(prev => ({ ...prev, analytics: !prev.analytics }))}
                  className={`w-10 h-6 rounded-full transition-colors flex items-center px-1 ${preferences.analytics ? 'bg-brand' : 'bg-gray-200'}`}
                >
                  <motion.div
                    animate={{ x: preferences.analytics ? 16 : 0 }}
                    className="w-4 h-4 bg-white rounded-full shadow-sm"
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-gray-900">{t('cookieConsent.marketing')}</h4>
                  <p className="text-xs text-gray-500">{t('cookieConsent.marketingDesc')}</p>
                </div>
                <button
                  onClick={() => setPreferences(prev => ({ ...prev, marketing: !prev.marketing }))}
                  className={`w-10 h-6 rounded-full transition-colors flex items-center px-1 ${preferences.marketing ? 'bg-brand' : 'bg-gray-200'}`}
                >
                  <motion.div
                    animate={{ x: preferences.marketing ? 16 : 0 }}
                    className="w-4 h-4 bg-white rounded-full shadow-sm"
                  />
                </button>
              </div>

              <button
                onClick={handleSavePreferences}
                className="w-full py-3 rounded-xl bg-gray-900 text-white text-sm font-semibold hover:bg-black transition-all"
              >
                {t('cookieConsent.save')}
              </button>
            </div>
          </motion.div>
        )}
      </motion.div>
    </AnimatePresence>
  );
};

export default CookieConsent;

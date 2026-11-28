const axios = require('axios');

// Basit in-memory cache
let ratesCache = {
    data: null,
    timestamp: null,
    ttl: 60 * 60 * 1000 // 1 saat
};

const BASE_URL = 'https://api.exchangerate-api.com/v4/latest';

const getExchangeRates = async (baseCurrency = 'EUR') => {
    try {
        // Cache kontrol
        const now = Date.now();
        if (ratesCache.data && ratesCache.timestamp && (now - ratesCache.timestamp) < ratesCache.ttl) {
            // Base currency değişirse cache geçersiz olur ama şimdilik sadece EUR kullanıyoruz
            if (ratesCache.data.base === baseCurrency) {
                return ratesCache.data.rates;
            }
        }

        console.log(`💱 Döviz kurları çekiliyor (${baseCurrency})...`);
        const response = await axios.get(`${BASE_URL}/${baseCurrency}`);

        if (response.data && response.data.rates) {
            ratesCache.data = {
                base: baseCurrency,
                rates: response.data.rates
            };
            ratesCache.timestamp = now;
            console.log('✅ Döviz kurları güncellendi ve cachelendi.');
            return response.data.rates;
        }

        throw new Error('API yanıtı geçersiz');
    } catch (error) {
        console.error('❌ Döviz kuru çekme hatası:', error.message);
        // Hata durumunda cache varsa onu kullan
        if (ratesCache.data && ratesCache.data.rates) {
            console.warn('⚠️ Cache\'deki eski kurlar kullanılıyor.');
            return ratesCache.data.rates;
        }

        // Hiç veri yoksa fallback değerler (yaklaşık)
        console.warn('⚠️ Fallback döviz kurları kullanılıyor.');
        return {
            EUR: 1,
            USD: Number((56.8825 / 51.26).toFixed(4)),
            GBP: Number((56.8825 / 67.8595).toFixed(4)),
            TRY: 56.8825
        };
    }
};

const convertPrice = (amount, fromCurrency, toCurrency, rates) => {
    if (!amount || isNaN(amount)) return 0;

    const from = (fromCurrency || 'EUR').toUpperCase();
    const to = (toCurrency || 'TRY').toUpperCase();

    if (from === to) return amount;

    if (!rates) return amount;

    // Rates objesi EUR tabanlıdır (Örn: { EUR: 1, USD: 1.08, TRY: 38.5, GBP: 0.85 })
    // 1. Orijinal tutarı EUR'a çevir
    let amountInEUR = amount;
    if (from !== 'EUR' && from !== 'EURO') {
        const fromRate = rates[from] || 1;
        amountInEUR = amount / fromRate;
    }

    // 2. EUR tutarını hedef para birimine çevir
    if (to === 'EUR' || to === 'EURO') return amountInEUR;

    const toRate = rates[to] || 1;
    return amountInEUR * toRate;
};

module.exports = {
    getExchangeRates,
    convertPrice
};

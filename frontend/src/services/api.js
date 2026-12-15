import axios from 'axios'

// Backend adresi .env dosyasındaki VITE_API_URL ile belirlenir (ör. https://api.hwmove.com/api).
// Tanımlı değilse '/api' kullanılır (yerelde Vite proxy ile localhost:5001'e gider).
export const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const isDev = false;

// Debug: API base URL'i logla (Production'da da görünsün - geçici)
// console.log('🔗 API Base URL:', API_BASE_URL);
// console.log('🔗 Is Production:', import.meta.env.PROD);

// Lokasyonları getir
// Countries that have a rental conditions PDF: [{ key, country, updatedAt }]
export const getRentalTermsList = async () => {
  const res = await fetch(`${API_BASE_URL}/rental-terms`)
  if (!res.ok) return []
  const data = await res.json()
  return Array.isArray(data) ? data : []
}

export const rentalTermsUrl = (key) => `${API_BASE_URL}/rental-terms/${encodeURIComponent(key)}.pdf`

export const getLocations = async () => {
  try {
    const url = `${API_BASE_URL}/cars/meta/locations`;
    if (isDev) {
      console.log('🌐 Lokasyon API isteği:', url)
    }
    const response = await axios.get(url)
    if (isDev) {
      console.log('✅ Lokasyon API yanıtı:', response.data?.length || 0, 'lokasyon')
    }
    return response.data || []
  } catch (error) {
    if (isDev) {
      console.error('❌ Lokasyon getirme hatası:', error)
      console.error('❌ Hata URL:', error.config?.url)
      console.error('❌ Hata status:', error.response?.status)
      console.error('❌ Hata data:', error.response?.data)
    }
    return []
  }
}

// Grupları getir
export const getGroups = async () => {
  try {
    const response = await axios.get(`${API_BASE_URL}/cars/meta/groups`)
    return response.data
  } catch (error) {
    console.error('Grup getirme hatası:', error)
    return []
  }
}

// Araçları getir
export const getCars = async (params) => {
  try {
    const url = `${API_BASE_URL}/cars`;
    if (isDev) {
      console.log('🚗 Araç API isteği:', url, params)
    }
    const response = await axios.get(url, { params })
    if (isDev) {
      console.log('✅ Araç API yanıtı:', response.data?.length || 0, 'araç')
    }
    return response.data || []
  } catch (error) {
    if (isDev) {
      console.error('❌ Araç getirme hatası:', error)
      console.error('❌ Hata URL:', error.config?.url)
      console.error('❌ Hata status:', error.response?.status)
      console.error('❌ Hata data:', error.response?.data)
    }
    // Error'u throw et ki CarList.jsx'te handle edilebilsin
    throw error
  }
}

// Belirli bir araç getir
export const getCar = async (carId, params) => {
  try {
    const url = `${API_BASE_URL}/cars/${carId}`;
    if (isDev) {
      console.log('🚗 Araç detay API isteği:', url, params)
    }
    const response = await axios.get(url, { params })
    if (isDev) {
      console.log('✅ Araç detay API yanıtı:', response.data)
    }
    return response.data
  } catch (error) {
    if (isDev) {
      console.error('❌ Araç detay getirme hatası:', error)
      console.error('❌ Hata URL:', error.config?.url)
      console.error('❌ Hata status:', error.response?.status)
      console.error('❌ Hata data:', error.response?.data)
    }
    throw error
  }
}

// Rezervasyon oluştur
export const createReservation = async (reservationData) => {
  try {
    const url = `${API_BASE_URL}/reservations`;
    if (isDev) {
      console.log('📝 Rezervasyon API isteği:', url)
      console.log('📝 Rezervasyon verisi:', {
        pickupId: reservationData.pickupId,
        dropoffId: reservationData.dropoffId,
        rezId: reservationData.rezId,
        carsParkId: reservationData.carsParkId,
        groupId: reservationData.groupId
      })
    }
    const response = await axios.post(url, reservationData)
    if (isDev) {
      console.log('✅ Rezervasyon API yanıtı:', response.data)
      console.log('✅ Rezervasyon API status:', response.status)
      console.log('✅ Rezervasyon API headers:', response.headers)
    }

    // Response data kontrolü
    if (!response.data) {
      if (isDev) {
        console.warn('⚠️ API yanıtı boş, response objesi döndürülüyor')
      }
      return response;
    }

    return response.data
  } catch (error) {
    if (isDev) {
      console.error('❌ Rezervasyon oluşturma hatası:', error)
      console.error('❌ Hata URL:', error.config?.url)
      console.error('❌ Hata status:', error.response?.status)
      console.error('❌ Hata data:', error.response?.data)
      console.error('❌ Hata data (stringified):', JSON.stringify(error.response?.data, null, 2))
      console.error('❌ Hata message:', error.message)
    }

    // Error'u daha açıklayıcı hale getir
    if (error.response?.data) {
      const errorData = error.response.data;
      if (errorData.error) {
        error.message = String(errorData.error);
      } else if (typeof errorData === 'string') {
        error.message = errorData;
      }
    }

    throw error
  }
}

// Rezervasyon getir
export const getReservation = async (reservationNumber) => {
  try {
    const url = `${API_BASE_URL}/reservations/${reservationNumber}`;
    if (isDev) {
      console.log('📋 Rezervasyon getirme API isteği:', url)
    }
    const response = await axios.get(url)
    if (isDev) {
      console.log('✅ Rezervasyon getirme API yanıtı:', response.data)
    }
    return response.data
  } catch (error) {
    if (isDev) {
      console.error('❌ Rezervasyon getirme hatası:', error)
      console.error('❌ Hata URL:', error.config?.url)
      console.error('❌ Hata status:', error.response?.status)
      console.error('❌ Hata data:', error.response?.data)
    }
    throw error
  }
}


// İletişim formu gönder
export const sendContactForm = async (formData) => {
  try {
    const url = `${API_BASE_URL}/contact`;
    // console.log('📧 Contact URL:', url); // Production debug
    if (isDev) {
      console.log('📧 İletişim formu gönderiliyor:', url, formData)
    }
    const response = await axios.post(url, formData)
    if (isDev) {
      console.log('✅ İletişim formu yanıtı:', response.data)
    }
    return response.data
  } catch (error) {
    if (isDev) {
      console.error('❌ İletişim formu hatası:', error)
    }
    throw error
  }
}

// Bayilik başvurusu gönder
export const sendFranchiseApplication = async (formData) => {
  try {
    const url = `${API_BASE_URL}/contact/franchise`;
    // console.log('🏢 Franchise URL:', url); // Production debug
    if (isDev) {
      console.log('🏢 Bayilik başvurusu gönderiliyor:', url, formData)
    }
    const response = await axios.post(url, formData)
    if (isDev) {
      console.log('✅ Bayilik başvurusu yanıtı:', response.data)
    }
    return response.data
  } catch (error) {
    if (isDev) {
      console.error('❌ Bayilik başvurusu hatası:', error)
    }
    throw error
  }
}

// QNB Sanal POS (3D Secure) Ödeme Başlatma
export const initQnbPayment = async (data) => {
  try {
    const url = `${API_BASE_URL}/payments/qnb-init`;
    if (isDev) {
      console.log('💳 QNB VPOS Init API isteği:', url);
    }
    const response = await axios.post(url, data);
    return response.data;
  } catch (error) {
    if (isDev) {
      console.error('❌ QNB VPOS Init hatası:', error);
    }
    // Pass the server's code/message (and a new price if it changed) to the payment form.
    const body = error.response?.data || {};
    const err = new Error(body.error || 'PAYMENT_INIT_FAILED');
    err.code = body.code || (error.response ? 'PAYMENT_INIT_FAILED' : 'NETWORK_ERROR');
    err.status = error.response?.status;
    err.dueNow = body.dueNow;
    err.currency = body.currency;
    throw err;
  }
};

// Kupon Doğrulama
export const validateCoupon = async (code, amount, currency) => {
  try {
    const url = `${API_BASE_URL}/coupons/validate`;
    const response = await axios.post(url, { code, amount, currency });
    return response.data;
  } catch (error) {
    if (error.response?.data) {
      return error.response.data;
    }
    return { isValid: false, reason: 'Kupon doğrulanamadı' };
  }
};

// Tarih Değiştiğinde Araç Müsaitlik Kontrolü
export const checkCarAvailability = async (payload) => {
  try {
    const url = `${API_BASE_URL}/cars/check-availability`;
    const response = await axios.post(url, payload);
    return response.data;
  } catch (error) {
    if (error.response?.data) {
      return error.response.data;
    }
    return { available: false, error: 'Müsaitlik kontrol edilemedi' };
  }
};



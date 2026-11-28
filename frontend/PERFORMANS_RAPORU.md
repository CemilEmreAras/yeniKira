# 🚀 HW Rental - Performans ve Optimizasyon Raporu

Google PageSpeed Insights analizi ve proje kodlarının incelenmesi sonucunda, projenin performansını artırmak (özellikle Mobil skoru olan 57'yi 90+'a çıkarmak) için aşağıdaki düzeltmeler ve iyileştirmeler belirlenmiştir.

## 📊 Özet Durum
*   **Mevcut Mobil Puan:** ~57/100
*   **En Kritik Sorun:** "Kullanılmayan JavaScript" (Unused JavaScript) ve Render Blocking kaynaklar.
*   **Ana Hedef:** Sayfa açılış hızını (LCP) düşürmek ve düzen kaymalarını (CLS) engellemek.

---

## 🛠 Atılması Gereken Adımlar

### 1. Code Splitting (Kod Bölme) - 🔴 KRİTİK
Şu anda `src/App.jsx` dosyasında tüm sayfalar en başta (header kısmında) import ediliyor. Bu, kullanıcı sadece ana sayfaya girse bile "About", "Contact", "Terms" gibi tüm sayfaların kodlarını indirmesine neden oluyor.

**Çözüm:** `React.lazy` ve `Suspense` kullanarak sayfaları sadece ihtiyaç duyulduğunda yüklenir hale getirin.

**Örnek Düzenleme (`src/App.jsx`):**
```jsx
import React, { Suspense, lazy } from 'react';
// Eski importlar yerine:
// import Home from './pages/Home'

// Yeni lazy importlar:
const Home = lazy(() => import('./pages/Home'));
const CarList = lazy(() => import('./pages/CarList'));
// ... diğer sayfalar

function App() {
  return (
    // ...
    <Suspense fallback={<div className="loading">Yükleniyor...</div>}>
      <Routes>
        <Route path="/" element={<Home />} />
         {/* ... */}
      </Routes>
    </Suspense>
    // ...
  );
}
```

### 2. Görsel Optimizasyonu (Image Optimization) - 🟠 ÖNEMLİ
*   **Modern Formatlar:** Görseller şu anda `.jpg` veya `.png` formatında. Bunları `.webp` formatına dönüştürmek dosya boyutunu %30-50 azaltır.
*   **LCP (Largest Contentful Paint) İyileştirmesi:** Ana sayfadaki büyük kapak görseli (`home-hero-desktop-v2.jpg`) "lazy load" olmamalıdır. Tarayıcı bunu hemen yüklemelidir.
    *   **İşlem:** `src/pages/Home.jsx` içindeki hero görseline `fetchpriority="high"` ve `loading="eager"` ekleyin.
*   **CLS (Cumulative Layout Shift) Önleme:** Tüm `<img>` etiketlerine mutlaka `width` ve `height` değerlerini oransal olarak verin (CSS ile override edilse bile HTML attribute olarak bulunmalı).

### 3. Vite Build Optimizasyonu - 🟡 ORTA
`vite.config.js` dosyasında büyük kütüphaneleri (react, react-dom, vendorlar) ayrı dosyalara bölerek tarayıcının önbelleklemesini kolaylaştırın.

**Örnek Konfigürasyon (`vite.config.js`):**
```javascript
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          ui: ['framer-motion', 'react-datepicker'] // Eğer kullanılıyorsa ui kütüphaneleri
        }
      }
    }
  }
})
```

### 4. Font ve CSS Yüklemesi
*   Google Fonts veya yerel fontlar kullanılıyorsa, `font-display: swap;` özelliğinin CSS'te olduğundan emin olun. Bu, font yüklenene kadar metnin görünür kalmasını sağlar.

### 5. Gereksiz Paketlerin Temizlenmesi
*   `package.json` dosyasını inceleyerek kullanılmayan kütüphaneleri kaldırın. Analiz raporunda "Unused JS" miktarının yüksek çıkması, kullanılmayan kütüphanelerin de build'e dahil edildiğini gösteriyor olabilir.

---

## 📅 Uygulama Planı

1.  Öncelikle **Code Splitting** (`App.jsx`) yapılarak en büyük performans kazancı sağlanacak.
2.  Ardından **Görsel Optimizasyonları** yapılacak.
3.  Son olarak **Vite Config** ayarları ile ince ayar yapılacak.

Bu adımlar tamamlandığında PageSpeed skorunun **85-95** aralığına çıkması beklenmektedir.

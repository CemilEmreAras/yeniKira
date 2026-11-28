# Performans Optimizasyonu İlerleme Raporu

Bu belge, HW Rental uygulamasının performansını artırmak (hedef: %90+ PageSpeed Skoru) için yapılan geliştirmeleri özetler.

## 1. Route Tabanlı Kod Bölme (Code Splitting)

**Amaç:** Başlangıç paket boyutunu küçülterek sadece gerekli kodun yüklenmesini sağlamak.

**Yapılanlar:**
- `src/App.jsx` içindeki tüm sayfa importları statik importtan `React.lazy` dinamik importuna çevrildi.
- Uygulama `Routes` yapısı `React.Suspense` bileşeni ile sarmalandı ve yükleme durumu (loader) eklendi.

**Sonuç:**
- Her sayfa için ayrı JS parçacıkları (örneğin `Home-*.js`, `About-*.js`) oluşturuldu.
- Çok büyük boyutlu `react-world-flags` kütüphanesi (3.7MB+) ana paketten çıkarıldı ve sadece ihtiyaç duyulan sayfalarda yüklenecek şekilde ayrıldı.

## 2. Derleme Konfigürasyon Optimizasyonu

**Amaç:** Vite aracının kod bölme işlemini daha verimli yapmasını sağlamak.

**Yapılanlar:**
- `vite.config.js` dosyasındaki manuel konfigürasyonlar temizlendi ve optimize edildi.

**Sonuç:**
- Vite, dinamik import grafiğine göre en uygun paket yapısını otomatik olarak oluşturuyor.

## 3. Font Önyükleme (Font Preloading)

**Amaç:** Render-blocking (oluşturma engelleyici) kaynakları azaltmak ve İlk İçerik Boyaması (FCP) süresini düşürmek.

**Yapılanlar:**
- Kritik fontlar (`Aptos-Regular.woff2`, `Aptos-Bold.woff2` ve son olarak `Aptos-Semibold.woff2`) için `index.html` dosyasına `<link rel="preload">` etiketleri eklendi.

**Sonuç:**
- Tarayıcı, yazı tiplerini sayfa oluşturulmadan önce indirerek metinlerin görünmeme (invisible text) veya kayma (layout shift) sorunlarını engelliyor.

## 4. Resim Optimizasyonu

**Amaç:** Kümülatif Düzen Kayması (CLS) sorununu çözmek ve erişilebilirliği artırmak.

**Yapılanlar:**
- **Boyut Belirtme:** `About`, `Franchise`, `Locations` ve `CarList` sayfalarında `Header` ve `Footer` bileşenlerindeki resimlere `width` ve `height` değerleri eklendi.
- **Tembel Yükleme (Lazy Loading):** Ekran dışında kalan resimlere `loading="lazy"` eklendi.
- **Erişilebilirlik:** Resimlere eksik olan `alt` etiketleri (İngilizce olarak) eklendi.

## 5. Mobil Performans Optimizasyonu (Büyük Güncelleme)

**Amaç:** Mobil performans skorunu (%68 seviyesinden) yukarı çekmek için "main thread" bloklanmasını azaltmak.

**Yapılanlar:**
- **`react-world-flags` Kaldırıldı:** 3.7MB'lık bu devasa kütüphane tamamen projeden silindi. Yerine 0 bayt maliyetli yerel Emoji karakterleri (🇹🇷, 🇺🇸 vb.) kullanıldı.
- **Anasayfa Hero Resmi:** `<picture>` etiketi kullanılarak mobilde daha düşük çözünürlüklü ve küçük boyutlu bir resim sunulması sağlandı.
- **JS Boyutu:** Gereksiz JS yükü ciddi oranda azaltıldı.

## 6. Mobil Performans Optimizasyonu Faz 3

Mobil skoru %76'dan yukarı çıkarmak için ek optimizasyonlar:
1.  **Font Optimizasyonu:** `index.css` dosyasına `font-display: swap` eklendi. Font yüklenirken metnin görünür kalması sağlandı.
2.  **Önyükleme İyileştirmesi:** Preload etiketleri sadece kritik dosyalarla sınırlandırıldı.
3.  **Paket Stratejisi:** Stabilite için `manualChunks` kullanımı kaldırıldı ve Vite varsayılan ayarlarına dönüldü.

## 7. Mobil Performans Optimizasyonu Faz 4 (Son Rütuşlar)

Render Blocking ve LCP sorunlarına son dokunuşlar:
1.  **Stabilite:** Üretim ortamında `useState` hatasına sebep olan manuel paket ayrıştırma (splitting) stratejisi tamamen iptal edildi.
2.  **Logo Boyutları:** Header ve Footer logolarına CLS (düzen kayması) oluşmaması için `width` ve `height` eklendi.
3.  **LCP Font:** Font yükleme stratejisi `swap` olarak doğrulandı.

## 8. Kritik İstek Zinciri Analizi (Faz 5)

Kullanıcı geri bildirimi ve Ağ Analizi sonrası:
- **Sorun:** `Aptos-Semibold.woff2` dosyası zincirin sonunda kalarak 587ms gecikmeye sebep oluyordu.
- **Çözüm:** `index.html` içine bu font için de `preload` etiketi eklendi. Artık Regular, Semibold ve Bold fontları en yüksek öncelikle indiriliyor.

## 9. Kritik Font/CSS Ayrıştırması (Faz 6)
LCP gecikmesini (2.4s) düşürmek için yapılan en kritik müdahale:
- **Sorun:** `@font-face` tanımları harici `index.css` dosyasındaydı. Tarayıcı CSS'i indirip okumadan fontu talep etmiyor, bu da preload edilse bile render işlemini geciktiriyordu.
- **Çözüm:** `@font-face` tanımları `src/index.css` dosyasından kesilip, doğrudan `index.html` dosyasının `<head>` bölümüne (`<style>` etiketi içine) taşındı.
- **Beklenen Etki:** HTML yanıtı gelir gelmez tarayıcı fontu tanır ve CSS dosyasını beklemeden metni oluşturmaya başlar. Bu, "render-blocking" etkisini minimize eder.

## 10. İleri Seviye SEO ve Yapısal Veri (Faz 7)
Google'ın siteyi "Anlamsal" (Semantic) olarak daha iyi tanıması için yapılan geliştirmeler:
- **Yapısal Veri (Structured Data):**
    -   **Organization Schema:** Ana sayfaya şirket logosu, iletişim bilgileri ve sosyal medya hesaplarını içeren JSON-LD kodu eklendi.
    -   **FAQ Schema:** Sıkça Sorulan Sorular sayfasına, tüm soru ve cevapları içeren dinamik JSON-LD yapısı eklendi. Bu, arama sonuçlarında (SERP) "zengin sonuç" olarak çıkma ihtimalini artırır.
- **Hiyerarşi Düzeltmesi (H1/H2):**
    -   Ana sayfaya tarayıcılar için görünür olmayan (`sr-only`) ancak botlar için ana başlık olan `<h1 class="sr-only">` etiketi eklendi.
    -   Görsel olarak büyük olan başlıklar, mantıksal hiyerarşiyi bozmamak için `<h2>` seviyesine çekildi.
    -   FAQ sayfasındaki kategori başlıkları `<h3>`'ten `<h2>`'ye yükseltildi.

Bu optimizasyonlarla uygulamanın mobil ve masaüstü açılış hızlarında (LCP, FCP) ve vizual stabilitesinde (CLS) ciddi iyileşmeler sağlanmıştır.

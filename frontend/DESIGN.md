# HW Rental — "Night Drive" tasarım dili

Bu proje, eski Xdrive sitesinden türetildi ama **görsel olarak birebir benzememeli**. Her sayfa yeni bir yerleşim ve yeni animasyonlarla tasarlanır.

## Kimlik
- **Fikir:** gece yolculuğu. Karanlık "gece" (`bg-ink`, #070B17) bölümler + açık "kâğıt" (`hw-paper`, #F4F6FB) bölümler dönüşümlü. Işık izleri, yol şeritleri, rota/kilometre taşı motifleri.
- **Renkler (Tailwind):** `brand` (#2F5BFF elektrik mavisi), `brand-2` (#00C2FF camgöbeği), `brand-50…950` tonları, `ink` / `ink-900/800/700`. Turuncu/kırmızı **kullanılmaz** (sadece hata mesajları için `red-*`). Opaklık: `bg-brand/20`, `text-brand-2`.
- **Yazı:** Plus Jakarta Sans (varsayılan `font-sans`). Başlıklar: `font-extrabold tracking-[-0.035em] leading-[0.95–1.05]`, büyük boyutlar `text-[clamp(2.4rem,6vw,5.5rem)]`. Küçük etiketler: `font-mono uppercase tracking-[0.2em] text-[11px]`.
- **Gradyan metin:** `hw-gradient-text` sınıfı.
- **Doku:** `hw-grid-dots` (koyu zemin), `hw-grid-dots-light` (açık zemin), `hw-glass` (cam panel).
- **Köşeler:** kartlar `rounded-3xl` / `rounded-[28px]`, butonlar `rounded-full`. Kenarlık `border-white/10` (koyu) / `border-slate-200` (açık).
- **Butonlar:** birincil = `bg-brand text-white rounded-full px-6 py-3.5 font-bold` + hover'da `bg-brand-600`; ikincil = cam/kenarlıklı.
- **Numaralandırma:** bölümler "01 —", "02 —" gibi mono numaralarla işaretlenir (`<MonoTag index="01">`).

## Hareket (framer-motion) — `src/components/ui/hw.jsx`
- `Reveal` (görününce kayarak gelir), `WordReveal` (maskeli kelime animasyonu, `accent=[i]` gradyan kelimeler), `MonoTag`, `RoadLine` (kaydırdıkça çizilen kesikli yol), `MagneticButton`, `Marquee` (sonsuz kayan şerit), `TiltCard` (3B eğilen kart + ışık), `Parallax`, `CountUp`, `PageHero` (`variant`: `split` | `center` | `editorial`).
- Easing: `EASE = [0.16, 1, 0.3, 1]`. Animasyonlar zarif ve hızlı (0.6–1.2 sn), abartı yok, `viewport={{ once: true }}`.
- Her sayfa **farklı bir hero varyantı ve farklı bir imza etkileşimi** kullanmalı (ör. yapışkan kaydırma, yatay kaydırmalı kartlar, akordeon, sekmeli içerik, sayaçlar, harita).

## Görseller
- Kahraman görselleri `public/images/*-hero-*.webp` (koddan üretilir: `node scripts/generate-art.cjs`). Araç sınıfı görselleri `public/images/mock-cars/*.webp` (economy, compact, sedan, suv, premium, van). Stüdyo araç: `about-hero-car.webp`.

## Kurallar
- İş mantığına (API çağrıları, state, form doğrulama, ödeme, rezervasyon akışı, URL parametreleri) **dokunma**; sadece görünümü değiştir.
- Metinler i18n'den (`t('...')`). Yeni metin gerekiyorsa sayfaya ait `src/i18n/extra/<sayfa>.json` dosyasına `{ "en": {...}, "tr": {...} }` olarak ekle ve kodda `t('pageKey.x')` kullan. `src/i18n/locales/*.json` dosyalarını **düzenleme** (birleştirme ayrıca yapılır).
- `index.css`, `tailwind.config.js`, `hw.jsx` ortak dosyalardır; düzenleme.
- Mobil öncelikli; 375px'te taşma olmamalı. Karanlık mod (`dark:`) açık bölümlerde desteklenmeli.

# HW Rental

Araç kiralama sitesi — tek repo:

| Klasör | İçerik | Teknoloji |
|---|---|---|
| `frontend/` | Web sitesi | React, Vite, Tailwind, framer-motion |
| `backend/` | API (araç arama, rezervasyon, ödeme, e-posta) | Node.js, Express |

## Yerelde çalıştırma
```bash
cd backend && npm install && cp env.example .env && npm start      # http://localhost:5001
cd frontend && npm install && npm run dev                           # http://localhost:3000
```
Backend varsayılan olarak **örnek veri modunda** (`TUREV_MODE=mock`) çalışır; hiçbir dış servise bağlanmaz.

## Vercel
Aynı repodan iki proje açın:
- **Frontend:** Root Directory = `frontend`, ortam değişkeni `VITE_API_URL` = backend adresi + `/api`
- **Backend:** Root Directory = `backend`, ortam değişkenleri `backend/env.example` dosyasındaki liste (Türev, QNB, SMTP, MongoDB, ADMIN_SECRET_KEY)

Türev hesabı gelince backend'de `TUREV_MODE=live` yapıp Türev bilgilerini girin.

Tasarım kuralları: `frontend/DESIGN.md` · Görselleri yeniden üretmek: `cd frontend && node scripts/generate-art.cjs`

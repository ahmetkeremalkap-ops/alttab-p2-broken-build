# Dükkan — mini e-ticaret

Next.js (App Router) + Prisma (SQLite) + Vitest. Harici servis yok.

## Kurulum

```bash
npm install
cp .env.example .env.local      # ADMIN_PASSWORD ve ADMIN_SECRET değerlerini değiştirin
npm run setup                    # prisma db push + seed
npm run dev                      # http://localhost:3000
npm test                         # testler kendi veritabanını (prisma/test.db) kullanır
```

`ADMIN_PASSWORD` / `ADMIN_SECRET` tanımlı değilse yönetici girişi kapalıdır.

Seed kuponları: `HOSGELDIN10` (%10), `YILBASI25` (%25, min. 500 TL), `ESKI2023` (pasif).

## Mimari

| Konu | Nerede |
|---|---|
| Tutar hesabı (indirim, kupon, KDV, yuvarlama) | `lib/totals.ts` → `calculateTotals` (tek kaynak) |
| Sipariş oluşturma / iptal, stok | `lib/services/orders.ts` (transaction + koşullu stok düşümü) |
| Arama, kategori, düşük stok | `lib/services/products.ts` |
| Kupon doğrulama | `lib/services/coupons.ts` |
| Sepet görünümü (ürün + tutar) | `lib/services/cart.ts` |
| Hata modeli | `lib/errors.ts` → `AppError` (kod + mesaj + HTTP durumu), `errorResponse` |
| Yönetici oturumu | `lib/auth.ts` → `requireAdmin(req)` tüm `/api/admin/*` route'larında |

Sepet bir çerezde (`cart`) tutulur; tutarlar her zaman sunucuda `/api/cart` tarafından
hesaplanır, sayfalar hesap yapmaz. Sipariş özeti, siparişe kaydedilmiş tutarları gösterir.

### İş kuralları

1. Ara toplam **1000 TL ve üzeri** ise %10 hacim indirimi
2. Kupon, hacim indirimi sonrası tutara uygulanır
3. KDV (%20) tüm indirimlerden sonra kalan tutardan alınır
4. Her bileşen 2 haneye yuvarlanır; genel toplam yuvarlanmış bileşenlerden üretilir

### API

| Method | Yol | Not |
|---|---|---|
| GET | `/api/products`, `/api/products/:id` | |
| GET | `/api/search?q=&category=` | |
| GET | `/api/categories` | |
| GET/POST/PATCH/DELETE | `/api/cart` | |
| POST/DELETE | `/api/cart/coupon` | |
| GET/POST | `/api/orders` | POST hata kodları: `EMPTY_CART`, `INVALID_INPUT`, `INVALID_QUANTITY`, `PRODUCT_NOT_FOUND`, `OUT_OF_STOCK`, `COUPON_*` |
| POST | `/api/orders/:id/cancel` | yalnızca sahibi, yalnızca `PENDING` |
| POST | `/api/admin/login`, `/api/admin/logout` | |
| GET/POST/PUT | `/api/admin/products` | yönetici |
| GET | `/api/admin/products/low-stock` | yönetici |
| POST | `/api/admin/stock` | yönetici |

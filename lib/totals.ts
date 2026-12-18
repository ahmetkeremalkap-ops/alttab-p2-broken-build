import { TAX_RATE, DISCOUNT_THRESHOLD, DISCOUNT_RATE } from './config'
import { round2 } from '@/utils/money'

/**
 * Sepet ve sipariş tutarlarının TEK hesaplama noktası.
 * Sepet API'si (/api/cart), sipariş oluşturma ve sipariş özeti bu sonucu kullanır;
 * sipariş özeti hesaplama yapmaz, siparişe kaydedilmiş tutarları gösterir.
 *
 * Kurallar (sırasıyla):
 *  1. Ara toplam >= 1000 TL ise %10 hacim indirimi (discount)
 *  2. Kupon varsa, hacim indirimi sonrası tutara kupon yüzdesi (couponDiscount)
 *  3. KDV (%20) tüm indirimler düşüldükten sonraki tutardan alınır
 *  Her bileşen 2 haneye yuvarlanır; toplam yuvarlanmış bileşenlerden üretilir
 *  (ekranda görünen satırların toplamı her zaman genel toplama eşittir).
 */
export type TotalsLine = { price: number; quantity: number }

export type TotalsOptions = { couponPercent?: number }

export type Totals = {
  subtotal: number
  discount: number
  couponDiscount: number
  tax: number
  total: number
}

export function calculateTotals(lines: TotalsLine[], opts: TotalsOptions = {}): Totals {
  const subtotal = round2(lines.reduce((sum, l) => sum + l.price * l.quantity, 0))
  const discount = subtotal >= DISCOUNT_THRESHOLD ? round2(subtotal * DISCOUNT_RATE) : 0

  const percent = Math.min(Math.max(opts.couponPercent || 0, 0), 100)
  const couponDiscount = percent > 0 ? round2(((subtotal - discount) * percent) / 100) : 0

  const tax = round2((subtotal - discount - couponDiscount) * TAX_RATE)
  const total = round2(subtotal - discount - couponDiscount + tax)
  return { subtotal, discount, couponDiscount, tax, total }
}

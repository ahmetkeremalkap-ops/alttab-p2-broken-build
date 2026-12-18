import { TAX_RATE, DISCOUNT_THRESHOLD, DISCOUNT_RATE } from './config'
import { round2 } from '@/utils/money'

/**
 * Sepet ve sipariş tutarlarının TEK hesaplama noktası.
 * Sepet API'si (/api/cart), sipariş oluşturma ve sipariş özeti bu sonucu kullanır;
 * sipariş özeti hesaplama yapmaz, siparişe kaydedilmiş tutarları gösterir.
 *
 * Kurallar:
 *  - Ara toplam >= 1000 TL ise %10 hacim indirimi
 *  - İndirim KDV'den önce uygulanır, KDV (%20) indirimli tutardan alınır
 *  - Her bileşen 2 haneye yuvarlanır; toplam yuvarlanmış bileşenlerden üretilir
 *    (ekranda görünen satırların toplamı her zaman genel toplama eşittir)
 */
export type TotalsLine = { price: number; quantity: number }

export type Totals = {
  subtotal: number
  discount: number
  tax: number
  total: number
}

export function calculateTotals(lines: TotalsLine[]): Totals {
  const subtotal = round2(lines.reduce((sum, l) => sum + l.price * l.quantity, 0))
  const discount = subtotal >= DISCOUNT_THRESHOLD ? round2(subtotal * DISCOUNT_RATE) : 0
  const tax = round2((subtotal - discount) * TAX_RATE)
  const total = round2(subtotal - discount + tax)
  return { subtotal, discount, tax, total }
}

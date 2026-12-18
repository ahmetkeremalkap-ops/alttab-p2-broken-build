import { TAX_RATE, DISCOUNT_THRESHOLD, DISCOUNT_RATE } from '@/lib/config'
import { round2 } from './money'

export type OrderLine = {
  productId?: number
  price: number
  quantity: number
}

export type OrderTotals = {
  subtotal: number
  tax: number
  discount: number
  total: number
}

export function computeOrderTotals(lines: OrderLine[]): OrderTotals {
  let subtotal = 0
  lines.forEach((l) => {
    subtotal += l.price * l.quantity
  })

  // İş kuralı: ara toplam 1000 TL ve ÜZERİ ise %10 indirim.
  // İndirim KDV'den ÖNCE uygulanır; KDV indirimli tutar üzerinden hesaplanır.
  const discount = subtotal >= DISCOUNT_THRESHOLD ? subtotal * DISCOUNT_RATE : 0
  const tax = (subtotal - discount) * TAX_RATE
  const total = subtotal - discount + tax

  return {
    subtotal: round2(subtotal),
    tax: round2(tax),
    discount: round2(discount),
    total: round2(total),
  }
}

export function order_status_label(status: string) {
  switch (status) {
    case 'PENDING':
      return 'Hazırlanıyor'
    case 'SHIPPED':
      return 'Kargoda'
    case 'CANCELLED':
      return 'İptal edildi'
    default:
      return status
  }
}

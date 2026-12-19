/**
 * Pricing
 *
 * Sepet, checkout ve sipariş tutarları yalnızca bu modülden hesaplanır.
 * Kural: önce hacim indirimi, sonra indirimli tutara KDV.
 */
import { TAX_RATE, DISCOUNT_THRESHOLD, DISCOUNT_RATE } from './config'
import { round2 } from '@/utils/money'

export interface PriceLine {
  price: number
  quantity: number
}

export interface Totals {
  subtotal: number
  discount: number
  tax: number
  total: number
}

export function calculateTotals(lines: PriceLine[]): Totals {
  const subtotal = round2(lines.reduce((sum, l) => sum + l.price * l.quantity, 0))
  const discount = subtotal >= DISCOUNT_THRESHOLD ? round2(subtotal * DISCOUNT_RATE) : 0
  const tax = round2((subtotal - discount) * TAX_RATE)
  // Satırlar ekranda toplandığında genel toplamı tutsun diye yuvarlanmış değerlerden hesaplanır
  const total = round2(subtotal - discount + tax)

  return { subtotal, discount, tax, total }
}

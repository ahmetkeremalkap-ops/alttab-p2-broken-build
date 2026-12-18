import prisma from '@/lib/db'
import { AppError } from '@/lib/errors'
import { calculateTotals } from '@/lib/totals'
import { getValidCoupon } from './coupons'
import type { CartLine } from '@/utils/cart_cookie'

/**
 * Sepet görünümü: ürünler + tutarlar. Kupon artık geçerli değilse
 * (ör. sepet tutarı düştü) indirim uygulanmaz ve couponError döner.
 */
export async function getCartView(lines: CartLine[], couponCode?: string) {
  const products = await prisma.product.findMany({ where: { id: { in: lines.map((l) => l.productId) } } })
  const items = lines
    .map((l) => ({ ...l, product: products.find((p) => p.id === l.productId) }))
    .filter((x) => x.product)

  const priceLines = items.map((i) => ({ price: i.product.price, quantity: i.quantity }))
  let coupon: { code: string; percent: number } | null = null
  let couponError: string | null = null

  if (couponCode && items.length > 0) {
    try {
      const c = await getValidCoupon(couponCode, calculateTotals(priceLines).subtotal)
      coupon = { code: c.code, percent: c.percent }
    } catch (err) {
      if (!(err instanceof AppError)) throw err
      couponError = err.message
    }
  }

  const totals = calculateTotals(priceLines, { couponPercent: coupon?.percent })
  return { items, totals, coupon, couponError }
}

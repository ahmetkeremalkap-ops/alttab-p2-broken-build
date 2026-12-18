import prisma from '@/lib/db'
import { AppError } from '@/lib/errors'
import { formatTL } from '@/utils/money'

export function normalizeCouponCode(code: string | undefined | null) {
  return (code || '').trim().toUpperCase()
}

/**
 * Kuponu doğrular; geçersizse kullanıcıya gösterilebilir AppError fırlatır.
 * minTotal, indirimlerden önceki ara toplamla karşılaştırılır.
 */
export async function getValidCoupon(rawCode: string, subtotal: number, now = new Date()) {
  const code = normalizeCouponCode(rawCode)
  if (!code) {
    throw new AppError('COUPON_INVALID', 'Kupon kodu girin.', 400)
  }

  const coupon = await prisma.coupon.findUnique({ where: { code } })
  if (!coupon || !coupon.active) {
    throw new AppError('COUPON_INVALID', 'Kupon kodu geçersiz.', 400)
  }
  if (coupon.expiresAt && coupon.expiresAt.getTime() < now.getTime()) {
    throw new AppError('COUPON_EXPIRED', 'Bu kuponun süresi dolmuş.', 400)
  }
  if (coupon.minTotal && subtotal < coupon.minTotal) {
    throw new AppError(
      'COUPON_MIN_TOTAL',
      `Bu kupon ${formatTL(coupon.minTotal)} ve üzeri siparişlerde geçerli.`,
      400,
      { minTotal: coupon.minTotal },
    )
  }
  return coupon
}

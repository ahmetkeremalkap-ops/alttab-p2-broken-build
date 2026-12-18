import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { getCart } from '@/lib/cart'
import { getCartView } from '@/lib/services/cart'
import { getValidCoupon, normalizeCouponCode } from '@/lib/services/coupons'
import { COUPON_COOKIE } from '@/lib/config'
import { errorResponse } from '@/lib/errors'

export async function POST(req: Request) {
  try {
    const body: any = await req.json().catch(() => ({}))
    const lines = await getCart()
    const { totals } = await getCartView(lines)
    const coupon = await getValidCoupon(body.code, totals.subtotal)

    const store = await cookies()
    store.set(COUPON_COOKIE, coupon.code, { path: '/', maxAge: 60 * 60 * 24 })
    return NextResponse.json(await getCartView(lines, coupon.code))
  } catch (err) {
    return errorResponse(err)
  }
}

export async function DELETE() {
  const store = await cookies()
  store.delete(COUPON_COOKIE)
  return NextResponse.json({ ok: true, code: normalizeCouponCode(null) })
}

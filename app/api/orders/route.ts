import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import prisma from '@/lib/db'
import { getCart, saveCart } from '@/lib/cart'
import { createOrder } from '@/lib/services/orders'
import { errorResponse } from '@/lib/errors'
import { COUPON_COOKIE, CUSTOMER_COOKIE, DEFAULT_CUSTOMER_ID } from '@/lib/config'

export const dynamic = 'force-dynamic'

export async function GET() {
  const store = await cookies()
  const customerId = Number(store.get(CUSTOMER_COOKIE)?.value || DEFAULT_CUSTOMER_ID)
  const orders = await prisma.order.findMany({
    where: { customerId },
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json(orders)
}

export async function POST(req: Request) {
  try {
    const body: any = await req.json().catch(() => ({}))
    const cart = await getCart()

    const store = await cookies()
    const couponCode = store.get(COUPON_COOKIE)?.value

    const order = await createOrder({ name: body.name, email: body.email, cart, couponCode })

    // TODO: müşteriye e-posta gönder
    await saveCart([])
    store.delete(COUPON_COOKIE)
    store.set(CUSTOMER_COOKIE, String(order.customerId), { path: '/' })

    return NextResponse.json({ id: order.id, total: order.total }, { status: 201 })
  } catch (err) {
    return errorResponse(err, 'Siparişiniz oluşturulamadı. Lütfen tekrar deneyin.')
  }
}

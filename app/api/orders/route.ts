import { NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCart, saveCart } from '@/lib/cart'
import { OrderError, placeOrder } from '@/lib/orders'
import { getCustomerId, isCustomerSessionConfigured, setCustomerCookie } from '@/lib/customer-session'

export const dynamic = 'force-dynamic'

export async function GET() {
  const customerId = await getCustomerId()
  if (!customerId) return NextResponse.json([])
  const orders = await prisma.order.findMany({
    where: { customerId },
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json(orders)
}

export async function POST(req: Request) {
  const body: any = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Geçersiz istek' }, { status: 400 })
  }

  if (!isCustomerSessionConfigured()) {
    console.error('SESSION_SECRET tanımlı değil; sipariş alınamıyor')
    return NextResponse.json({ error: 'Sipariş şu anda alınamıyor' }, { status: 500 })
  }

  try {
    const order = await placeOrder(prisma, await getCart(), body)

    // TODO: müşteriye e-posta gönder
    await saveCart([])
    await setCustomerCookie(order.customerId)

    return NextResponse.json({ id: order.id, total: order.total })
  } catch (err) {
    if (err instanceof OrderError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    console.error('order error', err)
    return NextResponse.json({ error: 'Sipariş oluşturulamadı, lütfen tekrar deneyin' }, { status: 500 })
  }
}

import { NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCustomerId } from '@/lib/customer-session'

// İptal kuralları ve stok iadesi #4'te; burada yalnızca sahiplik kontrolü yapılır
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const orderId = Number(id)
  const customerId = await getCustomerId()

  const order =
    customerId && Number.isInteger(orderId)
      ? await prisma.order.findFirst({ where: { id: orderId, customerId } })
      : null
  if (!order) {
    return NextResponse.json({ error: 'Sipariş bulunamadı' }, { status: 404 })
  }

  const updated = await prisma.order.update({ where: { id: order.id }, data: { status: 'CANCELLED' } })
  return NextResponse.json(updated)
}

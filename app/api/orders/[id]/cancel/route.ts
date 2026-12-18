import { NextResponse } from 'next/server'
import { cancelOrder } from '@/lib/services/orders'
import { getCurrentCustomerId } from '@/lib/customer'
import { errorResponse } from '@/lib/errors'

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const order = await cancelOrder(Number(id), await getCurrentCustomerId())
    return NextResponse.json(order)
  } catch (err) {
    return errorResponse(err, 'Sipariş iptal edilemedi.')
  }
}

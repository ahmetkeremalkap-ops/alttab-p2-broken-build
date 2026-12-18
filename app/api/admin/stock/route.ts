import { NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { AppError, errorResponse } from '@/lib/errors'

export async function POST(req: Request) {
  try {
    requireAdmin(req)
    const body: any = await req.json()
    const stock = Number(body.stock)
    if (!Number.isInteger(stock) || stock < 0) {
      throw new AppError('INVALID_INPUT', 'Stok 0 veya pozitif bir tam sayı olmalı.', 400)
    }
    const product = await prisma.product.update({
      where: { id: Number(body.productId) },
      data: { stock },
    })
    return NextResponse.json(product)
  } catch (err) {
    return errorResponse(err)
  }
}

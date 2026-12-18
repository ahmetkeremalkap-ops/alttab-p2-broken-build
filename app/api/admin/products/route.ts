import { NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { AppError, errorResponse } from '@/lib/errors'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  try {
    requireAdmin(req)
    const products = await prisma.product.findMany({ orderBy: { id: 'asc' } })
    return NextResponse.json(products)
  } catch (err) {
    return errorResponse(err)
  }
}

export async function POST(req: Request) {
  try {
    requireAdmin(req)
    const body: any = await req.json()
    const price = Number(body.price)
    const stock = Number(body.stock || 0)
    if (!body.name || !(price >= 0) || !Number.isInteger(stock) || stock < 0) {
      throw new AppError('INVALID_INPUT', 'Ürün adı, geçerli fiyat ve stok zorunludur.', 400)
    }
    const product = await prisma.product.create({
      data: {
        name: body.name,
        description: body.description || '',
        price,
        stock,
        category: body.category || 'genel',
      },
    })
    return NextResponse.json(product, { status: 201 })
  } catch (err) {
    return errorResponse(err)
  }
}

export async function PUT(req: Request) {
  try {
    requireAdmin(req)
    const body: any = await req.json()
    const price = body.price !== undefined ? Number(body.price) : undefined
    if (price !== undefined && !(price >= 0)) {
      throw new AppError('INVALID_INPUT', 'Geçersiz fiyat.', 400)
    }
    const product = await prisma.product.update({
      where: { id: Number(body.id) },
      data: { name: body.name, price, category: body.category },
    })
    return NextResponse.json(product)
  } catch (err) {
    return errorResponse(err)
  }
}

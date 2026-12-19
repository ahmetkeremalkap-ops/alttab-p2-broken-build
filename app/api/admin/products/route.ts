import { NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { isAdmin, unauthorized } from '@/lib/admin-auth'

export const dynamic = 'force-dynamic'

export async function GET() {
  if (!(await isAdmin())) return unauthorized()
  const products = await prisma.product.findMany({ orderBy: { id: 'asc' } })
  return NextResponse.json(products)
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized()
  const body: any = await req.json()
  const product = await prisma.product.create({
    data: {
      name: body.name,
      description: body.description || '',
      price: Number(body.price),
      stock: Number(body.stock || 0),
      category: body.category || 'genel',
    },
  })
  return NextResponse.json(product)
}

export async function PUT(req: Request) {
  if (!(await isAdmin())) return unauthorized()
  const body: any = await req.json()
  const product = await prisma.product.update({
    where: { id: Number(body.id) },
    data: {
      name: body.name,
      price: body.price !== undefined ? Number(body.price) : undefined,
      category: body.category,
    },
  })
  return NextResponse.json(product)
}

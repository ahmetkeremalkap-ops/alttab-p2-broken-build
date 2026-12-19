import { NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { isAdmin, unauthorized } from '@/lib/admin-auth'

export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized()
  const body: any = await req.json()
  const product = await prisma.product.update({
    where: { id: Number(body.productId) },
    data: { stock: Number(body.stock) },
  })
  return NextResponse.json(product)
}

import { NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { searchProducts } from '@/lib/search'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const products = await searchProducts(prisma, searchParams.get('q') || '')
  return NextResponse.json(products)
}

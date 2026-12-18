import { NextResponse } from 'next/server'
import { searchProducts } from '@/lib/services/products'
import { errorResponse } from '@/lib/errors'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const products = await searchProducts(searchParams.get('q') || '')
    return NextResponse.json(products)
  } catch (err) {
    return errorResponse(err, 'Arama yapılamadı.')
  }
}

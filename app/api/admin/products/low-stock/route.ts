import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { errorResponse } from '@/lib/errors'
import { listLowStock } from '@/lib/services/products'
import { LOW_STOCK_THRESHOLD } from '@/lib/config'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  try {
    requireAdmin(req)
    const products = await listLowStock(LOW_STOCK_THRESHOLD)
    return NextResponse.json({ threshold: LOW_STOCK_THRESHOLD, products })
  } catch (err) {
    return errorResponse(err)
  }
}

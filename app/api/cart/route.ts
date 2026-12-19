import { NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCart, saveCart } from '@/lib/cart'
import { addToCart, isPositiveInt } from '@/utils/cart_cookie'

export const dynamic = 'force-dynamic'

export async function GET() {
  const lines = await getCart()
  const products = await prisma.product.findMany({ where: { id: { in: lines.map((l) => l.productId) } } })
  const items = lines
    .map((l) => ({ ...l, product: products.find((p) => p.id === l.productId) }))
    .filter((x) => x.product)
  return NextResponse.json({ items })
}

const invalid = (error: string) => NextResponse.json({ error }, { status: 400 })

export async function POST(req: Request) {
  const body: any = await req.json().catch(() => ({}))
  const productId = Number(body.productId)
  const quantity = Number(body.quantity ?? 1)
  if (!isPositiveInt(productId)) return invalid('Geçersiz ürün')
  if (!isPositiveInt(quantity)) return invalid('Adet 1 veya daha fazla bir tam sayı olmalı')
  const lines = await getCart()
  await saveCart(addToCart(lines, productId, quantity))
  return NextResponse.json({ ok: true })
}

export async function PATCH(req: Request) {
  const body: any = await req.json().catch(() => ({}))
  const productId = Number(body.productId)
  const quantity = Number(body.quantity)
  if (!isPositiveInt(productId)) return invalid('Geçersiz ürün')
  if (!Number.isInteger(quantity) || quantity < 0) return invalid('Adet 0 veya daha fazla bir tam sayı olmalı')
  let lines = await getCart()
  lines = lines
    .map((l) => (l.productId === productId ? { ...l, quantity } : l))
    .filter((l) => l.quantity > 0)
  await saveCart(lines)
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url)
  const productId = searchParams.get('productId')
  if (!productId) {
    await saveCart([])
  } else {
    const lines = await getCart()
    await saveCart(lines.filter((l) => l.productId !== Number(productId)))
  }
  return NextResponse.json({ ok: true })
}

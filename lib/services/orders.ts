import prisma from '@/lib/db'
import { AppError } from '@/lib/errors'
import { calculateTotals } from '@/lib/totals'
import { getValidCoupon } from './coupons'
import type { CartLine } from '@/utils/cart_cookie'

export type CreateOrderInput = {
  name?: string
  email?: string
  cart: CartLine[]
  couponCode?: string | null
}

export async function createOrder(input: CreateOrderInput) {
  const { cart } = input
  const email = (input.email || '').trim().toLowerCase()
  const name = (input.name || '').trim()

  if (!cart || cart.length === 0) {
    throw new AppError('EMPTY_CART', 'Sepetiniz boş.', 400)
  }
  if (!email || !name) {
    throw new AppError('INVALID_INPUT', 'Ad soyad ve e-posta zorunludur.', 400)
  }

  const products = await prisma.product.findMany({
    where: { id: { in: cart.map((c) => c.productId) } },
  })

  const lines = cart.map((c) => {
    const p = products.find((x) => x.id === c.productId)
    if (!p) {
      throw new AppError('PRODUCT_NOT_FOUND', 'Sepetinizdeki bir ürün artık satışta değil.', 409, {
        productId: c.productId,
      })
    }
    return { productId: p.id, name: p.name, price: p.price, quantity: c.quantity }
  })

  // Kupon sipariş anında tekrar doğrulanır; geçersizse sessizce düşürülmez, hata döner.
  const coupon = input.couponCode ? await getValidCoupon(input.couponCode, calculateTotals(lines).subtotal) : null
  const totals = calculateTotals(lines, { couponPercent: coupon?.percent })

  // Stok düşümü ve sipariş kaydı tek transaction'da.
  // Stok kontrolü ayrı bir okuma ile değil, koşullu UPDATE ile yapılır
  // (WHERE stock >= adet): eşzamanlı iki sipariş aynı stoğu satamaz.
  return prisma.$transaction(async (tx) => {
    for (const l of lines) {
      const res = await tx.product.updateMany({
        where: { id: l.productId, stock: { gte: l.quantity } },
        data: { stock: { decrement: l.quantity } },
      })
      if (res.count === 0) {
        const current = await tx.product.findUnique({ where: { id: l.productId } })
        const available = current?.stock ?? 0
        throw new AppError('OUT_OF_STOCK', `"${l.name}" için yeterli stok yok (stokta ${available} adet).`, 409, {
          productId: l.productId,
          available,
        })
      }
    }

    const customer = await tx.customer.upsert({
      where: { email },
      update: {},
      create: { email, full_name: name },
    })

    return tx.order.create({
      data: {
        customerId: customer.id,
        status: 'PENDING',
        ...totals,
        couponCode: coupon?.code ?? null,
        items: {
          create: lines.map((l) => ({ productId: l.productId, quantity: l.quantity, unitPrice: l.price })),
        },
      },
    })
  })
}

const NOT_CANCELLABLE_MESSAGES: Record<string, string> = {
  CANCELLED: 'Bu sipariş zaten iptal edilmiş.',
  SHIPPED: 'Kargoya verilmiş sipariş iptal edilemez.',
}

/**
 * Müşterinin kendi siparişini iptal eder ve stokları aynı transaction'da geri ekler.
 * - Yalnızca PENDING (hazırlanıyor) siparişler iptal edilebilir
 * - Başka müşterinin siparişi "bulunamadı" olarak döner (varlığı sızdırılmaz)
 */
export async function cancelOrder(orderId: number, customerId: number) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } })
    if (!order || order.customerId !== customerId) {
      throw new AppError('ORDER_NOT_FOUND', 'Sipariş bulunamadı.', 404)
    }
    if (order.status !== 'PENDING') {
      throw new AppError(
        'ORDER_NOT_CANCELLABLE',
        NOT_CANCELLABLE_MESSAGES[order.status] || 'Bu sipariş iptal edilemez.',
        409,
        { status: order.status },
      )
    }

    // Eşzamanlı iki iptal isteğinde stok iki kez iade edilmesin
    const updated = await tx.order.updateMany({
      where: { id: orderId, status: 'PENDING' },
      data: { status: 'CANCELLED' },
    })
    if (updated.count === 0) {
      throw new AppError('ORDER_NOT_CANCELLABLE', NOT_CANCELLABLE_MESSAGES.CANCELLED, 409)
    }

    for (const item of order.items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { increment: item.quantity } },
      })
    }

    return tx.order.findUnique({ where: { id: orderId } })
  })
}

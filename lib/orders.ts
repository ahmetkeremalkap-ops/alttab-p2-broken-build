import type { PrismaClient } from '@prisma/client'
import { isValidEmail } from '@/helpers/cartHelpers'
import { computeOrderTotals } from '@/utils/order_utils'
import type { CartLine } from '@/utils/cart_cookie'

// Kullanıcıya gösterilecek, HTTP durum koduyla birlikte gelen sipariş hatası
export class OrderError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

export type OrderInput = { name?: unknown; email?: unknown }

export async function placeOrder(db: PrismaClient, cart: CartLine[], input: OrderInput) {
  const name = typeof input.name === 'string' ? input.name.trim() : ''
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : ''

  if (!cart.length) throw new OrderError(400, 'Sepetiniz boş')
  if (!name) throw new OrderError(400, 'Ad soyad gerekli')
  if (!isValidEmail(email)) throw new OrderError(400, 'Geçerli bir e-posta adresi girin')

  // Müşteri, stok düşümü ve sipariş ya birlikte yazılır ya da hiçbiri yazılmaz
  return db.$transaction(async (tx) => {
    const products = await tx.product.findMany({ where: { id: { in: cart.map((c) => c.productId) } } })

    const lines = cart.map((c) => {
      const p = products.find((x) => x.id === c.productId)
      if (!p) throw new OrderError(400, 'Sepetinizdeki bir ürün artık satışta değil, lütfen sepetinizi güncelleyin')
      return { productId: p.id, name: p.name, price: p.price, quantity: c.quantity }
    })

    for (const l of lines) {
      // Koşullu düşüm: eşzamanlı siparişlerde stok eksiye inmez
      const updated = await tx.product.updateMany({
        where: { id: l.productId, stock: { gte: l.quantity } },
        data: { stock: { decrement: l.quantity } },
      })
      if (updated.count === 0) throw new OrderError(409, 'Yetersiz stok: ' + l.name)
    }

    const customer = await tx.customer.upsert({
      where: { email },
      update: {},
      create: { email, full_name: name },
    })

    const totals = computeOrderTotals(lines)

    return tx.order.create({
      data: {
        customerId: customer.id,
        status: 'PENDING',
        subtotal: totals.subtotal,
        discount: totals.discount,
        tax: totals.tax,
        total: totals.total,
        items: {
          create: lines.map((l) => ({ productId: l.productId, quantity: l.quantity, unitPrice: l.price })),
        },
      },
    })
  })
}

import prisma from '@/lib/db'
import { AppError } from '@/lib/errors'
import { calculateTotals } from '@/lib/totals'
import type { CartLine } from '@/utils/cart_cookie'

export type CreateOrderInput = {
  name?: string
  email?: string
  cart: CartLine[]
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
    if (p.stock < c.quantity) {
      throw new AppError('OUT_OF_STOCK', `"${p.name}" için yeterli stok yok (stokta ${p.stock} adet).`, 409, {
        productId: p.id,
        available: p.stock,
      })
    }
    return { productId: p.id, price: p.price, quantity: c.quantity, currentStock: p.stock }
  })

  const customer = await prisma.customer.upsert({
    where: { email },
    update: {},
    create: { email, full_name: name },
  })

  const totals = calculateTotals(lines)

  const order = await prisma.order.create({
    data: {
      customerId: customer.id,
      status: 'PENDING',
      ...totals,
      items: {
        create: lines.map((l) => ({ productId: l.productId, quantity: l.quantity, unitPrice: l.price })),
      },
    },
  })

  for (const l of lines) {
    await prisma.product.update({
      where: { id: l.productId },
      data: { stock: l.currentStock - l.quantity },
    })
  }

  return order
}

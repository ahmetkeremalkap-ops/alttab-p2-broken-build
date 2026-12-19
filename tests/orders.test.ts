import { describe, it, expect, beforeEach } from 'vitest'
import { placeOrder, OrderError } from '@/lib/orders'
import { resetDb, createProduct, prisma } from './helpers/db'

const buyer = { name: 'Ayşe Yılmaz', email: 'ayse@example.com' }

async function expectOrderError(promise: Promise<unknown>, status: number, message?: string) {
  const err = await promise.then(
    () => null,
    (e) => e,
  )
  expect(err).toBeInstanceOf(OrderError)
  expect((err as OrderError).status).toBe(status)
  if (message) expect((err as OrderError).message).toContain(message)
}

describe('placeOrder', () => {
  beforeEach(resetDb)

  it('geçerli sepetle sipariş oluşturur ve stoğu düşer', async () => {
    const p = await createProduct({ name: 'Termos', price: 100, stock: 5 })
    const order = await placeOrder(prisma, [{ productId: p.id, quantity: 2 }], buyer)

    expect(order.id).toBeGreaterThan(0)
    expect(order.subtotal).toBe(200)
    expect((await prisma.product.findUnique({ where: { id: p.id } }))!.stock).toBe(3)
    expect(await prisma.orderItem.count({ where: { orderId: order.id } })).toBe(1)
  })

  it('yetersiz stokta 409 verir ve hiçbir kaydı değiştirmez', async () => {
    const a = await createProduct({ name: 'Klavye', price: 100, stock: 5 })
    const b = await createProduct({ name: 'Kamp Sandalyesi', price: 50, stock: 1 })

    await expectOrderError(
      placeOrder(
        prisma,
        [
          { productId: a.id, quantity: 2 },
          { productId: b.id, quantity: 2 },
        ],
        buyer,
      ),
      409,
      'Kamp Sandalyesi',
    )

    expect((await prisma.product.findUnique({ where: { id: a.id } }))!.stock).toBe(5)
    expect(await prisma.order.count()).toBe(0)
    expect(await prisma.customer.count()).toBe(0)
  })

  it('boş ad, geçersiz e-posta ve boş sepeti 400 ile reddeder', async () => {
    const p = await createProduct({ name: 'Termos', price: 100, stock: 5 })
    const cart = [{ productId: p.id, quantity: 1 }]

    await expectOrderError(placeOrder(prisma, cart, { name: '  ', email: 'a@b.com' }), 400, 'Ad soyad')
    await expectOrderError(placeOrder(prisma, cart, { name: 'Ali', email: 'gecersiz' }), 400, 'e-posta')
    await expectOrderError(placeOrder(prisma, [], buyer), 400, 'boş')
    expect(await prisma.customer.count()).toBe(0)
  })

  it('sepetteki ürün silinmişse 400 verir, çökmez', async () => {
    await expectOrderError(placeOrder(prisma, [{ productId: 9999, quantity: 1 }], buyer), 400, 'satışta değil')
  })

  it('son ürüne eşzamanlı iki siparişte stok eksiye düşmez', async () => {
    const p = await createProduct({ name: 'USB-C Hub', price: 100, stock: 1 })
    const cart = [{ productId: p.id, quantity: 1 }]

    const results = await Promise.allSettled([
      placeOrder(prisma, cart, buyer),
      placeOrder(prisma, cart, { name: 'Mehmet', email: 'mehmet@example.com' }),
    ])

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    const rejected = results.find((r) => r.status === 'rejected') as PromiseRejectedResult
    expect((rejected.reason as OrderError).status).toBe(409)
    expect((await prisma.product.findUnique({ where: { id: p.id } }))!.stock).toBe(0)
  })

  it('aynı e-postayla gelen müşteriyi tekrar oluşturmaz', async () => {
    const p = await createProduct({ name: 'Termos', price: 100, stock: 5 })
    await placeOrder(prisma, [{ productId: p.id, quantity: 1 }], buyer)
    await placeOrder(prisma, [{ productId: p.id, quantity: 1 }], { ...buyer, email: 'AYSE@example.com ' })
    expect(await prisma.customer.count()).toBe(1)
  })
})

import { describe, it, expect, beforeEach } from 'vitest'
import { resetDb, makeProduct, prisma } from './helpers/db'
import { createOrder, cancelOrder } from '@/lib/services/orders'

const stockOf = async (id: number) => (await prisma.product.findUnique({ where: { id } })).stock

beforeEach(async () => {
  await resetDb()
})

describe('stok yönetimi (#3)', () => {
  it('sipariş stok düşer', async () => {
    const p = await makeProduct({ price: 10, stock: 5 })
    await createOrder({ name: 'A', email: 'a@test.com', cart: [{ productId: p.id, quantity: 2 }] })
    expect(await stockOf(p.id)).toBe(3)
  })

  it('eşzamanlı siparişler stoktan fazlasını satamaz', async () => {
    const p = await makeProduct({ price: 10, stock: 3 })

    const results = await Promise.allSettled(
      Array.from({ length: 8 }, (_, i) =>
        createOrder({ name: 'M' + i, email: `m${i}@test.com`, cart: [{ productId: p.id, quantity: 1 }] }),
      ),
    )

    const ok = results.filter((r) => r.status === 'fulfilled')
    const failed = results.filter((r) => r.status === 'rejected') as PromiseRejectedResult[]
    expect(ok).toHaveLength(3)
    expect(failed).toHaveLength(5)
    failed.forEach((f) => expect(f.reason.code).toBe('OUT_OF_STOCK'))
    expect(await stockOf(p.id)).toBe(0)
    expect(await prisma.order.count()).toBe(3)
  })

  it('çok kalemli siparişte bir kalem yetersizse hiçbir stok düşmez', async () => {
    const a = await makeProduct({ name: 'A', price: 10, stock: 5 })
    const b = await makeProduct({ name: 'B', price: 10, stock: 1 })

    await expect(
      createOrder({
        name: 'A',
        email: 'a@test.com',
        cart: [
          { productId: a.id, quantity: 2 },
          { productId: b.id, quantity: 2 },
        ],
      }),
    ).rejects.toMatchObject({ code: 'OUT_OF_STOCK', details: { productId: b.id, available: 1 } })

    expect(await stockOf(a.id)).toBe(5)
    expect(await stockOf(b.id)).toBe(1)
    expect(await prisma.order.count()).toBe(0)
  })

  it('iptal edilen siparişin stoğu geri eklenir', async () => {
    const p = await makeProduct({ price: 10, stock: 5 })
    const order = await createOrder({ name: 'A', email: 'a@test.com', cart: [{ productId: p.id, quantity: 2 }] })
    expect(await stockOf(p.id)).toBe(3)

    const cancelled = await cancelOrder(order.id, order.customerId)

    expect(cancelled.status).toBe('CANCELLED')
    expect(await stockOf(p.id)).toBe(5)
  })

  it('aynı sipariş iki kez iptal edilemez, stok iki kez iade edilmez', async () => {
    const p = await makeProduct({ price: 10, stock: 5 })
    const order = await createOrder({ name: 'A', email: 'a@test.com', cart: [{ productId: p.id, quantity: 2 }] })

    await cancelOrder(order.id, order.customerId)
    await expect(cancelOrder(order.id, order.customerId)).rejects.toMatchObject({ code: 'ORDER_NOT_CANCELLABLE' })
    expect(await stockOf(p.id)).toBe(5)
  })
})

import { describe, it, expect, beforeEach, vi } from 'vitest'

vi.mock('next/headers', () => import('./helpers/cookies'))

import { cookieJar } from './helpers/cookies'
import { resetDb, makeProduct, prisma } from './helpers/db'
import { POST as createOrderRoute } from '@/app/api/orders/route'
import { createOrder } from '@/lib/services/orders'

function orderRequest(body: any) {
  return new Request('http://test/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

beforeEach(async () => {
  await resetDb()
  cookieJar.clear()
})

describe('POST /api/orders - hata yanıtları (#8)', () => {
  it('başarılı siparişte 201, sipariş no döner ve sepeti boşaltır', async () => {
    const p = await makeProduct({ price: 100, stock: 3 })
    cookieJar.set('cart', JSON.stringify([{ productId: p.id, quantity: 1 }]))

    const res = await createOrderRoute(orderRequest({ name: 'Ayşe', email: 'ayse@test.com' }))
    const data = await res.json()

    expect(res.status).toBe(201)
    expect(data.id).toBeGreaterThan(0)
    expect(cookieJar.get('cart')).toBe('[]')
  })

  it('yetersiz stokta 409 ve anlaşılır mesaj döner, sipariş oluşmaz, sepet korunur', async () => {
    const p = await makeProduct({ name: 'Kamp Sandalyesi', price: 100, stock: 1 })
    cookieJar.set('cart', JSON.stringify([{ productId: p.id, quantity: 5 }]))

    const res = await createOrderRoute(orderRequest({ name: 'A', email: 'a@test.com' }))
    const data = await res.json()

    expect(res.status).toBe(409)
    expect(data.error.code).toBe('OUT_OF_STOCK')
    expect(data.error.message).toContain('Kamp Sandalyesi')
    expect(await prisma.order.count()).toBe(0)
    expect(JSON.parse(cookieJar.get('cart'))).toHaveLength(1)
  })

  it('e-posta yoksa 400 döner', async () => {
    const p = await makeProduct({ price: 100, stock: 10 })
    cookieJar.set('cart', JSON.stringify([{ productId: p.id, quantity: 1 }]))

    const res = await createOrderRoute(orderRequest({ name: 'A' }))

    expect(res.status).toBe(400)
    expect((await res.json()).error.code).toBe('INVALID_INPUT')
  })

  it('beklenmeyen hatada 500 döner, asla boş başarılı yanıt dönmez', async () => {
    const p = await makeProduct({ price: 100, stock: 10 })
    cookieJar.set('cart', JSON.stringify([{ productId: p.id, quantity: 1 }]))
    const spy = vi.spyOn(prisma.order, 'create').mockRejectedValueOnce(new Error('disk dolu'))
    const errLog = vi.spyOn(console, 'error').mockImplementation(() => {})

    const res = await createOrderRoute(orderRequest({ name: 'A', email: 'a@test.com' }))
    const data = await res.json()

    expect(res.status).toBe(500)
    expect(data.error.code).toBe('INTERNAL')
    expect(data.error.message).not.toContain('disk dolu')
    spy.mockRestore()
    errLog.mockRestore()
  })
})

describe('createOrder servisi', () => {
  it('sepet boşsa EMPTY_CART fırlatır', async () => {
    await expect(createOrder({ name: 'A', email: 'a@test.com', cart: [] })).rejects.toMatchObject({
      code: 'EMPTY_CART',
    })
  })

  it('silinmiş ürün için PRODUCT_NOT_FOUND fırlatır', async () => {
    await expect(
      createOrder({ name: 'A', email: 'a@test.com', cart: [{ productId: 9999, quantity: 1 }] }),
    ).rejects.toMatchObject({ code: 'PRODUCT_NOT_FOUND' })
  })
})

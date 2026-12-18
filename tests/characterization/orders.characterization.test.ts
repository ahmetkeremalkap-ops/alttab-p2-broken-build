/**
 * KARAKTERİZASYON TESTLERİ — sipariş akışı (route handler seviyesinde)
 *
 * Mevcut (hatalı) davranışı sabitler. Düzeltme commit'lerinde bu testler
 * bilinçli olarak güncellenir/silinir ve yerine regresyon testleri gelir.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'

vi.mock('next/headers', () => import('../helpers/cookies'))

import { cookieJar } from '../helpers/cookies'
import { resetDb, makeProduct, prisma } from '../helpers/db'
import { POST as createOrderRoute } from '@/app/api/orders/route'
import { POST as cancelOrderRoute } from '@/app/api/orders/[id]/cancel/route'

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

describe('[karakterizasyon] POST /api/orders', () => {
  it('yetersiz stokta 200 ve boş gövde dönüyor (hata yutuluyor)', async () => {
    const p = await makeProduct({ price: 100, stock: 1 })
    cookieJar.set('cart', JSON.stringify([{ productId: p.id, quantity: 5 }]))

    const res = await createOrderRoute(orderRequest({ name: 'A', email: 'a@test.com' }))

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({})
    expect(await prisma.order.count()).toBe(0)
  })

  it('e-posta yoksa da 200 ve boş gövde dönüyor', async () => {
    const p = await makeProduct({ price: 100, stock: 10 })
    cookieJar.set('cart', JSON.stringify([{ productId: p.id, quantity: 1 }]))

    const res = await createOrderRoute(orderRequest({}))

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({})
  })
})

describe('[karakterizasyon] POST /api/orders/:id/cancel', () => {
  it('iptal edilen siparişin stoğu geri eklenmiyor ve iki kez iptal edilebiliyor', async () => {
    const p = await makeProduct({ price: 100, stock: 5 })
    cookieJar.set('cart', JSON.stringify([{ productId: p.id, quantity: 2 }]))
    const created = await (await createOrderRoute(orderRequest({ name: 'A', email: 'a@test.com' }))).json()
    expect((await prisma.product.findUnique({ where: { id: p.id } })).stock).toBe(3)

    const params = Promise.resolve({ id: String(created.id) })
    const first = await cancelOrderRoute(new Request('http://test'), { params })
    const second = await cancelOrderRoute(new Request('http://test'), { params })

    expect(first.status).toBe(200)
    expect(second.status).toBe(200)
    expect((await prisma.product.findUnique({ where: { id: p.id } })).stock).toBe(3)
  })
})

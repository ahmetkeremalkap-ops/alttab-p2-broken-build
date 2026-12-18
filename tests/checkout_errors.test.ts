import { describe, it, expect, beforeEach, vi } from 'vitest'

vi.mock('next/headers', () => import('./helpers/cookies'))

import { cookieJar } from './helpers/cookies'
import { resetDb, makeProduct, prisma } from './helpers/db'
import { POST as createOrderRoute } from '@/app/api/orders/route'
import { validateCustomer } from '@/lib/services/orders'

const post = (body: any) =>
  createOrderRoute(new Request('http://test/api/orders', { method: 'POST', body: JSON.stringify(body) }))

beforeEach(async () => {
  await resetDb()
  cookieJar.clear()
})

describe('sipariş oluşturma hata mesajları', () => {
  it('alan bazlı doğrulama hataları döner', async () => {
    const p = await makeProduct({ price: 10, stock: 5 })
    cookieJar.set('cart', JSON.stringify([{ productId: p.id, quantity: 1 }]))

    const res = await post({ name: '', email: 'gecersiz' })
    const data = await res.json()

    expect(res.status).toBe(400)
    expect(data.error.code).toBe('INVALID_INPUT')
    expect(data.error.details.fields).toEqual({
      name: 'Ad soyad zorunludur.',
      email: 'Geçerli bir e-posta adresi girin.',
    })
  })

  it('boş sepet 400 EMPTY_CART', async () => {
    const res = await post({ name: 'A', email: 'a@test.com' })
    expect(res.status).toBe(400)
    expect((await res.json()).error).toMatchObject({ code: 'EMPTY_CART', message: 'Sepetiniz boş.' })
  })

  it('stok hatası ürün adı ve mevcut adedi içerir', async () => {
    const p = await makeProduct({ name: 'USB-C Hub', price: 10, stock: 2 })
    cookieJar.set('cart', JSON.stringify([{ productId: p.id, quantity: 3 }]))

    const data = await (await post({ name: 'A', email: 'a@test.com' })).json()

    expect(data.error.code).toBe('OUT_OF_STOCK')
    expect(data.error.message).toBe('"USB-C Hub" için yeterli stok yok (stokta 2 adet).')
    expect(data.error.details).toEqual({ productId: p.id, available: 2 })
  })

  it('geçersiz adet reddedilir', async () => {
    const p = await makeProduct({ price: 10, stock: 500 })
    cookieJar.set('cart', JSON.stringify([{ productId: p.id, quantity: 150 }]))

    const res = await post({ name: 'A', email: 'a@test.com' })
    expect(res.status).toBe(400)
    expect((await res.json()).error.code).toBe('INVALID_QUANTITY')
    expect(await prisma.order.count()).toBe(0)
  })

  it('bozuk JSON gövdesi 500 değil 400 doğrulama hatası verir', async () => {
    const p = await makeProduct({ price: 10, stock: 5 })
    cookieJar.set('cart', JSON.stringify([{ productId: p.id, quantity: 1 }]))
    const res = await createOrderRoute(new Request('http://test/api/orders', { method: 'POST', body: '{bozuk' }))
    expect(res.status).toBe(400)
  })

  it('e-posta doğrulama örnekleri', () => {
    expect(validateCustomer('A', 'a@b.co')).toEqual({})
    expect(validateCustomer('A', 'a@b')).toHaveProperty('email')
    expect(validateCustomer('A', 'a b@c.com')).toHaveProperty('email')
  })
})

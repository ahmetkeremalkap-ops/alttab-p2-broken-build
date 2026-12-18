import { describe, it, expect, beforeEach, vi } from 'vitest'

vi.mock('next/headers', () => import('./helpers/cookies'))

import { cookieJar } from './helpers/cookies'
import { resetDb, makeProduct, prisma } from './helpers/db'
import { calculateTotals } from '@/lib/totals'
import { getValidCoupon } from '@/lib/services/coupons'
import { createOrder } from '@/lib/services/orders'
import { GET as getCartRoute } from '@/app/api/cart/route'
import { POST as applyCouponRoute } from '@/app/api/cart/coupon/route'
import { POST as createOrderRoute } from '@/app/api/orders/route'

beforeEach(async () => {
  await resetDb()
  cookieJar.clear()
  await prisma.coupon.createMany({
    data: [
      { code: 'HOSGELDIN10', percent: 10, active: true },
      { code: 'YILBASI25', percent: 25, active: true, minTotal: 500 },
      { code: 'ESKI2023', percent: 30, active: false },
      { code: 'GECMIS', percent: 20, active: true, expiresAt: new Date('2020-01-01') },
    ],
  })
})

describe('kupon hesaplama (lib/totals)', () => {
  it('kupon, hacim indirimi sonrası tutara uygulanır; KDV en son alınır', () => {
    // 1000 -> hacim %10 = 100 -> 900 -> kupon %10 = 90 -> 810 -> KDV 162 -> 972
    expect(calculateTotals([{ price: 1000, quantity: 1 }], { couponPercent: 10 })).toEqual({
      subtotal: 1000,
      discount: 100,
      couponDiscount: 90,
      tax: 162,
      total: 972,
    })
  })

  it('hacim indirimi eşiği kupondan önceki ara toplama bakar', () => {
    const t = calculateTotals([{ price: 1000, quantity: 1 }], { couponPercent: 50 })
    expect(t.discount).toBe(100)
  })
})

describe('kupon doğrulama', () => {
  it('kod büyük/küçük harf duyarsızdır', async () => {
    expect((await getValidCoupon(' hosgeldin10 ', 100)).percent).toBe(10)
  })

  it.each([
    ['YOKBOYLE', 100, 'COUPON_INVALID'],
    ['ESKI2023', 100, 'COUPON_INVALID'],
    ['GECMIS', 100, 'COUPON_EXPIRED'],
    ['YILBASI25', 499.99, 'COUPON_MIN_TOTAL'],
  ])('%s (ara toplam %d) reddedilir: %s', async (code, subtotal, errCode) => {
    await expect(getValidCoupon(code, subtotal)).rejects.toMatchObject({ code: errCode })
  })
})

describe('kupon akışı', () => {
  it('sepete uygulanan kupon sepet tutarına ve siparişe aynı şekilde yansır', async () => {
    const p = await makeProduct({ price: 200, stock: 10 })
    cookieJar.set('cart', JSON.stringify([{ productId: p.id, quantity: 3 }]))

    const applied = await applyCouponRoute(
      new Request('http://test', { method: 'POST', body: JSON.stringify({ code: 'yilbasi25' }) }),
    )
    expect(applied.status).toBe(200)
    expect(cookieJar.get('coupon')).toBe('YILBASI25')

    const cart = await (await getCartRoute()).json()
    // 600 -> kupon %25 = 150 -> 450 -> KDV 90 -> 540
    expect(cart.totals).toEqual({ subtotal: 600, discount: 0, couponDiscount: 150, tax: 90, total: 540 })

    const res = await createOrderRoute(
      new Request('http://test', { method: 'POST', body: JSON.stringify({ name: 'A', email: 'a@test.com' }) }),
    )
    const created = await res.json()
    const order = await prisma.order.findUnique({ where: { id: created.id } })

    expect(order.total).toBe(cart.totals.total)
    expect(order.couponCode).toBe('YILBASI25')
    expect(order.couponDiscount).toBe(150)
    expect(cookieJar.has('coupon')).toBe(false)
  })

  it('geçersiz kupon 400 ve mesaj döner, çerez yazılmaz', async () => {
    const p = await makeProduct({ price: 100, stock: 10 })
    cookieJar.set('cart', JSON.stringify([{ productId: p.id, quantity: 1 }]))

    const res = await applyCouponRoute(
      new Request('http://test', { method: 'POST', body: JSON.stringify({ code: 'YILBASI25' }) }),
    )

    expect(res.status).toBe(400)
    expect((await res.json()).error.message).toContain('500')
    expect(cookieJar.has('coupon')).toBe(false)
  })

  it('sepet tutarı düşünce kupon uygulanmaz ve sepet nedenini söyler', async () => {
    const p = await makeProduct({ price: 100, stock: 10 })
    cookieJar.set('cart', JSON.stringify([{ productId: p.id, quantity: 2 }]))
    cookieJar.set('coupon', 'YILBASI25')

    const cart = await (await getCartRoute()).json()

    expect(cart.coupon).toBeNull()
    expect(cart.totals.couponDiscount).toBe(0)
    expect(cart.couponError).toContain('500')
  })

  it('sipariş anında geçersizleşen kupon siparişi sessizce indirimsiz oluşturmaz', async () => {
    const p = await makeProduct({ price: 100, stock: 10 })
    await expect(
      createOrder({ name: 'A', email: 'a@test.com', cart: [{ productId: p.id, quantity: 1 }], couponCode: 'ESKI2023' }),
    ).rejects.toMatchObject({ code: 'COUPON_INVALID' })
    expect(await prisma.order.count()).toBe(0)
  })
})

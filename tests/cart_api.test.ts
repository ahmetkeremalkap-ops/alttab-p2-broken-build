import { describe, it, expect, beforeEach, vi } from 'vitest'

vi.mock('next/headers', () => import('./helpers/cookies'))

import { cookieJar } from './helpers/cookies'
import { resetDb, makeProduct } from './helpers/db'
import { GET as getCartRoute } from '@/app/api/cart/route'

beforeEach(async () => {
  await resetDb()
  cookieJar.clear()
})

describe('GET /api/cart', () => {
  it('tutarları sunucuda, sipariş ile aynı fonksiyonla hesaplayıp döner', async () => {
    const p = await makeProduct({ price: 1000, stock: 5 })
    cookieJar.set('cart', JSON.stringify([{ productId: p.id, quantity: 1 }]))

    const data = await (await getCartRoute()).json()

    expect(data.totals).toEqual({ subtotal: 1000, discount: 100, couponDiscount: 0, tax: 180, total: 1080 })
  })
})

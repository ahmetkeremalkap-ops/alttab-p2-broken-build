import { describe, it, expect, beforeEach } from 'vitest'
import { calculateTotals } from '@/lib/pricing'
import { calcCartTotal } from '@/helpers/cartHelpers'
import { placeOrder } from '@/lib/orders'
import { resetDb, createProduct, prisma } from './helpers/db'

describe('calculateTotals', () => {
  it.each([
    [999.99, { subtotal: 999.99, discount: 0, tax: 200, total: 1199.99 }],
    [1000, { subtotal: 1000, discount: 100, tax: 180, total: 1080 }],
    [1000.01, { subtotal: 1000.01, discount: 100, tax: 180, total: 1080.01 }],
  ])('%s TL sınırında doğru hesaplar', (price, expected) => {
    expect(calculateTotals([{ price, quantity: 1 }])).toEqual(expected)
  })

  it('satırların toplamı genel toplamı tutar (kuruş farkı yok)', () => {
    const t = calculateTotals([
      { price: 333.33, quantity: 3 },
      { price: 83.33, quantity: 1 },
    ])
    expect(t.subtotal).toBe(1083.32)
    expect(Math.round((t.subtotal - t.discount + t.tax) * 100) / 100).toBe(t.total)
  })

  it('boş sepet sıfırdır', () => {
    expect(calculateTotals([])).toEqual({ subtotal: 0, discount: 0, tax: 0, total: 0 })
  })
})

describe('sepet ve sipariş tutarı', () => {
  beforeEach(resetDb)

  it.each([
    ['1000 TL espresso makinesi', 1000, 1],
    ['indirimsiz sepet', 249.99, 2],
    ['kuruşlu indirimli sepet', 333.33, 4],
  ])('%s: sepette görünen tutar ile kaydedilen tutar aynı', async (_name, price, quantity) => {
    const p = await createProduct({ name: 'Ürün', price, stock: 10 })
    const cartView = calcCartTotal([{ productId: p.id, quantity, product: p }])
    const order = await placeOrder(prisma, [{ productId: p.id, quantity }], { name: 'Ali', email: 'ali@example.com' })

    expect({ subtotal: order.subtotal, discount: order.discount, tax: order.tax, total: order.total }).toEqual(cartView)
  })
})

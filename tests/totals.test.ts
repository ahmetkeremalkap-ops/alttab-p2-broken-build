import { describe, it, expect } from 'vitest'
import { calculateTotals } from '@/lib/totals'

describe('calculateTotals (tek hesaplama noktası)', () => {
  it('ara toplamı ve KDV yi hesaplar', () => {
    const t = calculateTotals([
      { price: 100, quantity: 2 },
      { price: 50, quantity: 1 },
    ])
    expect(t).toEqual({ subtotal: 250, discount: 0, couponDiscount: 0, tax: 50, total: 300 })
  })

  it('tam 1000 TL lik siparişte %10 indirim uygulanır', () => {
    expect(calculateTotals([{ price: 1000, quantity: 1 }])).toEqual({
      subtotal: 1000,
      discount: 100,
      couponDiscount: 0,
      tax: 180,
      total: 1080,
    })
  })

  it('999,99 TL de indirim uygulanmaz', () => {
    const t = calculateTotals([{ price: 999.99, quantity: 1 }])
    expect(t.discount).toBe(0)
    expect(t.total).toBe(1199.99)
  })

  it('indirim KDV den önce uygulanır; KDV indirimli tutardan hesaplanır', () => {
    const t = calculateTotals([{ price: 1500, quantity: 1 }])
    expect(t).toEqual({ subtotal: 1500, discount: 150, couponDiscount: 0, tax: 270, total: 1620 })
  })

  it('yuvarlama tutarlı: görünen satırların toplamı genel toplama eşit', () => {
    // 333,33 * 1,2 = 399,996 -> eski sipariş özeti Math.floor ile 399,99 gösteriyordu
    const t = calculateTotals([{ price: 333.33, quantity: 1 }])
    expect(t.tax).toBe(66.67)
    expect(t.total).toBe(400)
    expect(Math.round((t.subtotal - t.discount + t.tax) * 100)).toBe(Math.round(t.total * 100))
  })

  it('kayan nokta sınır değerlerinde yukarı yuvarlar (1,005 -> 1,01)', () => {
    expect(calculateTotals([{ price: 1.005, quantity: 1 }]).subtotal).toBe(1.01)
  })
})

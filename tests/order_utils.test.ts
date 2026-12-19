import { describe, it, expect } from 'vitest'
import { computeOrderTotals } from '@/utils/order_utils'

describe('computeOrderTotals', () => {
  it('ara toplamı ve KDV yi hesaplar', () => {
    const t = computeOrderTotals([
      { price: 100, quantity: 2 },
      { price: 50, quantity: 1 },
    ])
    expect(t.subtotal).toBe(250)
    expect(t.tax).toBe(50)
    expect(t.total).toBe(300)
  })

  // Kural değişti (#10): indirim 1000 TL ve üzerinde, KDV'den önce uygulanır
  it('1000 TL lik siparişte %10 indirim uygulanır', () => {
    const t = computeOrderTotals([{ price: 1000, quantity: 1 }])
    expect(t.discount).toBe(100)
    expect(t.total).toBe(1080)
  })

  it('1000 TL üzeri siparişte indirim KDV den önce uygulanır', () => {
    const t = computeOrderTotals([{ price: 1500, quantity: 1 }])
    expect(t.discount).toBe(150)
    expect(t.tax).toBe(270)
    expect(t.total).toBe(1620)
  })
})

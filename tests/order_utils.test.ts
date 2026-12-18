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

  // Eski test "1000 TL de indirim uygulanmaz" diyordu: hatalı davranışı doğru
  // sanıp sabitlemişti. İş kuralı "1000 TL ve üzeri".
  it('tam 1000 TL lik siparişte %10 indirim uygulanır', () => {
    const t = computeOrderTotals([{ price: 1000, quantity: 1 }])
    expect(t).toEqual({ subtotal: 1000, discount: 100, tax: 180, total: 1080 })
  })

  it('999,99 TL de indirim uygulanmaz', () => {
    const t = computeOrderTotals([{ price: 999.99, quantity: 1 }])
    expect(t.discount).toBe(0)
    expect(t.total).toBe(1199.99)
  })

  it('indirim KDV den önce uygulanır; KDV indirimli tutardan hesaplanır', () => {
    const t = computeOrderTotals([{ price: 1500, quantity: 1 }])
    expect(t.discount).toBe(150)
    expect(t.tax).toBe(270)
    expect(t.total).toBe(1620)
  })
})

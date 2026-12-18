/**
 * KARAKTERİZASYON TESTLERİ — fiyat hesaplama
 *
 * Bu testler kodun ŞU ANKİ davranışını sabitler; doğru olduğunu iddia etmez.
 * Amaç: düzeltme yaparken neyin değiştiğini bilinçli olarak görmek.
 * Bir düzeltme bu testlerden birini kırdığında, test "doğru davranış"
 * testine dönüştürülür (bkz. tests/totals.test.ts).
 */
import { describe, it, expect } from 'vitest'
import { computeOrderTotals } from '@/utils/order_utils'
import { calcCartTotal } from '@/helpers/cartHelpers'

const cartItem = (price: number, quantity: number) => ({ productId: 1, quantity, product: { price } })

describe('[karakterizasyon] sipariş API toplamı (computeOrderTotals)', () => {
  it('tam 1000 TL de indirim YAPMIYOR (> kullanılıyor)', () => {
    const t = computeOrderTotals([{ price: 1000, quantity: 1 }])
    expect(t).toEqual({ subtotal: 1000, tax: 200, discount: 0, total: 1200 })
  })

  it('indirimi KDV dahil tutar üzerinden hesaplıyor, KDV yi indirimsiz tutardan alıyor', () => {
    const t = computeOrderTotals([{ price: 1500, quantity: 1 }])
    expect(t).toEqual({ subtotal: 1500, tax: 300, discount: 180, total: 1620 })
  })
})

describe('[karakterizasyon] sepet sayfası toplamı (calcCartTotal)', () => {
  it('tam 1000 TL de indirim YAPIYOR (>= kullanılıyor) — sipariş API ile çelişiyor', () => {
    const t = calcCartTotal([cartItem(1000, 1)])
    expect(t).toEqual({ subtotal: 1000, discount: 100, tax: 180, total: 1080 })
  })

  it('aynı sepet için sepet sayfası ile sipariş API farklı toplam gösteriyor', () => {
    const cart = calcCartTotal([cartItem(1000, 1)]).total
    const order = computeOrderTotals([{ price: 1000, quantity: 1 }]).total
    expect(cart).toBe(1080)
    expect(order).toBe(1200)
  })
})

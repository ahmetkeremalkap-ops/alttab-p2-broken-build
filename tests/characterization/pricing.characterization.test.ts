/**
 * KARAKTERİZASYON TESTLERİ — fiyat hesaplama
 *
 * Bu testler kodun ŞU ANKİ davranışını sabitler; doğru olduğunu iddia etmez.
 * Amaç: düzeltme yaparken neyin değiştiğini bilinçli olarak görmek.
 * Bir düzeltme bu testlerden birini kırdığında, test "doğru davranış"
 * testine dönüştürülür (bkz. tests/totals.test.ts).
 */
import { describe, it, expect } from 'vitest'
import { calcCartTotal } from '@/helpers/cartHelpers'

const cartItem = (price: number, quantity: number) => ({ productId: 1, quantity, product: { price } })

describe('[karakterizasyon] sepet sayfası toplamı (calcCartTotal)', () => {
  it('tam 1000 TL de indirim yapıyor (>= kullanılıyor)', () => {
    const t = calcCartTotal([cartItem(1000, 1)])
    expect(t).toEqual({ subtotal: 1000, discount: 100, tax: 180, total: 1080 })
  })

  it('yuvarlamayı toFixed ile yapıyor', () => {
    // 1.005 * 1 -> toFixed(2) ikili gösterim yüzünden "1.00" verir
    const t = calcCartTotal([cartItem(1.005, 1)])
    expect(t.subtotal).toBe(1)
  })
})

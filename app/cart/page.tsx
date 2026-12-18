'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatTL } from '@/utils/money'

export default function CartPage() {
  const [cart, setCart] = useState<any>(null)
  const [code, setCode] = useState('')
  const [couponMsg, setCouponMsg] = useState('')

  async function load() {
    const res = await fetch('/api/cart', { cache: 'no-store' })
    setCart(await res.json())
  }

  useEffect(() => {
    load()
  }, [])

  async function updateQty(productId: number, quantity: number) {
    await fetch('/api/cart', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, quantity }),
    })
    load()
  }

  async function remove(productId: number) {
    await fetch('/api/cart?productId=' + productId, { method: 'DELETE' })
    load()
  }

  async function applyCoupon(e: any) {
    e.preventDefault()
    setCouponMsg('')
    const res = await fetch('/api/cart/coupon', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    })
    const data = await res.json()
    if (!res.ok) {
      setCouponMsg(data.error?.message || 'Kupon uygulanamadı')
      return
    }
    setCode('')
    setCart(data)
  }

  async function removeCoupon() {
    await fetch('/api/cart/coupon', { method: 'DELETE' })
    setCouponMsg('')
    load()
  }

  if (!cart) return <p className="muted">Yükleniyor...</p>
  const { items, totals, coupon, couponError } = cart

  if (items.length === 0)
    return (
      <div>
        <h1>Sepet</h1>
        <p>
          Sepetiniz boş. <Link href="/">Alışverişe başla</Link>
        </p>
      </div>
    )

  return (
    <div>
      <h1>Sepet</h1>
      <table>
        <thead>
          <tr>
            <th>Ürün</th>
            <th>Birim</th>
            <th>Adet</th>
            <th>Tutar</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {items.map((i: any) => (
            <tr key={i.productId}>
              <td>{i.product.name}</td>
              <td>{formatTL(i.product.price)}</td>
              <td>
                <input
                  type="number"
                  min={0}
                  value={i.quantity}
                  onChange={(e) => updateQty(i.productId, Number(e.target.value))}
                  style={{ width: 70 }}
                />
              </td>
              <td>{formatTL(i.product.price * i.quantity)}</td>
              <td>
                <button className="secondary" onClick={() => remove(i.productId)}>
                  Sil
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="totals card">
        {coupon ? (
          <div>
            <span>
              Kupon: <strong>{coupon.code}</strong> (%{coupon.percent})
            </span>
            <button className="secondary" onClick={removeCoupon}>
              Kaldır
            </button>
          </div>
        ) : (
          <form onSubmit={applyCoupon} style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Kupon kodu" style={{ flex: 1 }} />
            <button type="submit" className="secondary">
              Uygula
            </button>
          </form>
        )}
        {(couponMsg || couponError) && <div className="alert err">{couponMsg || couponError}</div>}

        <div>
          <span>Ara toplam</span>
          <span>{formatTL(totals.subtotal)}</span>
        </div>
        {totals.discount > 0 && (
          <div>
            <span>İndirim (%10)</span>
            <span>-{formatTL(totals.discount)}</span>
          </div>
        )}
        {totals.couponDiscount > 0 && (
          <div>
            <span>Kupon indirimi</span>
            <span>-{formatTL(totals.couponDiscount)}</span>
          </div>
        )}
        <div>
          <span>KDV (%20)</span>
          <span>{formatTL(totals.tax)}</span>
        </div>
        <div className="grand">
          <span>Toplam</span>
          <span>{formatTL(totals.total)}</span>
        </div>
        <Link href="/checkout">
          <button style={{ width: '100%', marginTop: 10 }}>Siparişi tamamla</button>
        </Link>
      </div>
    </div>
  )
}

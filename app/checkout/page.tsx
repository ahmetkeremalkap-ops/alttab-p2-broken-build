'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { formatTL } from '@/utils/money'

type ApiError = { code: string; message: string; details?: any }

// Bu hatalarda çözüm sepette: kullanıcıyı sepete yönlendir
const CART_ERRORS = ['OUT_OF_STOCK', 'PRODUCT_NOT_FOUND', 'INVALID_QUANTITY', 'EMPTY_CART', 'COUPON_INVALID', 'COUPON_EXPIRED', 'COUPON_MIN_TOTAL']

export default function CheckoutPage() {
  const router = useRouter()
  const [cart, setCart] = useState<any>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)
  const [orderId, setOrderId] = useState<number | null>(null)

  useEffect(() => {
    fetch('/api/cart', { cache: 'no-store' })
      .then((r) => r.json())
      .then(setCart)
      .catch(() => setError({ code: 'NETWORK', message: 'Sepet yüklenemedi. Sayfayı yenileyin.' }))
  }, [])

  async function submit(e: any) {
    e.preventDefault()
    setSending(true)
    setError(null)
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.id) {
        setOrderId(data.id)
        setTimeout(() => router.push('/orders/' + data.id), 1500)
        return
      }
      setError(data.error || { code: 'INTERNAL', message: 'Siparişiniz oluşturulamadı. Lütfen tekrar deneyin.' })
    } catch {
      setError({ code: 'NETWORK', message: 'Sunucuya ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.' })
    } finally {
      setSending(false)
    }
  }

  if (orderId) {
    return <div className="alert ok">Siparişiniz alındı (#{orderId}). Sipariş detayına yönlendiriliyorsunuz...</div>
  }
  if (!cart) return <p className="muted">Yükleniyor...</p>

  const fieldErrors = error?.code === 'INVALID_INPUT' ? error.details?.fields || {} : {}
  const empty = cart.items.length === 0

  return (
    <div>
      <h1>Sipariş Oluştur</h1>
      {empty ? (
        <p>
          Sepetiniz boş. <Link href="/">Alışverişe başla</Link>
        </p>
      ) : (
        <p>
          {cart.items.length} kalem ürün — Ödenecek tutar: <strong>{formatTL(cart.totals.total)}</strong>
          {cart.coupon && <span className="muted"> (kupon: {cart.coupon.code})</span>}
        </p>
      )}

      {error && (
        <div className="alert err" role="alert">
          {error.message}
          {CART_ERRORS.includes(error.code) && (
            <>
              {' '}
              <Link href="/cart">Sepete dön ve düzenle</Link>
            </>
          )}
        </div>
      )}

      <form onSubmit={submit} className="card" style={{ display: 'grid', gap: 10, maxWidth: 400 }} noValidate>
        <label>
          Ad Soyad
          <br />
          <input value={name} onChange={(e) => setName(e.target.value)} style={{ width: '100%' }} aria-invalid={!!fieldErrors.name} />
          {fieldErrors.name && <div className="muted" style={{ color: '#b00' }}>{fieldErrors.name}</div>}
        </label>
        <label>
          E-posta
          <br />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ width: '100%' }}
            aria-invalid={!!fieldErrors.email}
          />
          {fieldErrors.email && <div className="muted" style={{ color: '#b00' }}>{fieldErrors.email}</div>}
        </label>
        <button type="submit" disabled={sending || empty}>
          {sending ? 'Gönderiliyor...' : 'Siparişi onayla'}
        </button>
      </form>
    </div>
  )
}

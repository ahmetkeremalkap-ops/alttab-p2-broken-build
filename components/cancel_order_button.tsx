'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function CancelOrderButton({ orderId }: { orderId: number }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function cancel() {
    if (!confirm('Siparişi iptal etmek istediğinize emin misiniz?')) return
    setBusy(true)
    setError('')
    const res = await fetch(`/api/orders/${orderId}/cancel`, { method: 'POST' })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      setError(data.error?.message || 'Sipariş iptal edilemedi.')
      return
    }
    router.refresh()
  }

  return (
    <div style={{ marginTop: 16 }}>
      <button className="secondary" onClick={cancel} disabled={busy}>
        {busy ? 'İptal ediliyor...' : 'Siparişi iptal et'}
      </button>
      {error && <div className="alert err">{error}</div>}
    </div>
  )
}

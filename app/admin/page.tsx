'use client'

import { useEffect, useState } from 'react'
import { formatTL } from '@/utils/money'

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null)
  const [pw, setPw] = useState('')
  const [products, setProducts] = useState<any[]>([])
  const [lowStock, setLowStock] = useState<{ threshold: number; products: any[] }>({ threshold: 0, products: [] })
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    load()
  }, [])

  async function load() {
    const res = await fetch('/api/admin/products', { cache: 'no-store' })
    if (res.status === 401) {
      setAuthed(false)
      return
    }
    setProducts(await res.json())
    setAuthed(true)
    const low = await fetch('/api/admin/products/low-stock', { cache: 'no-store' })
    if (low.ok) setLowStock(await low.json())
  }

  async function login(e: any) {
    e.preventDefault()
    setErr('')
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: pw }),
    })
    if (res.ok) {
      setPw('')
      load()
    } else {
      const data = await res.json().catch(() => ({}))
      setErr(data.error?.message || 'Giriş yapılamadı')
    }
  }

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST' })
    setAuthed(false)
    setProducts([])
  }

  async function send(url: string, method: string, body: any, okMsg: string) {
    setMsg('')
    setErr('')
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (res.status === 401) return setAuthed(false)
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return setErr(data.error?.message || 'Kaydedilemedi')
    setMsg(okMsg)
    load()
  }

  function setField(id: number, field: string, value: any) {
    setProducts((list) => list.map((p) => (p.id === id ? { ...p, [field]: value } : p)))
  }

  if (authed === null) return <p className="muted">Yükleniyor...</p>

  if (!authed) {
    return (
      <form onSubmit={login} className="card" style={{ maxWidth: 320 }}>
        <h2>Yönetici girişi</h2>
        <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Şifre" />{' '}
        <button type="submit">Giriş</button>
        {err && <p className="alert err">{err}</p>}
      </form>
    )
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <h1 style={{ marginRight: 'auto' }}>Ürün / Stok Yönetimi</h1>
        <button className="secondary" onClick={logout}>
          Çıkış
        </button>
      </div>
      {msg && <div className="alert ok">{msg}</div>}
      {err && <div className="alert err">{err}</div>}
      {lowStock.products.length > 0 && (
        <div className="alert err" role="alert">
          <strong>Düşük stok uyarısı</strong> ({lowStock.threshold} adet ve altı):{' '}
          {lowStock.products.map((p) => `${p.name} (${p.stock})`).join(', ')}
        </div>
      )}
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Ürün</th>
            <th>Kategori</th>
            <th>Fiyat</th>
            <th>Stok</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id} style={lowStock.products.some((l) => l.id === p.id) ? { background: '#fff4e5' } : undefined}>
              <td>{p.id}</td>
              <td>{p.name}</td>
              <td>{p.category}</td>
              <td>
                <input
                  type="number"
                  step="0.01"
                  value={p.price}
                  onChange={(e) => setField(p.id, 'price', e.target.value)}
                  style={{ width: 100 }}
                />{' '}
                <button
                  className="secondary"
                  onClick={() => send('/api/admin/products', 'PUT', { id: p.id, price: p.price }, p.name + ' fiyatı güncellendi')}
                >
                  Kaydet
                </button>
                <div className="muted">{formatTL(Number(p.price))}</div>
              </td>
              <td>
                <input
                  type="number"
                  value={p.stock}
                  onChange={(e) => setField(p.id, 'stock', e.target.value)}
                  style={{ width: 80 }}
                />{' '}
                <button
                  className="secondary"
                  onClick={() =>
                    send('/api/admin/stock', 'POST', { productId: p.id, stock: p.stock }, p.name + ' stoğu güncellendi')
                  }
                >
                  Kaydet
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

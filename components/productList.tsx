'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatTL } from '@/utils/money'

export default function ProductList() {
  const [products, setProducts] = useState<any[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [loading, setLoading] = useState(true)

  async function search(query: string, cat: string) {
    setLoading(true)
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    if (cat) params.set('category', cat)
    const res = await fetch('/api/search?' + params.toString())
    setProducts(res.ok ? await res.json() : [])
    setLoading(false)
  }

  useEffect(() => {
    search('', '')
    fetch('/api/categories')
      .then((r) => r.json())
      .then(setCategories)
  }, [])

  function onSubmit(e: any) {
    e.preventDefault()
    search(q, category)
  }

  function onCategoryChange(value: string) {
    setCategory(value)
    search(q, value)
  }

  return (
    <div>
      <form className="row" onSubmit={onSubmit}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ürün ara..." style={{ flex: 1 }} />
        <select value={category} onChange={(e) => onCategoryChange(e.target.value)} aria-label="Kategori">
          <option value="">Tüm kategoriler</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button type="submit">Ara</button>
      </form>
      {loading && <p className="muted">Yükleniyor...</p>}
      {!loading && products.length === 0 && <p>Sonuç bulunamadı.</p>}
      <div className="grid">
        {products.map((p) => (
          <div className="card" key={p.id}>
            <h3>
              <Link href={'/products/' + p.id}>{p.name}</Link>
            </h3>
            <div className="muted">{p.category}</div>
            <div className="price">{formatTL(p.price)}</div>
            <div className="muted">Stok: {p.stock}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

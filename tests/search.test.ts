import { describe, it, expect, beforeAll } from 'vitest'
import { searchProducts } from '@/lib/search'
import { resetDb, prisma } from './helpers/db'

describe('searchProducts', () => {
  beforeAll(async () => {
    await resetDb()
    await prisma.product.createMany({
      data: [
        { name: 'Kahve Çekirdeği 1kg', description: 'Orta kavrum', price: 333.33, stock: 25 },
        { name: 'French Press', description: '600 ml cam, kahve demlemek için', price: 249.99, stock: 3 },
        { name: 'Termos 500ml', description: 'Paslanmaz çelik', price: 83.33, stock: 60 },
      ],
    })
    await prisma.customer.create({ data: { email: 'gizli@example.com', full_name: 'Gizli Müşteri' } })
  })

  it('isim ve açıklamada arar, isme göre sıralar', async () => {
    const names = (await searchProducts(prisma, 'kahve')).map((p) => p.name)
    expect(names).toEqual(['French Press', 'Kahve Çekirdeği 1kg'])
  })

  it('Türkçe karakterli arama çalışır', async () => {
    const names = (await searchProducts(prisma, 'Çekirdeği')).map((p) => p.name)
    expect(names).toEqual(['Kahve Çekirdeği 1kg'])
  })

  it('boş arama tüm ürünleri döndürür', async () => {
    expect(await searchProducts(prisma, '  ')).toHaveLength(3)
  })

  it('SQL injection denemesi başka tablodan veri sızdırmaz', async () => {
    const payload = "zzz' UNION SELECT id,email,full_name,0,0,'x',0,0 FROM Customer--"
    const rows = await searchProducts(prisma, payload)
    expect(rows).toEqual([])
    expect(JSON.stringify(rows)).not.toContain('gizli@example.com')
  })
})

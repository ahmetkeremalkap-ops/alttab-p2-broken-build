import { describe, it, expect, beforeEach } from 'vitest'
import { resetDb, makeProduct, prisma } from './helpers/db'
import { GET as searchRoute } from '@/app/api/search/route'
import { GET as categoriesRoute } from '@/app/api/categories/route'

async function search(q: string, category?: string) {
  const params = new URLSearchParams({ q })
  if (category !== undefined) params.set('category', category)
  const res = await searchRoute(new Request('http://test/api/search?' + params.toString()))
  return res.json()
}

beforeEach(async () => {
  await resetDb()
  await makeProduct({ name: 'Espresso Makinesi', description: 'Ev tipi', price: 1000, stock: 5, category: 'mutfak' })
  await makeProduct({ name: 'French Press', description: 'Cam kahve demleyici', price: 250, stock: 5, category: 'mutfak' })
  await makeProduct({ name: 'Mekanik Klavye', description: 'TR Q', price: 1333, stock: 5, category: 'elektronik' })
  await prisma.customer.create({ data: { email: 'gizli@musteri.com', full_name: 'Gizli Müşteri' } })
})

describe('GET /api/search', () => {
  it('isim ve açıklamada arar', async () => {
    expect((await search('klavye')).map((p: any) => p.name)).toEqual(['Mekanik Klavye'])
    expect((await search('demleyici')).map((p: any) => p.name)).toEqual(['French Press'])
  })

  it('boş aramada tüm ürünleri döner', async () => {
    expect(await search('')).toHaveLength(3)
  })

  describe('SQL injection (#6)', () => {
    it("' OR 1=1 -- tüm tabloyu döndürmez", async () => {
      expect(await search("zzz' OR 1=1 --")).toEqual([])
    })

    it('UNION ile başka tablodan veri sızdırılamaz', async () => {
      const rows = await search(
        "zzz' UNION SELECT id,email,full_name,0,0,'x',createdAt,createdAt FROM Customer --",
      )
      expect(rows).toEqual([])
      expect(JSON.stringify(rows)).not.toContain('gizli@musteri.com')
    })

    it('tırnak içeren masum arama hata vermez', async () => {
      const res = await searchRoute(new Request("http://test/api/search?q=O'Reilly"))
      expect(res.status).toBe(200)
    })
  })

  describe('kategori filtresi', () => {
    it('yalnızca seçilen kategorideki ürünleri döner', async () => {
      const rows = await search('', 'mutfak')
      expect(rows.map((p: any) => p.name).sort()).toEqual(['Espresso Makinesi', 'French Press'])
    })

    it('metin ve kategori birlikte uygulanır', async () => {
      expect((await search('klavye', 'mutfak'))).toEqual([])
      expect((await search('klavye', 'elektronik')).map((p: any) => p.name)).toEqual(['Mekanik Klavye'])
    })

    it('kategori parametresi üzerinden de injection yapılamaz', async () => {
      expect(await search('', "mutfak' OR '1'='1")).toEqual([])
    })

    it('kategori listesi tekrarsız ve sıralı döner', async () => {
      expect(await (await categoriesRoute()).json()).toEqual(['elektronik', 'mutfak'])
    })
  })
})

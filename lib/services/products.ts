import prisma from '@/lib/db'

/**
 * Ürün arama. Kullanıcı girdisi SQL'e string olarak eklenmez;
 * Prisma sorgu oluşturucusu parametreli sorgu üretir.
 * q: isim/açıklamada geçen metin, category: tam eşleşen kategori (opsiyonel)
 */
export async function searchProducts(q: string, category?: string | null) {
  const term = (q || '').trim().slice(0, 100)
  const cat = (category || '').trim().slice(0, 50)

  const where: any = {}
  if (term) where.OR = [{ name: { contains: term } }, { description: { contains: term } }]
  if (cat) where.category = cat

  return prisma.product.findMany({
    where,
    orderBy: term ? { name: 'asc' } : { id: 'asc' },
  })
}

export async function listCategories(): Promise<string[]> {
  const rows = await prisma.product.findMany({
    distinct: ['category'],
    select: { category: true },
    orderBy: { category: 'asc' },
  })
  return rows.map((r) => r.category)
}

/** Stoğu eşik değerin altına inmiş (eşik dahil) ürünler, en az stoklu önce. */
export async function listLowStock(threshold: number) {
  return prisma.product.findMany({
    where: { stock: { lte: threshold } },
    orderBy: [{ stock: 'asc' }, { name: 'asc' }],
  })
}

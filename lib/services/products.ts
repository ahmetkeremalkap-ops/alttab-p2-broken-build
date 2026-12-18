import prisma from '@/lib/db'

/**
 * Ürün arama. Kullanıcı girdisi SQL'e string olarak eklenmez;
 * Prisma sorgu oluşturucusu parametreli sorgu üretir.
 */
export async function searchProducts(q: string) {
  const term = (q || '').trim().slice(0, 100)

  return prisma.product.findMany({
    where: term
      ? {
          OR: [{ name: { contains: term } }, { description: { contains: term } }],
        }
      : undefined,
    orderBy: term ? { name: 'asc' } : { id: 'asc' },
  })
}

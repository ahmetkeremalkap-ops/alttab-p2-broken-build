import type { PrismaClient } from '@prisma/client'

// Arama metni Prisma parametresi olarak gider; SQL'e asla elle eklenmez
export function searchProducts(db: PrismaClient, query: string) {
  const q = query.trim()
  if (!q) return db.product.findMany({ orderBy: { id: 'asc' } })

  return db.product.findMany({
    where: { OR: [{ name: { contains: q } }, { description: { contains: q } }] },
    orderBy: { name: 'asc' },
  })
}

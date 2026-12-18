import prisma from '@/lib/db'

export { prisma }

export async function resetDb() {
  await prisma.orderItem.deleteMany()
  await prisma.order.deleteMany()
  await prisma.customer.deleteMany()
  await prisma.product.deleteMany()
  await prisma.coupon.deleteMany()
}

export async function makeProduct(data: { name?: string; price: number; stock: number; category?: string; description?: string }) {
  return prisma.product.create({
    data: {
      name: data.name || 'Ürün',
      description: data.description || '',
      price: data.price,
      stock: data.stock,
      category: data.category || 'genel',
    },
  })
}

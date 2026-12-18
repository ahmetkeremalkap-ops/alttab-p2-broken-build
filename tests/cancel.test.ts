import { describe, it, expect, beforeEach, vi } from 'vitest'

vi.mock('next/headers', () => import('./helpers/cookies'))

import { cookieJar } from './helpers/cookies'
import { resetDb, makeProduct, prisma } from './helpers/db'
import { createOrder } from '@/lib/services/orders'
import { POST as cancelRoute } from '@/app/api/orders/[id]/cancel/route'

const cancel = (id: number) => cancelRoute(new Request('http://test', { method: 'POST' }), { params: Promise.resolve({ id: String(id) }) })
const stockOf = async (id: number) => (await prisma.product.findUnique({ where: { id } })).stock

let productId: number
let order: any

beforeEach(async () => {
  await resetDb()
  cookieJar.clear()
  productId = (await makeProduct({ price: 100, stock: 5 })).id
  order = await createOrder({ name: 'A', email: 'a@test.com', cart: [{ productId, quantity: 2 }] })
  cookieJar.set('customerId', String(order.customerId))
})

describe('POST /api/orders/:id/cancel (sipariş iptali)', () => {
  it('müşteri kendi bekleyen siparişini iptal eder, stok geri gelir', async () => {
    const res = await cancel(order.id)

    expect(res.status).toBe(200)
    expect((await res.json()).status).toBe('CANCELLED')
    expect(await stockOf(productId)).toBe(5)
  })

  it('zaten iptal edilmiş sipariş için 409 ve açıklayıcı mesaj', async () => {
    await cancel(order.id)
    const res = await cancel(order.id)

    expect(res.status).toBe(409)
    expect((await res.json()).error.message).toBe('Bu sipariş zaten iptal edilmiş.')
    expect(await stockOf(productId)).toBe(5)
  })

  it('kargoya verilmiş sipariş iptal edilemez', async () => {
    await prisma.order.update({ where: { id: order.id }, data: { status: 'SHIPPED' } })

    const res = await cancel(order.id)

    expect(res.status).toBe(409)
    expect((await res.json()).error.message).toContain('Kargoya verilmiş')
    expect(await stockOf(productId)).toBe(3)
  })

  it('başka müşterinin siparişi iptal edilemez (404, varlığı sızdırılmaz)', async () => {
    const other = await prisma.customer.create({ data: { email: 'b@test.com' } })
    cookieJar.set('customerId', String(other.id))

    const res = await cancel(order.id)

    expect(res.status).toBe(404)
    expect((await prisma.order.findUnique({ where: { id: order.id } })).status).toBe('PENDING')
  })

  it('olmayan sipariş 404', async () => {
    expect((await cancel(999999)).status).toBe(404)
  })
})

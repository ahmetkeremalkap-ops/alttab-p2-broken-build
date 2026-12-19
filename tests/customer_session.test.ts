import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { resetDb, createProduct, prisma } from './helpers/db'

const jar = new Map<string, string>()
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
    set: (name: string, value: string) => jar.set(name, value),
    delete: (name: string) => jar.delete(name),
  }),
}))

const { signCustomerId, verifyCustomerToken } = await import('@/lib/customer-session')
const { CUSTOMER_COOKIE } = await import('@/lib/config')
const ordersRoute = await import('@/app/api/orders/route')
const cancelRoute = await import('@/app/api/orders/[id]/cancel/route')

const params = (id: string | number) => ({ params: Promise.resolve({ id: String(id) }) })
const post = () => new Request('http://test', { method: 'POST' })

async function makeOrder(email: string) {
  const p = await createProduct({ name: 'Termos', price: 100, stock: 5 })
  const customer = await prisma.customer.create({ data: { email } })
  return prisma.order.create({
    data: { customerId: customer.id, total: 120, items: { create: [{ productId: p.id, quantity: 1, unitPrice: 100 }] } },
  })
}

describe('müşteri çerezi', () => {
  beforeEach(() => vi.stubEnv('SESSION_SECRET', 'test-gizli'))
  afterEach(() => vi.unstubAllEnvs())

  it('imzalı kimliği doğrular, oynanmış ya da imzasız çerezi reddeder', () => {
    const token = signCustomerId(7)
    expect(verifyCustomerToken(token)).toBe(7)
    expect(verifyCustomerToken(token.replace(/^7\./, '8.'))).toBeNull()
    expect(verifyCustomerToken('7')).toBeNull()
    expect(verifyCustomerToken(undefined)).toBeNull()
  })

  it('SESSION_SECRET yoksa hiçbir çerez geçerli değildir', () => {
    const token = signCustomerId(7)
    vi.stubEnv('SESSION_SECRET', '')
    expect(verifyCustomerToken(token)).toBeNull()
    expect(() => signCustomerId(7)).toThrow()
  })
})

describe('sipariş erişimi', () => {
  beforeEach(async () => {
    jar.clear()
    vi.stubEnv('SESSION_SECRET', 'test-gizli')
    await resetDb()
  })
  afterEach(() => vi.unstubAllEnvs())

  it('çerez yoksa sipariş listesi boştur', async () => {
    await makeOrder('demo@example.com')
    expect(await (await ordersRoute.GET()).json()).toEqual([])
  })

  it('elle değiştirilmiş (imzasız) çerezle başkasının siparişleri görünmez', async () => {
    const order = await makeOrder('demo@example.com')
    jar.set(CUSTOMER_COOKIE, String(order.customerId))
    expect(await (await ordersRoute.GET()).json()).toEqual([])
  })

  it('müşteri yalnızca kendi siparişlerini görür', async () => {
    const mine = await makeOrder('ben@example.com')
    await makeOrder('baskasi@example.com')
    jar.set(CUSTOMER_COOKIE, signCustomerId(mine.customerId))
    const list = await (await ordersRoute.GET()).json()
    expect(list.map((o: any) => o.id)).toEqual([mine.id])
  })

  it('başkasının ya da olmayan siparişi iptal edilemez: 404, asla 500', async () => {
    const mine = await makeOrder('ben@example.com')
    const other = await makeOrder('baskasi@example.com')
    jar.set(CUSTOMER_COOKIE, signCustomerId(mine.customerId))

    expect((await cancelRoute.POST(post(), params(other.id))).status).toBe(404)
    expect((await cancelRoute.POST(post(), params(999999))).status).toBe(404)
    expect((await cancelRoute.POST(post(), params('abc'))).status).toBe(404)
    expect((await prisma.order.findUnique({ where: { id: other.id } }))!.status).toBe('PENDING')

    expect((await cancelRoute.POST(post(), params(mine.id))).status).toBe(200)
  })

  it('çerezsiz iptal isteği 404 döner', async () => {
    const order = await makeOrder('ben@example.com')
    expect((await cancelRoute.POST(post(), params(order.id))).status).toBe(404)
  })
})

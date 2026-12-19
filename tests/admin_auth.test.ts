import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { resetDb, createProduct, prisma } from './helpers/db'

// Route handler'ları istek dışında çağırabilmek için çerez deposunu taklit ediyoruz
const jar = new Map<string, string>()
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
    set: (name: string, value: string) => jar.set(name, value),
    delete: (name: string) => jar.delete(name),
  }),
}))

const { checkAdminPassword, createAdminSession, isValidAdminSession, ADMIN_COOKIE } = await import('@/lib/admin-auth')
const loginRoute = await import('@/app/api/admin/login/route')
const productsRoute = await import('@/app/api/admin/products/route')
const stockRoute = await import('@/app/api/admin/stock/route')

const json = (body: unknown) =>
  new Request('http://test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

describe('admin oturumu', () => {
  beforeEach(() => {
    jar.clear()
    vi.stubEnv('ADMIN_PASSWORD', 'dogru-sifre')
  })
  afterEach(() => vi.unstubAllEnvs())

  it('yalnızca doğru şifreyi kabul eder', () => {
    expect(checkAdminPassword('dogru-sifre')).toBe(true)
    expect(checkAdminPassword('yanlis')).toBe(false)
    expect(checkAdminPassword(undefined)).toBe(false)
  })

  it('ADMIN_PASSWORD tanımlı değilse giriş kapalıdır', () => {
    vi.stubEnv('ADMIN_PASSWORD', '')
    expect(checkAdminPassword('')).toBe(false)
    expect(isValidAdminSession(createAdminSession())).toBe(false)
  })

  it('süresi dolmuş, oynanmış ya da başka şifreyle imzalanmış oturumu reddeder', () => {
    const token = createAdminSession(0)
    expect(isValidAdminSession(token, 1000)).toBe(true)
    expect(isValidAdminSession(token, 9 * 60 * 60 * 1000)).toBe(false)
    expect(isValidAdminSession(token.slice(0, -1) + 'x', 1000)).toBe(false)
    vi.stubEnv('ADMIN_PASSWORD', 'yeni-sifre')
    expect(isValidAdminSession(token, 1000)).toBe(false)
  })
})

describe('admin API', () => {
  beforeEach(async () => {
    jar.clear()
    vi.stubEnv('ADMIN_PASSWORD', 'dogru-sifre')
    await resetDb()
  })
  afterEach(() => vi.unstubAllEnvs())

  it('oturumsuz istekler 401 döner ve veriyi değiştirmez', async () => {
    const p = await createProduct({ name: 'Termos', price: 100, stock: 5 })

    expect((await productsRoute.GET()).status).toBe(401)
    expect((await productsRoute.PUT(json({ id: p.id, price: 1 }))).status).toBe(401)
    expect((await productsRoute.POST(json({ name: 'Sahte', price: 1 }))).status).toBe(401)
    expect((await stockRoute.POST(json({ productId: p.id, stock: 0 }))).status).toBe(401)

    const after = await prisma.product.findUnique({ where: { id: p.id } })
    expect(after).toMatchObject({ price: 100, stock: 5 })
    expect(await prisma.product.count()).toBe(1)
  })

  it('yanlış şifre 401, doğru şifre httpOnly oturum açar ve API erişilebilir olur', async () => {
    const wrong = await loginRoute.POST(json({ password: 'yanlis' }))
    expect(wrong.status).toBe(401)
    expect(await wrong.json()).toEqual({ error: 'Hatalı şifre' })
    expect(jar.has(ADMIN_COOKIE)).toBe(false)

    expect((await loginRoute.POST(json({ password: 'dogru-sifre' }))).status).toBe(200)
    expect(jar.has(ADMIN_COOKIE)).toBe(true)
    expect((await productsRoute.GET()).status).toBe(200)

    await loginRoute.DELETE()
    expect((await productsRoute.GET()).status).toBe(401)
  })
})

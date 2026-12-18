import { describe, it, expect, beforeEach } from 'vitest'
import { resetDb, makeProduct, prisma } from './helpers/db'
import { POST as loginRoute } from '@/app/api/admin/login/route'
import * as productsRoute from '@/app/api/admin/products/route'
import * as stockRoute from '@/app/api/admin/stock/route'
import { createAdminToken, verifyAdminToken, ADMIN_COOKIE } from '@/lib/auth'
import * as config from '@/lib/config'

const json = (body: any, cookie?: string) =>
  new Request('http://test/api/admin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  })

const get = (cookie?: string) => new Request('http://test/api/admin/products', { headers: cookie ? { cookie } : {} })

let productId: number

beforeEach(async () => {
  await resetDb()
  productId = (await makeProduct({ price: 100, stock: 10 })).id
})

describe('admin yetkilendirme (#7)', () => {
  it('oturum olmadan admin endpointleri 401 döner ve veri değişmez', async () => {
    expect((await productsRoute.GET(get())).status).toBe(401)
    expect((await productsRoute.POST(json({ name: 'X', price: 1, stock: 1 }))).status).toBe(401)
    expect((await productsRoute.PUT(json({ id: productId, price: 1 }))).status).toBe(401)
    expect((await stockRoute.POST(json({ productId, stock: 0 }))).status).toBe(401)

    const p = await prisma.product.findUnique({ where: { id: productId } })
    expect(p.stock).toBe(10)
    expect(p.price).toBe(100)
  })

  it('sahte / imzası bozuk çerez reddedilir', async () => {
    const forged = `${ADMIN_COOKIE}=9999999999.deadbeef`
    expect((await productsRoute.GET(get(forged))).status).toBe(401)
  })

  it('süresi dolmuş oturum reddedilir', () => {
    const old = createAdminToken(Date.now() - 9 * 60 * 60 * 1000)
    expect(verifyAdminToken(old)).toBe(false)
  })

  it('hatalı şifre 401, doğru şifre httpOnly oturum çerezi verir', async () => {
    expect((await loginRoute(json({ password: 'shopAdmin2021!' }))).status).toBe(401)

    const res = await loginRoute(json({ password: 'test-admin-sifresi' }))
    expect(res.status).toBe(200)
    const setCookie = res.headers.get('set-cookie')
    expect(setCookie).toContain(ADMIN_COOKIE + '=')
    expect(setCookie.toLowerCase()).toContain('httponly')

    const cookie = setCookie.split(';')[0]
    expect((await productsRoute.GET(get(cookie))).status).toBe(200)
    expect((await stockRoute.POST(json({ productId, stock: 3 }, cookie))).status).toBe(200)
    expect((await prisma.product.findUnique({ where: { id: productId } })).stock).toBe(3)
  })

  it('negatif stok reddedilir', async () => {
    const cookie = `${ADMIN_COOKIE}=${createAdminToken()}`
    expect((await stockRoute.POST(json({ productId, stock: -5 }, cookie))).status).toBe(400)
  })

  it('istemci tarafına giden config modülünde şifre yok', () => {
    expect(Object.keys(config)).not.toContain('ADMIN_PASSWORD')
  })
})

describe('düşük stok uyarısı', () => {
  it('oturum olmadan 401', async () => {
    const { GET } = await import('@/app/api/admin/products/low-stock/route')
    expect((await GET(get())).status).toBe(401)
  })

  it('eşik (5) ve altındaki ürünleri en az stoklu önce döner', async () => {
    const { GET } = await import('@/app/api/admin/products/low-stock/route')
    await makeProduct({ name: 'Bitti', price: 1, stock: 0 })
    await makeProduct({ name: 'Sınırda', price: 1, stock: 5 })
    await makeProduct({ name: 'Bol', price: 1, stock: 6 })
    await makeProduct({ name: 'Az', price: 1, stock: 2 })

    const cookie = `${ADMIN_COOKIE}=${createAdminToken()}`
    const data = await (await GET(get(cookie))).json()

    expect(data.threshold).toBe(5)
    expect(data.products.map((p: any) => p.name)).toEqual(['Bitti', 'Az', 'Sınırda'])
  })
})

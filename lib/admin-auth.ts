import { createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export const ADMIN_COOKIE = 'admin_session'
export const ADMIN_SESSION_SECONDS = 8 * 60 * 60

// Şifre yalnızca sunucuda, ortam değişkeninden okunur; tanımlı değilse giriş kapalıdır
function adminPassword() {
  return process.env.ADMIN_PASSWORD || ''
}

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

function sign(expiresAt: number) {
  return createHmac('sha256', adminPassword()).update(`admin:${expiresAt}`).digest('hex')
}

export function checkAdminPassword(input: unknown) {
  const password = adminPassword()
  return !!password && typeof input === 'string' && safeEqual(input, password)
}

export function createAdminSession(now = Date.now()) {
  const expiresAt = now + ADMIN_SESSION_SECONDS * 1000
  return `${expiresAt}.${sign(expiresAt)}`
}

export function isValidAdminSession(token: string | undefined, now = Date.now()) {
  if (!adminPassword() || !token) return false
  const [exp, signature] = token.split('.')
  const expiresAt = Number(exp)
  if (!Number.isFinite(expiresAt) || expiresAt < now || !signature) return false
  return safeEqual(signature, sign(expiresAt))
}

export async function isAdmin() {
  const store = await cookies()
  return isValidAdminSession(store.get(ADMIN_COOKIE)?.value)
}

export function unauthorized() {
  return NextResponse.json({ error: 'Yönetici girişi gerekli' }, { status: 401 })
}

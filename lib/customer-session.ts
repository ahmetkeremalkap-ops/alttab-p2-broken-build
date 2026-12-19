import { createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { CUSTOMER_COOKIE } from './config'

// Müşteri kimliği imzalı çerezde taşınır; imzasız ya da oynanmış çerez kimlik sayılmaz
function secret() {
  return process.env.SESSION_SECRET || ''
}

export function isCustomerSessionConfigured() {
  return secret().length > 0
}

function sign(id: number) {
  return createHmac('sha256', secret()).update(`customer:${id}`).digest('hex')
}

export function signCustomerId(id: number) {
  if (!isCustomerSessionConfigured()) throw new Error('SESSION_SECRET tanımlı değil')
  return `${id}.${sign(id)}`
}

export function verifyCustomerToken(token: string | undefined): number | null {
  if (!isCustomerSessionConfigured() || !token) return null
  const [rawId, signature] = token.split('.')
  const id = Number(rawId)
  if (!Number.isInteger(id) || id <= 0 || !signature) return null
  const expected = Buffer.from(sign(id))
  const given = Buffer.from(signature)
  return expected.length === given.length && timingSafeEqual(expected, given) ? id : null
}

export async function getCustomerId() {
  const store = await cookies()
  return verifyCustomerToken(store.get(CUSTOMER_COOKIE)?.value)
}

export async function setCustomerCookie(id: number) {
  const store = await cookies()
  store.set(CUSTOMER_COOKIE, signCustomerId(id), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  })
}

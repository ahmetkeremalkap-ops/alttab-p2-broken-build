import crypto from 'crypto'
import { AppError } from './errors'

/**
 * Basit yönetici oturumu.
 * - Şifre koda gömülü değil: ADMIN_PASSWORD ortam değişkeninden okunur
 * - Oturum çerezi httpOnly, HMAC imzalı ve süreli (ADMIN_SECRET ile imzalanır)
 * - Ortam değişkenleri yoksa yönetici girişi tamamen kapalıdır (fail closed)
 */
export const ADMIN_COOKIE = 'admin_session'
export const ADMIN_SESSION_SECONDS = 60 * 60 * 8

function getSecret() {
  const s = process.env.ADMIN_SECRET
  return s && s.length >= 16 ? s : null
}

function sign(value: string, secret: string) {
  return crypto.createHmac('sha256', secret).update(value).digest('hex')
}

function safeEqual(a: string, b: string) {
  const ha = crypto.createHash('sha256').update(a).digest()
  const hb = crypto.createHash('sha256').update(b).digest()
  return crypto.timingSafeEqual(ha, hb)
}

export function isAdminConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD && getSecret())
}

export function checkAdminPassword(password: string) {
  const expected = process.env.ADMIN_PASSWORD
  if (!expected || !getSecret()) {
    throw new AppError('ADMIN_NOT_CONFIGURED', 'Yönetici girişi yapılandırılmamış.', 503)
  }
  return typeof password === 'string' && safeEqual(password, expected)
}

export function createAdminToken(now = Date.now()) {
  const secret = getSecret()
  if (!secret) throw new AppError('ADMIN_NOT_CONFIGURED', 'Yönetici girişi yapılandırılmamış.', 503)
  const exp = String(Math.floor(now / 1000) + ADMIN_SESSION_SECONDS)
  return `${exp}.${sign(exp, secret)}`
}

export function verifyAdminToken(token: string | undefined, now = Date.now()) {
  const secret = getSecret()
  if (!secret || !token) return false
  const [exp, sig] = token.split('.')
  if (!exp || !sig) return false
  if (!safeEqual(sig, sign(exp, secret))) return false
  return Number(exp) * 1000 > now
}

function readCookie(req: Request, name: string) {
  const header = req.headers.get('cookie') || ''
  for (const part of header.split(';')) {
    const [k, ...rest] = part.trim().split('=')
    if (k === name) return decodeURIComponent(rest.join('='))
  }
  return undefined
}

/** Admin route'larının başında çağrılır; oturum yoksa 401 fırlatır. */
export function requireAdmin(req: Request) {
  if (!verifyAdminToken(readCookie(req, ADMIN_COOKIE))) {
    throw new AppError('UNAUTHORIZED', 'Bu işlem için yönetici girişi gerekli.', 401)
  }
}

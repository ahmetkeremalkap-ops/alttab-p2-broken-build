import { NextResponse } from 'next/server'
import { ADMIN_COOKIE, ADMIN_SESSION_SECONDS, checkAdminPassword, createAdminToken } from '@/lib/auth'
import { AppError, errorResponse } from '@/lib/errors'

export async function POST(req: Request) {
  try {
    const body: any = await req.json().catch(() => ({}))
    if (!checkAdminPassword(body.password)) {
      throw new AppError('INVALID_CREDENTIALS', 'Hatalı şifre.', 401)
    }
    const res = NextResponse.json({ ok: true })
    res.cookies.set(ADMIN_COOKIE, createAdminToken(), {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: ADMIN_SESSION_SECONDS,
    })
    return res
  } catch (err) {
    return errorResponse(err)
  }
}

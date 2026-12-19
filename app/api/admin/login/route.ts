import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { ADMIN_COOKIE, ADMIN_SESSION_SECONDS, checkAdminPassword, createAdminSession } from '@/lib/admin-auth'

export async function POST(req: Request) {
  const body: any = await req.json().catch(() => ({}))
  if (!checkAdminPassword(body.password)) {
    return NextResponse.json({ error: 'Hatalı şifre' }, { status: 401 })
  }

  const store = await cookies()
  store.set(ADMIN_COOKIE, createAdminSession(), {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ADMIN_SESSION_SECONDS,
  })
  return NextResponse.json({ ok: true })
}

export async function DELETE() {
  const store = await cookies()
  store.delete(ADMIN_COOKIE)
  return NextResponse.json({ ok: true })
}

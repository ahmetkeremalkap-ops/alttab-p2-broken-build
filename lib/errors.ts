import { NextResponse } from 'next/server'

/**
 * Kullanıcıya gösterilebilir, beklenen hatalar.
 * code: istemcinin karar verebileceği sabit kod
 * message: kullanıcıya gösterilecek Türkçe mesaj
 */
export class AppError extends Error {
  code: string
  status: number
  details?: any

  constructor(code: string, message: string, status = 400, details?: any) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.status = status
    this.details = details
  }
}

export function errorResponse(err: unknown, fallbackMessage = 'Beklenmeyen bir hata oluştu.') {
  if (err instanceof AppError) {
    return NextResponse.json(
      { error: { code: err.code, message: err.message, details: err.details } },
      { status: err.status },
    )
  }
  // Beklenmeyen hata: logla, ayrıntıyı istemciye sızdırma, ama başarı da dönme.
  console.error(err)
  return NextResponse.json({ error: { code: 'INTERNAL', message: fallbackMessage } }, { status: 500 })
}

import { cookies } from 'next/headers'
import { CUSTOMER_COOKIE, DEFAULT_CUSTOMER_ID } from './config'

/**
 * Oturum açma olmadığı için "mevcut müşteri" sipariş verilirken yazılan
 * çerezden okunur (demo: çerez yoksa varsayılan müşteri).
 */
export async function getCurrentCustomerId() {
  const store = await cookies()
  return Number(store.get(CUSTOMER_COOKIE)?.value || DEFAULT_CUSTOMER_ID)
}

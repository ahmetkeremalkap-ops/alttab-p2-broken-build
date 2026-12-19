import { calculateTotals, Totals } from '@/lib/pricing'

export type OrderLine = {
  productId?: number
  price: number
  quantity: number
}

export type OrderTotals = Totals

export function computeOrderTotals(lines: OrderLine[]): OrderTotals {
  return calculateTotals(lines)
}

export function order_status_label(status: string) {
  switch (status) {
    case 'PENDING':
      return 'Hazırlanıyor'
    case 'SHIPPED':
      return 'Kargoda'
    case 'CANCELLED':
      return 'İptal edildi'
    default:
      return status
  }
}

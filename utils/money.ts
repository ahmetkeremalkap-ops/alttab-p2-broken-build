const fmt = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' })

export function formatTL(amount: number): string {
  return fmt.format(amount || 0)
}

export function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

export type CartLine = { productId: number; quantity: number }

export function parseCart(raw: string | undefined): CartLine[] {
  if (!raw) return []
  try {
    const data = JSON.parse(raw)
    if (!Array.isArray(data)) return []
    return data
      .map((x: any) => ({ productId: Number(x.productId), quantity: Number(x.quantity) }))
      .filter((x) => x.productId > 0 && x.quantity > 0)
  } catch (e) {
    return []
  }
}

export function serializeCart(lines: CartLine[]): string {
  return JSON.stringify(lines)
}

export function addToCart(lines: CartLine[], productId: number, quantity: number): CartLine[] {
  const existing = lines.find((l) => l.productId === productId)
  if (existing) {
    return lines.map((l) => (l.productId === productId ? { ...l, quantity: l.quantity + quantity } : l))
  }
  return [...lines, { productId, quantity }]
}

export function isPositiveInt(n: unknown): n is number {
  return Number.isInteger(n) && (n as number) > 0
}

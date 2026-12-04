/**
 * O carrinho da rede (issue 080). Mora num cookie do navegador, só com a
 * oferta e a quantidade; o resto vem da vitrine na hora de mostrar. Funções
 * puras, para ter teste: quem lê e grava o cookie é `services/cart.ts`.
 *
 * Cada farmácia recebe o seu pedido, como no ShoreTrade (Behance): o
 * carrinho agrupa por quem vende.
 */

import type { CartItem, NetworkOffer, NetworkPharmacy } from "../types/index.ts"

export const CART_COOKIE = "valide_carrinho"
/** Um carrinho de rede não passa disto; o resto é descartado ao ler */
const MAX_ITEMS = 30

/** Cookie ausente ou adulterado vira carrinho vazio, nunca erro */
export function parseCart(raw: string | undefined | null): CartItem[] {
  if (!raw) return []
  try {
    const data: unknown = JSON.parse(decodeURIComponent(raw))
    if (!Array.isArray(data)) return []
    return data
      .filter(
        (i): i is CartItem =>
          typeof i === "object" &&
          i !== null &&
          typeof i.offerId === "string" &&
          Number.isInteger(i.quantity) &&
          i.quantity > 0,
      )
      .slice(0, MAX_ITEMS)
  } catch {
    return []
  }
}

export function serializeCart(cart: CartItem[]): string {
  return encodeURIComponent(JSON.stringify(cart.slice(0, MAX_ITEMS)))
}

/** Põe, troca a quantidade ou, com zero, tira */
export function setCartItem(cart: CartItem[], offerId: string, quantity: number): CartItem[] {
  const rest = cart.filter((i) => i.offerId !== offerId)
  if (quantity <= 0) return rest
  const at = cart.findIndex((i) => i.offerId === offerId)
  const item = { offerId, quantity: Math.floor(quantity) }
  if (at < 0) return [...rest, item]
  return [...cart.slice(0, at), item, ...cart.slice(at + 1)]
}

export interface CartLine {
  offerId: string
  /** a oferta de agora; null quando saiu da vitrine */
  offer: NetworkOffer | null
  /** o que vai no pedido: o pedido, limitado ao disponível */
  quantity: number
  /** o que a pessoa tinha posto */
  asked: number
  /** "gone": esgotou ou saiu; "less": tem menos do que estava no carrinho */
  problem: "gone" | "less" | null
  total: number
  /** quanto fica abaixo do custo de quem vende */
  saved: number
}

export interface CartGroup {
  pharmacy: NetworkPharmacy
  lines: CartLine[]
  subtotal: number
}

export interface CartView {
  groups: CartGroup[]
  /** linhas cuja oferta não está mais na vitrine */
  gone: CartLine[]
  /** lotes que vão no envio */
  count: number
  total: number
  saved: number
}

export function cartView(cart: CartItem[], offers: NetworkOffer[]): CartView {
  const byId = new Map(offers.map((o) => [o.id, o]))
  const groups = new Map<string, CartGroup>()
  const gone: CartLine[] = []
  for (const item of cart) {
    const offer = byId.get(item.offerId) ?? null
    if (!offer || offer.available <= 0 || offer.expiryStatus === "expired") {
      gone.push({
        offerId: item.offerId,
        offer,
        quantity: 0,
        asked: item.quantity,
        problem: "gone",
        total: 0,
        saved: 0,
      })
      continue
    }
    const quantity = Math.min(item.quantity, offer.available)
    const line: CartLine = {
      offerId: offer.id,
      offer,
      quantity,
      asked: item.quantity,
      problem: quantity < item.quantity ? "less" : null,
      total: quantity * offer.unitPrice,
      saved: quantity * Math.max(0, offer.referencePrice - offer.unitPrice),
    }
    const group = groups.get(offer.pharmacy.id) ?? { pharmacy: offer.pharmacy, lines: [], subtotal: 0 }
    group.lines.push(line)
    group.subtotal += line.total
    groups.set(offer.pharmacy.id, group)
  }
  const list = [...groups.values()]
  const lines = list.flatMap((g) => g.lines)
  return {
    groups: list,
    gone,
    count: lines.length,
    total: lines.reduce((t, l) => t + l.total, 0),
    saved: lines.reduce((t, l) => t + l.saved, 0),
  }
}

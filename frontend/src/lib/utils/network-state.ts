/**
 * O estado da rede de farmácias com o registro da demonstração aplicado
 * (issue 079), como os produtos na issue 071. Funções puras, para ter teste:
 * quem lê o cookie é `services/network.ts`.
 *
 * O servidor faria estas contas: disponível = posto à venda menos reservado
 * (pedido aceito) e vendido (entregue), sem passar do que o lote ainda tem.
 */

import { getExpiryStatus } from "./expiry.ts"
import type { JournalEntry } from "./demo-journal.ts"
import type {
  ListableLot,
  NetworkListing,
  NetworkOffer,
  NetworkOrder,
  NetworkOrderStatus,
  NetworkPharmacy,
  Product,
} from "../types/index.ts"

/** Anúncio meu, como o servidor guarda; o resto vem do produto e do lote */
export interface ListingSeed {
  id: string
  productId: string
  lotId: string
  lotCode: string
  expiresAt: string
  quantity: number
  unitPrice: number
  createdAt: string
}

/** Pedido recebido, como o servidor guarda; o produto vem do anúncio */
export interface ReceivedSeed {
  id: string
  number: string
  listingId: string
  pharmacy: NetworkPharmacy
  quantity: number
  status: NetworkOrderStatus
  createdAt: string
  updatedAt: string
}

export interface NetworkBase {
  offers: NetworkOffer[]
  listings: ListingSeed[]
  received: ReceivedSeed[]
  placed: NetworkOrder[]
}

export interface NetworkState {
  offers: NetworkOffer[]
  /** só os que estão na vitrine */
  listings: NetworkListing[]
  received: NetworkOrder[]
  placed: NetworkOrder[]
}

type Context = { products: Product[]; today: Date; threshold: number }

const STEP: Record<"accept" | "decline" | "deliver", { from: NetworkOrderStatus; to: NetworkOrderStatus }> = {
  accept: { from: "pending", to: "accepted" },
  decline: { from: "pending", to: "declined" },
  deliver: { from: "accepted", to: "delivered" },
}

/** "pedido-1760480000123" vira "0123": curto, para a conversa entre as farmácias */
export function orderNumber(id: string): string {
  return id.replace(/\D/g, "").slice(-4).padStart(4, "0")
}

const newestFirst = (a: { createdAt: string }, b: { createdAt: string }) =>
  b.createdAt.localeCompare(a.createdAt)

const sum = (orders: ReceivedSeed[], status: NetworkOrderStatus) =>
  orders.filter((o) => o.status === status).reduce((total, o) => total + o.quantity, 0)

export function applyNetwork(base: NetworkBase, journal: JournalEntry[], ctx: Context): NetworkState {
  const seeds: ListingSeed[] = [...base.listings]
  // tirados da vitrine: os pedidos deles continuam mostrando o produto
  const off = new Set<string>()
  const received = base.received.map((o) => ({ ...o }))
  const placedNow: Extract<JournalEntry, { t: "order" }>[] = []

  for (const entry of journal) {
    if (entry.t === "listing") {
      const { id, productId, lotId, lotCode, expiresAt, quantity, unitPrice, at } = entry
      seeds.push({ id, productId, lotId, lotCode, expiresAt, quantity, unitPrice, createdAt: at })
    } else if (entry.t === "order") {
      placedNow.push(entry)
    } else if (entry.t === "netOp") {
      if (entry.op === "unlist") {
        off.add(entry.ref)
        continue
      }
      const order = received.find((o) => o.id === entry.ref)
      const step = STEP[entry.op]
      if (order && order.status === step.from) {
        order.status = step.to
        order.updatedAt = entry.at
      }
    }
  }

  const products = new Map(ctx.products.map((p) => [p.id, p]))
  const all: NetworkListing[] = seeds.map((seed) => {
    const product = products.get(seed.productId)
    const lot = product?.lots.find((l) => l.id === seed.lotId)
    const orders = received.filter((o) => o.listingId === seed.id)
    const reserved = sum(orders, "accepted")
    const sold = sum(orders, "delivered")
    const expiryStatus = getExpiryStatus(seed.expiresAt, ctx.threshold, ctx.today)
    const left = Math.min(seed.quantity - reserved - sold, (lot?.quantity ?? 0) - reserved)
    return {
      ...seed,
      productName: product?.name ?? "Produto",
      brand: product?.brand ?? null,
      unit: product?.unit ?? "un",
      expiryStatus,
      available: expiryStatus === "expired" ? 0 : Math.max(0, left),
      referencePrice: product?.acquisitionCost ?? 0,
      photoUrl: product?.photoUrl ?? null,
      reserved,
      sold,
    }
  })
  const listingOf = new Map(all.map((l) => [l.id, l]))

  const receivedOrders: NetworkOrder[] = received.flatMap((o) => {
    const listing = listingOf.get(o.listingId)
    if (!listing) return []
    return [
      {
        ...o,
        side: "received" as const,
        productName: listing.productName,
        unit: listing.unit,
        lotCode: listing.lotCode,
        expiresAt: listing.expiresAt,
        expiryStatus: listing.expiryStatus,
        unitPrice: listing.unitPrice,
      },
    ]
  })

  const offerOf = new Map(base.offers.map((o) => [o.id, o]))
  const placed: NetworkOrder[] = placedNow.flatMap((entry) => {
    const offer = offerOf.get(entry.offerId)
    if (!offer) return []
    return [
      {
        id: entry.id,
        number: orderNumber(entry.id),
        side: "placed" as const,
        pharmacy: offer.pharmacy,
        listingId: offer.id,
        productName: offer.productName,
        unit: offer.unit,
        lotCode: offer.lotCode,
        expiresAt: offer.expiresAt,
        expiryStatus: offer.expiryStatus,
        quantity: entry.quantity,
        unitPrice: offer.unitPrice,
        status: "pending" as const,
        createdAt: entry.at,
        updatedAt: entry.at,
      },
    ]
  })
  const asked = (offerId: string) =>
    placedNow.filter((e) => e.offerId === offerId).reduce((total, e) => total + e.quantity, 0)

  return {
    offers: base.offers.map((o) => ({ ...o, available: Math.max(0, o.available - asked(o.id)) })),
    listings: all.filter((l) => !off.has(l.id)).sort(newestFirst),
    received: receivedOrders.sort(newestFirst),
    placed: [...placed, ...base.placed].sort(newestFirst),
  }
}

/**
 * Lotes do meu estoque que podem ir à venda: ainda válidos (business-rules
 * 10), com o que sobra depois do que já está à venda, do que vence antes
 */
export function listableLots(
  products: Product[],
  listings: NetworkListing[],
  productId?: string,
): ListableLot[] {
  const claimed = new Map<string, number>()
  for (const l of listings)
    claimed.set(l.lotId, (claimed.get(l.lotId) ?? 0) + Math.max(0, l.quantity - l.sold))
  return products
    .filter((p) => p.active && (!productId || p.id === productId))
    .flatMap((p) =>
      p.lots
        .filter((lot) => lot.status === "soon" || lot.status === "ok")
        .map((lot) => ({
          productId: p.id,
          productName: p.name,
          unit: p.unit,
          lotId: lot.id,
          lotCode: lot.code,
          expiresAt: lot.expiresAt,
          expiryStatus: lot.status,
          quantity: lot.quantity - (claimed.get(lot.id) ?? 0),
          cost: p.acquisitionCost,
          photoUrl: p.photoUrl,
        })),
    )
    .filter((lot) => lot.quantity > 0)
    .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt) || a.productName.localeCompare(b.productName))
}

/** O que a rede já devolveu à farmácia: os pedidos recebidos e entregues */
export function recovered(orders: NetworkOrder[]): number {
  return orders
    .filter((o) => o.side === "received" && o.status === "delivered")
    .reduce((total, o) => total + o.quantity * o.unitPrice, 0)
}

import { apiDelete, apiGet, apiPost } from "@/lib/api/client"
import { isLive } from "@/lib/api/config"
import { ApiError } from "@/lib/api/errors"
import { demoProducts, readJournal, record, unrecord } from "@/lib/services/demo-store"
import { registerExit } from "@/lib/services/movements"
import { mockNetwork } from "@/lib/mocks/network"
import { mockToday } from "@/lib/mocks/catalog"
import { CURRENT_COMPANY } from "@/lib/mocks/session"
import { formatQuantity } from "@/lib/utils/format"
import { listOffers } from "@/lib/utils/network"
import { applyNetwork, listableLots, type NetworkState } from "@/lib/utils/network-state"
import type { ListableLot, NetworkListing, NetworkOffer, NetworkOrder, OfferSort } from "@/lib/types"

/**
 * Rede de farmácias (issue 079, contrato v33, proposto). Nada disto existe no
 * servidor ainda: sem a área ligada, o exemplo de `mocks/network.ts` com o que
 * a pessoa fez neste navegador (registro da demonstração, issue 071). As
 * recusas imitam as do servidor, que é quem confere de verdade.
 */

async function demoState(): Promise<NetworkState> {
  return applyNetwork(mockNetwork(), await readJournal(), {
    products: await demoProducts(),
    today: mockToday(),
    threshold: CURRENT_COMPANY.soonThresholdDays,
  })
}

/** GET /network/offers?search=&sort=: o que outras farmácias da rede puseram à venda */
export async function getOffers(
  filters: { search?: string; sort?: OfferSort } = {},
): Promise<NetworkOffer[]> {
  if (isLive("network")) {
    const { data } = await apiGet<{ data: NetworkOffer[] }>("/network/offers", filters)
    return data
  }
  return listOffers((await demoState()).offers, filters)
}

/**
 * GET /network/offers/:id (v34): uma oferta, para a página dela. Volta mesmo
 * esgotada (a página diz isso); null quando não existe ou é da própria farmácia
 */
export async function getOffer(id: string): Promise<NetworkOffer | null> {
  if (isLive("network")) {
    try {
      return await apiGet<NetworkOffer>(`/network/offers/${encodeURIComponent(id)}`)
    } catch (cause) {
      if (cause instanceof ApiError && cause.kind === "notFound") return null
      throw cause
    }
  }
  return (await demoState()).offers.find((o) => o.id === id) ?? null
}

/** GET /network/listings: os meus anúncios na vitrine */
export async function getMyListings(): Promise<NetworkListing[]> {
  if (isLive("network")) {
    const { data } = await apiGet<{ data: NetworkListing[] }>("/network/listings")
    return data
  }
  return (await demoState()).listings
}

/** GET /network/listable-lots?productId=: lotes ainda válidos, com o que sobra para pôr à venda */
export async function getListableLots(productId?: string): Promise<ListableLot[]> {
  if (isLive("network")) {
    const { data } = await apiGet<{ data: ListableLot[] }>("/network/listable-lots", { productId })
    return data
  }
  const [state, products] = await Promise.all([demoState(), demoProducts()])
  return listableLots(products, state.listings, productId)
}

/** GET /network/orders?side=: pedidos recebidos ou feitos, do mais novo ao mais antigo */
export async function getOrders(side: NetworkOrder["side"]): Promise<NetworkOrder[]> {
  if (isLive("network")) {
    const { data } = await apiGet<{ data: NetworkOrder[] }>("/network/orders", { side })
    return data
  }
  const state = await demoState()
  return side === "received" ? state.received : state.placed
}

/** POST /network/listings. 422 LOT_EXPIRED; 422 LISTING_QUANTITY_EXCEEDED */
export async function createListing(input: {
  lotId: string
  quantity: number
  unitPrice: number
}): Promise<void> {
  if (isLive("network")) {
    await apiPost("/network/listings", input)
    return
  }
  const lot = (await getListableLots()).find((l) => l.lotId === input.lotId)
  if (!lot) {
    throw new ApiError(
      "invalid",
      422,
      "Este lote não pode mais ir à venda: venceu ou já está todo à venda.",
      "LOT_EXPIRED",
    )
  }
  if (input.quantity > lot.quantity) {
    throw new ApiError(
      "invalid",
      422,
      `O lote ${lot.lotCode} tem ${formatQuantity(lot.quantity, lot.unit)} para pôr à venda. Confira a quantidade.`,
      "LISTING_QUANTITY_EXCEEDED",
    )
  }
  await record({
    t: "listing",
    at: new Date().toISOString(),
    id: `anuncio-${Date.now()}`,
    productId: lot.productId,
    lotId: lot.lotId,
    lotCode: lot.lotCode,
    expiresAt: lot.expiresAt,
    quantity: input.quantity,
    unitPrice: input.unitPrice,
  })
}

/** DELETE /network/listings/:id. 409 LISTING_HAS_ORDERS enquanto há pedido esperando ou aceito */
export async function removeListing(id: string): Promise<void> {
  if (isLive("network")) return apiDelete(`/network/listings/${encodeURIComponent(id)}`)
  const open = (await demoState()).received.some(
    (o) => o.listingId === id && (o.status === "pending" || o.status === "accepted"),
  )
  if (open) {
    throw new ApiError(
      "conflict",
      409,
      "Este anúncio tem pedido esperando resposta ou para entregar. Resolva os pedidos antes de tirá-lo da vitrine.",
      "LISTING_HAS_ORDERS",
    )
  }
  await record({ t: "netOp", at: new Date().toISOString(), ref: id, op: "unlist" })
}

/** POST /network/orders. 409 OFFER_UNAVAILABLE quando a quantidade passou do disponível */
export async function placeOrder(input: { offerId: string; quantity: number }): Promise<string> {
  if (isLive("network")) return (await apiPost<{ id: string }>("/network/orders", input)).id
  const offer = (await demoState()).offers.find((o) => o.id === input.offerId)
  if (!offer || offer.available < input.quantity) {
    throw new ApiError(
      "conflict",
      409,
      offer && offer.available > 0
        ? `Esta oferta tem ${formatQuantity(offer.available, offer.unit)} disponíveis agora. Confira a quantidade.`
        : "Esta oferta acabou de esgotar. Volte à vitrine para ver as outras.",
      "OFFER_UNAVAILABLE",
    )
  }
  const id = `pedido-${Date.now()}`
  await record({ t: "order", at: new Date().toISOString(), id, offerId: offer.id, quantity: input.quantity })
  return id
}

/** DELETE /network/orders/:id: quem comprou cancela enquanto espera resposta (409 ORDER_NOT_PENDING) */
export async function cancelOrder(id: string): Promise<void> {
  if (isLive("network")) return apiDelete(`/network/orders/${encodeURIComponent(id)}`)
  if (!(await unrecord(id))) throw notPending()
}

/**
 * POST /network/orders/:id/accept, /decline e /deliver. Entregar lança, no
 * servidor, a SAÍDA do lote com motivo Venda (business-rules 10); no simulado,
 * pelo mesmo caminho da saída comum.
 */
export async function moveOrder(id: string, step: "accept" | "decline" | "deliver"): Promise<void> {
  if (isLive("network")) {
    await apiPost(`/network/orders/${encodeURIComponent(id)}/${step}`)
    return
  }
  const state = await demoState()
  const order = state.received.find((o) => o.id === id)
  if (!order || order.status !== (step === "deliver" ? "accepted" : "pending")) throw notPending()
  const listing = state.listings.find((l) => l.id === order.listingId)
  if (step === "accept" && listing && order.quantity > listing.available) {
    throw new ApiError(
      "conflict",
      409,
      `O anúncio tem ${formatQuantity(listing.available, listing.unit)} disponíveis. Recuse o pedido ou combine uma quantidade menor.`,
      "LISTING_QUANTITY_EXCEEDED",
    )
  }
  if (step === "deliver") {
    if (!listing) throw notPending()
    await registerExit({
      lotId: listing.lotId,
      quantity: order.quantity,
      reason: "sale",
      note: `Venda pela rede para ${order.pharmacy.tradeName}, pedido ${order.number}`,
    })
  }
  await record({ t: "netOp", at: new Date().toISOString(), ref: id, op: step })
}

function notPending(): ApiError {
  return new ApiError(
    "conflict",
    409,
    "Este pedido já teve resposta. Recarregue a página para ver a situação de agora.",
    "ORDER_NOT_PENDING",
  )
}

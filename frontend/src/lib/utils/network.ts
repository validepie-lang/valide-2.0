/**
 * Rede de farmácias (issue 079): preço sugerido, a vitrine e as mensagens.
 * Funções puras, para ter teste. O estado com o registro da demonstração
 * aplicado está em `network-state.ts`.
 *
 * O desconto é sugestão na tela (business-rules 10): quem grava o preço é
 * quem anuncia, e o servidor confere.
 */

import { daysUntil } from "./expiry.ts"
import { formatDate, formatMoney, formatQuantity } from "./format.ts"
import type { NetworkOffer, NetworkOrder, OfferSort } from "../types/index.ts"

/** Desconto sugerido sobre o custo, pelos dias que faltam (business-rules 10) */
const DISCOUNT_STEPS: { upTo: number; percent: number }[] = [
  { upTo: 15, percent: 50 },
  { upTo: 30, percent: 35 },
  { upTo: 60, percent: 20 },
  { upTo: Infinity, percent: 10 },
]

export function suggestedDiscount(daysLeft: number): number {
  return DISCOUNT_STEPS.find((step) => daysLeft <= step.upTo)?.percent ?? 10
}

/** Centavos por unidade, arredondado */
export function suggestedPrice(cost: number, daysLeft: number): number {
  return Math.round((cost * (100 - suggestedDiscount(daysLeft))) / 100)
}

/** Quanto o preço fica abaixo do custo de referência, em %; zero quando não fica */
export function discountPercent(unitPrice: number, referencePrice: number): number {
  if (referencePrice <= 0 || unitPrice >= referencePrice) return 0
  return Math.round((1 - unitPrice / referencePrice) * 100)
}

export const OFFER_SORTS: { value: OfferSort; label: string }[] = [
  { value: "expiry", label: "Vence antes" },
  { value: "discount", label: "Maior desconto" },
  { value: "distance", label: "Mais perto" },
]

export function parseOfferSort(value: string | undefined): OfferSort {
  return OFFER_SORTS.some((s) => s.value === value) ? (value as OfferSort) : "expiry"
}

/** Sem acento e em minúsculas: "dipirona" acha "Dipirona Sódica" */
function plain(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
}

/** A vitrine: só o que ainda dá para pedir e não venceu, com a busca e a ordem */
export function listOffers(
  offers: NetworkOffer[],
  { search = "", sort = "expiry" }: { search?: string; sort?: OfferSort },
): NetworkOffer[] {
  const query = plain(search.trim())
  const shown = offers.filter(
    (o) =>
      o.available > 0 &&
      o.expiryStatus !== "expired" &&
      (!query ||
        plain(`${o.productName} ${o.brand ?? ""} ${o.pharmacy.tradeName} ${o.pharmacy.district}`).includes(
          query,
        )),
  )
  const by: Record<OfferSort, (a: NetworkOffer, b: NetworkOffer) => number> = {
    expiry: (a, b) => a.expiresAt.localeCompare(b.expiresAt),
    discount: (a, b) =>
      discountPercent(b.unitPrice, b.referencePrice) - discountPercent(a.unitPrice, a.referencePrice),
    distance: (a, b) => a.pharmacy.distanceKm - b.pharmacy.distanceKm,
  }
  return [...shown].sort((a, b) => by[sort](a, b) || a.productName.localeCompare(b.productName))
}

/**
 * Quantidade inteira de 1 até `max`. `over`: a frase de quando passa do
 * máximo, que muda entre anunciar e pedir
 */
export function quantityError(typed: string, max: number, over: string): string | null {
  const value = Number(typed)
  if (!typed.trim() || !Number.isInteger(value) || value < 1) return `Informe a quantidade, de 1 a ${max}.`
  if (value > max) return `${over} Confira a quantidade.`
  return null
}

export function orderTotal(order: { quantity: number; unitPrice: number }): number {
  return order.quantity * order.unitPrice
}

/** "vence em 16 dias", para a janela de pôr à venda */
export function daysLeft(expiresAt: string, today?: Date): number {
  return daysUntil(new Date(expiresAt), today)
}

/**
 * A mensagem do WhatsApp para combinar entrega e pagamento, que ficam fora do
 * Valide (decisão do Marcus, 14/10). `company`: o nome da minha farmácia
 */
export function orderMessage(order: NetworkOrder, company: string): string {
  const item =
    `${formatQuantity(order.quantity, order.unit)} de ${order.productName}, lote ${order.lotCode}, ` +
    `validade ${formatDate(order.expiresAt)}, a ${formatMoney(order.unitPrice)} cada, ` +
    `total ${formatMoney(orderTotal(order))}`
  const opening =
    order.side === "received"
      ? `aceitamos o pedido ${order.number} pela rede Valide: ${item}.`
      : `sobre o pedido ${order.number} que fizemos pela rede Valide: ${item}.`
  return `Olá, ${order.pharmacy.tradeName}! Aqui é da ${company}. ${capitalize(opening)} Vamos combinar a entrega e o pagamento?`
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

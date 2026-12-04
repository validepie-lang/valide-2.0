"use server"

import { cancelOrder, createListing, moveOrder, removeListing } from "@/lib/services/network"
import { checkout, putInCart } from "@/lib/services/cart"
import { actionFailure, type ActionResult } from "@/lib/actions/result"

/**
 * Pontes das telas da rede para o servidor (issue 079). Não gravam nada:
 * repassam para os endpoints de `/network` (contrato v33, proposto).
 */

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() }
  } catch (cause) {
    return actionFailure(cause)
  }
}

export async function listLot(input: { lotId: string; quantity: number; unitPrice: number }) {
  return run(() => createListing(input))
}

export async function unlist(id: string) {
  return run(() => removeListing(id))
}

/** Carrinho (issue 080): põe, troca a quantidade ou, com zero, tira. Devolve quantos lotes tem */
export async function setInCart(offerId: string, quantity: number) {
  return run(() => putInCart(offerId, quantity))
}

/** Envia o carrinho, um pedido por lote */
export async function sendCart() {
  return run(() => checkout())
}

export async function cancelMyOrder(id: string) {
  return run(() => cancelOrder(id))
}

export async function answerOrder(id: string, step: "accept" | "decline" | "deliver") {
  return run(() => moveOrder(id, step))
}

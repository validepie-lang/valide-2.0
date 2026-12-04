import { cookies } from "next/headers"
import { getOffers, placeOrder } from "@/lib/services/network"
import { CART_COOKIE, cartView, parseCart, serializeCart, setCartItem, type CartView } from "@/lib/utils/cart"
import type { CartItem } from "@/lib/types"
import { privateCookie } from "@/lib/utils/cookie-options"

/**
 * O carrinho da rede (issue 080), num cookie do navegador. É estado da tela,
 * como um rascunho: o servidor do Pedro só recebe os pedidos, um por lote, no
 * envio (`POST /network/orders`, o mesmo do "Pedir" da 079). Gravar o cookie
 * só dentro de server action.
 */

const SEVEN_DAYS = 60 * 60 * 24 * 7

export async function getCart(): Promise<CartItem[]> {
  return parseCart((await cookies()).get(CART_COOKIE)?.value)
}

async function saveCart(cart: CartItem[]): Promise<void> {
  ;(await cookies()).set(CART_COOKIE, serializeCart(cart), privateCookie(SEVEN_DAYS))
}

/** O carrinho com as ofertas de agora: agrupado por farmácia, limitado ao disponível */
export async function getCartView(): Promise<CartView> {
  const [cart, offers] = await Promise.all([getCart(), getOffers()])
  return cartView(cart, offers)
}

/** Põe, troca a quantidade ou, com zero, tira */
export async function putInCart(offerId: string, quantity: number): Promise<number> {
  const cart = setCartItem(await getCart(), offerId, quantity)
  await saveCart(cart)
  return cart.length
}

/**
 * Envia o carrinho: um pedido por lote. O que o servidor recusar (esgotou no
 * meio do caminho) fica no carrinho, e a tela diz quantos foram
 */
export async function checkout(): Promise<{ sent: number; failed: string[] }> {
  const view = await getCartView()
  const kept: CartItem[] = []
  const failed: string[] = []
  let sent = 0
  for (const line of view.groups.flatMap((g) => g.lines)) {
    try {
      await placeOrder({ offerId: line.offerId, quantity: line.quantity })
      sent += 1
    } catch {
      kept.push({ offerId: line.offerId, quantity: line.asked })
      failed.push(line.offer?.productName ?? line.offerId)
    }
  }
  await saveCart(kept)
  return { sent, failed }
}

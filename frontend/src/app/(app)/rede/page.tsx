import { Store } from "lucide-react"
import { LinkButton } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { NetworkHeader } from "@/components/network/network-header"
import { OfferCard } from "@/components/network/offer-card"
import { AddToCartButton } from "@/components/network/add-to-cart"
import { OfferToolbar, offersHref } from "@/components/network/offer-toolbar"
import { getOffers } from "@/lib/services/network"
import { getCart } from "@/lib/services/cart"
import { getSession } from "@/lib/services/session"
import { formatNumber } from "@/lib/utils/format"
import { parseOfferSort } from "@/lib/utils/network"
import { canTradeOnNetwork, demoRole } from "@/lib/utils/permissions"

export const metadata = { title: "Rede" }

/**
 * Comprar (issue 079): a vitrine com os lotes que outras farmácias da rede
 * puseram à venda, como a vitrine do ShoreTrade (Behance, 4.675 curtidas).
 * Busca e ordem moram no endereço. Desde a 080, "Adicionar" põe no carrinho.
 */
export default async function RedePage({
  searchParams,
}: {
  searchParams: Promise<{ busca?: string; ordem?: string; cargo?: string }>
}) {
  const query = await searchParams
  const ordem = parseOfferSort(query.ordem)
  const busca = query.busca?.trim() || undefined
  const [offers, { user }, cart] = await Promise.all([
    getOffers({ search: busca, sort: ordem }),
    getSession(),
    getCart(),
  ])
  const inCart = new Map(cart.map((i) => [i.offerId, i.quantity]))
  const canTrade = canTradeOnNetwork(demoRole(query.cargo, user.role))

  return (
    <div>
      <NetworkHeader canTrade={canTrade} />
      <OfferToolbar busca={busca} ordem={ordem} cargo={query.cargo} />

      {offers.length > 0 ? (
        <>
          <p className="mt-5 text-label text-fg-muted" aria-live="polite">
            {formatNumber(offers.length)} {offers.length === 1 ? "lote à venda" : "lotes à venda"} na rede
            {busca ? ` com "${busca}"` : ""}
          </p>
          <ul className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {offers.map((offer) => (
              <li key={offer.id}>
                <OfferCard
                  offer={offer}
                  action={
                    canTrade ? (
                      <AddToCartButton offer={offer} inCart={inCart.get(offer.id) ?? 0} />
                    ) : undefined
                  }
                />
              </li>
            ))}
          </ul>
        </>
      ) : busca ? (
        <EmptyState
          icon={Store}
          align="start"
          title="Nenhum lote à venda com esse nome"
          description="Tente outra palavra, ou veja a vitrine inteira."
          action={
            <LinkButton href={offersHref({ ordem, cargo: query.cargo })} variant="secondary">
              Ver a vitrine inteira
            </LinkButton>
          }
        />
      ) : (
        <EmptyState
          icon={Store}
          align="start"
          title="Nenhum lote à venda na rede agora"
          description="Quando outra farmácia puser um lote à venda, ele aparece aqui."
          action={<LinkButton href="/rede/anuncios">Pôr um lote à venda</LinkButton>}
        />
      )}
    </div>
  )
}

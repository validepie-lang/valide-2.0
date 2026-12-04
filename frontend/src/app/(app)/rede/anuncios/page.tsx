import Link from "next/link"
import { Metric } from "@/components/ui/metric"
import { NetworkHeader } from "@/components/network/network-header"
import { ListableLots } from "@/components/network/listable-lots"
import { ListingList } from "@/components/network/listing-list"
import { getListableLots, getMyListings, getOrders } from "@/lib/services/network"
import { getSession } from "@/lib/services/session"
import { formatMoney, formatMoneyWhole, formatNumber } from "@/lib/utils/format"
import { recovered } from "@/lib/utils/network-state"
import { canTradeOnNetwork, demoRole } from "@/lib/utils/permissions"

export const metadata = { title: "Meus anúncios" }

/** Quantos lotes a lista mostra antes de "Ver os N lotes" */
const FIRST = 8

/**
 * Meus anúncios (issue 079), onde chega o cartão do Início. No topo, o que a
 * rede já representa em dinheiro; embaixo, os lotes que podem ir à venda, do
 * que vence antes, e o que já está na vitrine, como o "Selling" e o "Sold" do
 * ShoreTrade (Behance). `?produto=` vem do detalhe do produto.
 */
export default async function AnunciosPage({
  searchParams,
}: {
  searchParams: Promise<{ produto?: string; todos?: string; cargo?: string }>
}) {
  const query = await searchParams
  const [listings, lots, received, { user }] = await Promise.all([
    getMyListings(),
    getListableLots(query.produto),
    getOrders("received"),
    getSession(),
  ])
  const canTrade = canTradeOnNetwork(demoRole(query.cargo, user.role))
  const onSale = listings.reduce((total, l) => total + l.available * l.unitPrice, 0)
  const waiting = received.filter((o) => o.status === "pending").length
  const back = recovered(received)

  const whole = Boolean(query.todos || query.produto)
  const shown = whole ? lots : lots.slice(0, FIRST)
  const more = query.produto
    ? { href: "/rede/anuncios", label: "Ver os lotes de todos os produtos" }
    : !whole && lots.length > FIRST
      ? { href: "/rede/anuncios?todos=1", label: `Ver os ${formatNumber(lots.length)} lotes` }
      : undefined

  return (
    <div>
      <NetworkHeader canTrade={canTrade} />

      <section aria-label="Resumo da rede" className="mb-6 grid grid-cols-2 gap-5 sm:grid-cols-3">
        <Metric
          size="hero"
          className="col-span-2 sm:col-span-1"
          label="À venda na vitrine"
          value={formatMoneyWhole(onSale)}
          fullValue={formatMoney(onSale)}
          context={`em ${formatNumber(listings.length)} ${listings.length === 1 ? "anúncio" : "anúncios"}`}
        />
        <Metric
          label="Esperando sua resposta"
          value={formatNumber(waiting)}
          muted={waiting === 0}
          valueClassName="md:mt-2"
          context={
            <Link
              href="/rede/pedidos"
              className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline md:min-h-0"
            >
              Ver pedidos recebidos
            </Link>
          }
        />
        <Metric
          label="Já recuperado pela rede"
          value={formatMoneyWhole(back)}
          fullValue={formatMoney(back)}
          muted={back === 0}
          valueClassName="md:mt-2"
          context="em pedidos entregues"
        />
      </section>

      <div className="grid gap-5 lg:grid-cols-12 lg:items-start lg:gap-6">
        <section
          aria-labelledby="pode-vender"
          className="overflow-hidden rounded-md border border-line bg-surface shadow-card lg:col-span-7"
        >
          <div className="border-b border-line px-5 py-4 md:px-6">
            <h2 id="pode-vender" className="font-display text-section font-bold text-fg">
              {query.produto && lots[0] ? `Lotes de ${lots[0].productName}` : "Pode ir à venda"}
            </h2>
            <p className="mt-0.5 text-label text-fg-muted">
              Do que vence antes, com o preço sugerido: quanto mais perto do vencimento, maior o desconto.
            </p>
          </div>
          <ListableLots lots={shown} canTrade={canTrade} more={more} />
        </section>

        <section
          aria-labelledby="na-vitrine"
          className="overflow-hidden rounded-md border border-line bg-surface shadow-card lg:col-span-5"
        >
          <div className="border-b border-line px-5 py-4 md:px-6">
            <h2 id="na-vitrine" className="font-display text-section font-bold text-fg">
              Na vitrine
            </h2>
            <p className="mt-0.5 text-label text-fg-muted">O que outras farmácias veem e podem pedir.</p>
          </div>
          <ListingList listings={listings} canTrade={canTrade} />
        </section>
      </div>
    </div>
  )
}

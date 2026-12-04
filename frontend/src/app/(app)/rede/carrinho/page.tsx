import { ShoppingCart } from "lucide-react"
import { LinkButton } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { NoPermission } from "@/components/ui/no-permission"
import { NetworkHeader } from "@/components/network/network-header"
import { CartGroups, RemoveFromCart } from "@/components/network/cart-lines"
import { CartSummary } from "@/components/network/cart-summary"
import { getCartView } from "@/lib/services/cart"
import { getSession } from "@/lib/services/session"
import { formatQuantity } from "@/lib/utils/format"
import { canTradeOnNetwork, demoRole } from "@/lib/utils/permissions"

export const metadata = { title: "Carrinho" }

/**
 * O carrinho da rede (issue 080), como o checkout do Sprout (Behance, 1.397
 * curtidas): os lotes à esquerda, agrupados por farmácia; o resumo e um botão
 * só à direita. O que esgotou desde que entrou aparece embaixo e não vai.
 */
export default async function CarrinhoPage({ searchParams }: { searchParams: Promise<{ cargo?: string }> }) {
  const [query, view, { user }] = await Promise.all([searchParams, getCartView(), getSession()])
  const canTrade = canTradeOnNetwork(demoRole(query.cargo, user.role))

  if (!canTrade) {
    return (
      <div>
        <NetworkHeader canTrade={false} />
        <NoPermission what="Comprar pela rede" who="do Farmacêutico ou do Administrador" />
      </div>
    )
  }

  return (
    <div>
      <NetworkHeader canTrade showCart={false} />
      {view.count === 0 && view.gone.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          align="start"
          title="Seu carrinho está vazio"
          description="Na vitrine estão os lotes que outras farmácias da rede puseram à venda, com desconto."
          action={<LinkButton href="/rede">Ver a vitrine</LinkButton>}
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-12 lg:items-start lg:gap-6">
          <div className="flex min-w-0 flex-col gap-5 lg:col-span-8">
            {view.count > 0 ? <CartGroups groups={view.groups} /> : null}
            {view.gone.length > 0 ? (
              <section
                aria-labelledby="esgotados"
                className="rounded-md border border-line bg-surface px-5 py-4 shadow-card md:px-6"
              >
                <h2 id="esgotados" className="text-body font-semibold text-fg">
                  Esgotaram desde que você pôs no carrinho
                </h2>
                <ul className="mt-2 flex flex-col gap-1 text-label text-fg-muted">
                  {view.gone.map((line) => (
                    <li key={line.offerId} className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        {line.offer
                          ? `${line.offer.productName}, lote ${line.offer.lotCode} (${formatQuantity(line.asked, line.offer.unit)})`
                          : "Uma oferta que saiu da vitrine"}
                        . Não vai no envio.
                      </span>
                      <RemoveFromCart offerId={line.offerId} />
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
          {view.count > 0 ? (
            <div className="lg:sticky lg:top-6 lg:col-span-4">
              <CartSummary
                count={view.count}
                pharmacies={view.groups.length}
                total={view.total}
                saved={view.saved}
              />
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}

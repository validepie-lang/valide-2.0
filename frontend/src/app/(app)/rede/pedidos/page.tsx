import Link from "next/link"
import { Inbox } from "lucide-react"
import { LinkButton } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { NetworkHeader } from "@/components/network/network-header"
import { OrderActions } from "@/components/network/order-actions"
import { OrderRow } from "@/components/network/order-row"
import { getOrders } from "@/lib/services/network"
import { getSession } from "@/lib/services/session"
import { formatNumber } from "@/lib/utils/format"
import { canTradeOnNetwork, demoRole } from "@/lib/utils/permissions"
import type { NetworkOrder, NetworkOrderStatus } from "@/lib/types"

export const metadata = { title: "Pedidos recebidos" }

/** Na ordem de quem precisa de ação primeiro, como as abas Pending, In transit e Complete do ShoreTrade */
const GROUPS: { status: NetworkOrderStatus; title: string; hint: string }[] = [
  { status: "pending", title: "Esperando sua resposta", hint: "Aceitar reserva a quantidade no anúncio." },
  {
    status: "accepted",
    title: "Para entregar",
    hint: "Combine a entrega pelo WhatsApp. Marcar como entregue tira o lote do estoque como venda.",
  },
  { status: "delivered", title: "Entregues", hint: "Já saíram do estoque como venda." },
  { status: "declined", title: "Recusados", hint: "A quantidade voltou para a vitrine." },
]

/**
 * Pedidos recebidos (issue 079): o que outras farmácias pediram dos meus
 * anúncios, agrupado pelo que falta fazer.
 */
export default async function PedidosPage({ searchParams }: { searchParams: Promise<{ cargo?: string }> }) {
  const [query, orders, { user, company }] = await Promise.all([
    searchParams,
    getOrders("received"),
    getSession(),
  ])
  const canTrade = canTradeOnNetwork(demoRole(query.cargo, user.role))

  return (
    <div>
      <NetworkHeader canTrade={canTrade} />
      {orders.length === 0 ? (
        <EmptyState
          icon={Inbox}
          align="start"
          title="Nenhum pedido ainda"
          description="Quando outra farmácia pedir um lote seu, o pedido aparece aqui para você aceitar ou recusar."
          action={<LinkButton href="/rede/anuncios">Pôr um lote à venda</LinkButton>}
        />
      ) : (
        <div className="flex flex-col gap-5">
          {GROUPS.map((group) => {
            const list = orders.filter((o) => o.status === group.status)
            if (list.length === 0) return null
            return (
              <OrderGroup
                key={group.status}
                {...group}
                orders={list}
                render={(order) => (
                  <OrderRow
                    key={order.id}
                    order={order}
                    grouped
                    actions={
                      order.status === "delivered" ? (
                        <Link
                          href="/estoque/movimentacoes"
                          className="text-label font-medium text-primary underline-offset-4 hover:underline"
                        >
                          Ver a saída
                        </Link>
                      ) : canTrade ? (
                        <OrderActions order={order} company={company.tradeName} />
                      ) : undefined
                    }
                  />
                )}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}

function OrderGroup({
  status,
  title,
  hint,
  orders,
  render,
}: {
  status: NetworkOrderStatus
  title: string
  hint: string
  orders: NetworkOrder[]
  render: (order: NetworkOrder) => React.ReactNode
}) {
  return (
    <section
      aria-labelledby={`grupo-${status}`}
      className="overflow-hidden rounded-md border border-line bg-surface shadow-card"
    >
      <div className="border-b border-line px-5 py-4 md:px-6">
        <h2 id={`grupo-${status}`} className="font-display text-section font-bold text-fg">
          {title}{" "}
          <span className="font-sans text-body font-normal text-fg-muted tnum">
            {formatNumber(orders.length)}
          </span>
        </h2>
        <p className="mt-0.5 text-label text-fg-muted">{hint}</p>
      </div>
      <ul className="divide-y divide-line">{orders.map(render)}</ul>
    </section>
  )
}

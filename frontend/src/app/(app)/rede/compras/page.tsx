import { ShoppingBag } from "lucide-react"
import { LinkButton } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { SavedNote } from "@/components/ui/form-status"
import { NetworkHeader } from "@/components/network/network-header"
import { OrderActions } from "@/components/network/order-actions"
import { OrderRow } from "@/components/network/order-row"
import { getOrders } from "@/lib/services/network"
import { getSession } from "@/lib/services/session"
import { canTradeOnNetwork, demoRole } from "@/lib/utils/permissions"

export const metadata = { title: "Minhas compras" }

/**
 * Minhas compras (issue 079): os pedidos que a farmácia fez na vitrine, do
 * mais novo ao mais antigo, como "Orders" no app de quem compra do ShoreTrade.
 * `?pedido=` destaca o que acabou de ser enviado.
 */
export default async function ComprasPage({
  searchParams,
}: {
  searchParams: Promise<{ pedido?: string; enviados?: string; cargo?: string }>
}) {
  const [query, orders, { user, company }] = await Promise.all([
    searchParams,
    getOrders("placed"),
    getSession(),
  ])
  const canTrade = canTradeOnNetwork(demoRole(query.cargo, user.role))
  const sent = orders.find((o) => o.id === query.pedido)
  // Vindo do carrinho (issue 080): quantos pedidos acabaram de sair
  const fromCart = Number(query.enviados) || 0

  return (
    <div>
      <NetworkHeader canTrade={canTrade} />
      {sent ? (
        <SavedNote
          className="mb-4 text-body"
          message={`Pedido ${sent.number} enviado para ${sent.pharmacy.tradeName}. A resposta aparece aqui.`}
        />
      ) : fromCart > 0 ? (
        <SavedNote
          className="mb-4 text-body"
          message={`${fromCart === 1 ? "Pedido enviado" : `${fromCart} pedidos enviados`}. A resposta de cada farmácia aparece aqui.`}
        />
      ) : null}
      {orders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          align="start"
          title="Nenhuma compra pela rede ainda"
          description="Na vitrine estão os lotes que outras farmácias puseram à venda, com desconto."
          action={<LinkButton href="/rede">Ver a vitrine</LinkButton>}
        />
      ) : (
        <section
          aria-label="Compras pela rede"
          className="overflow-hidden rounded-md border border-line bg-surface shadow-card"
        >
          <ul className="divide-y divide-line">
            {orders.map((order, index) => (
              <OrderRow
                key={order.id}
                order={order}
                // Os que acabaram de sair do carrinho são os mais novos
                highlight={order.id === query.pedido || (fromCart > 0 && index < fromCart)}
                actions={canTrade ? <OrderActions order={order} company={company.tradeName} /> : undefined}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

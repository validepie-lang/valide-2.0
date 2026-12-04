import { Info } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import { TabsNav } from "@/components/ui/tabs-nav"
import { CartLink } from "@/components/network/cart-link"
import { getOrders } from "@/lib/services/network"

/**
 * Cabeçalho e abas da rede (issue 079). As abas são rotas, como no Estoque;
 * "Pedidos recebidos" diz quantos esperam resposta. O Balconista vê tudo, sem
 * os botões, e esta linha diz quem faz (business-rules 10).
 */
export async function NetworkHeader({
  canTrade,
  actions,
  showCart = true,
}: {
  canTrade: boolean
  actions?: React.ReactNode
  /** false na própria página do carrinho */
  showCart?: boolean
}) {
  const waiting = (await getOrders("received")).filter((o) => o.status === "pending").length
  return (
    <>
      <PageHeader
        title="Rede de farmácias"
        description="Venda para outras farmácias o lote que vai vencer, e compre delas com desconto."
        // O carrinho (issue 080) fica à vista em todas as abas, para quem compra
        actions={actions ?? (canTrade && showCart ? <CartLink /> : undefined)}
      />
      <TabsNav
        label="Seções da rede"
        className="mb-6"
        items={[
          { href: "/rede", label: "Comprar" },
          { href: "/rede/anuncios", label: "Meus anúncios" },
          { href: "/rede/pedidos", label: waiting ? `Pedidos recebidos (${waiting})` : "Pedidos recebidos" },
          { href: "/rede/compras", label: "Minhas compras" },
        ]}
      />
      {canTrade ? null : (
        <p className="-mt-2 mb-5 flex items-start gap-2 text-label text-fg-muted">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          Quem anuncia, compra e responde pedidos é o Farmacêutico ou o Administrador.
        </p>
      )}
    </>
  )
}

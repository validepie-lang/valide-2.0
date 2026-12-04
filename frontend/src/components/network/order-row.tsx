import { OrderStatus } from "@/components/network/order-status"
import { formatEventTime, formatMoney, formatQuantity } from "@/lib/utils/format"
import { orderTotal } from "@/lib/utils/network"
import { cn } from "@/lib/utils/cn"
import type { NetworkOrder } from "@/lib/types"

/**
 * Um pedido da rede (issue 079), recebido ou feito, na linha do Ctrl Panel
 * (Behance, issue 041): quem, o quê, o total e a situação, com as ações na
 * própria linha. `highlight`: o pedido que acabou de ser enviado.
 *
 * Na tela grande é uma grade de colunas fixas, para o total e as ações
 * alinharem de uma linha para a outra e de um grupo para o outro. Nos pedidos
 * recebidos o grupo já diz a situação, então o selo não se repete (`grouped`).
 */
export function OrderRow({
  order,
  actions,
  highlight,
  grouped,
}: {
  order: NetworkOrder
  actions?: React.ReactNode
  highlight?: boolean
  grouped?: boolean
}) {
  return (
    <li
      id={`pedido-${order.id}`}
      className={cn(
        "flex flex-col gap-3 px-5 py-4 md:px-6 lg:grid lg:items-center lg:gap-6",
        grouped ? "lg:grid-cols-[minmax(0,1fr)_9rem_27rem]" : "lg:grid-cols-[minmax(0,1fr)_9rem_11rem_15rem]",
        highlight && "bg-primary-soft",
      )}
    >
      <div className="min-w-0">
        <p className="text-label text-fg-muted">
          Pedido <span className="tnum">{order.number}</span> · {formatEventTime(order.createdAt)}
        </p>
        <p className="mt-1 text-body font-semibold text-fg">
          {order.pharmacy.tradeName}
          <span className="font-normal text-fg-muted"> · {order.pharmacy.district}</span>
        </p>
        <p className="mt-0.5 text-label text-fg-muted">
          <span className="tnum">{formatQuantity(order.quantity, order.unit)}</span> de {order.productName} ·
          Lote {order.lotCode}
        </p>
      </div>
      <div className="flex items-center justify-between gap-4 lg:contents">
        <p className="text-label whitespace-nowrap text-fg-muted lg:text-right">
          <span className="block text-body font-semibold text-fg tnum">{formatMoney(orderTotal(order))}</span>
          <span className="tnum">{formatMoney(order.unitPrice)}</span> por {order.unit}
        </p>
        {grouped ? null : (
          <div>
            <OrderStatus status={order.status} />
          </div>
        )}
      </div>
      <div className="lg:flex lg:justify-end">{actions}</div>
    </li>
  )
}

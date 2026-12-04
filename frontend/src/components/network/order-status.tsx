import { Check, Hourglass, PackageCheck, X, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils/cn"
import { ORDER_STATUS_LABEL, type NetworkOrderStatus } from "@/lib/types"

const STYLE: Record<NetworkOrderStatus, { box: string; Icon: LucideIcon }> = {
  pending: { box: "bg-sunken text-fg", Icon: Hourglass },
  accepted: { box: "bg-primary-soft text-fg", Icon: Check },
  delivered: { box: "bg-sunken text-fg-muted", Icon: PackageCheck },
  declined: { box: "bg-sunken text-fg-muted", Icon: X },
}

/**
 * Situação do pedido (issue 079), em selo como no Medical marketplace
 * (Behance). Neutro, e o aceito na cor da marca: verde, âmbar e vermelho são
 * de validade. Ícone e rótulo sempre juntos.
 */
export function OrderStatus({ status, className }: { status: NetworkOrderStatus; className?: string }) {
  const { box, Icon } = STYLE[status]
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-pill px-2.5 text-label font-semibold whitespace-nowrap",
        box,
        className,
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden />
      {ORDER_STATUS_LABEL[status]}
    </span>
  )
}

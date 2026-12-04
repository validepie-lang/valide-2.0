import { StatusChip } from "@/components/ui/status-chip"
import { daysUntil, type ExpiryStatus } from "@/lib/utils/expiry"
import { formatDate, formatExpiryDistance } from "@/lib/utils/format"
import { cn } from "@/lib/utils/cn"

/** Chip de validade, a data como na embalagem e quanto falta, na cor do estado como no estoque */
export function ExpiryLine({
  status,
  expiresAt,
  className,
}: {
  status: ExpiryStatus
  expiresAt: string
  className?: string
}) {
  return (
    <p className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-label", className)}>
      <StatusChip status={status} size="sm" />
      <span className="text-fg tnum">{formatDate(expiresAt)}</span>
      <span className={status === "soon" ? "font-semibold text-status-soon-fg" : "text-fg-muted"}>
        {formatExpiryDistance(daysUntil(new Date(expiresAt)))}
      </span>
    </p>
  )
}

import Link from "next/link"
import { ProductArt } from "@/components/network/product-art"
import { ArrowRight, CalendarDays, PackageX } from "lucide-react"
import { LinkButton } from "@/components/ui/button"
import { columnName } from "@/components/dashboard/expiry-timeline-bars"
import { cn } from "@/lib/utils/cn"
import { daysUntil } from "@/lib/utils/expiry"
import type { TimelineColumn } from "@/lib/utils/expiry-timeline"
import {
  formatDate,
  formatExpiryDistance,
  formatMoney,
  formatNumber,
  formatQuantity,
} from "@/lib/utils/format"
import type { CalendarLot, ExpiryStatus } from "@/lib/types"

/** Até seis linhas: três por coluna na tela grande. O resto, pelo link */
const SHOWN = 6

const TONE: Record<ExpiryStatus, { bar: string; ink: string }> = {
  expired: { bar: "bg-status-expired", ink: "text-status-expired-fg" },
  soon: { bar: "bg-status-soon", ink: "text-status-soon-fg" },
  ok: { bar: "bg-status-ok", ink: "text-fg-muted" },
  unknown: { bar: "bg-status-unknown", ink: "text-fg-muted" },
}

const lotsText = (n: number) => `${formatNumber(n)} ${n === 1 ? "lote" : "lotes"}`

/**
 * Os lotes da coluna escolhida na linha do tempo (issue 077), com o custo de
 * cada um, e a ação que cabe: retirar os vencidos, ou ver a semana no
 * calendário. Duas colunas na tela grande, para a linha não se esticar pela
 * largura toda; o nome do produto quebra, nunca é cortado.
 */
export function ExpiryTimelineLots({ column, lots }: { column: TimelineColumn; lots: CalendarLot[] }) {
  const expired = column.kind === "expired"
  const more = column.lotCount - Math.min(lots.length, SHOWN)
  const calendarHref = `/estoque/calendario?mes=${column.from?.slice(0, 7)}&dia=${column.from}`
  const href = expired ? "/estoque/retirar-vencidos" : calendarHref

  return (
    <div className="border-t border-line">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 md:px-7">
        {/* Nome e valor já estão no topo do cartão; aqui, a ordem da lista */}
        <h3 className="text-body text-fg">
          <span className="font-semibold tnum">{lotsText(column.lotCount)}</span>
          <span className="text-fg-muted">
            {column.lotCount > 1
              ? expired
                ? ", do que venceu há mais tempo"
                : ", do que vence primeiro"
              : ""}
          </span>
          <span className="sr-only"> em {columnName(column)}</span>
        </h3>
        {column.lotCount > 0 ? (
          <LinkButton href={href} variant="secondary" size="sm">
            {expired ? (
              <>
                <PackageX className="size-4" aria-hidden />
                Retirar {column.lotCount === 1 ? "o vencido" : `os ${formatNumber(column.lotCount)}`}
              </>
            ) : (
              <>
                <CalendarDays className="size-4" aria-hidden />
                Ver no calendário
              </>
            )}
          </LinkButton>
        ) : null}
      </div>

      {lots.length === 0 ? (
        <p className="px-5 pb-6 text-body text-fg-muted md:px-7">
          {expired ? "Nenhum lote vencido. Nada para retirar hoje." : "Nenhum lote vence nesta semana."}
        </p>
      ) : (
        // Sem o link de "mais", a última linha encosta na borda do cartão, sem fazer borda dupla
        <ul className={cn("grid border-t border-line lg:grid-cols-2", more <= 0 && "-mb-px")}>
          {lots.slice(0, SHOWN).map((lot) => {
            const t = TONE[lot.status]
            return (
              <li key={lot.lotId} className="border-b border-line lg:odd:border-r">
                <Link
                  href={`/estoque/${lot.productId}`}
                  className="flex items-stretch gap-3.5 px-5 py-3.5 transition-colors hover:bg-primary-soft focus-visible:-outline-offset-2 md:px-7"
                >
                  <span aria-hidden className={cn("w-1 shrink-0 rounded-pill", t.bar)} />
                  <ProductArt
                    name={lot.productName}
                    photoUrl={lot.photoUrl}
                    size="xs"
                    className="self-center"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-body font-semibold text-fg">{lot.productName}</span>
                    <span className="mt-0.5 block text-label text-fg-muted">
                      Lote {lot.lotCode} ·{" "}
                      <span className="tnum">{formatQuantity(lot.quantity, lot.unit)}</span>
                      {" · "}
                      <span className="tnum">{formatMoney(lot.value)}</span>
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-label font-semibold text-fg tnum">
                      {formatDate(lot.expiresAt)}
                    </span>
                    <span className={cn("mt-0.5 block text-label font-semibold", t.ink)}>
                      {formatExpiryDistance(daysUntil(new Date(lot.expiresAt)))}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}

      {more > 0 ? (
        <Link
          href={href}
          className="flex min-h-11 items-center justify-end gap-1.5 px-5 py-3 text-label font-semibold text-accent underline-offset-4 hover:underline md:px-7"
        >
          {expired ? `Ver os ${lotsText(column.lotCount)} vencidos` : `Mais ${lotsText(more)} no calendário`}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      ) : null}
    </div>
  )
}

import { ExpiryTimelineBars, columnName } from "@/components/dashboard/expiry-timeline-bars"
import { ExpiryTimelineLots } from "@/components/dashboard/expiry-timeline-lots"
import { crossesWindow, type TimelineColumn } from "@/lib/utils/expiry-timeline"
import { formatMoney, formatMoneyWhole, formatNumber } from "@/lib/utils/format"
import type { CalendarLot } from "@/lib/types"

function Legend({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className={`size-2.5 rounded-[3px] ${className}`} />
      {children}
    </span>
  )
}

/**
 * Linha do tempo de vencimentos do Início (issue 077). Junta o que eram três
 * blocos soltos (gráfico por semana, "Retirar da prateleira" e a tabela dos
 * próximos 30 dias) num cartão só, numa unidade só: lotes.
 *
 * No topo, como no Holo AI e no Inventra (Behance), o número da coluna
 * escolhida: quanto custam os lotes dela e quantos são. Cada coluna tem o seu
 * valor (pedido do Marcus em 14/10): clicar troca o número, a lista e o
 * endereço. Até 14/10 o topo mostrava o total dos 30 dias, que parecia um
 * segundo "valor em risco" ao lado do cartão de cima. Embaixo, as colunas e a
 * lista da escolhida (o gráfico como filtro, do Ctrl Panel).
 */
export function ExpiryTimeline({
  columns,
  selected,
  lots,
  threshold,
  hrefFor,
}: {
  columns: TimelineColumn[]
  selected: TimelineColumn
  lots: CalendarLot[]
  threshold: number
  hrefFor: (key: string) => string
}) {
  return (
    <section
      aria-labelledby="linha-do-tempo"
      className="min-w-0 rounded-md border border-line bg-surface shadow-card"
    >
      <div className="flex flex-col gap-5 p-5 md:p-7">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          {/* Muda a cada coluna escolhida: o leitor de tela ouve o novo valor */}
          <div aria-live="polite">
            <h2 id="linha-do-tempo" className="text-label font-semibold text-fg-muted">
              {selected.kind === "expired" ? "Vencidos, para retirar" : columnName(selected)}
            </h2>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span
                className="font-display text-display-sm font-bold text-fg tnum md:text-display"
                title={formatMoney(selected.value)}
              >
                {formatMoneyWhole(selected.value)}
              </span>
              <span className="text-body text-fg-muted">
                em <span className="tnum">{formatNumber(selected.lotCount)}</span>{" "}
                {selected.lotCount === 1 ? "lote" : "lotes"}, a preço de custo
              </span>
            </p>
            {/* A semana que atravessa os 30 dias: quanto dela entra no valor em risco */}
            {crossesWindow(selected) ? (
              <p className="mt-1 text-label text-fg-muted">
                <span className="font-semibold text-fg tnum">{formatMoneyWhole(selected.soonValue)}</span>{" "}
                vencem dentro dos {threshold} dias e entram no valor em risco; o resto vence depois.
              </p>
            ) : null}
          </div>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-label text-fg-muted">
            <Legend className="bg-status-expired">Vencido</Legend>
            <Legend className="bg-chart-soon">Dentro dos {threshold} dias</Legend>
            <Legend className="bg-chart-base">Depois</Legend>
          </p>
        </div>

        <ExpiryTimelineBars columns={columns} selectedKey={selected.key} hrefFor={hrefFor} />
      </div>

      <ExpiryTimelineLots column={selected} lots={lots} />
    </section>
  )
}

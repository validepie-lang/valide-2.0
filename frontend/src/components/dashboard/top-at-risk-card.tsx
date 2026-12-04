import Link from "next/link"
import { ArrowRight, TrendingDown } from "lucide-react"
import { LinkButton } from "@/components/ui/button"
import { formatMoney, formatMoneyWhole, formatNumber, formatQuantity } from "@/lib/utils/format"
import { cn } from "@/lib/utils/cn"
import type { TopAtRiskItem } from "@/lib/types"

/**
 * Os produtos com mais dinheiro parado em vencido e a vencer. É a lista de
 * prioridade: o primeiro é o que mais custa para a farmácia se não for
 * resolvido hoje. Cada linha divide o valor entre o que já venceu (perda
 * iminente) e o que ainda dá para vender ou liquidar.
 */
export function TopAtRiskCard({ items, className }: { items: TopAtRiskItem[]; className?: string }) {
  const total = items.reduce((sum, i) => sum + i.atRiskValue, 0)

  return (
    <section
      aria-labelledby="top-em-risco"
      className={cn("flex min-w-0 flex-col rounded-md border border-line bg-surface p-5 shadow-card md:p-6", className)}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-md bg-status-expired-tint text-status-expired-fg" aria-hidden>
            <TrendingDown className="size-4" />
          </span>
          <div>
            <h2 id="top-em-risco" className="text-label font-semibold text-fg">
              O que mais custa em risco
            </h2>
            <p className="text-micro text-fg-muted">
              {items.length > 0
                ? `${formatNumber(items.length)} produtos somam ${formatMoneyWhole(total)} em risco`
                : "Nenhum produto vencido ou a vencer"}
            </p>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="mt-5 text-body text-fg-muted">Nenhum valor parado em vencido ou a vencer agora.</p>
      ) : (
        <ul className="mt-4 flex flex-col divide-y divide-line">
          {items.map((item, index) => {
            const expiredShare = item.atRiskValue > 0 ? (item.expiredValue / item.atRiskValue) * 100 : 0
            return (
              <li key={item.productId} className="py-3">
                <Link
                  href={`/estoque/${item.productId}`}
                  className="group block transition-colors"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="shrink-0 text-micro font-bold text-fg-muted tnum">{index + 1}.</span>
                      <span className="min-w-0 truncate text-body font-semibold text-fg group-hover:text-accent">
                        {item.productName}
                      </span>
                    </span>
                    <span
                      className="shrink-0 text-body font-bold text-fg tnum"
                      title={formatMoney(item.atRiskValue)}
                    >
                      {formatMoneyWhole(item.atRiskValue)}
                    </span>
                  </div>
                  {item.folderName ? (
                    <p className="mt-0.5 truncate text-micro text-fg-muted">{item.folderName}</p>
                  ) : null}
                  <div
                    aria-hidden
                    className="mt-2 flex h-1.5 gap-[3px] overflow-hidden rounded-pill bg-line"
                    title={`${formatMoneyWhole(item.expiredValue)} vencidos, ${formatMoneyWhole(item.soonValue)} a vencer`}
                  >
                    <span className="bg-status-expired" style={{ width: `${expiredShare}%` }} />
                    <span className="flex-1 bg-status-soon" />
                  </div>
                  <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-micro text-fg-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <span aria-hidden className="size-1.5 rounded-pill bg-status-expired" />
                      <span className="tnum">{formatMoneyWhole(item.expiredValue)}</span> vencidos
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span aria-hidden className="size-1.5 rounded-pill bg-status-soon" />
                      <span className="tnum">{formatMoneyWhole(item.soonValue)}</span> a vencer
                    </span>
                    <span className="tnum">{formatQuantity(item.quantity, item.unit)}</span>
                  </p>
                </Link>
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-auto pt-4">
        <LinkButton href="/estoque?status=expired,soon" variant="secondary" size="sm">
          Ver produtos em risco
          <ArrowRight className="size-4" aria-hidden />
        </LinkButton>
      </div>
    </section>
  )
}

import { Wallet } from "lucide-react"
import { formatMoney, formatMoneyWhole } from "@/lib/utils/format"
import { cn } from "@/lib/utils/cn"

/**
 * Valor total do estoque ativo, a custo de aquisição. É o patrimônio em
 * prateleira: contrabalança o "valor em risco" e mostra quanto do estoque está
 * saudável. O percentual em risco ajuda a ler os dois números de uma vez.
 */
export function StockValueCard({
  stockValue,
  valueAtRisk,
  className,
}: {
  stockValue: number
  valueAtRisk: number
  className?: string
}) {
  const atRiskShare = stockValue > 0 ? (valueAtRisk / stockValue) * 100 : 0
  const healthyShare = 100 - atRiskShare

  return (
    <section
      aria-labelledby="valor-do-estoque"
      className={cn("flex flex-col gap-4 rounded-md border border-line bg-surface p-5 shadow-card md:p-6", className)}
    >
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 place-items-center rounded-md bg-primary-soft text-accent" aria-hidden>
          <Wallet className="size-4" />
        </span>
        <div>
          <h2 id="valor-do-estoque" className="text-label font-semibold text-fg">
            Valor em estoque
          </h2>
          <p className="text-micro text-fg-muted">Custo de aquisição de tudo que há na prateleira</p>
        </div>
      </div>

      <p
        className="font-display text-[2.25rem] leading-none font-extrabold tracking-tight text-fg md:text-[2.75rem]"
        title={formatMoney(stockValue)}
      >
        {formatMoneyWhole(stockValue)}
      </p>

      {stockValue > 0 ? (
        <div>
          <div aria-hidden className="flex h-2.5 gap-[3px] overflow-hidden rounded-pill">
            <span className="bg-status-expired" style={{ width: `${atRiskShare}%` }} />
            <span className="flex-1 bg-status-ok" style={{ width: `${healthyShare}%` }} />
          </div>
          <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-label text-fg-muted">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="size-2 rounded-pill bg-status-ok" />
              <span className="tnum">{formatMoneyWhole(stockValue - valueAtRisk)}</span> no prazo
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="size-2 rounded-pill bg-status-expired" />
              <span className="tnum">{atRiskShare.toFixed(0)}%</span> em risco
            </span>
          </p>
        </div>
      ) : null}
    </section>
  )
}

import Link from "next/link"
import { ArrowRight, AlertTriangle } from "lucide-react"
import { LinkButton } from "@/components/ui/button"
import { formatMoney, formatNumber, formatQuantity } from "@/lib/utils/format"
import { cn } from "@/lib/utils/cn"
import type { LowStockItem } from "@/lib/types"

/**
 * Produtos com saldo abaixo do estoque mínimo cadastrado. O deficit (quanto
 * falta para chegar no mínimo) ordena a lista: o mais crítico primeiro. Cada
 * linha mostra saldo atual, mínimo e o valor de reposição sugerida (deficit ×
 * custo), para a compra já sair com o valor.
 */
export function LowStockCard({ items, className }: { items: LowStockItem[]; className?: string }) {
  return (
    <section
      aria-labelledby="estoque-baixo"
      className={cn("flex min-w-0 flex-col rounded-md border border-line bg-surface p-5 shadow-card md:p-6", className)}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-md bg-status-soon-tint text-status-soon-fg" aria-hidden>
            <AlertTriangle className="size-4" />
          </span>
          <div>
            <h2 id="estoque-baixo" className="text-label font-semibold text-fg">
              Estoque baixo
            </h2>
            <p className="text-micro text-fg-muted">
              {items.length > 0
                ? `${formatNumber(items.length)} ${items.length === 1 ? "produto abaixo" : "produtos abaixo"} do mínimo`
                : "Nenhum produto abaixo do mínimo"}
            </p>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="mt-5 text-body text-fg-muted">
          Todos os produtos com estoque mínimo cadastrado estão dentro do nível seguro.
        </p>
      ) : (
        <ul className="mt-4 flex flex-col divide-y divide-line">
          {items.map((item) => {
            const fill = Math.min(100, (item.quantity / item.minStock) * 100)
            return (
              <li key={item.productId} className="py-3">
                <Link
                  href={`/estoque/${item.productId}`}
                  className="group block transition-colors hover:text-accent"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate text-body font-semibold text-fg group-hover:text-accent">
                      {item.productName}
                    </span>
                    <span className="shrink-0 text-label font-semibold text-status-soon-fg tnum">
                      −{formatNumber(item.deficit)} {item.unit}
                    </span>
                  </div>
                  {item.folderName ? (
                    <p className="mt-0.5 truncate text-micro text-fg-muted">{item.folderName}</p>
                  ) : null}
                  <div className="mt-2 flex items-center gap-3">
                    <div
                      aria-hidden
                      className="h-1.5 flex-1 overflow-hidden rounded-pill bg-line"
                      title={`${formatQuantity(item.quantity, item.unit)} de ${formatQuantity(item.minStock, item.unit)}`}
                    >
                      <span className="block h-full rounded-pill bg-status-soon" style={{ width: `${fill}%` }} />
                    </div>
                    <span className="shrink-0 text-micro text-fg-muted tnum">
                      {formatQuantity(item.quantity, item.unit)}{" "}
                      <span className="text-fg-muted">/ {formatNumber(item.minStock)}</span>
                    </span>
                  </div>
                  <p className="mt-1.5 text-micro text-fg-muted">
                    Repor <span className="tnum font-semibold text-fg">{formatMoney(item.deficit * item.acquisitionCost)}</span>{" "}
                    a custo
                  </p>
                </Link>
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-auto pt-4">
        <LinkButton href="/estoque?abaixoMinimo=true" variant="secondary" size="sm">
          Ver todos
          <ArrowRight className="size-4" aria-hidden />
        </LinkButton>
      </div>
    </section>
  )
}

import Link from "next/link"
import { cn } from "@/lib/utils/cn"
import { barHeights, type TimelineColumn } from "@/lib/utils/expiry-timeline"
import { formatAxisDay, formatMoneyWhole, formatNumber } from "@/lib/utils/format"

const lots = (n: number) => `${formatNumber(n)} ${n === 1 ? "lote" : "lotes"}`

/** "Semana de 15 a 21/10", para o leitor de tela e o título da lista */
export function columnName(column: TimelineColumn): string {
  if (column.kind === "expired") return "Vencidos"
  const [, fm, fd] = column.from!.split("-")
  const [, tm, td] = column.to.split("-")
  return fm === tm ? `Semana de ${fd} a ${td}/${tm}` : `Semana de ${fd}/${fm} a ${td}/${tm}`
}

/**
 * As colunas da linha do tempo (issue 077): Vencidos e as 8 semanas, cada uma
 * num trilho da altura toda, como as barras do MediLab (Behance). Embaixo, a
 * parte que já está na janela de A vencer, em âmbar (em vermelho nos
 * vencidos); em cima, a que vence depois, na base neutra.
 *
 * Cada coluna é um link (`?prazo=`): escolhe a lista embaixo sem JavaScript,
 * pelo teclado, e o voltar do navegador desfaz. A escolhida tem a coluna com
 * fundo na cor da marca e o número numa pílula, como o destaque do Holo AI.
 */
export function ExpiryTimelineBars({
  columns,
  selectedKey,
  hrefFor,
}: {
  columns: TimelineColumn[]
  selectedKey: string
  hrefFor: (key: string) => string
}) {
  const max = Math.max(0, ...columns.map((c) => c.lotCount))

  return (
    // No celular as colunas rolam dentro do cartão, cada uma com alvo de 44px
    <nav aria-label="Escolher o prazo" className="relative -mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
      <ul className="grid min-w-[34rem] grid-cols-9 gap-1.5 md:min-w-0 md:gap-3">
        {columns.map((column) => {
          const selected = column.key === selectedKey
          const { soon, later } = barHeights(column, max)
          const expired = column.kind === "expired"
          return (
            <li
              key={column.key}
              className={cn(expired && "mr-1.5 border-r border-dashed border-line pr-1.5 md:mr-0 md:pr-3")}
            >
              <Link
                href={hrefFor(column.key)}
                scroll={false}
                aria-current={selected ? "true" : undefined}
                className={cn(
                  "group flex min-w-11 flex-col items-center gap-2 rounded-md px-1 py-2 transition-colors focus-visible:outline-offset-2",
                  // A escolhida ganha a coluna inteira na cor da marca: a barra cheia esconderia um contorno
                  selected ? "bg-primary-soft" : "hover:bg-sunken",
                )}
              >
                <span
                  className={cn(
                    "rounded-pill px-2 py-0.5 text-label font-semibold tnum",
                    selected ? "bg-primary text-primary-fg" : "text-fg-muted group-hover:text-fg",
                  )}
                >
                  {formatNumber(column.lotCount)}
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "relative flex h-32 w-full max-w-14 flex-col-reverse overflow-hidden rounded-sm transition-colors md:h-40",
                    selected ? "bg-surface" : "bg-sunken group-hover:bg-surface",
                  )}
                >
                  <span
                    className={expired ? "bg-status-expired" : "bg-chart-soon"}
                    style={{ height: `${soon}%` }}
                  />
                  <span className="bg-chart-base" style={{ height: `${later}%` }} />
                </span>
                <span className="flex flex-col items-center gap-0.5 text-center">
                  <span
                    className={cn(
                      "text-label whitespace-nowrap",
                      selected ? "font-semibold text-fg" : "text-fg-muted group-hover:text-fg",
                    )}
                  >
                    {expired ? "Vencidos" : formatAxisDay(`${column.from}T12:00:00Z`)}
                  </span>
                  {/* Cada coluna com o seu valor, em reais inteiros como todo indicador */}
                  <span
                    className={cn(
                      "text-micro whitespace-nowrap tnum",
                      selected ? "font-semibold text-fg" : "text-fg-muted",
                    )}
                  >
                    {formatMoneyWhole(column.value)}
                  </span>
                </span>
                {/* O nome vem do texto visível (WCAG 2.5.3); isto só diz o que o número é */}
                <span className="sr-only">
                  , {columnName(column)}: {lots(column.lotCount)}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

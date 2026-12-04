import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { LinkButton } from "@/components/ui/button"
import { ProductArt } from "@/components/network/product-art"
import { formatExpiryDistance, formatMoney, formatNumber } from "@/lib/utils/format"
import { daysLeft, suggestedDiscount, suggestedPrice } from "@/lib/utils/network"
import { cn } from "@/lib/utils/cn"
import type { ListableLot } from "@/lib/types"

/**
 * O cartão escuro do Início. Na issue 067 era a foto de uma farmacêutica na
 * prateleira levando à Ajuda; na 079 passou a levar à rede; na 080 a foto saiu
 * ("não tem nada a ver com e-commerce", Marcus, 14/10) e o cartão virou uma
 * prévia da vitrine com os lotes da própria farmácia que vencem antes e podem
 * ir à venda: o desenho do produto, o preço sugerido e o desconto, como os
 * cartões pequenos do Sprout (Behance).
 *
 * `lots`: os que podem ir à venda, do que vence antes (`GET /network/listable-lots`).
 */
export function ShelfTipCard({ lots, className }: { lots: ListableLot[]; className?: string }) {
  const first = lots.slice(0, 3)
  return (
    <section
      aria-labelledby="venda-na-rede"
      className={cn("flex min-w-0 flex-col rounded-md bg-rail p-5 text-rail-fg shadow-card md:p-6", className)}
    >
      <h2 id="venda-na-rede" className="font-display text-section font-bold">
        Venda o que vai vencer
      </h2>
      <p className="mt-1 text-label text-rail-muted">
        {lots.length > 0
          ? `${formatNumber(lots.length)} ${lots.length === 1 ? "lote seu pode" : "lotes seus podem"} ir para a vitrine da rede. Os que vencem antes:`
          : "Nenhum lote seu perto de vencer agora. Veja o que as outras farmácias vendem."}
      </p>

      {first.length > 0 ? (
        <ul className="mt-4 flex flex-col divide-y divide-rail-line">
          {first.map((lot) => {
            const days = daysLeft(lot.expiresAt)
            return (
              <li key={lot.lotId} className="flex items-center gap-3 py-2.5">
                <ProductArt name={lot.productName} photoUrl={lot.photoUrl} size="xs" />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/estoque/${lot.productId}`}
                    // no celular a área de toque cresce para os lados da linha (44px) sem mudar o espaçamento
                    className="block truncate text-label font-semibold text-rail-fg underline-offset-4 hover:underline max-md:-my-3.5 max-md:py-3.5"
                  >
                    {lot.productName}
                  </Link>
                  <p className="text-label text-rail-muted">{formatExpiryDistance(days)}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-label font-semibold text-rail-fg tnum">
                    {formatMoney(suggestedPrice(lot.cost, days))}
                  </p>
                  <span className="rounded-pill bg-signature px-1.5 text-micro font-bold text-signature-fg tnum">
                    −{suggestedDiscount(days)}%
                  </span>
                </div>
              </li>
            )
          })}
        </ul>
      ) : null}

      <div className="mt-auto pt-4">
        <LinkButton href={lots.length > 0 ? "/rede/anuncios" : "/rede"} variant="inverse" size="sm">
          {lots.length > 0 ? "Pôr à venda" : "Ver a vitrine"}
          <ArrowRight className="size-4" aria-hidden />
        </LinkButton>
      </div>
    </section>
  )
}

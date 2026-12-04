import { discountPercent } from "@/lib/utils/network"
import { formatMoney } from "@/lib/utils/format"
import { cn } from "@/lib/utils/cn"
import type { ProductUnit } from "@/lib/types"

/**
 * Preço da oferta, como no cartão do ShoreTrade (Behance): o preço por unidade
 * grande; embaixo, o custo de referência riscado e quanto fica abaixo dele.
 * O desconto vai na cor da marca, nunca em verde: verde é No prazo.
 */
export function PriceTag({
  unitPrice,
  referencePrice,
  unit,
  showDiscount = true,
  className,
}: {
  unitPrice: number
  referencePrice: number
  unit: ProductUnit
  /** false quando o selo sobre a imagem já diz o desconto (issue 080) */
  showDiscount?: boolean
  className?: string
}) {
  const off = discountPercent(unitPrice, referencePrice)
  return (
    <div className={cn("min-w-0", className)}>
      <p className="font-display text-section font-bold text-fg tnum">
        {formatMoney(unitPrice)}
        <span className="ml-1 text-label font-normal text-fg-muted">/ {unit}</span>
      </p>
      {off > 0 ? (
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-label text-fg-muted">
          <span>
            custo <s className="tnum">{formatMoney(referencePrice)}</s>
          </span>
          {showDiscount ? (
            <span className="rounded-pill bg-primary-soft px-2 py-0.5 font-semibold text-fg tnum">
              {off}% abaixo
            </span>
          ) : null}
        </p>
      ) : (
        <p className="mt-0.5 text-label text-fg-muted">a preço de custo</p>
      )}
    </div>
  )
}

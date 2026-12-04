import Link from "next/link"
import { MapPin } from "lucide-react"
import { ExpiryLine } from "@/components/network/expiry-line"
import { PriceTag } from "@/components/network/price-tag"
import { DiscountBadge, ProductArt } from "@/components/network/product-art"
import { formatNumber, formatQuantity } from "@/lib/utils/format"
import type { NetworkOffer } from "@/lib/types"

/**
 * Oferta na vitrine (issue 079), na ordem do cartão do ShoreTrade (Behance,
 * 4.675 curtidas): o produto, o preço por unidade, quanto resta e quem vende.
 * Aqui a validade vem primeiro, porque é ela que explica o desconto.
 *
 * Desde a 080, com cara de loja (Sprout e Medibazar, Behance): a imagem do
 * produto no alto com o selo de desconto, e o nome leva à página da oferta.
 */
export function OfferCard({ offer, action }: { offer: NetworkOffer; action?: React.ReactNode }) {
  const { pharmacy } = offer
  return (
    <article className="flex h-full flex-col rounded-md border border-line bg-surface p-4 shadow-card md:p-5">
      <Link href={`/rede/oferta/${offer.id}`} tabIndex={-1} aria-hidden className="mb-4 block">
        <ProductArt name={offer.productName} photoUrl={offer.photoUrl}>
          <DiscountBadge unitPrice={offer.unitPrice} referencePrice={offer.referencePrice} />
        </ProductArt>
      </Link>
      <ExpiryLine status={offer.expiryStatus} expiresAt={offer.expiresAt} />
      <h2 className="mt-3 text-body font-semibold text-fg">
        <Link href={`/rede/oferta/${offer.id}`} className="underline-offset-4 hover:underline">
          {offer.productName}
        </Link>
      </h2>
      <p className="mt-0.5 text-label text-fg-muted">
        {offer.brand ? `${offer.brand} · ` : null}Lote {offer.lotCode}
      </p>

      <div className="mt-4 mb-4 flex items-end justify-between gap-3">
        <PriceTag
          unitPrice={offer.unitPrice}
          referencePrice={offer.referencePrice}
          unit={offer.unit}
          showDiscount={false}
        />
        <p className="shrink-0 text-right text-label text-fg-muted">
          <span className="block text-body font-semibold text-fg tnum">
            {formatQuantity(offer.available, offer.unit)}
          </span>
          disponíveis
        </p>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3">
        <p className="min-w-0 text-label">
          <span className="block truncate font-semibold text-fg">{pharmacy.tradeName}</span>
          <span className="flex items-center gap-1 text-fg-muted">
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">
              {pharmacy.district} · <span className="tnum">{formatNumber(pharmacy.distanceKm)} km</span>
            </span>
          </span>
        </p>
        {action}
      </div>
    </article>
  )
}

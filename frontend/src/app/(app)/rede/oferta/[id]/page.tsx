import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronLeft, Info } from "lucide-react"
import { AddToCartButton, BuyBox } from "@/components/network/add-to-cart"
import { CartLink } from "@/components/network/cart-link"
import { ExpiryLine } from "@/components/network/expiry-line"
import { OfferCard } from "@/components/network/offer-card"
import { PriceTag } from "@/components/network/price-tag"
import { DiscountBadge, ProductArt } from "@/components/network/product-art"
import { getCart } from "@/lib/services/cart"
import { getOffer, getOffers } from "@/lib/services/network"
import { getSession } from "@/lib/services/session"
import { formatDate, formatEventTime, formatNumber, formatQuantity } from "@/lib/utils/format"
import { canTradeOnNetwork, demoRole } from "@/lib/utils/permissions"

export const metadata = { title: "Oferta da rede" }

/**
 * A página de uma oferta da rede (issue 080), na composição do produto do
 * Sprout (Behance, 1.397 curtidas): a imagem grande à esquerda; à direita o
 * nome, a validade, os atributos em lista e a caixa de compra. Embaixo, o
 * que mais a mesma farmácia vende, como o "People also like".
 */
export default async function OfertaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ cargo?: string }>
}) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const [offer, offers, cart, { user }] = await Promise.all([
    getOffer(id),
    getOffers(),
    getCart(),
    getSession(),
  ])
  if (!offer) notFound()
  const canTrade = canTradeOnNetwork(demoRole(query.cargo, user.role))
  const inCart = new Map(cart.map((i) => [i.offerId, i.quantity]))
  const more = offers.filter((o) => o.pharmacy.id === offer.pharmacy.id && o.id !== offer.id).slice(0, 3)
  const soldOut = offer.available <= 0 || offer.expiryStatus === "expired"

  const facts: [string, React.ReactNode][] = [
    ["Marca", offer.brand ?? "Não informada"],
    ["Lote", offer.lotCode],
    [
      "Validade",
      <span key="v" className="tnum">
        {formatDate(offer.expiresAt)}
      </span>,
    ],
    [
      "Disponível",
      <span key="d" className="tnum">
        {formatQuantity(offer.available, offer.unit)}
      </span>,
    ],
    ["Vendido por", `${offer.pharmacy.tradeName}, ${offer.pharmacy.district}, ${offer.pharmacy.city}`],
    [
      "Distância",
      <span key="k" className="tnum">
        {formatNumber(offer.pharmacy.distanceKm)} km
      </span>,
    ],
    ["Anunciado em", formatEventTime(offer.createdAt)],
  ]

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/rede"
          className="inline-flex min-h-11 items-center gap-1 text-label font-medium text-fg-muted transition-colors hover:text-fg"
        >
          <ChevronLeft className="size-4" aria-hidden />
          Voltar à vitrine
        </Link>
        {canTrade ? <CartLink /> : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
          <ProductArt name={offer.productName} photoUrl={offer.photoUrl} size="lg">
            <DiscountBadge
              unitPrice={offer.unitPrice}
              referencePrice={offer.referencePrice}
              className="top-4 left-4 px-3 py-1 text-body"
            />
          </ProductArt>
        </div>

        <div className="flex min-w-0 flex-col gap-5 lg:col-span-7">
          <div>
            <h1 className="font-display text-display-sm font-bold text-fg md:text-display">
              {offer.productName}
            </h1>
            <ExpiryLine status={offer.expiryStatus} expiresAt={offer.expiresAt} className="mt-3" />
          </div>
          <PriceTag
            unitPrice={offer.unitPrice}
            referencePrice={offer.referencePrice}
            unit={offer.unit}
            showDiscount={false}
          />

          <dl className="grid gap-x-6 sm:grid-cols-[9rem_1fr]">
            {facts.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="pt-2.5 text-label text-fg-muted sm:border-b sm:border-line sm:pb-2.5">
                  {label}
                </dt>
                <dd className="border-b border-line pb-2.5 text-body text-fg sm:pt-2.5">{value}</dd>
              </div>
            ))}
          </dl>

          {soldOut ? (
            <p className="rounded-md bg-sunken p-4 text-body text-fg">
              Esta oferta esgotou. Volte à vitrine para ver as outras.
            </p>
          ) : canTrade ? (
            <BuyBox offer={offer} inCart={inCart.get(offer.id) ?? 0} />
          ) : null}
          <p className="flex items-start gap-2 text-label text-fg-muted">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            {canTrade
              ? `${offer.pharmacy.tradeName} recebe o pedido e responde no Valide. Pagamento e entrega vocês combinam pelo WhatsApp depois que ela aceitar.`
              : "Quem compra pela rede é o Farmacêutico ou o Administrador."}
          </p>
        </div>
      </div>

      {more.length > 0 ? (
        <section aria-labelledby="mais-da-farmacia" className="mt-10">
          <h2 id="mais-da-farmacia" className="font-display text-section font-bold text-fg">
            Mais de {offer.pharmacy.tradeName}
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {more.map((o) => (
              <li key={o.id}>
                <OfferCard
                  offer={o}
                  action={canTrade ? <AddToCartButton offer={o} inCart={inCart.get(o.id) ?? 0} /> : undefined}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}

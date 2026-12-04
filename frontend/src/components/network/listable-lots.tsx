"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { PackageCheck, Tag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { ExpiryLine } from "@/components/network/expiry-line"
import { ListingDialog } from "@/components/network/listing-dialog"
import { ProductArt } from "@/components/network/product-art"
import { formatMoney, formatQuantity } from "@/lib/utils/format"
import { daysLeft, suggestedDiscount, suggestedPrice } from "@/lib/utils/network"
import type { ListableLot } from "@/lib/types"

/**
 * Lotes que podem ir à venda (issue 079), do que vence antes, cada um com o
 * preço sugerido e "Pôr à venda". É aqui que o cartão do Início chega.
 * `more`: o link para ver a lista inteira, quando ela foi cortada.
 */
export function ListableLots({
  lots,
  canTrade,
  more,
}: {
  lots: ListableLot[]
  canTrade: boolean
  more?: { href: string; label: string }
}) {
  const router = useRouter()
  const [chosen, setChosen] = useState<ListableLot | null>(null)

  if (lots.length === 0) {
    return (
      <EmptyState
        icon={PackageCheck}
        align="start"
        className="px-5 md:px-6"
        title="Nenhum lote para pôr à venda"
        description="Todo lote ainda válido já está à venda, ou o estoque não tem lote com validade."
      />
    )
  }

  return (
    <>
      <ul className="divide-y divide-line">
        {lots.map((lot) => {
          const days = daysLeft(lot.expiresAt)
          return (
            <li key={lot.lotId} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center md:px-6">
              <div className="flex min-w-0 flex-1 gap-4">
                <ProductArt name={lot.productName} photoUrl={lot.photoUrl} size="sm" />
                <div className="min-w-0 flex-1">
                  <ExpiryLine status={lot.expiryStatus} expiresAt={lot.expiresAt} />
                  <Link
                    href={`/estoque/${lot.productId}`}
                    // no celular o preenchimento dá 44px de toque e a margem negativa devolve o espaçamento
                    className="mt-1.5 block text-body font-semibold text-fg underline-offset-4 hover:underline max-md:-mt-1.5 max-md:-mb-3 max-md:py-3"
                  >
                    {lot.productName}
                  </Link>
                  <p className="mt-0.5 text-label text-fg-muted">
                    Lote {lot.lotCode} ·{" "}
                    <span className="tnum">{formatQuantity(lot.quantity, lot.unit)}</span> sem anúncio
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <p className="text-label text-fg-muted sm:text-right">
                  <span className="block text-body font-semibold text-fg tnum">
                    {formatMoney(suggestedPrice(lot.cost, days))}
                    <span className="font-normal text-fg-muted"> / {lot.unit}</span>
                  </span>
                  <span className="whitespace-nowrap">{suggestedDiscount(days)}% abaixo do custo</span>
                </p>
                {canTrade ? (
                  <Button variant="secondary" size="sm" className="shrink-0" onClick={() => setChosen(lot)}>
                    <Tag className="size-4" aria-hidden />
                    Pôr à venda
                  </Button>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
      {more ? (
        <div className="border-t border-line px-5 py-3 md:px-6">
          <Link
            href={more.href}
            className="inline-flex min-h-11 items-center text-label font-semibold text-primary underline-offset-4 hover:underline md:min-h-0"
          >
            {more.label}
          </Link>
        </div>
      ) : null}
      {chosen ? (
        <ListingDialog
          key={chosen.lotId}
          lot={chosen}
          onClose={() => setChosen(null)}
          onListed={() => {
            setChosen(null)
            router.refresh()
          }}
        />
      ) : null}
    </>
  )
}

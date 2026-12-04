"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Store, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { FormFailure } from "@/components/ui/form-status"
import { ExpiryLine } from "@/components/network/expiry-line"
import { PriceTag } from "@/components/network/price-tag"
import { unlist } from "@/lib/actions/network"
import { UNREACHABLE } from "@/lib/actions/result"
import { formatQuantity } from "@/lib/utils/format"
import type { NetworkListing } from "@/lib/types"

/**
 * Meus anúncios na vitrine (issue 079), como o "Selling" do ShoreTrade: o
 * lote, o preço e quanto ainda está disponível, reservado e vendido.
 * "Tirar da vitrine" não mexe no estoque; o servidor recusa enquanto há
 * pedido esperando ou para entregar.
 */
export function ListingList({ listings, canTrade }: { listings: NetworkListing[]; canTrade: boolean }) {
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)
  const [failure, setFailure] = useState<{ id: string; message: string } | null>(null)

  async function remove(id: string) {
    setBusy(id)
    setFailure(null)
    const result = await unlist(id).catch(() => UNREACHABLE)
    setBusy(null)
    if (!result.ok) return setFailure({ id, message: result.message })
    router.refresh()
  }

  if (listings.length === 0) {
    return (
      <EmptyState
        icon={Store}
        align="start"
        className="px-5 md:px-6"
        title="Nada seu à venda agora"
        description="Escolha um lote na lista de lotes que podem ir à venda. Ele aparece na vitrine das outras farmácias."
      />
    )
  }

  return (
    <ul className="divide-y divide-line">
      {listings.map((l) => (
        <li key={l.id} className="px-5 py-4 md:px-6">
          <ExpiryLine status={l.expiryStatus} expiresAt={l.expiresAt} />
          <p className="mt-1.5 text-body font-semibold text-fg">{l.productName}</p>
          <p className="mt-0.5 text-label text-fg-muted">Lote {l.lotCode}</p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
            <PriceTag unitPrice={l.unitPrice} referencePrice={l.referencePrice} unit={l.unit} />
            <p className="text-label text-fg-muted sm:text-right">
              <span className="block text-body font-semibold text-fg tnum">
                {l.available > 0 ? `${formatQuantity(l.available, l.unit)} na vitrine` : "Esgotado"}
              </span>
              de {formatQuantity(l.quantity, l.unit)}
              {l.reserved > 0 ? ` · ${formatQuantity(l.reserved, l.unit)} reservados` : ""}
              {l.sold > 0 ? ` · ${formatQuantity(l.sold, l.unit)} vendidos` : ""}
            </p>
          </div>
          {canTrade ? (
            <Button
              variant="ghost"
              size="sm"
              className="mt-2 -ml-3"
              aria-busy={busy === l.id}
              disabled={busy !== null}
              onClick={() => void remove(l.id)}
            >
              <X className="size-4" aria-hidden />
              Tirar da vitrine
            </Button>
          ) : null}
          {failure?.id === l.id ? (
            <FormFailure message={failure.message} after="O anúncio continua na vitrine." className="mt-2" />
          ) : null}
        </li>
      ))}
    </ul>
  )
}

"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { MapPin, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { QuantityStepper } from "@/components/ui/quantity-stepper"
import { ExpiryLine } from "@/components/network/expiry-line"
import { ProductArt } from "@/components/network/product-art"
import { setInCart } from "@/lib/actions/network"
import { formatMoney, formatNumber, formatQuantity } from "@/lib/utils/format"
import type { CartGroup, CartLine } from "@/lib/utils/cart"

/**
 * O carrinho por farmácia (issue 080): cada farmácia recebe o seu pedido,
 * como no ShoreTrade; cada lote com a miniatura, a quantidade e remover, como
 * o "Your order" do Sprout (Behance).
 */
export function CartGroups({ groups }: { groups: CartGroup[] }) {
  return (
    <div className="flex flex-col gap-5">
      {groups.map((group) => (
        <section
          key={group.pharmacy.id}
          aria-label={`Pedido para ${group.pharmacy.tradeName}`}
          className="overflow-hidden rounded-md border border-line bg-surface shadow-card"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line px-5 py-4 md:px-6">
            <div>
              <h2 className="font-display text-section font-bold text-fg">{group.pharmacy.tradeName}</h2>
              <p className="flex items-center gap-1 text-label text-fg-muted">
                <MapPin className="size-3.5 shrink-0" aria-hidden />
                {group.pharmacy.district} ·{" "}
                <span className="tnum">{formatNumber(group.pharmacy.distanceKm)} km</span>
              </p>
            </div>
            <p className="text-label text-fg-muted">
              Subtotal{" "}
              <span className="text-body font-semibold text-fg tnum">{formatMoney(group.subtotal)}</span>
            </p>
          </div>
          <ul className="divide-y divide-line">
            {group.lines.map((line) => (
              <CartLineRow key={line.offerId} line={line} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function CartLineRow({ line }: { line: CartLine }) {
  const offer = line.offer!
  const router = useRouter()
  const [value, setValue] = useState(String(line.quantity))
  const [busy, setBusy] = useState(false)
  const first = useRef(true)

  // Grava a quantidade um instante depois do último toque no − ou +
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const amount = Math.min(Math.max(1, Math.floor(Number(value) || 1)), offer.available)
    const timer = setTimeout(async () => {
      await setInCart(offer.id, amount).catch(() => null)
      router.refresh()
    }, 450)
    return () => clearTimeout(timer)
  }, [value, offer.id, offer.available, router])

  async function remove() {
    setBusy(true)
    await setInCart(offer.id, 0).catch(() => null)
    router.refresh()
  }

  const id = `carrinho-${offer.id}`
  return (
    <li className="flex gap-4 px-5 py-4 md:px-6">
      <Link href={`/rede/oferta/${offer.id}`} tabIndex={-1} aria-hidden>
        <ProductArt name={offer.productName} photoUrl={offer.photoUrl} size="sm" />
      </Link>
      <div className="min-w-0 flex-1">
        <Link
          href={`/rede/oferta/${offer.id}`}
          className="text-body font-semibold text-fg underline-offset-4 hover:underline"
        >
          {offer.productName}
        </Link>
        <p className="mt-0.5 text-label text-fg-muted">
          Lote {offer.lotCode} · <span className="tnum">{formatMoney(offer.unitPrice)}</span> por {offer.unit}
        </p>
        <ExpiryLine status={offer.expiryStatus} expiresAt={offer.expiresAt} className="mt-1.5" />
        {line.problem === "less" ? (
          <p className="mt-1.5 text-label font-medium text-fg">
            Restam {formatQuantity(offer.available, offer.unit)}: o pedido vai com essa quantidade.
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label htmlFor={id} className="sr-only">
            Quantidade de {offer.productName}
          </label>
          <div className="w-36">
            <QuantityStepper id={id} value={value} onChange={setValue} min={1} max={offer.available} />
          </div>
          <Button variant="ghost" size="sm" disabled={busy} aria-busy={busy} onClick={() => void remove()}>
            <Trash2 className="size-4" aria-hidden />
            Tirar
          </Button>
          <p className="ml-auto text-body font-semibold text-fg tnum">{formatMoney(line.total)}</p>
        </div>
      </div>
    </li>
  )
}

/** Tira do carrinho o que esgotou */
export function RemoveFromCart({ offerId }: { offerId: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={busy}
      aria-busy={busy}
      onClick={async () => {
        setBusy(true)
        await setInCart(offerId, 0).catch(() => null)
        router.refresh()
      }}
    >
      <Trash2 className="size-4" aria-hidden />
      Tirar
    </Button>
  )
}

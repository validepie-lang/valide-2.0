"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Check, ShoppingCart } from "lucide-react"
import { Button, LinkButton } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { FormFailure, SubmitLabel } from "@/components/ui/form-status"
import { QuantityStepper } from "@/components/ui/quantity-stepper"
import { setInCart } from "@/lib/actions/network"
import { UNREACHABLE } from "@/lib/actions/result"
import { formatMoney, formatQuantity } from "@/lib/utils/format"
import { quantityError } from "@/lib/utils/network"
import type { NetworkOffer } from "@/lib/types"

/**
 * "Adicionar" no cartão da vitrine (issue 080), como o "Add" do Sprout
 * (Behance). Põe o lote inteiro, que é o que quem vende quer escoar; a
 * quantidade se acerta no carrinho. Já no carrinho, vira o caminho até ele.
 */
export function AddToCartButton({ offer, inCart }: { offer: NetworkOffer; inCart: number }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)

  if (inCart > 0) {
    return (
      <LinkButton href="/rede/carrinho" variant="secondary" size="sm" className="shrink-0">
        <Check className="size-4" aria-hidden />
        No carrinho
      </LinkButton>
    )
  }

  async function add() {
    setBusy(true)
    setFailure(null)
    const result = await setInCart(offer.id, offer.available).catch(() => UNREACHABLE)
    setBusy(false)
    if (!result.ok) return setFailure(result.message)
    router.refresh()
  }

  return (
    <div className="shrink-0 text-right">
      <Button variant="secondary" size="sm" aria-busy={busy} disabled={busy} onClick={() => void add()}>
        <ShoppingCart className="size-4" aria-hidden />
        Adicionar
      </Button>
      {failure ? <FormFailure message={failure} after="" className="mt-2 text-left" /> : null}
    </div>
  )
}

/**
 * A caixa de compra da página da oferta, como a do Sprout: total, quantidade
 * com − e + e "Adicionar ao carrinho". Começa no que já está no carrinho ou
 * no lote inteiro.
 */
export function BuyBox({ offer, inCart }: { offer: NetworkOffer; inCart: number }) {
  const router = useRouter()
  const [quantity, setQuantity] = useState(String(inCart || offer.available))
  const [error, setError] = useState<string | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [added, setAdded] = useState(false)
  const amount = Number(quantity) || 0

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const problem = quantityError(
      quantity,
      offer.available,
      `Esta oferta tem ${formatQuantity(offer.available, offer.unit)} disponíveis.`,
    )
    setError(problem)
    setFailure(null)
    if (problem) return document.getElementById("oferta-quantidade")?.focus()
    setSaving(true)
    const result = await setInCart(offer.id, amount).catch(() => UNREACHABLE)
    setSaving(false)
    if (!result.ok) return setFailure(result.message)
    setAdded(true)
    router.refresh()
  }

  return (
    <form
      onSubmit={(event) => void submit(event)}
      noValidate
      className="rounded-md border border-line bg-surface p-5 shadow-card"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="sm:flex-1" aria-live="polite">
          <p className="text-label text-fg-muted">Total</p>
          <p className="font-display text-metric font-bold text-fg tnum">
            {formatMoney(amount * offer.unitPrice)}
          </p>
          <p className="text-label text-fg-muted">
            <span className="tnum">{formatMoney(offer.unitPrice)}</span> por {offer.unit}
          </p>
        </div>
        <Field
          label="Quantidade"
          htmlFor="oferta-quantidade"
          error={error ?? undefined}
          hint={`Até ${formatQuantity(offer.available, offer.unit)}`}
          className="sm:w-44"
        >
          <QuantityStepper
            id="oferta-quantidade"
            value={quantity}
            onChange={(value) => {
              setQuantity(value)
              setError(null)
              setAdded(false)
            }}
            min={1}
            max={offer.available}
            invalid={Boolean(error)}
            describedBy="oferta-quantidade-mensagem"
          />
        </Field>
      </div>
      <Button type="submit" size="lg" className="mt-4 w-full" aria-busy={saving}>
        <SubmitLabel saving={saving} icon={ShoppingCart} savingLabel="Adicionando…">
          {inCart > 0 ? "Atualizar o carrinho" : "Adicionar ao carrinho"}
        </SubmitLabel>
      </Button>
      {added ? (
        <p role="status" className="mt-3 flex items-center gap-1.5 text-label text-fg-muted">
          <Check className="size-3.5 shrink-0" aria-hidden />
          No carrinho.{" "}
          <Link
            href="/rede/carrinho"
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            Ver o carrinho
          </Link>
        </p>
      ) : null}
      {failure ? <FormFailure message={failure} className="mt-3" /> : null}
    </form>
  )
}

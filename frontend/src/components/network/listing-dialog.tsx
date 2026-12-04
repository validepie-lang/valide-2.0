"use client"

import { useState } from "react"
import { Tag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogActions } from "@/components/ui/dialog"
import { Field, Input, InputAffix } from "@/components/ui/field"
import { FormFailure, SubmitLabel } from "@/components/ui/form-status"
import { QuantityStepper } from "@/components/ui/quantity-stepper"
import { ExpiryLine } from "@/components/network/expiry-line"
import { listLot } from "@/lib/actions/network"
import { UNREACHABLE } from "@/lib/actions/result"
import { formatMoney, formatQuantity } from "@/lib/utils/format"
import { daysLeft, quantityError, suggestedDiscount, suggestedPrice } from "@/lib/utils/network"
import { parseMoneyInput } from "@/lib/utils/product-draft"
import type { ListableLot } from "@/lib/types"

const IDS = { quantity: "anuncio-quantidade", price: "anuncio-preco" }
const toInput = (cents: number) => (cents / 100).toFixed(2).replace(".", ",")

/**
 * Pôr à venda (issue 079). A quantidade começa no lote inteiro e o preço no
 * sugerido (business-rules 10), com o porquê escrito. Embaixo, as duas contas
 * que fazem a decisão: quanto volta se vender tudo e quanto se perde se vencer.
 * Quem abre monta a janela com `key` do lote, para ela começar do zero.
 */
export function ListingDialog({
  lot,
  onClose,
  onListed,
}: {
  lot: ListableLot
  onClose: () => void
  onListed: () => void
}) {
  const days = daysLeft(lot.expiresAt)
  const suggested = suggestedPrice(lot.cost, days)
  const [quantity, setQuantity] = useState(String(lot.quantity))
  const [price, setPrice] = useState(toInput(suggested))
  const [errors, setErrors] = useState<{ quantity?: string; price?: string }>({})
  const [failure, setFailure] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const amount = Number(quantity) || 0
  const unitPrice = parseMoneyInput(price) ?? 0

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const next = {
      quantity:
        quantityError(
          quantity,
          lot.quantity,
          `O lote tem ${formatQuantity(lot.quantity, lot.unit)} para pôr à venda.`,
        ) ?? undefined,
      price: unitPrice > 0 ? undefined : "Informe o preço por unidade, como 5,97.",
    }
    setErrors(next)
    setFailure(null)
    if (next.quantity) return document.getElementById(IDS.quantity)?.focus()
    if (next.price) return document.getElementById(IDS.price)?.focus()

    setSaving(true)
    const result = await listLot({ lotId: lot.lotId, quantity: amount, unitPrice }).catch(() => UNREACHABLE)
    setSaving(false)
    if (!result.ok) return setFailure(result.message)
    onListed()
  }

  return (
    <Dialog
      open
      onClose={() => (saving ? undefined : onClose())}
      className="max-w-lg"
      title={`Pôr à venda ${lot.productName}`}
      description="Outras farmácias da rede veem o lote, o preço e a quantidade. O seu estoque não aparece."
    >
      <form onSubmit={(event) => void submit(event)} noValidate className="mt-5">
        <div className="rounded-md bg-sunken p-4">
          <ExpiryLine status={lot.expiryStatus} expiresAt={lot.expiresAt} />
          <p className="mt-2 text-label text-fg-muted">
            Lote {lot.lotCode} · {formatQuantity(lot.quantity, lot.unit)} sem anúncio · custo{" "}
            {formatMoney(lot.cost)} por {lot.unit}
          </p>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Quantidade" htmlFor={IDS.quantity} error={errors.quantity}>
            <QuantityStepper
              id={IDS.quantity}
              value={quantity}
              onChange={(value) => {
                setQuantity(value)
                setErrors((e) => ({ ...e, quantity: undefined }))
              }}
              min={1}
              max={lot.quantity}
              invalid={Boolean(errors.quantity)}
              describedBy={`${IDS.quantity}-mensagem`}
            />
          </Field>
          <Field label={`Preço por ${lot.unit}`} htmlFor={IDS.price} error={errors.price}>
            <InputAffix affix="R$">
              <Input
                id={IDS.price}
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value)
                  setErrors((current) => ({ ...current, price: undefined }))
                }}
                inputMode="decimal"
                className="tnum"
                invalid={Boolean(errors.price)}
                aria-describedby={errors.price ? `${IDS.price}-mensagem` : "anuncio-sugestao"}
              />
            </InputAffix>
          </Field>
        </div>
        <p id="anuncio-sugestao" className="mt-2 text-label text-fg-muted">
          Sugerido: <span className="font-semibold text-fg tnum">{formatMoney(suggested)}</span>,{" "}
          {suggestedDiscount(days)}% abaixo do custo, porque{" "}
          {days === 1 ? "vence amanhã" : `vence em ${days} dias`}.
        </p>

        <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4" aria-live="polite">
          <div>
            <dt className="text-label text-fg-muted">Se vender tudo, voltam</dt>
            <dd className="font-display text-metric font-bold text-fg tnum">
              {formatMoney(amount * unitPrice)}
            </dd>
          </div>
          <div>
            <dt className="text-label text-fg-muted">Se vencer, a perda é de</dt>
            <dd className="font-display text-metric font-bold text-fg-muted tnum">
              {formatMoney(amount * lot.cost)}
            </dd>
          </div>
        </dl>

        {failure ? <FormFailure message={failure} className="mt-5" /> : null}
        <DialogActions>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" aria-busy={saving} data-autofocus>
            <SubmitLabel saving={saving} icon={Tag} savingLabel="Anunciando…">
              Pôr à venda
            </SubmitLabel>
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

"use client"

import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { QuantityStepper } from "@/components/ui/quantity-stepper"
import { StatusChip } from "@/components/ui/status-chip"
import { LOT_BAR } from "@/components/products/exit-lot-picker"
import { formatDate, formatQuantity } from "@/lib/utils/format"
import { cn } from "@/lib/utils/cn"
import type { Lot, ProductUnit } from "@/lib/types"

/** O valor de "Lote novo" na escolha */
export const NEW_LOT = "novo"

const OPTION =
  "flex cursor-pointer flex-wrap items-center gap-x-5 gap-y-2 rounded-md border border-l-[5px] p-4 transition-colors"

/**
 * "Para qual lote?" da entrada (issue 083): os lotes que o produto já tem, do
 * que vence primeiro ao último, e "Lote novo". É o "Adjust Stock" do Inventar
 * (Behance): escolhido o lote que já existe, só a quantidade. Os cartões são
 * os da escolha de lote da saída (issue 047), com a barra de situação.
 */
export function EntryLotChoice({
  lots,
  value,
  onChange,
  unit,
  readCode,
}: {
  lots: Lot[]
  value: string
  onChange: (value: string) => void
  unit: ProductUnit
  /** o lote lido no código 2D da caixa, para dizer qual foi */
  readCode?: string | null
}) {
  const choose = (id: string) => () => onChange(id)
  return (
    <fieldset className="mt-5">
      <legend className="text-label font-semibold text-fg">Para qual lote?</legend>
      <div className="mt-3 grid gap-2">
        {lots.map((lot) => {
          const checked = lot.id === value
          const read = readCode?.toLowerCase() === lot.code.toLowerCase()
          return (
            <label
              key={lot.id}
              className={cn(
                OPTION,
                checked ? "border-primary bg-primary-soft" : "border-line hover:border-line-strong",
                LOT_BAR[lot.status],
              )}
            >
              <input
                type="radio"
                name="lote-entrada"
                value={lot.id}
                checked={checked}
                onChange={choose(lot.id)}
                className="size-4 accent-[var(--primary)]"
              />
              <span className="text-body font-medium text-fg">Lote {lot.code}</span>
              {read ? <span className="text-label text-fg-muted">lido na caixa</span> : null}
              <span className="text-label text-fg-muted tnum">
                {lot.status === "expired" ? "venceu em" : "vence em"} {formatDate(lot.expiresAt)}
              </span>
              <span className="ml-auto flex items-center gap-3">
                <span className="text-label text-fg-muted tnum">
                  tem {formatQuantity(lot.quantity, unit)}
                </span>
                <StatusChip status={lot.status} size="sm" />
              </span>
            </label>
          )
        })}
        <label
          className={cn(
            OPTION,
            "border-l-line",
            value === NEW_LOT ? "border-primary bg-primary-soft" : "border-line hover:border-line-strong",
          )}
        >
          <input
            type="radio"
            name="lote-entrada"
            value={NEW_LOT}
            checked={value === NEW_LOT}
            onChange={choose(NEW_LOT)}
            className="size-4 accent-[var(--primary)]"
          />
          <span className="flex items-center gap-1.5 text-body font-medium text-fg">
            <Plus className="size-4" aria-hidden />
            Lote novo
          </span>
          <span className="text-label text-fg-muted">outro número ou outra validade</span>
        </label>
      </div>
    </fieldset>
  )
}

/** Entrada num lote que já existe: número e validade são os dele, só a quantidade */
export function RestockFields({
  lot,
  unit,
  id,
  value,
  error,
  readOnly,
  onChange,
  readExpiresAt,
}: {
  lot: Lot
  unit: ProductUnit
  id: string
  value: string
  error?: string
  readOnly: boolean
  onChange: (quantity: string) => void
  /** a validade lida no código 2D, quando o lote lido é este ("AAAA-MM-DD") */
  readExpiresAt?: string | null
}) {
  const differs = Boolean(readExpiresAt) && readExpiresAt !== lot.expiresAt.slice(0, 10)
  return (
    <div>
      {differs ? (
        <p role="status" className="mb-4 rounded-md bg-sunken p-3 text-label text-fg">
          A validade lida na caixa, <span className="tnum">{formatDate(`${readExpiresAt}T00:00:00Z`)}</span>,
          é diferente da do lote {lot.code}, <span className="tnum">{formatDate(lot.expiresAt)}</span>.
          Confira a caixa: se for outro lote, escolha Lote novo.
        </p>
      ) : null}
      <div className="max-w-xs">
        <Field
          label="Quantidade que chegou"
          htmlFor={id}
          required
          error={error}
          hint={`Soma ao lote ${lot.code}, que tem ${formatQuantity(lot.quantity, unit)}.`}
        >
          <QuantityStepper
            id={id}
            value={value}
            onChange={onChange}
            invalid={Boolean(error)}
            describedBy={`${id}-mensagem`}
            readOnly={readOnly}
          />
        </Field>
      </div>
    </div>
  )
}

/** Em "Lote novo", um número que o produto já tem: em vez de recusar, oferece somar */
export function SameLotNotice({ lot, onUse }: { lot: Lot; onUse: () => void }) {
  return (
    <div className="mt-4 flex flex-col gap-3 rounded-md border border-line bg-sunken p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-label text-fg">
        Este produto já tem o lote <strong className="font-semibold">{lot.code}</strong>, que{" "}
        {lot.status === "expired" ? "venceu" : "vence"} em{" "}
        <span className="tnum">{formatDate(lot.expiresAt)}</span>. Chegou mais dele?
      </p>
      <Button variant="secondary" size="sm" className="shrink-0" onClick={onUse}>
        Somar ao lote {lot.code}
      </Button>
    </div>
  )
}

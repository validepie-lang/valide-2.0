"use client"

import { QuantityStepper } from "@/components/ui/quantity-stepper"
import { Card, CardTitle } from "@/components/ui/card"
import { Field, Select, Textarea } from "@/components/ui/field"
import type { ExitDraftErrors } from "@/lib/utils/exit-draft"
import type { ExitReason, Lot } from "@/lib/types"

/**
 * "O que está saindo" da saída: quantidade, motivo e justificativa. Saiu de
 * `exit-form.tsx` na issue 083, quando a regra do lote vencido fez o
 * formulário passar de 200 linhas.
 */
export function ExitDetailsCard({
  ids,
  lot,
  qty,
  quantity,
  setQuantity,
  reason,
  setReason,
  reasons,
  discardAllowed,
  note,
  setNote,
  errors,
  saving,
}: {
  ids: { quantity: string; reason: string }
  lot: Lot | undefined
  qty: (n: number) => string
  quantity: string
  setQuantity: (value: string) => void
  reason: ExitReason | ""
  setReason: (value: ExitReason) => void
  reasons: [ExitReason, string][]
  discardAllowed: boolean
  note: string
  setNote: (value: string) => void
  errors: ExitDraftErrors
  saving: boolean
}) {
  return (
    <Card>
      <CardTitle>O que está saindo</CardTitle>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field
          label="Quantidade"
          htmlFor={ids.quantity}
          required
          error={errors.quantity}
          hint={`Disponível neste lote: ${qty(lot?.quantity ?? 0)}`}
        >
          <QuantityStepper
            id={ids.quantity}
            min={0}
            max={lot?.quantity}
            value={quantity}
            onChange={setQuantity}
            invalid={Boolean(errors.quantity)}
            describedBy={`${ids.quantity}-mensagem`}
            readOnly={saving}
          />
        </Field>

        <Field
          label="Motivo da saída"
          htmlFor={ids.reason}
          required
          error={errors.reason}
          hint={
            discardAllowed
              ? undefined
              : "Descarte por vencimento ou avaria é feito pelo farmacêutico ou pelo administrador."
          }
        >
          <Select
            id={ids.reason}
            value={reason}
            onChange={(e) => setReason(e.target.value as ExitReason)}
            aria-invalid={errors.reason ? true : undefined}
            aria-describedby={errors.reason || !discardAllowed ? `${ids.reason}-mensagem` : undefined}
            disabled={saving}
            className={errors.reason ? "border-error hover:border-error" : undefined}
          >
            <option value="">Escolha o motivo</option>
            {reasons.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label="Justificativa"
          htmlFor="observacao"
          hint="Opcional. Explique quando a saída foge do comum. Fica no histórico junto com o seu nome."
          className="sm:col-span-2"
        >
          <Textarea
            id="observacao"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            readOnly={saving}
            aria-describedby="observacao-mensagem"
            placeholder="Ex.: caixa amassada na entrega da segunda-feira"
          />
        </Field>
      </div>
    </Card>
  )
}

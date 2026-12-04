"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ExitLotPicker } from "@/components/products/exit-lot-picker"
import { UnsavedGuard } from "@/components/ui/unsaved-guard"
import { ArrowDownToLine, Repeat } from "lucide-react"
import { Button, LinkButton } from "@/components/ui/button"
import { FormFailure, SubmitLabel, focusFirstError } from "@/components/ui/form-status"
import { ExitSummary } from "@/components/products/exit-summary"
import { exitLot } from "@/lib/actions/movements"
import { UNREACHABLE } from "@/lib/actions/result"
import { ExitDetailsCard } from "@/components/products/exit-details-card"
import {
  BLOCKED_FOR_EXPIRED,
  defaultExitLot,
  validateExit,
  type ExitDraftErrors,
} from "@/lib/utils/exit-draft"
import { formatQuantity } from "@/lib/utils/format"
import { canDiscard, isDiscard } from "@/lib/utils/permissions"
import { EXIT_REASON_LABEL, type ExitReason, type Product, type UserRole } from "@/lib/types"
import { keepOrigin } from "@/lib/utils/origin"

const REASONS = Object.entries(EXIT_REASON_LABEL) as [ExitReason, string][]
const IDS = { quantity: "quantidade-saida", reason: "motivo" }

/**
 * Registro de saída.
 *
 * FEFO sugere, não obriga: o lote que vence primeiro vem pré-selecionado e
 * sinalizado, mas o balconista pode trocar. Interface que força a regra quebra
 * o trabalho real de quem está no balcão.
 * Ver docs/07-decisions/ux-decisions.md, 16/09/2026.
 *
 * Descarte (vencimento ou avaria) só aparece para Farmacêutico e Administrador,
 * regra do banco de 07/10/2026. Esconder aqui é só interface: o servidor recusa.
 *
 * Desde a issue 054 grava (POST /movements/out) e volta ao produto com a
 * confirmação no topo. O botão não fica mais desabilitado esperando o
 * formulário ficar certo: valida ao enviar e diz o que falta (Primer, Saving).
 *
 * Issue 083: o lote marcado é o primeiro que não venceu, ou o lido no código
 * 2D da caixa. Lote vencido não sai como Venda nem Consumo interno; escolhê-lo
 * já põe o motivo em Vencimento, para quem pode descartar.
 */
export function ExitForm({
  product,
  role,
  readLotCode = null,
  fromHome = false,
}: {
  product: Product
  role: UserRole
  /** o lote lido no código 2D da caixa (issue 083) */
  readLotCode?: string | null
  /** veio do Início: "Voltar sem registrar" volta a ele, e a origem segue até a confirmação */
  fromHome?: boolean
}) {
  const lots = [...product.lots].sort(
    (a, b) => new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime(),
  )
  const discardAllowed = canDiscard(role)
  const first = defaultExitLot(lots, readLotCode)
  const [lotId, setLotId] = useState(first?.id ?? "")
  const [quantity, setQuantity] = useState("")
  const [reason, setReason] = useState<ExitReason | "">(
    first?.status === "expired" && discardAllowed ? "expiry" : "",
  )
  const [note, setNote] = useState("")
  const [attempted, setAttempted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const router = useRouter()

  const lot = lots.find((l) => l.id === lotId) ?? lots[0]
  const amount = Number(quantity)
  const valid = Number.isFinite(amount) && amount > 0
  const tooMany = valid && lot ? amount > lot.quantity : false
  const reasons = discardAllowed ? REASONS : REASONS.filter(([key]) => !isDiscard(key))
  // Quantidade sempre com unidade (SPEC 4.4): "14" sozinho não diz se é caixa ou quilo
  const qty = (n: number) => formatQuantity(n, product.unit)
  const draft = { lotId: lot?.id ?? "", quantity, reason, note }
  const expired = lot?.status === "expired"
  const rules = {
    available: lot?.quantity ?? 0,
    availableLabel: qty(lot?.quantity ?? 0),
    expired,
    canDiscard: discardAllowed,
  }
  // Passar do que o lote tem e vender lote vencido aparecem na hora; o resto, a partir do primeiro envio
  const live = validateExit(draft, rules).errors
  const blocked = expired && reason !== "" && BLOCKED_FOR_EXPIRED.includes(reason)
  const errors: ExitDraftErrors = attempted
    ? live
    : { ...(tooMany ? { quantity: live.quantity } : {}), ...(blocked ? { reason: live.reason } : {}) }

  function chooseLot(id: string) {
    setLotId(id)
    const chosen = lots.find((l) => l.id === id)
    if (chosen?.status === "expired" && discardAllowed && reason === "") setReason("expiry")
  }

  /** `another`: "Registrar e fazer outra" (issue 072, item 101) fica na tela de saída */
  async function save(another = false) {
    if (saving) return
    const { errors: invalid, input } = validateExit(draft, rules)
    setAttempted(true)
    setFailure(null)
    if (!input || !lot) return focusFirstError(IDS, invalid)

    setSaving(true)
    const result = await exitLot(input).catch(() => UNREACHABLE)
    if (!result.ok) {
      setSaving(false)
      setFailure(result.message)
      return
    }
    // `mov` deixa a faixa de confirmação desfazer a saída (issue 072, item 102)
    const done = new URLSearchParams({
      registrado: "saida",
      lote: lot.code,
      qtd: String(input.quantity),
      mov: result.data.id,
    })
    router.push(
      keepOrigin(
        another ? `/estoque/${product.id}/baixa?${done}` : `/estoque/${product.id}?${done}`,
        fromHome,
      ),
    )
  }

  return (
    <UnsavedGuard>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}
        className="grid gap-4 lg:grid-cols-3"
      >
        <div className="flex flex-col gap-4 lg:col-span-2">
          <ExitLotPicker
            lots={lots}
            value={lotId}
            onChange={chooseLot}
            unit={product.unit}
            suggestedId={defaultExitLot(lots)?.id}
            readCode={readLotCode}
          />

          <ExitDetailsCard
            ids={IDS}
            lot={lot}
            qty={qty}
            quantity={quantity}
            setQuantity={setQuantity}
            reason={reason}
            setReason={setReason}
            reasons={reasons}
            discardAllowed={discardAllowed}
            note={note}
            setNote={setNote}
            errors={errors}
            saving={saving}
          />
        </div>

        <aside aria-label="Resumo" className="flex flex-col gap-4">
          <ExitSummary product={product} lot={lot} quantity={quantity} />

          <div className="flex flex-col gap-2">
            {failure ? <FormFailure message={failure} /> : null}
            <Button type="submit" size="lg" aria-busy={saving}>
              <SubmitLabel saving={saving} icon={ArrowDownToLine}>
                Registrar saída
              </SubmitLabel>
            </Button>
            {/* Várias saídas seguidas do mesmo produto sem voltar a ele (issue 072, item 101) */}
            <Button variant="secondary" size="lg" disabled={saving} onClick={() => void save(true)}>
              <Repeat className="size-4" aria-hidden />
              Registrar e fazer outra
            </Button>
            <LinkButton data-discard href={fromHome ? "/" : `/estoque/${product.id}`} variant="ghost">
              Voltar sem registrar
            </LinkButton>
          </div>
        </aside>
      </form>
    </UnsavedGuard>
  )
}

/**
 * Regras da saída de um lote (issue 054). São o aviso imediato: quem recusa de
 * verdade é o servidor (`422 LOT_QUANTITY_EXCEEDED`, `403` para o Balconista
 * que tenta descartar). Ver business-rules.md seção 3.
 */

import type { ExitReason } from "@/lib/types"

/** Lote vencido não se vende nem se usa (issue 083): sai como avaria, roubo ou vencimento */
export const BLOCKED_FOR_EXPIRED: readonly ExitReason[] = ["sale", "internal"]

/**
 * O lote que a saída já traz marcado (issue 083): o lido no código 2D da
 * caixa, se o produto tem; senão o primeiro que não venceu (FEFO entre os que
 * ainda podem ser vendidos); só vencidos, o primeiro. `lots` vem do que vence
 * primeiro ao último.
 */
export function defaultExitLot<T extends { id: string; code: string; status: string }>(
  lots: T[],
  readCode?: string | null,
): T | null {
  const wanted = readCode?.trim().toLowerCase()
  const read = wanted ? lots.find((lot) => lot.code.toLowerCase() === wanted) : undefined
  return read ?? lots.find((lot) => lot.status !== "expired") ?? lots[0] ?? null
}

/** O que vai para `POST /movements/out` */
export type ExitInput = { lotId: string; quantity: number; reason: ExitReason; note?: string }

export type ExitDraft = { lotId: string; quantity: string; reason: ExitReason | ""; note: string }
export type ExitDraftErrors = Partial<Record<"quantity" | "reason", string>>

export function validateExit(
  draft: ExitDraft,
  {
    available,
    availableLabel,
    expired = false,
    canDiscard = true,
  }: {
    available: number
    availableLabel: string
    /** o lote escolhido já venceu (issue 083) */
    expired?: boolean
    /** quem pode registrar Vencimento: muda o que a recusa sugere */
    canDiscard?: boolean
  },
): { errors: ExitDraftErrors; input: ExitInput | null } {
  const errors: ExitDraftErrors = {}
  const typed = draft.quantity.trim()
  const quantity = Number(typed.replace(",", "."))
  if (!typed) errors.quantity = "Informe quanto está saindo."
  else if (!Number.isFinite(quantity) || quantity <= 0)
    errors.quantity = "A quantidade precisa ser maior que zero."
  else if (quantity > available) {
    errors.quantity = `Este lote tem ${availableLabel}. Escolha uma quantidade menor ou troque de lote.`
  }
  if (!draft.reason) errors.reason = "Escolha o motivo da saída."
  else if (expired && BLOCKED_FOR_EXPIRED.includes(draft.reason)) {
    errors.reason = canDiscard
      ? "Este lote está vencido: não pode ser vendido nem usado. Registre como Vencimento ou troque de lote."
      : "Este lote está vencido: não pode ser vendido nem usado. Troque de lote; o descarte é do farmacêutico ou do administrador."
  }

  if (Object.keys(errors).length > 0 || !draft.reason) return { errors, input: null }
  const note = draft.note.trim()
  return {
    errors,
    input: { lotId: draft.lotId, quantity, reason: draft.reason, ...(note ? { note } : {}) },
  }
}

"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { focusFirstError } from "@/components/ui/form-status"
import { emptyLot, type LotDraft } from "@/components/products/lot-fields"
import { NEW_LOT } from "@/components/products/entry-lot-choice"
import { ORIGIN_IDS } from "@/components/products/entry-origin-fields"
import { addLot, addToLot } from "@/lib/actions/lots"
import { UNREACHABLE } from "@/lib/actions/result"
import {
  validateEntryOrigin,
  validateLot,
  validateRestock,
  type EntryOriginDraft,
  type LotDraftErrors,
} from "@/lib/utils/lot-draft"
import { findLotByCode } from "@/lib/utils/gs1"
import type { Product } from "@/lib/types"

/**
 * O estado e o envio da entrada (issues 028, 054, 072 e 083). Separado de
 * `entry-form.tsx` na issue 083, quando a escolha do lote fez o formulário
 * passar de 200 linhas: lote novo vai para `POST /products/:id/lots`; lote
 * que já existe, para `POST /products/:id/lots/:lotId/entries` (v36).
 */
export function useEntryForm({
  product,
  focusLot,
  returnTo,
  read,
}: {
  product: Product
  focusLot: boolean
  returnTo: "product" | "entry"
  read: { code: string; expiresAt: string | null } | null
}) {
  const router = useRouter()
  const lots = [...product.lots].sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))
  const readLot = findLotByCode(lots, read?.code)
  const [target, setTarget] = useState(readLot?.id ?? NEW_LOT)
  const [lot, setLot] = useState<LotDraft>({
    ...emptyLot(),
    key: 1,
    ...(read && !readLot ? { code: read.code, expiresAt: read.expiresAt ?? "" } : {}),
  })
  const [attempted, setAttempted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [rejected, setRejected] = useState<{ code: string; message: string } | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [origin, setOrigin] = useState<EntryOriginDraft>({ supplier: product.supplier ?? "", invoice: "" })
  const originErrors = attempted ? validateEntryOrigin(origin).errors : {}
  const takenCodes = lots.map((existing) => existing.code)
  const existing = lots.find((l) => l.id === target) ?? null
  // Em "Lote novo", o número digitado que o produto já tem
  const same = existing ? null : findLotByCode(lots, lot.code)
  const errors: LotDraftErrors = existing
    ? { quantity: attempted ? (validateRestock(lot.quantity).error ?? undefined) : undefined }
    : {
        ...(attempted ? validateLot(lot, { takenCodes }).errors : {}),
        ...(rejected && rejected.code === lot.code.trim() ? { code: rejected.message } : {}),
      }
  useEffect(() => {
    // Lido no código 2D, só falta a quantidade; bipado, o número do lote
    if (read) document.getElementById(`qtd-${lot.key}`)?.focus()
    else if (focusLot) document.getElementById(`lote-${lot.key}`)?.focus()
    // Só ao abrir: depois, o foco é de quem está digitando
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const ids = {
    code: `lote-${lot.key}`,
    madeAt: `fab-${lot.key}`,
    expiresAt: `val-${lot.key}`,
    quantity: `qtd-${lot.key}`,
  }

  /** "Somar ao lote X": troca para o lote e põe o foco na quantidade */
  function sumToLot(id: string) {
    setTarget(id)
    requestAnimationFrame(() => document.getElementById(ids.quantity)?.focus())
  }

  async function save() {
    if (saving) return
    const from = validateEntryOrigin(origin)
    setAttempted(true)
    setFailure(null)
    if (existing) {
      const { error, quantity } = validateRestock(lot.quantity)
      if (error || quantity === null) return document.getElementById(ids.quantity)?.focus()
      if (Object.keys(from.errors).length > 0) return focusFirstError(ORIGIN_IDS, from.errors)
      setSaving(true)
      const result = await addToLot(product.id, existing.id, { quantity, ...from.value }).catch(
        () => UNREACHABLE,
      )
      if (!result.ok) {
        setSaving(false)
        return setFailure(result.message)
      }
      return finish(existing.code, quantity)
    }

    const { errors: invalid, input } = validateLot(lot, { takenCodes })
    if (!input) return focusFirstError(ids, invalid)
    if (Object.keys(from.errors).length > 0) return focusFirstError(ORIGIN_IDS, from.errors)

    setSaving(true)
    const result = await addLot(product.id, { ...input, ...from.value }).catch(() => UNREACHABLE)
    if (!result.ok) {
      setSaving(false)
      if (result.code === "LOT_CODE_TAKEN") {
        setRejected({ code: input.code, message: result.message })
        document.getElementById(ids.code)?.focus()
      } else {
        setFailure(result.message)
      }
      return
    }
    finish(input.code, input.quantity)
  }

  function finish(code: string, quantity: number) {
    const done = new URLSearchParams({ registrado: "entrada", lote: code, qtd: String(quantity) })
    if (returnTo === "entry") {
      done.set("de", product.id)
      router.push(`/estoque/entrada?${done}`)
    } else {
      router.push(`/estoque/${product.id}?${done}`)
    }
  }

  return {
    lots,
    target,
    setTarget,
    lot,
    setLot,
    saving,
    failure,
    origin,
    setOrigin,
    originErrors,
    existing,
    same,
    errors,
    ids,
    sumToLot,
    save,
  }
}

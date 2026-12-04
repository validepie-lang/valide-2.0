/**
 * Aviso imediato da saída (issue 054). O servidor continua sendo quem recusa.
 */

import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { defaultExitLot, validateExit, type ExitDraft } from "./exit-draft.ts"

const valid: ExitDraft = { lotId: "l1", quantity: "3", reason: "sale", note: "  " }
const lot = { available: 10, availableLabel: "10 un" }

describe("validateExit", () => {
  it("saída completa vira o corpo do POST, sem justificativa vazia", () => {
    assert.deepEqual(validateExit(valid, lot), {
      errors: {},
      input: { lotId: "l1", quantity: 3, reason: "sale" },
    })
  })

  it("leva a justificativa sem espaços nas pontas", () => {
    assert.equal(validateExit({ ...valid, note: " caixa amassada " }, lot).input?.note, "caixa amassada")
  })

  it("tirar tudo o que o lote tem passa", () => {
    assert.ok(validateExit({ ...valid, quantity: "10" }, lot).input)
  })

  it("mais do que o lote tem diz quanto ele tem", () => {
    assert.equal(
      validateExit({ ...valid, quantity: "11" }, lot).errors.quantity,
      "Este lote tem 10 un. Escolha uma quantidade menor ou troque de lote.",
    )
  })

  it("vazio, zero e negativo não passam", () => {
    for (const quantity of ["", "0", "-1"])
      assert.ok(validateExit({ ...valid, quantity }, lot).errors.quantity)
  })

  it("sem motivo não passa", () => {
    assert.equal(validateExit({ ...valid, reason: "" }, lot).errors.reason, "Escolha o motivo da saída.")
  })
})

describe("lote vencido (issue 083)", () => {
  const expired = { ...lot, expired: true }

  it("não sai como venda nem como consumo interno", () => {
    for (const reason of ["sale", "internal"] as const) {
      assert.match(
        validateExit({ ...valid, reason }, expired).errors.reason ?? "",
        /Registre como Vencimento/,
      )
    }
  })

  it("sai como vencimento, avaria ou roubo", () => {
    for (const reason of ["expiry", "damage", "theft"] as const) {
      assert.ok(validateExit({ ...valid, reason }, expired).input, reason)
    }
  })

  it("quem não descarta é mandado trocar de lote", () => {
    assert.match(
      validateExit(valid, { ...expired, canDiscard: false }).errors.reason ?? "",
      /farmacêutico ou do administrador/,
    )
  })
})

describe("defaultExitLot", () => {
  const lots = [
    { id: "a", code: "L2291", status: "expired" },
    { id: "b", code: "L2318", status: "ok" },
    { id: "c", code: "L2400", status: "ok" },
  ]

  it("marca o primeiro que não venceu", () => {
    assert.equal(defaultExitLot(lots)?.id, "b")
  })

  it("o lido no código 2D ganha, mesmo vencido", () => {
    assert.equal(defaultExitLot(lots, "l2400")?.id, "c")
    assert.equal(defaultExitLot(lots, "L2291")?.id, "a")
  })

  it("lido que não existe cai na regra; só vencidos, o primeiro; sem lote, nada", () => {
    assert.equal(defaultExitLot(lots, "X9")?.id, "b")
    assert.equal(defaultExitLot([lots[0]])?.id, "a")
    assert.equal(defaultExitLot([]), null)
  })
})

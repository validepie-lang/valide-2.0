/**
 * Lide (issue 082): o que a pessoa quer saber e a planilha do relatório.
 */

import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { detectIntent, expiryReportCsv, mentionedProduct } from "./lide-intents.ts"

const names = ["Dipirona Sódica 500mg, 20 comprimidos", "Losartana Potássica 50mg", "Dorflex, 36 comprimidos"]
const kind = (text: string) => detectIntent(text, names).kind

describe("intenção", () => {
  it("as sugestões do painel", () => {
    assert.deepEqual(detectIntent("O que vence esta semana?", names), { kind: "expiring", days: 7 })
    assert.equal(kind("Quanto tenho em risco?"), "risk")
    assert.equal(kind("Que preço você sugere para vender?"), "price")
    assert.equal(kind("Gere um relatório de vencimentos"), "report")
    assert.equal(kind("Como vendo na rede?"), "network")
  })
  it("saúde vem antes de tudo, mesmo com produto", () => {
    assert.deepEqual(detectIntent("posso tomar dipirona com café?", names), {
      kind: "health",
      product: "dipirona",
    })
    assert.equal(kind("qual a dose de losartana"), "health")
    assert.equal(kind("para que serve o dorflex"), "health")
  })
  it("produto pelo nome, com e sem preço", () => {
    assert.deepEqual(detectIntent("dipirona", names), { kind: "product", product: "dipirona" })
    assert.deepEqual(detectIntent("por quanto vendo a losartana?", names), {
      kind: "price",
      product: "losartana",
    })
    assert.equal(mentionedProduct("tem DORFLEX?", names), "dorflex")
    assert.deepEqual(detectIntent("Quando vence a dipirona?", names), {
      kind: "product",
      product: "dipirona",
    })
  })
  it("validade no mês, cumprimento e o que não entende", () => {
    assert.deepEqual(detectIntent("o que vai vencer?", names), { kind: "expiring", days: 30 })
    assert.equal(kind("Bom dia!"), "greeting")
    assert.equal(kind("qual a capital da França"), "unknown")
    assert.equal(kind("   "), "unknown")
  })
})

describe("relatório", () => {
  it("planilha com ponto e vírgula e vírgula decimal", () => {
    const csv = expiryReportCsv(
      [
        {
          lotId: "l1",
          productId: "p1",
          productName: "Dorflex; 36 comprimidos",
          lotCode: "DF7741",
          expiresAt: "2026-11-02T00:00:00.000Z",
          status: "soon",
          quantity: 28,
          unit: "un",
          value: 52164,
        },
      ],
      "Farmácia Preço Popular",
      "2026-10-15T00:00:00.000Z",
    )
    const lines = csv.split("\n")
    assert.equal(lines[1], "Gerado em;15/10/2026")
    assert.equal(lines[4], '"Dorflex; 36 comprimidos";DF7741;02/11/2026;A vencer;28;521,64')
  })
})

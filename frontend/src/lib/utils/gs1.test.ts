/**
 * O código 2D da caixa de remédio (issue 083): GTIN, lote e validade.
 */

import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { barcodeCandidates, findLotByCode, gs1Date, parseGs1 } from "./gs1.ts"

const GS = "\u001d"

describe("parseGs1", () => {
  it("lê o texto legível, com os identificadores entre parênteses", () => {
    assert.deepEqual(parseGs1("(01)07891058001155(17)261203(10)L2318"), {
      gtin: "07891058001155",
      lot: "L2318",
      expiresAt: "2026-12-03",
      serial: null,
    })
  })

  it("lê o texto cru do leitor, com o GS depois de cada campo variável", () => {
    const raw = `]d20107891058001155` + `21SN0042ABC${GS}` + `17261203` + `10L2318${GS}` + `7131234567890123`
    assert.deepEqual(parseGs1(raw), {
      gtin: "07891058001155",
      lot: "L2318",
      expiresAt: "2026-12-03",
      serial: "SN0042ABC",
    })
  })

  it("lê o que a câmera devolveu de um código de verdade, com o GS do começo", () => {
    assert.deepEqual(parseGs1(`${GS}01078910000000071726112510L2318${GS}21SN0042`), {
      gtin: "07891000000007",
      lot: "L2318",
      expiresAt: "2026-11-25",
      serial: "SN0042",
    })
  })

  it("lote no fim não precisa de separador", () => {
    assert.equal(parseGs1("010789105800115517261203")?.expiresAt, "2026-12-03")
    assert.equal(parseGs1("010789105800115517261203" + "10LS4602")?.lot, "LS4602")
  })

  it("não confunde código de barras comum, nome ou texto curto com código 2D", () => {
    assert.equal(parseGs1("7891058001155"), null)
    assert.equal(parseGs1("dipirona sódica 500mg"), null)
    assert.equal(parseGs1("(10)L2318(17)261203"), null)
  })

  it("para no identificador que não conhece e guarda o que já leu", () => {
    const read = parseGs1("01078910580011551726120399XYZ")
    assert.equal(read?.gtin, "07891058001155")
    assert.equal(read?.expiresAt, "2026-12-03")
    assert.equal(read?.lot, null)
  })
})

describe("gs1Date", () => {
  it("dia 00 é o último dia do mês", () => {
    assert.equal(gs1Date("270200"), "2027-02-28")
    assert.equal(gs1Date("280200"), "2028-02-29")
  })
  it("recusa data que não existe", () => {
    assert.equal(gs1Date("261301"), null)
    assert.equal(gs1Date("260231"), null)
    assert.equal(gs1Date("2612"), null)
  })
})

describe("barcodeCandidates", () => {
  it("o GTIN-14 com zero vira o EAN-13 da caixa", () => {
    assert.deepEqual(barcodeCandidates("07891058001155"), ["07891058001155", "7891058001155"])
  })
  it("EAN-8 dentro do GTIN-14", () => {
    assert.ok(barcodeCandidates("00000078912345").includes("78912345"))
  })
})

describe("findLotByCode", () => {
  const lots = [{ code: "L2291" }, { code: "L2318" }]
  it("acha sem diferença de maiúscula e com espaço em volta", () => {
    assert.equal(findLotByCode(lots, " l2318 ")?.code, "L2318")
  })
  it("lote que não existe ou não lido", () => {
    assert.equal(findLotByCode(lots, "L9999"), null)
    assert.equal(findLotByCode(lots, null), null)
  })
})

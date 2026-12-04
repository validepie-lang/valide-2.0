/**
 * Linha do tempo de vencimentos do Início (issue 077).
 */

import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { EXPIRED_KEY, barHeights, crossesWindow, pickColumn, timelineColumns } from "./expiry-timeline.ts"

const week = (weekStart: string, lotCount: number, soonLotCount = lotCount, value = lotCount * 1000) => ({
  weekStart: `${weekStart}T03:00:00.000Z`,
  lotCount,
  soonLotCount,
  value,
  soonValue: soonLotCount * 1000,
})

const columns = timelineColumns(
  { lotCount: 6, value: 113000 },
  [week("2026-10-15", 4), week("2026-11-12", 4, 1), week("2026-11-19", 0, 0)],
  "2026-10-14T03:00:00.000Z",
)

describe("timelineColumns", () => {
  it("Vencidos primeiro, até hoje; cada semana com o primeiro e o último dia", () => {
    assert.deepEqual(
      columns.map((c) => [c.key, c.from, c.to]),
      [
        [EXPIRED_KEY, undefined, "2026-10-14"],
        ["2026-10-15", "2026-10-15", "2026-10-21"],
        ["2026-11-12", "2026-11-12", "2026-11-18"],
        ["2026-11-19", "2026-11-19", "2026-11-25"],
      ],
    )
  })

  it("nos vencidos, todos os lotes contam como já na janela", () => {
    assert.equal(columns[0].soonLotCount, 6)
  })

  it("a semana vira o mês sem errar o último dia", () => {
    const [, w] = timelineColumns({ lotCount: 0, value: 0 }, [week("2026-12-29", 1)], "2026-12-28")
    assert.equal(w.to, "2027-01-04")
  })
})

describe("pickColumn", () => {
  it("a do endereço", () => {
    assert.equal(pickColumn(columns, "2026-11-12").key, "2026-11-12")
  })

  it("sem endereço, ou endereço que não existe: Vencidos quando há vencido", () => {
    assert.equal(pickColumn(columns, undefined).key, EXPIRED_KEY)
    assert.equal(pickColumn(columns, "2020-01-01").key, EXPIRED_KEY)
  })

  it("sem vencido, a primeira semana com lote; sem nada, Vencidos", () => {
    const none = timelineColumns(
      { lotCount: 0, value: 0 },
      [week("2026-10-15", 0), week("2026-10-22", 3)],
      "2026-10-14",
    )
    assert.equal(pickColumn(none, undefined).key, "2026-10-22")
    const empty = timelineColumns({ lotCount: 0, value: 0 }, [week("2026-10-15", 0)], "2026-10-14")
    assert.equal(pickColumn(empty, undefined).key, EXPIRED_KEY)
  })
})

describe("barHeights", () => {
  it("a maior enche o trilho e a semana que atravessa a janela divide a barra", () => {
    assert.deepEqual(barHeights(columns[0], 6), { soon: 100, later: 0 })
    const split = barHeights(columns[2], 6)
    assert.equal(Math.round(split.soon + split.later), 67)
    assert.equal(Math.round(split.soon), 17)
  })

  it("coluna com lote nunca some; sem lote, nada", () => {
    const tiny = barHeights({ ...columns[1], lotCount: 1, soonLotCount: 1 }, 400)
    assert.equal(tiny.soon, 6)
    assert.deepEqual(barHeights(columns[3], 6), { soon: 0, later: 0 })
    assert.deepEqual(barHeights(columns[1], 0), { soon: 0, later: 0 })
  })
})

describe("crossesWindow", () => {
  it("só a semana com parte dentro e parte fora dos 30 dias", () => {
    assert.deepEqual(
      columns.map((c) => crossesWindow(c)),
      [false, false, true, false],
    )
    assert.equal(columns[2].soonValue, 1000)
    assert.equal(columns[0].soonValue, 113000)
  })
})

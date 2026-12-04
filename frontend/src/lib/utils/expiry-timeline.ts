/**
 * Regras da linha do tempo de vencimentos do Início (issue 077): as colunas
 * (Vencidos e as semanas), qual está escolhida pelo endereço, o intervalo de
 * datas de cada uma e a altura de cada parte. Funções puras, para ter teste.
 */

import type { ExpiryWeekPoint, LotTotal } from "../types/index.ts"

export const EXPIRED_KEY = "vencidos"

export type TimelineColumn = {
  /** `vencidos`, ou o dia em que a semana começa (aaaa-mm-dd): é o que vai no endereço */
  key: string
  kind: "expired" | "week"
  lotCount: number
  /** lotes já dentro da janela de A vencer; nos vencidos, todos */
  soonLotCount: number
  /** centavos */
  value: number
  /** centavos: só a parte já dentro da janela de A vencer; nos vencidos, tudo */
  soonValue: number
  /** primeiro e último dia (aaaa-mm-dd); vencidos não têm primeiro */
  from?: string
  to: string
}

const day = (iso: string) => iso.slice(0, 10)

export function plusDays(isoDay: string, days: number): string {
  const d = new Date(`${isoDay}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Vencidos (até hoje, que já é Vencido) e as semanas do painel, na ordem do tempo */
export function timelineColumns(
  expired: LotTotal,
  weeks: ExpiryWeekPoint[],
  today: string,
): TimelineColumn[] {
  return [
    {
      key: EXPIRED_KEY,
      kind: "expired",
      lotCount: expired.lotCount,
      soonLotCount: expired.lotCount,
      value: expired.value,
      soonValue: expired.value,
      to: day(today),
    },
    ...weeks.map((w) => ({
      key: day(w.weekStart),
      kind: "week" as const,
      lotCount: w.lotCount,
      soonLotCount: w.soonLotCount,
      value: w.value,
      soonValue: w.soonValue,
      from: day(w.weekStart),
      to: plusDays(day(w.weekStart), 6),
    })),
  ]
}

/**
 * A coluna escolhida: a do endereço, se existir; senão Vencidos quando há
 * vencido (é o que pede ação hoje); senão a primeira semana com lote.
 */
export function pickColumn(columns: TimelineColumn[], wanted: string | undefined): TimelineColumn {
  const asked = columns.find((c) => c.key === wanted)
  if (asked) return asked
  return columns.find((c) => c.lotCount > 0) ?? columns[0]
}

/** A semana que atravessa o fim da janela de A vencer: parte dos lotes dentro, parte depois */
export function crossesWindow(column: TimelineColumn): boolean {
  return column.soonLotCount > 0 && column.soonLotCount < column.lotCount
}

/**
 * Altura de cada parte, em porcentagem do trilho. A maior coluna enche o
 * trilho; coluna com lote nunca some (mínimo de 6%); sem lote, nada.
 */
export function barHeights(column: TimelineColumn, max: number): { soon: number; later: number } {
  if (max <= 0 || column.lotCount <= 0) return { soon: 0, later: 0 }
  const total = Math.max(6, (column.lotCount / max) * 100)
  const soon = (column.soonLotCount / column.lotCount) * total
  return { soon, later: total - soon }
}

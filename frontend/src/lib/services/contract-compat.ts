import { getProducts } from "@/lib/services/products"
import type { CalendarLot, DashboardData, ExpiryWeekPoint, LotTotal, Product } from "@/lib/types"

/**
 * Ponte entre o frontend (contrato v31) e um servidor que ainda responde o
 * contrato anterior (v23). A v31 foi proposta pelo frontend em 14/10 (issue
 * 077) e o servidor publicado ainda não a tem: sem `lotTotals`, sem `value`
 * nos lotes e sem os campos de custo por semana. Em vez de quebrar a tela, o
 * que falta é calculado aqui a partir dos produtos, que o servidor já entrega
 * com lote, quantidade e custo. Quando o servidor mandar os campos, nada daqui
 * roda: cada função só age sobre o que está faltando. Fica como ponte, não
 * como regra: o cálculo certo é do servidor (Thin Client, Fat Server).
 */

/** Todos os produtos ativos, em quantas páginas forem (o servidor limita a 100 por página) */
async function allProducts(): Promise<Product[]> {
  const products: Product[] = []
  for (let page = 1; page <= 20; page++) {
    const { data, meta } = await getProducts({ page, perPage: 100 })
    products.push(...data)
    if (products.length >= meta.total || data.length === 0) break
  }
  return products
}

const dayOf = (iso: string) => iso.slice(0, 10)

/** Lotes com quantidade, com o custo (centavos) que o servidor ainda não manda */
function pricedLots(products: Product[]) {
  return products.flatMap((p) =>
    p.lots
      .filter((lot) => lot.quantity > 0)
      .map((lot) => ({
        status: lot.status,
        expiresAt: lot.expiresAt,
        value: lot.quantity * p.acquisitionCost,
      })),
  )
}

type RawDashboard = Omit<DashboardData, "lotTotals" | "expiryByWeek"> & {
  lotTotals?: DashboardData["lotTotals"]
  expiryByWeek: (Pick<ExpiryWeekPoint, "weekStart" | "lotCount"> & Partial<ExpiryWeekPoint>)[]
}

export async function completeDashboard(raw: RawDashboard): Promise<DashboardData> {
  const weeksDone = raw.expiryByWeek.every((w) => w.soonLotCount !== undefined && w.value !== undefined)
  if (raw.lotTotals && weeksDone) return raw as DashboardData

  const lots = pricedLots(await allProducts())
  const total = (status: string): LotTotal => {
    const of = lots.filter((l) => l.status === status)
    return { lotCount: of.length, value: of.reduce((sum, l) => sum + l.value, 0) }
  }

  const expiryByWeek = raw.expiryByWeek.map((week): ExpiryWeekPoint => {
    const start = Date.parse(week.weekStart)
    const inWeek = lots.filter((l) => {
      const at = Date.parse(dayOf(l.expiresAt))
      return at >= start && at < start + 7 * 86_400_000
    })
    const soon = inWeek.filter((l) => l.status === "soon")
    return {
      weekStart: week.weekStart,
      lotCount: week.lotCount,
      soonLotCount: week.soonLotCount ?? soon.length,
      value: week.value ?? inWeek.reduce((sum, l) => sum + l.value, 0),
      soonValue: week.soonValue ?? soon.reduce((sum, l) => sum + l.value, 0),
    }
  })

  return {
    ...raw,
    lotTotals: raw.lotTotals ?? { expired: total("expired"), soon: total("soon") },
    expiryByWeek,
  }
}

/** `value` por lote (v31): quantidade vezes o custo do produto, quando o servidor não manda */
export async function completeLots(lots: (Omit<CalendarLot, "value"> & { value?: number })[]): Promise<CalendarLot[]> {
  if (lots.every((l) => l.value !== undefined)) return lots as CalendarLot[]
  const cost = new Map((await allProducts()).map((p) => [p.id, p.acquisitionCost]))
  return lots.map((l) => ({ ...l, value: l.value ?? l.quantity * (cost.get(l.productId) ?? 0) }))
}

/** Início do período aberto para trás (v31: `expiresFrom` opcional), para o servidor que ainda o exige */
export const OPEN_PERIOD_START = "2000-01-01"

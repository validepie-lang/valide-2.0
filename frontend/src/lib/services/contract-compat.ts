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

type RawDashboard = Omit<DashboardData, "lotTotals" | "expiryByWeek" | "stockValue" | "lowStock" | "topAtRisk"> & {
  lotTotals?: DashboardData["lotTotals"]
  expiryByWeek: (Pick<ExpiryWeekPoint, "weekStart" | "lotCount"> & Partial<ExpiryWeekPoint>)[]
  /** v40: pode faltar em servidor anterior à v40 */
  stockValue?: number
  /** v40: pode faltar em servidor anterior à v40 */
  lowStock?: DashboardData["lowStock"]
  /** v40: pode faltar em servidor anterior à v40 */
  topAtRisk?: DashboardData["topAtRisk"]
}

export async function completeDashboard(raw: RawDashboard): Promise<DashboardData> {
  const weeksDone = raw.expiryByWeek.every((w) => w.soonLotCount !== undefined && w.value !== undefined)
  if (raw.lotTotals && weeksDone && raw.stockValue !== undefined && raw.lowStock && raw.topAtRisk) {
    return raw as DashboardData
  }

  const products = await allProducts()
  const lots = pricedLots(products)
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

  // Fallbacks para o que o servidor anterior à v40 ainda não entrega.
  const stockValue =
    raw.stockValue ??
    products.reduce((sum, p) => sum + p.totalQuantity * p.acquisitionCost, 0)
  const lowStock =
    raw.lowStock ??
    products
      .filter((p) => p.minStock > 0 && p.totalQuantity < p.minStock)
      .map((p) => ({
        productId: p.id,
        productName: p.name,
        quantity: p.totalQuantity,
        minStock: p.minStock,
        unit: p.unit,
        folderName: p.folderName,
        acquisitionCost: p.acquisitionCost,
        salePrice: p.salePrice,
        deficit: p.minStock - p.totalQuantity,
      }))
      .sort((a, b) => b.deficit - a.deficit)
      .slice(0, 6)
  const topAtRisk =
    raw.topAtRisk ??
    products
      .map((p) => {
        let expiredValue = 0
        let soonValue = 0
        let quantity = 0
        for (const lot of p.lots) {
          const value = lot.quantity * p.acquisitionCost
          if (lot.status === "expired") {
            expiredValue += value
            quantity += lot.quantity
          } else if (lot.status === "soon") {
            soonValue += value
            quantity += lot.quantity
          }
        }
        return {
          productId: p.id,
          productName: p.name,
          atRiskValue: expiredValue + soonValue,
          expiredValue,
          soonValue,
          folderName: p.folderName,
          quantity,
          unit: p.unit,
        }
      })
      .filter((p) => p.atRiskValue > 0)
      .sort((a, b) => b.atRiskValue - a.atRiskValue)
      .slice(0, 5)

  return {
    ...raw,
    lotTotals: raw.lotTotals ?? { expired: total("expired"), soon: total("soon") },
    expiryByWeek,
    stockValue,
    lowStock,
    topAtRisk,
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

import { getDashboard } from "@/lib/services/dashboard"
import { getLotsExpiring } from "@/lib/services/lots"
import { getListableLots } from "@/lib/services/network"
import { getProducts } from "@/lib/services/products"
import { getSession } from "@/lib/services/session"
import { calendarToday } from "@/lib/utils/calendar"
import { formatExpiryDistance, formatMoneyWhole, formatNumber, formatQuantity } from "@/lib/utils/format"
import { daysUntil } from "@/lib/utils/expiry"
import { LIDE_SUGGESTIONS, detectIntent, expiryReportCsv, plain, rankKnowledge } from "@/lib/utils/lide-intents"
import { KNOWLEDGE_BY_ID } from "@/lib/utils/lide-knowledge"
import { daysLeft, suggestedDiscount, suggestedPrice } from "@/lib/utils/network"
import type { CalendarLot, LideAnswer } from "@/lib/types"

/**
 * As respostas do Lide (issue 082). Sem IA: a pergunta vira uma intenção por
 * palavras-chave e a resposta sai dos mesmos serviços das telas, então os
 * números batem com o Início, o calendário e a rede. Quando houver IA, ela
 * entra aqui (v35, `POST /assistant/messages`) e a tela não muda.
 */

const DAY = 86_400_000

/** "AAAA-MM-DD" a `days` de hoje, no calendário da farmácia */
function dayFromToday(days: number): string {
  return new Date(calendarToday().getTime() + days * DAY).toISOString().slice(0, 10)
}

const sum = (lots: CalendarLot[]) => lots.reduce((total, l) => total + l.value, 0)
const plural = (n: number, one: string, many: string) => `${formatNumber(n)} ${n === 1 ? one : many}`

function except(...asked: string[]): string[] {
  return LIDE_SUGGESTIONS.filter((s) => !asked.includes(s)).slice(0, 3)
}

export async function answerLide(question: string): Promise<LideAnswer> {
  const { data: products } = await getProducts({ perPage: 100 })
  const names = products.map((p) => p.name)
  const intent = detectIntent(question, names)

  switch (intent.kind) {
    case "health":
      return {
        text:
          "Isso eu não respondo: dose, indicação e efeitos estão na bula, e quem orienta é o farmacêutico. " +
          "Eu cuido do estoque: o que vence, quanto vale e por quanto vender.",
        blocks: [],
        suggestions: intent.product
          ? [`Quando vence a ${intent.product}?`, `Por quanto vendo a ${intent.product}?`]
          : except(),
      }

    case "expiring": {
      const lots = await getLotsExpiring({ from: dayFromToday(1), to: dayFromToday(intent.days) })
      const when = intent.days === 7 ? "nos próximos 7 dias" : `nos próximos ${intent.days} dias`
      if (lots.length === 0) {
        return { text: `Nenhum lote vence ${when}. Bom sinal.`, blocks: [], suggestions: except() }
      }
      return {
        text: `${plural(lots.length, "lote vence", "lotes vencem")} ${when}: ${formatMoneyWhole(sum(lots))} a preço de custo. Do que vence antes:`,
        blocks: [
          {
            kind: "lots",
            lots: lots.slice(0, 6),
            total: lots.length,
            link: { href: "/estoque/calendario", label: "Ver no calendário" },
          },
        ],
        suggestions: ["Que preço você sugere para vender?", "Gere um relatório de vencimentos"],
      }
    }

    case "risk": {
      const { valueAtRisk, lotTotals } = await getDashboard()
      return {
        text: `Você tem ${formatMoneyWhole(valueAtRisk)} em risco, a preço de custo: o que já venceu e o que vence em até 30 dias.`,
        blocks: [
          {
            kind: "risk",
            total: valueAtRisk,
            expired: lotTotals.expired,
            soon: lotTotals.soon,
            link: { href: "/estoque?status=expired,soon", label: "Ver produtos em risco" },
          },
        ],
        suggestions: ["Que preço você sugere para vender?", "O que vence esta semana?"],
      }
    }

    case "price": {
      const all = await getListableLots()
      const lots = intent.product ? all.filter((l) => plain(l.productName).includes(intent.product!)) : all
      if (lots.length === 0) {
        return {
          text: intent.product
            ? `Não achei lote de ${intent.product} que possa ir à venda: ou venceu, ou já está todo na vitrine.`
            : "Nenhum lote seu pode ir à venda agora.",
          blocks: [],
          suggestions: except("Que preço você sugere para vender?"),
        }
      }
      return {
        text:
          "Para vender pela rede, sugiro um desconto sobre o custo que cresce perto do vencimento: " +
          "50% até 15 dias, 35% até 30, 20% até 60 e 10% depois. Os que vencem antes:",
        blocks: [
          {
            kind: "prices",
            lots: lots.slice(0, 5).map((l) => {
              const days = daysLeft(l.expiresAt)
              return { ...l, price: suggestedPrice(l.cost, days), discount: suggestedDiscount(days) }
            }),
            link: { href: "/rede/anuncios", label: "Pôr à venda" },
          },
        ],
        suggestions: ["Como vendo na rede?", "Quanto tenho em risco?"],
      }
    }

    case "report": {
      const [lots, { company }] = await Promise.all([getLotsExpiring({ to: dayFromToday(30) }), getSession()])
      const expired = lots.filter((l) => l.status === "expired")
      const week = lots.filter((l) => l.status !== "expired" && daysUntil(new Date(l.expiresAt)) <= 7)
      const month = lots.filter((l) => l.status !== "expired" && daysUntil(new Date(l.expiresAt)) > 7)
      const today = dayFromToday(0)
      return {
        text: `Pronto: o relatório dos vencidos e do que vence em até 30 dias, ${plural(lots.length, "lote", "lotes")}. A planilha abre no Excel.`,
        blocks: [
          {
            kind: "report",
            title: "Relatório de vencimentos",
            rows: [
              { label: "Vencidos", lotCount: expired.length, value: sum(expired) },
              { label: "Vencem em até 7 dias", lotCount: week.length, value: sum(week) },
              { label: "Vencem de 8 a 30 dias", lotCount: month.length, value: sum(month) },
            ],
            csv: expiryReportCsv(lots, company.tradeName, today),
            fileName: `vencimentos-${today}.csv`,
          },
        ],
        suggestions: ["Que preço você sugere para vender?", "Como vendo na rede?"],
      }
    }

    case "howto": {
      const topic = KNOWLEDGE_BY_ID.get(intent.id)
      if (!topic) return unknown(question, names)
      return {
        text: topic.text,
        blocks: [
          topic.steps
            ? { kind: "steps", steps: topic.steps, link: topic.link }
            : { kind: "points", items: topic.points ?? [], link: topic.link },
        ],
        suggestions: topic.next,
      }
    }

    case "summary": {
      const { counts, valueAtRisk, pendingExpiry } = await getDashboard()
      const total = counts.expired + counts.soon + counts.ok + counts.unknown
      const parts = [
        `${plural(counts.expired, "vencido", "vencidos")}`,
        `${formatNumber(counts.soon)} a vencer`,
        `${formatNumber(counts.ok)} no prazo`,
        `${formatNumber(counts.unknown)} sem validade`,
      ]
      return {
        text:
          `Hoje a farmácia tem ${plural(total, "produto", "produtos")}: ${parts.join(", ")}. ` +
          `O valor em risco é ${formatMoneyWhole(valueAtRisk)}, a preço de custo.` +
          (pendingExpiry.productCount > 0
            ? ` Faltam ${plural(pendingExpiry.productCount, "produto", "produtos")} sem a validade informada.`
            : ""),
        blocks: [],
        suggestions: ["Por onde eu começo?", "Quanto tenho em risco?", "O que vence esta semana?"],
      }
    }

    case "top": {
      const lots = (await getLotsExpiring({ to: dayFromToday(30) })).sort((a, b) => b.value - a.value)
      if (lots.length === 0) {
        return {
          text: "Nenhum lote vencido nem vencendo em 30 dias. Não há nada urgente agora.",
          blocks: [],
          suggestions: except(),
        }
      }
      const expired = lots.filter((l) => l.status === "expired").length
      return {
        text:
          (lots.length === 1
            ? `O lote que mais pesa no bolso custa ${formatMoneyWhole(lots[0].value)}.`
            : `Os ${Math.min(5, lots.length)} lotes que mais pesam no bolso somam ${formatMoneyWhole(sum(lots.slice(0, 5)))}, a preço de custo.`) +
          (expired > 0
            ? ` Atenção: ${plural(expired, "lote já venceu", "lotes já venceram")}. Eles saem da prateleira primeiro, em Retirar vencidos.`
            : ""),
        blocks: [
          {
            kind: "lots",
            lots: lots.slice(0, 5),
            total: lots.length,
            link: { href: "/estoque?status=expired,soon", label: "Ver produtos em risco" },
          },
        ],
        suggestions: ["Como tiro os vencidos da prateleira?", "Que preço você sugere para vender?"],
      }
    }

    case "product": {
      const found = products.filter((p) => plain(p.name).split(/[^a-z0-9]+/)[0] === intent.product)
      const lots: CalendarLot[] = found.flatMap((p) =>
        p.lots
          .filter((lot) => lot.quantity > 0)
          .map((lot) => ({
            lotId: lot.id,
            productId: p.id,
            productName: p.name,
            lotCode: lot.code,
            expiresAt: lot.expiresAt,
            status: lot.status,
            quantity: lot.quantity,
            unit: p.unit,
            value: lot.quantity * p.acquisitionCost,
            photoUrl: p.photoUrl,
          })),
      )
      const first = found[0]
      if (!first) return unknown(question, names)
      if (lots.length === 0) {
        return {
          text: `${first.name}: ${formatQuantity(first.totalQuantity, first.unit)} no estoque, sem lote informado. Sem a validade, não sei dizer quando vence.`,
          blocks: [],
          suggestions: except(),
        }
      }
      const next = lots.sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))[0]
      const days = daysLeft(next.expiresAt)
      // Mais de um produto com o mesmo nome ("Dipirona Sódica" e "Dipirona Gotas"): diz quantos e leva à busca
      const many = found.length > 1
      const who = many ? `Achei ${formatNumber(found.length)} produtos com "${intent.product}"` : first.name
      return {
        text:
          `${who}: ${plural(lots.length, "lote", "lotes")}. O ${next.lotCode}${many ? ` (${next.productName})` : ""} ${formatExpiryDistance(days)}` +
          (days > 0 ? `; para vender pela rede, sugiro ${suggestedDiscount(days)}% abaixo do custo.` : "."),
        blocks: [
          {
            kind: "lots",
            lots,
            total: lots.length,
            link: many
              ? { href: `/estoque?busca=${encodeURIComponent(intent.product)}`, label: "Ver no estoque" }
              : { href: `/estoque/${first.id}`, label: "Abrir o produto" },
          },
        ],
        suggestions: [`Por quanto vendo a ${intent.product}?`, "O que vence esta semana?"],
      }
    }

    case "greeting":
      return {
        text: "Oi! Pergunte sobre o seu estoque (o que vence, quanto está em risco, por onde começar) ou como usar o Valide.",
        blocks: [],
        suggestions: LIDE_SUGGESTIONS.slice(0, 3),
      }

    case "thanks":
      return {
        text: "Por nada! Se precisar de mais alguma coisa do estoque, é só perguntar.",
        blocks: [],
        suggestions: LIDE_SUGGESTIONS.slice(0, 3),
      }

    default:
      return unknown(question, names)
  }
}

/** Não entendeu: diz o que sabe e, se a pergunta lembra algum assunto, oferece os dois mais próximos */
function unknown(question: string, names: string[]): LideAnswer {
  const near = rankKnowledge(question, names)
    .filter((r) => r.score >= 1.5)
    .slice(0, 2)
    .map((r) => r.entry)
  return {
    text:
      near.length > 0
        ? "Não tenho certeza do que você quer saber. Algum destes ajuda?"
        : "Ainda não sei responder isso. Eu sei falar do seu estoque (o que vence, quanto está em risco, " +
          "por onde começar), explicar como usar o Valide e gerar o relatório de vencimentos. " +
          "Também dá para perguntar pelo nome de um produto.",
    blocks: [],
    suggestions: near.length > 0 ? near.map((e) => e.title) : LIDE_SUGGESTIONS.slice(0, 3),
  }
}

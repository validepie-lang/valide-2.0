/**
 * O que a pessoa quer saber do Lide (issue 082). Palavras-chave, sem IA: a
 * mais específica ganha, e pergunta de saúde vem sempre primeiro, porque o
 * Lide não responde dose, indicação nem efeito. Funções puras, para ter teste.
 */

import type { CalendarLot } from "../types/index.ts"

export type LideIntent =
  | { kind: "health"; product: string | null }
  | { kind: "report" }
  | { kind: "price"; product: string | null }
  | { kind: "risk" }
  | { kind: "expiring"; days: number }
  | { kind: "network" }
  | { kind: "greeting" }
  | { kind: "product"; product: string }
  | { kind: "unknown" }

/** As perguntas que o painel oferece como botões */
export const LIDE_SUGGESTIONS = [
  "O que vence esta semana?",
  "Quanto tenho em risco?",
  "Que preço você sugere para vender?",
  "Gere um relatório de vencimentos",
  "Como vendo na rede?",
]

export function plain(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
}

/**
 * O produto citado na pergunta: o nome do catálogo cuja primeira palavra
 * (a que a farmácia usa, "Dipirona", "Losartana") aparece no texto
 */
export function mentionedProduct(text: string, names: string[]): string | null {
  const words = new Set(
    plain(text)
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 4),
  )
  for (const name of names) {
    const first = plain(name).split(/[^a-z0-9]+/)[0]
    if (first && first.length >= 4 && words.has(first)) return first
  }
  return null
}

const HEALTH =
  /para que serve|posso tomar|pode tomar|\bdose\b|dosagem|quantas? (gotas|vezes|comprimidos)|efeito|contraindica|gravida|gestante|amamenta|alergia|interacao|faz mal|bula/

export function detectIntent(text: string, productNames: string[]): LideIntent {
  const t = plain(text).trim()
  const product = mentionedProduct(text, productNames)
  if (!t) return { kind: "unknown" }
  if (HEALTH.test(t)) return { kind: "health", product }
  if (/relatorio|planilha|exporta|resumo/.test(t)) return { kind: "report" }
  if (/preco|quanto vend|por quanto|desconto|sugere|sugest/.test(t)) return { kind: "price", product }
  if (/risco|prejuizo|perd(a|endo|er)|quanto (eu )?tenho|valor parado/.test(t)) return { kind: "risk" }
  if (/rede|vitrine|anunci|por a venda|vender para|outra farmacia/.test(t)) return { kind: "network" }
  if (/venc|validade|vai perder|prazo/.test(t)) {
    if (product) return { kind: "product", product }
    return { kind: "expiring", days: /semana|hoje|amanha|7 dias/.test(t) ? 7 : 30 }
  }
  if (product) return { kind: "product", product }
  if (/^(oi|ola|bom dia|boa tarde|boa noite|e ai|obrigad)/.test(t)) return { kind: "greeting" }
  return { kind: "unknown" }
}

/** Centavos para "1234,50": número que a planilha soma */
function reais(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",")
}

function day(iso: string): string {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, "0")
  return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`
}

function cell(value: string | number): string {
  const text = String(value)
  return /[;"\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

const SITUATION: Record<string, string> = {
  expired: "Vencido",
  soon: "A vencer",
  ok: "No prazo",
  unknown: "Sem validade",
}

/** O relatório de vencimentos em planilha, como as Perdas (issue 051): ponto e vírgula e vírgula decimal */
export function expiryReportCsv(lots: CalendarLot[], pharmacy: string, today: string): string {
  const rows: (string | number)[][] = [
    ["Relatório de vencimentos", pharmacy],
    ["Gerado em", day(today)],
    [],
    ["Produto", "Lote", "Validade", "Situação", "Quantidade", "Custo (R$)"],
    ...lots.map((l) => [
      l.productName,
      l.lotCode,
      day(l.expiresAt),
      SITUATION[l.status],
      l.quantity,
      reais(l.value),
    ]),
  ]
  return rows.map((r) => r.map(cell).join(";")).join("\n")
}

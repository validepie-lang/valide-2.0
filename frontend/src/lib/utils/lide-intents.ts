/**
 * O que a pessoa quer saber do Lide (issue 082). Palavras-chave, sem IA: a
 * mais específica ganha, e pergunta de saúde vem sempre primeiro, porque o
 * Lide não responde dose, indicação nem efeito. Funções puras, para ter teste.
 */

import type { CalendarLot } from "../types/index.ts"
import { KNOWLEDGE, type KnowledgeEntry } from "./lide-knowledge.ts"

export type LideIntent =
  | { kind: "health"; product: string | null }
  | { kind: "report" }
  | { kind: "price"; product: string | null }
  | { kind: "risk" }
  | { kind: "summary" }
  | { kind: "top" }
  | { kind: "expiring"; days: number }
  | { kind: "howto"; id: string }
  | { kind: "greeting" }
  | { kind: "thanks" }
  | { kind: "product"; product: string }
  | { kind: "unknown" }

/** As perguntas que o painel oferece como botões */
export const LIDE_SUGGESTIONS = [
  "O que vence esta semana?",
  "Quanto tenho em risco?",
  "Por onde eu começo?",
  "Que preço você sugere para vender?",
  "Gere um relatório de vencimentos",
  "Como vendo na rede?",
]

export function plain(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
}

/* -------------------------------------------------------------------------
 * Entender o texto: erro de digitação e palavras da mesma família
 * ---------------------------------------------------------------------- */

const words = (t: string) => plain(t).split(/[^a-z0-9]+/).filter(Boolean)

/** Distância de edição (letras trocadas de lugar contam uma só), com corte: passa de max, devolve max + 1 */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  const rows: number[][] = [Array.from({ length: b.length + 1 }, (_, j) => j)]
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(
        rows[i - 1][j] + 1,
        row[j - 1] + 1,
        rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        row[j] = Math.min(row[j], rows[i - 2][j - 2] + 1)
      }
    }
    rows.push(row)
  }
  return rows[a.length][b.length]
}

/** Palavras que o Lide entende além das dos assuntos: as das perguntas sobre os dados */
const CORE_WORDS =
  "relatorio planilha exportar resumo preco precos desconto sugere sugestao risco prejuizo perda perdendo " +
  "vencer vence vencem vencido vencidos vencida vencimento vencimentos validade semana amanha hoje " +
  "produto produtos estoque farmacia anuncio vitrine tenho quanto quantos quantas lote lotes " +
  "urgente prioridade comeco comecar panorama situacao geral maior mais caro dinheiro parado " +
  "obrigado obrigada bom dia tarde noite"

const VOCAB = new Set<string>([
  ...CORE_WORDS.split(" "),
  ...KNOWLEDGE.flatMap((k) => words(`${k.title} ${k.keywords}`)).filter((w) => w.length >= 5),
])

/**
 * Troca a palavra com erro de digitação pela mais parecida que o Lide conhece
 * ("vencimeto" vira "vencimento"). Só mexe em palavra de 5 letras ou mais, que
 * começa igual e fica a uma letra de distância (duas, a partir de 9 letras)
 */
function fixWord(word: string, extra: Set<string>): string {
  if (word.length < 5 || VOCAB.has(word) || extra.has(word)) return word
  const max = word.length >= 9 ? 2 : 1
  let best = word
  let bestDistance = max + 1
  for (const known of [...VOCAB, ...extra]) {
    if (known[0] !== word[0]) continue
    const d = distance(word, known, max)
    if (d < bestDistance) {
      best = known
      bestDistance = d
    }
  }
  return best
}

/** A pergunta sem acento e sem erro de digitação, palavra por palavra */
function understand(text: string, extra: Set<string>): string {
  return plain(text)
    .split(/([^a-z0-9]+)/)
    .map((part) => (/^[a-z0-9]+$/.test(part) ? fixWord(part, extra) : part))
    .join("")
}

/** Raiz curta: vendo, vender, venda e vendi dão "vend"; lote e lotes dão "lote" */
function stem(word: string): string {
  const w = word.length > 3 && word.endsWith("s") ? word.slice(0, -1) : word
  return w.length > 4 ? w.slice(0, 4) : w
}

const STOP = new Set(
  ("a o as os um uma uns umas de do da dos das em no na nos nas para por com que e eu voce vc meu minha " +
    "meus minhas como qual quais onde quando se ao aos ou muito ja nao sim tem ter faco fazer posso pode " +
    "quero queria preciso precisa gostaria me te seu sua isso isto esse essa aqui la ser esta estao foi vai vou ha " +
    "mais menos so tambem valide")
    .split(" "),
)

const stemsOf = (text: string) => new Set(words(text).filter((w) => !STOP.has(w)).map(stem))

const ENTRY_STEMS = KNOWLEDGE.map((k) => stemsOf(`${k.title} ${k.keywords}`))
const TITLE_STEMS = KNOWLEDGE.map((k) => stemsOf(k.title))
/** Palavra que aparece em poucos assuntos vale mais ("lote" aparece em muitos, "senha" em um) */
const WEIGHT = new Map<string, number>()
for (const set of ENTRY_STEMS) for (const s of set) WEIGHT.set(s, (WEIGHT.get(s) ?? 0) + 1)
const weight = (s: string) => Math.log(1 + KNOWLEDGE.length / (WEIGHT.get(s) ?? KNOWLEDGE.length))

/** Os assuntos da base, do que mais combina com a pergunta ao que menos combina */
export function rankKnowledge(text: string, productNames: string[] = []): { entry: KnowledgeEntry; score: number }[] {
  const t = understand(text, productWords(productNames))
  const asked = [...stemsOf(t)]
  return KNOWLEDGE.map((entry, i) => ({
    entry,
    // A palavra que está no título do assunto conta um pouco mais: desempata "vender" entre saída e rede
    score: asked.reduce(
      (total, s) => total + (ENTRY_STEMS[i].has(s) ? weight(s) * (TITLE_STEMS[i].has(s) ? 1.15 : 1) : 0),
      0,
    ),
  }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
}

/** O título de um assunto é a pergunta que o próprio Lide oferece como botão: leva direto a ele */
const BY_TITLE = new Map(KNOWLEDGE.map((k) => [plain(k.title), k.id]))

/** Abaixo disto o Lide prefere dizer que não sabe a explicar o assunto errado */
const MIN_SCORE_HOW = 2
const MIN_SCORE_ALONE = 3

/* -------------------------------------------------------------------------
 * Produto citado
 * ---------------------------------------------------------------------- */

/** A primeira palavra do nome (a que a farmácia usa: "Dipirona", "Losartana") */
function firstWord(name: string): string | null {
  const first = plain(name).split(/[^a-z0-9]+/)[0]
  return first && first.length >= 4 ? first : null
}

function productWords(names: string[]): Set<string> {
  return new Set(names.map(firstWord).filter((w): w is string => w !== null))
}

/**
 * O produto citado na pergunta: o nome do catálogo cuja primeira palavra
 * aparece no texto, mesmo com uma letra errada ("dipirna" acha "dipirona")
 */
export function mentionedProduct(text: string, names: string[]): string | null {
  const asked = words(text).filter((w) => w.length >= 4)
  for (const known of productWords(names)) {
    for (const w of asked) {
      if (w === known) return known
      if (known.length >= 6 && w[0] === known[0] && distance(w, known, 1) <= 1) return known
    }
  }
  return null
}

/* -------------------------------------------------------------------------
 * A intenção
 * ---------------------------------------------------------------------- */

const HEALTH =
  /para que serve|posso tomar|pode tomar|\bdose\b|dosagem|quantas? (gotas|vezes|comprimidos)|efeito|contraindica|gravida|gestante|amamenta|alergia|interacao|faz mal|bula/

/** "Como faço", "o que é", "esqueci": a pessoa quer que expliquem, não que mostrem números */
const HOW =
  /\b(como|onde|esqueci|esqueceu|nao consigo|da para|tem como|e possivel|passo a passo|ensina|explica|tutorial|por ?que|qual a diferenca)\b|\bo que (e|significa|quer dizer|sao|faz)\b/

/** "O que é o Valide?", "Como funciona o sistema?": quem pergunta quer saber o que o Lide e o Valide fazem */
const ABOUT = /\b(o que e|que e|para que serve|como funciona|quem e) (o |a )?(valide|sistema|lide|app|aplicativo|assistente)\b/

const SUMMARY =
  /resumo (geral|do estoque|da farmacia)|panorama|visao geral|como (esta|estou|anda|vai) (de |o |meu |a |minha )?(estoque|farmacia|situacao|tudo)|situacao (geral|do estoque|da farmacia)|quantos (produtos|lotes|itens)|quantos .*(tenho|temos|tem) (no|em) estoque|me (de|fale|conte) (um )?(resumo|panorama)/

const TOP =
  /(qual|quais|que) (produto|lote|item|itens|produtos|lotes).*(mais|maior|primeiro|urgente|pesa)|maior risco|mais caro|mais dinheiro|pesa mais|mais urgente|prioridade|por onde (eu )?(comeco|comecar|devo|vou)|o que (eu )?(devo |tenho que |preciso )?(fazer|faco|resolver) primeiro/

const GREETING = /^(oi|ola|opa|bom dia|boa tarde|boa noite|e ai|eae|salve|hey)\b/
const THANKS = /^(obrigad|valeu|brigad|show|legal|ok\b|certo|entendi|perfeito|beleza)/

export function detectIntent(text: string, productNames: string[]): LideIntent {
  const product = mentionedProduct(text, productNames)
  const t = understand(text, productWords(productNames)).trim()
  if (!t) return { kind: "unknown" }
  const byTitle = BY_TITLE.get(plain(text).trim().replace(/[?!.]+$/, ""))
  if (byTitle) return { kind: "howto", id: byTitle }
  if (ABOUT.test(t)) return { kind: "howto", id: "o-que-faco" }
  if (HEALTH.test(t)) return { kind: "health", product }
  if (t.length <= 30 && GREETING.test(t)) return { kind: "greeting" }
  if (t.length <= 30 && THANKS.test(t)) return { kind: "thanks" }
  if (SUMMARY.test(t)) return { kind: "summary" }

  const [best] = rankKnowledge(t, productNames)
  if (HOW.test(t) && best && best.score >= MIN_SCORE_HOW) return { kind: "howto", id: best.entry.id }

  if (/relatorio|planilha|exporta/.test(t)) return { kind: "report" }
  if (/preco|quanto vend|por quanto|desconto|sugere|sugest/.test(t)) return { kind: "price", product }
  if (product && /quant|tenho|estoque|sobrou|resta/.test(t)) return { kind: "product", product }
  if (TOP.test(t)) return { kind: "top" }
  if (/risco|prejuizo|perd(a|endo|er)|quanto (eu )?tenho|valor parado/.test(t)) return { kind: "risk" }
  if (/venc|validade|vai perder|prazo/.test(t)) {
    if (product) return { kind: "product", product }
    return { kind: "expiring", days: /semana|hoje|amanha|7 dias/.test(t) ? 7 : 30 }
  }
  if (/resumo/.test(t)) return { kind: "report" }
  if (best && best.score >= MIN_SCORE_ALONE) return { kind: "howto", id: best.entry.id }
  if (product) return { kind: "product", product }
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

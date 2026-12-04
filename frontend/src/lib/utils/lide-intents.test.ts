/**
 * Lide (issue 082): o que a pessoa quer saber e a planilha do relatório.
 */

import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { LIDE_SUGGESTIONS, detectIntent, expiryReportCsv, mentionedProduct } from "./lide-intents.ts"

const names = ["Dipirona Sódica 500mg, 20 comprimidos", "Losartana Potássica 50mg", "Dorflex, 36 comprimidos"]
const kind = (text: string) => detectIntent(text, names).kind

describe("intenção", () => {
  it("as sugestões do painel", () => {
    assert.deepEqual(detectIntent("O que vence esta semana?", names), { kind: "expiring", days: 7 })
    assert.equal(kind("Quanto tenho em risco?"), "risk")
    assert.equal(kind("Que preço você sugere para vender?"), "price")
    assert.equal(kind("Gere um relatório de vencimentos"), "report")
    assert.deepEqual(detectIntent("Como vendo na rede?", names), { kind: "howto", id: "vender-na-rede" })
  })
  it("todas as sugestões do painel têm resposta", () => {
    for (const q of LIDE_SUGGESTIONS) assert.notEqual(kind(q), "unknown", q)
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

const howto = (text: string) => {
  const intent = detectIntent(text, names)
  return intent.kind === "howto" ? intent.id : intent.kind
}

describe("como usar o Valide", () => {
  it("perguntas do dia a dia caem no assunto certo", () => {
    const cases: [string, string][] = [
      ["como importo meus produtos", "importar"],
      ["esqueci minha senha", "senha"],
      ["não consigo entrar", "senha"],
      ["chegou mercadoria, como registro?", "entrada"],
      ["como dou baixa em um produto", "saida"],
      ["como tiro os vencidos da prateleira", "retirar-vencidos"],
      ["como compro de outra farmácia", "comprar-na-rede"],
      ["chegou um pedido na rede", "pedido-recebido"],
      ["o que significa a vencer?", "situacoes"],
      ["qual a diferença entre vencido e a vencer", "situacoes"],
      ["por que tudo aparece como sem validade?", "sem-validade"],
      ["registrei errado, dá para apagar?", "corrigir"],
      ["como bloqueio quem saiu da farmácia", "bloquear-acesso"],
      ["o que cada cargo pode fazer", "cargos"],
      ["como mudo a janela de aviso", "janela-de-aviso"],
      ["onde vejo quanto perdi", "perdas"],
      ["como adiciono um produto novo", "cadastrar"],
      ["o que é o valor em risco", "valor-em-risco"],
      ["o que você faz?", "o-que-faco"],
      ["como funciona o Valide", "o-que-faco"],
    ]
    for (const [question, id] of cases) assert.equal(howto(question), id, question)
  })
  it("aguenta erro de digitação e falta de acento", () => {
    assert.equal(howto("como improto a planilha"), "importar")
    assert.equal(howto("como regsitro uma entrada"), "entrada")
    assert.equal(howto("esquci a senha"), "senha")
    assert.equal(kind("vencimeto da semana"), "expiring")
    assert.deepEqual(detectIntent("quando vence a dipirna", names), { kind: "product", product: "dipirona" })
  })
  it("pergunta de dados continua sendo de dados", () => {
    assert.deepEqual(detectIntent("O que vence esta semana?", names), { kind: "expiring", days: 7 })
    assert.equal(kind("quanto eu tenho de prejuízo"), "risk")
    assert.equal(kind("Por onde eu começo?"), "top")
    assert.equal(kind("qual lote pesa mais"), "top")
    assert.equal(kind("como está o estoque?"), "summary")
    assert.equal(kind("quantos produtos tenho"), "summary")
    assert.deepEqual(detectIntent("quanto tenho de dorflex", names), { kind: "product", product: "dorflex" })
  })
  it("o que o Lide não responde continua de fora", () => {
    assert.equal(kind("posso tomar dorflex com álcool"), "health")
    assert.equal(kind("para que serve a losartana"), "health")
    assert.equal(kind("qual a capital da França"), "unknown")
    assert.equal(kind("me conta uma piada"), "unknown")
  })
  it("agradecimento", () => {
    assert.equal(kind("obrigado!"), "thanks")
    assert.equal(kind("valeu"), "thanks")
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

/**
 * A base de conhecimento do Lide (issue 082, opção A): todo link leva a uma
 * tela que existe, todo assunto responde à própria pergunta e toda sugestão
 * que ele oferece tem resposta.
 */

import assert from "node:assert/strict"
import { existsSync } from "node:fs"
import { describe, it } from "node:test"
import { fileURLToPath } from "node:url"

import { detectIntent } from "./lide-intents.ts"
import { KNOWLEDGE } from "./lide-knowledge.ts"

const names = ["Dipirona Sódica 500mg, 20 comprimidos", "Losartana Potássica 50mg"]

/** "/estoque/entrada?x=1" vira o arquivo da tela */
function pageFor(href: string): string {
  const path = href.split("?")[0]
  const base = path === "/" ? "" : path
  const auth = ["/login"].includes(path)
  return fileURLToPath(new URL(`../../app/${auth ? "(auth)" : "(app)"}${base}/page.tsx`, import.meta.url))
}

describe("base de conhecimento do Lide", () => {
  it("não repete assunto e tem conteúdo", () => {
    assert.equal(new Set(KNOWLEDGE.map((k) => k.id)).size, KNOWLEDGE.length)
    for (const k of KNOWLEDGE) {
      assert.ok(k.text.length > 20, k.id)
      assert.ok((k.steps?.length ?? 0) + (k.points?.length ?? 0) > 0, `${k.id} sem passos nem pontos`)
      assert.ok(k.next.length >= 2, k.id)
    }
  })
  it("todo link leva a uma tela que existe", () => {
    for (const k of KNOWLEDGE) assert.ok(existsSync(pageFor(k.link.href)), `${k.id}: ${k.link.href}`)
  })
  it("o título de cada assunto leva ao próprio assunto", () => {
    for (const k of KNOWLEDGE) {
      const intent = detectIntent(k.title, names)
      assert.deepEqual(intent, { kind: "howto", id: k.id }, `${k.id}: "${k.title}"`)
    }
  })
  it("toda sugestão oferecida tem resposta", () => {
    for (const k of KNOWLEDGE) {
      for (const q of k.next) assert.notEqual(detectIntent(q, names).kind, "unknown", `${k.id}: "${q}"`)
    }
  })
  it("sem travessão, como manda o manual do projeto", () => {
    for (const k of KNOWLEDGE) {
      const all = [k.title, k.text, ...(k.steps ?? []), ...(k.points ?? []), ...k.next].join(" ")
      assert.ok(!all.includes("—") && !all.includes("–"), k.id)
    }
  })
})

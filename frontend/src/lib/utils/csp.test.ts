import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { apiOriginOf, contentSecurityPolicy } from "./csp.ts"

const directive = (policy: string, name: string) =>
  policy.split("; ").find((d) => d.startsWith(`${name} `)) ?? ""

describe("contentSecurityPolicy", () => {
  it("só deixa rodar script com o nonce da resposta e nunca libera eval em produção", () => {
    const policy = contentSecurityPolicy("abc123")
    const script = directive(policy, "script-src")
    assert.ok(script.includes("'nonce-abc123'"))
    assert.ok(script.includes("'strict-dynamic'"))
    assert.ok(!script.includes("'unsafe-eval'"))
    assert.ok(!script.includes("'unsafe-inline'"))
  })

  it("em desenvolvimento libera eval e websocket, e não força https", () => {
    const policy = contentSecurityPolicy("n", { development: true })
    assert.ok(directive(policy, "script-src").includes("'unsafe-eval'"))
    assert.ok(directive(policy, "connect-src").includes("ws:"))
    assert.ok(!policy.includes("upgrade-insecure-requests"))
  })

  it("trava moldura, plugin, base e formulário para fora do site", () => {
    const policy = contentSecurityPolicy("n")
    assert.equal(directive(policy, "frame-ancestors"), "frame-ancestors 'none'")
    assert.equal(directive(policy, "object-src"), "object-src 'none'")
    assert.equal(directive(policy, "base-uri"), "base-uri 'self'")
    assert.equal(directive(policy, "form-action"), "form-action 'self'")
    assert.ok(policy.includes("upgrade-insecure-requests"))
  })

  it("libera a API (conexão e fotos) só quando ela é de outra origem", () => {
    const policy = contentSecurityPolicy("n", { apiBaseUrl: "https://api.valide.exemplo/api/v1" })
    assert.ok(directive(policy, "connect-src").includes("https://api.valide.exemplo"))
    assert.ok(directive(policy, "img-src").includes("https://api.valide.exemplo"))
    const same = contentSecurityPolicy("n", { apiBaseUrl: "/api/v1" })
    assert.ok(!same.includes("same-origin.invalid"))
    assert.equal(directive(same, "connect-src"), "connect-src 'self' https://viacep.com.br")
  })

  it("nunca deixa imagem ou conexão aberta a qualquer origem", () => {
    const policy = contentSecurityPolicy("n", { apiBaseUrl: "https://a.com/api/v1" })
    for (const name of ["img-src", "connect-src", "script-src", "default-src"]) {
      assert.ok(!/(^|\s)(\*|https:|http:)(\s|$)/.test(directive(policy, name)), name)
    }
  })

  it("dois nonces diferentes geram duas políticas diferentes", () => {
    assert.notEqual(contentSecurityPolicy("a"), contentSecurityPolicy("b"))
  })
})

describe("apiOriginOf", () => {
  it("devolve só a origem, sem caminho", () => {
    assert.equal(apiOriginOf("http://localhost:8000/api/v1"), "http://localhost:8000")
  })
  it("endereço relativo, vazio ou quebrado não é origem externa", () => {
    assert.equal(apiOriginOf("/api/v1"), null)
    assert.equal(apiOriginOf(""), null)
    assert.equal(apiOriginOf("http://"), null)
  })
})

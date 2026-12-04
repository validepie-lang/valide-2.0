/**
 * Telefone e mensagem de acesso (issue 078).
 */

import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { accessMessage, formatPhone, phoneDigits, phoneError, whatsappHref } from "./user-contact.ts"

describe("telefone", () => {
  it("guarda só os dígitos e mostra com DDD", () => {
    assert.equal(phoneDigits("(71) 99123-4456"), "71991234456")
    assert.equal(formatPhone("71991234456"), "(71) 99123-4456")
    assert.equal(formatPhone("7133348890"), "(71) 3334-8890")
    assert.equal(formatPhone("123"), "123")
  })

  it("é opcional, mas preenchido precisa estar completo", () => {
    assert.equal(phoneError(""), null)
    assert.equal(phoneError("  "), null)
    assert.equal(phoneError("(71) 99123-4456"), null)
    assert.equal(phoneError("71 3334-8890"), null)
    assert.match(phoneError("71 9912") ?? "", /DDD/)
    assert.match(phoneError("071991234456") ?? "", /DDD/)
    assert.match(phoneError("71891234456") ?? "", /DDD/, "celular de 11 dígitos começa com 9")
  })
})

describe("mensagem de acesso", () => {
  const base = {
    name: "Juliana Ferreira",
    login: "juliana.ferreira",
    password: "balcao2026",
    company: "Farmácia Preço Popular",
    loginUrl: "https://valide-eight.vercel.app/login",
  }

  it("pessoa nova: usuário, senha, onde entrar e trocar a senha", () => {
    assert.equal(
      accessMessage({ ...base, isNew: true }),
      [
        "Olá, Juliana! Seu acesso ao Valide da Farmácia Preço Popular:",
        "Usuário: juliana.ferreira",
        "Senha: balcao2026",
        "Entre em https://valide-eight.vercel.app/login e troque a senha em Meu perfil.",
      ].join("\n"),
    )
  })

  it("senha trocada diz que é a senha nova", () => {
    assert.match(accessMessage({ ...base, isNew: false }), /^Olá, Juliana! Sua senha nova/)
  })

  it("o link do WhatsApp leva o 55 e a mensagem codificada", () => {
    const href = whatsappHref("(71) 99123-4456", "Olá, Ju!\nSenha: a&b")
    assert.equal(href, "https://wa.me/5571991234456?text=Ol%C3%A1%2C%20Ju!%0ASenha%3A%20a%26b")
  })
})

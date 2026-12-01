import assert from "node:assert/strict"
import { afterEach, describe, it } from "node:test"
import { preferenceCookie, privateCookie } from "./cookie-options.ts"

const env = process.env as Record<string, string | undefined>
const original = env.NODE_ENV
afterEach(() => {
  env.NODE_ENV = original
})

describe("privateCookie", () => {
  it("é httpOnly e SameSite=Lax, e só vai Secure em produção", () => {
    env.NODE_ENV = "production"
    assert.deepEqual(privateCookie(60), { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: 60 })
    env.NODE_ENV = "development"
    assert.equal(privateCookie(60).secure, false)
  })
})

describe("preferenceCookie", () => {
  it("monta o texto do cookie sem Secure fora de uma página https", () => {
    assert.equal(preferenceCookie("valide_linhas", "50", 100), "valide_linhas=50; path=/; max-age=100; samesite=lax")
  })
})

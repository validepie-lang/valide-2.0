/**
 * Voltar ao Início quem saiu dele (pedido do Marcus, 16/10).
 */

import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { isFromHome, keepOrigin } from "./origin.ts"

describe("keepOrigin", () => {
  it("acrescenta a origem com ? ou &, e não mexe quando não veio do Início", () => {
    assert.equal(keepOrigin("/estoque/p1/baixa", true), "/estoque/p1/baixa?origem=inicio")
    assert.equal(keepOrigin("/estoque/p1?salvo=novo", true), "/estoque/p1?salvo=novo&origem=inicio")
    assert.equal(keepOrigin("/estoque/p1?aba=geral#lotes", true), "/estoque/p1?aba=geral&origem=inicio#lotes")
    assert.equal(keepOrigin("/estoque/p1", false), "/estoque/p1")
  })
  it("só a origem conhecida conta", () => {
    assert.equal(isFromHome("inicio"), true)
    assert.equal(isFromHome("estoque"), false)
    assert.equal(isFromHome(undefined), false)
  })
})

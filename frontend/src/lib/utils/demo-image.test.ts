/**
 * A miniatura da demonstração (issue 086): só imagem em base64, pequena.
 */

import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { DEMO_IMAGE_MAX, demoImage } from "./demo-image.ts"

describe("demoImage", () => {
  it("aceita WebP, JPEG e PNG em base64", () => {
    for (const type of ["webp", "jpeg", "png"]) {
      const url = `data:image/${type};base64,UklGRhoAAABXRUJQ`
      assert.equal(demoImage(url), url)
    }
  })

  it("recusa o que não é imagem em base64", () => {
    assert.equal(demoImage("javascript:alert(1)"), null)
    assert.equal(demoImage("data:image/svg+xml;base64,PHN2Zz4="), null)
    assert.equal(demoImage('data:image/png;base64,abc"onerror="x'), null)
    assert.equal(demoImage("https://exemplo.com/foto.png"), null)
    assert.equal(demoImage(null), null)
  })

  it("recusa a que não cabe no cookie", () => {
    assert.equal(demoImage(`data:image/webp;base64,${"A".repeat(DEMO_IMAGE_MAX)}`), null)
  })
})

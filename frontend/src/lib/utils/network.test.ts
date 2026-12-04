/**
 * Rede de farmácias (issue 079): preço sugerido, vitrine e o registro aplicado.
 */

import assert from "node:assert/strict"
import { describe, it } from "node:test"

import {
  discountPercent,
  listOffers,
  orderMessage,
  parseOfferSort,
  quantityError,
  suggestedDiscount,
  suggestedPrice,
} from "./network.ts"
import { applyNetwork, listableLots, orderNumber, recovered, type NetworkBase } from "./network-state.ts"
import type { JournalEntry } from "./demo-journal.ts"
import { cartView, parseCart, serializeCart, setCartItem } from "./cart.ts"
import { productForm } from "./product-form.ts"
import type { NetworkOffer, NetworkPharmacy, Product } from "../types/index.ts"

const today = new Date("2026-10-14T00:00:00Z")
const inDays = (n: number) => new Date(today.getTime() + n * 86_400_000).toISOString()

const pharmacy = (id: string, distanceKm: number): NetworkPharmacy => ({
  id,
  tradeName: `Farmácia ${id}`,
  district: "Pituba",
  city: "Salvador",
  state: "BA",
  phone: "71998124471",
  distanceKm,
})

const offer = (id: string, patch: Partial<NetworkOffer> = {}): NetworkOffer => ({
  id,
  pharmacy: pharmacy("A", 5),
  productName: "Dipirona Gotas",
  brand: "Neo Química",
  unit: "un",
  lotCode: "DG2207",
  expiresAt: inDays(12),
  expiryStatus: "soon",
  available: 30,
  unitPrice: 306,
  referencePrice: 612,
  photoUrl: null,
  createdAt: inDays(-1),
  ...patch,
})

const product: Product = {
  id: "p21",
  name: "Losartana Potássica 50mg",
  sku: "GEN-1180",
  barcode: null,
  folderId: null,
  folderName: null,
  brand: "EMS",
  supplier: null,
  unit: "un",
  minStock: 30,
  maxStock: null,
  acquisitionCost: 918,
  operationalCost: 73,
  salePrice: 1840,
  totalQuantity: 52,
  nearestExpiry: inDays(16),
  nearestExpiryStatus: "soon",
  lots: [
    {
      id: "p21-l1",
      productId: "p21",
      code: "LS4471",
      manufacturedAt: null,
      expiresAt: inDays(16),
      quantity: 52,
      status: "soon",
    },
    {
      id: "p21-l2",
      productId: "p21",
      code: "LS4602",
      manufacturedAt: null,
      expiresAt: inDays(187),
      quantity: 88,
      status: "ok",
    },
    {
      id: "p21-l3",
      productId: "p21",
      code: "LS4000",
      manufacturedAt: null,
      expiresAt: inDays(-3),
      quantity: 5,
      status: "expired",
    },
  ],
  source: "file",
  externalId: null,
  active: true,
  photoUrl: null,
}

const base: NetworkBase = {
  offers: [
    offer("o1"),
    offer("o2", {
      productName: "Loratadina",
      expiresAt: inDays(33),
      expiryStatus: "ok",
      unitPrice: 676,
      referencePrice: 845,
      pharmacy: pharmacy("B", 2),
    }),
  ],
  listings: [
    {
      id: "a1",
      productId: "p21",
      lotId: "p21-l1",
      lotCode: "LS4471",
      expiresAt: inDays(16),
      quantity: 40,
      unitPrice: 597,
      createdAt: inDays(-2),
    },
  ],
  received: [
    {
      id: "r1",
      number: "1042",
      listingId: "a1",
      pharmacy: pharmacy("C", 7),
      quantity: 12,
      status: "pending",
      createdAt: inDays(-1),
      updatedAt: inDays(-1),
    },
    {
      id: "r2",
      number: "1039",
      listingId: "a1",
      pharmacy: pharmacy("D", 4),
      quantity: 20,
      status: "accepted",
      createdAt: inDays(-2),
      updatedAt: inDays(-1),
    },
  ],
  placed: [],
}
const ctx = { products: [product], today, threshold: 30 }
const at = inDays(0)

describe("preço sugerido", () => {
  it("o desconto cresce perto do vencimento", () => {
    assert.equal(suggestedDiscount(5), 50)
    assert.equal(suggestedDiscount(15), 50)
    assert.equal(suggestedDiscount(16), 35)
    assert.equal(suggestedDiscount(30), 35)
    assert.equal(suggestedDiscount(60), 20)
    assert.equal(suggestedDiscount(187), 10)
  })
  it("sobre o custo, arredondado em centavos", () => {
    assert.equal(suggestedPrice(918, 16), 597)
    assert.equal(discountPercent(597, 918), 35)
    assert.equal(discountPercent(1000, 918), 0)
  })
})

describe("quantidade", () => {
  it("inteiro de 1 até o máximo", () => {
    assert.equal(quantityError("12", 30, "Passou."), null)
    assert.equal(quantityError("", 30, "Passou."), "Informe a quantidade, de 1 a 30.")
    assert.equal(quantityError("2,5", 30, "Passou."), "Informe a quantidade, de 1 a 30.")
    assert.equal(quantityError("31", 30, "Passou."), "Passou. Confira a quantidade.")
  })
})

describe("vitrine", () => {
  it("ordena e busca sem acento", () => {
    assert.deepEqual(
      listOffers(base.offers, {}).map((o) => o.id),
      ["o1", "o2"],
    )
    assert.deepEqual(
      listOffers(base.offers, { sort: "distance" }).map((o) => o.id),
      ["o2", "o1"],
    )
    assert.deepEqual(
      listOffers(base.offers, { search: "LORATADINA" }).map((o) => o.id),
      ["o2"],
    )
    assert.equal(parseOfferSort("x"), "expiry")
  })
  it("esconde o esgotado e o vencido", () => {
    const list = [offer("a", { available: 0 }), offer("b", { expiryStatus: "expired" }), offer("c")]
    assert.deepEqual(
      listOffers(list, {}).map((o) => o.id),
      ["c"],
    )
  })
})

describe("registro aplicado", () => {
  it("o aceito reserva, o entregue vende", () => {
    const state = applyNetwork(base, [], ctx)
    assert.equal(state.listings[0].reserved, 20)
    assert.equal(state.listings[0].available, 20)
    const after = applyNetwork(base, [{ t: "netOp", at, ref: "r2", op: "deliver" }], ctx)
    assert.equal(after.listings[0].sold, 20)
    assert.equal(after.received.find((o) => o.id === "r2")?.status, "delivered")
    assert.equal(recovered(after.received), 20 * 597)
  })
  it("só anda na ordem: recusar o aceito não muda nada", () => {
    const state = applyNetwork(base, [{ t: "netOp", at, ref: "r2", op: "decline" }], ctx)
    assert.equal(state.received.find((o) => o.id === "r2")?.status, "accepted")
  })
  it("pedir tira da oferta; anunciar e tirar da vitrine", () => {
    const journal: JournalEntry[] = [
      { t: "order", at, id: "pedido-1760480000123", offerId: "o1", quantity: 10 },
      {
        t: "listing",
        at,
        id: "a2",
        productId: "p21",
        lotId: "p21-l2",
        lotCode: "LS4602",
        expiresAt: inDays(187),
        quantity: 30,
        unitPrice: 826,
      },
      { t: "netOp", at, ref: "a1", op: "unlist" },
    ]
    const state = applyNetwork(base, journal, ctx)
    assert.equal(state.offers[0].available, 20)
    assert.equal(state.placed[0].number, "0123")
    assert.equal(state.placed[0].status, "pending")
    assert.deepEqual(
      state.listings.map((l) => l.id),
      ["a2"],
    )
    // o pedido do anúncio tirado continua com o produto
    assert.equal(state.received[0].productName, "Losartana Potássica 50mg")
  })
  it("lotes que podem ir à venda: válidos, menos o que já está à venda", () => {
    const state = applyNetwork(base, [], ctx)
    const lots = listableLots([product], state.listings)
    assert.deepEqual(
      lots.map((l) => [l.lotCode, l.quantity]),
      [
        ["LS4471", 12],
        ["LS4602", 88],
      ],
    )
  })
  it("número curto do pedido", () => {
    assert.equal(orderNumber("pedido-17"), "0017")
  })
})

describe("mensagem do WhatsApp", () => {
  it("diz o pedido, o lote e o total", () => {
    const order = applyNetwork(base, [], ctx).received.find((o) => o.id === "r2")!
    const text = orderMessage(order, "Farmácia Preço Popular")
    assert.match(text, /^Olá, Farmácia D! Aqui é da Farmácia Preço Popular\. Aceitamos o pedido 1039/)
    assert.match(text, /lote LS4471/)
    assert.match(text, /total R\$\s119,40/)
  })
})

describe("forma do produto", () => {
  it("sai do nome", () => {
    assert.equal(productForm("Dipirona Gotas 500mg/ml, 20ml"), "drops")
    assert.equal(productForm("Ensure Pó Baunilha, 400g"), "powder")
    assert.equal(productForm("Losartana Potássica 50mg, 30 comprimidos"), "pills")
    assert.equal(productForm("Cataflam Pro Emulgel 30g"), "tube")
    assert.equal(productForm("Episol Color FPS 70, 40g"), "tube")
    assert.equal(productForm("Cetaphil Loção Hidratante, 200ml"), "bottle")
    assert.equal(productForm("Salonpas Adesivo, 12 unidades"), "box")
  })
})

describe("carrinho", () => {
  it("põe, troca e tira, na ordem em que entrou", () => {
    let cart = setCartItem([], "o1", 10)
    cart = setCartItem(cart, "o2", 5)
    cart = setCartItem(cart, "o1", 3)
    assert.deepEqual(cart, [
      { offerId: "o1", quantity: 3 },
      { offerId: "o2", quantity: 5 },
    ])
    assert.deepEqual(setCartItem(cart, "o1", 0), [{ offerId: "o2", quantity: 5 }])
  })
  it("cookie ida e volta; lixo vira vazio", () => {
    const cart = [{ offerId: "o1", quantity: 2 }]
    assert.deepEqual(parseCart(serializeCart(cart)), cart)
    assert.deepEqual(parseCart("%7Bxx"), [])
    assert.deepEqual(parseCart(encodeURIComponent('[{"offerId":"o1","quantity":-1}]')), [])
  })
  it("agrupa por farmácia, limita ao disponível e marca o esgotado", () => {
    const offers = [
      offer("o1", { available: 8 }),
      offer("o2", { pharmacy: pharmacy("B", 2), unitPrice: 676, referencePrice: 845 }),
      offer("o3", { available: 0 }),
    ]
    const view = cartView(
      [
        { offerId: "o1", quantity: 10 },
        { offerId: "o2", quantity: 2 },
        { offerId: "o3", quantity: 1 },
        { offerId: "sumiu", quantity: 1 },
      ],
      offers,
    )
    assert.equal(view.groups.length, 2)
    assert.equal(view.groups[0].lines[0].quantity, 8)
    assert.equal(view.groups[0].lines[0].problem, "less")
    assert.deepEqual(
      view.gone.map((l) => l.offerId),
      ["o3", "sumiu"],
    )
    assert.equal(view.count, 2)
    assert.equal(view.total, 8 * 306 + 2 * 676)
    assert.equal(view.saved, 8 * 306 + 2 * 169)
  })
})

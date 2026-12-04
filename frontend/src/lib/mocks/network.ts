/**
 * Rede de farmácias de demonstração (issue 079). Farmácias com nome de bairro
 * de Salvador e de Lauro de Freitas, fictícias; produtos e preços de farmácia
 * de verdade, como o catálogo. Validades em dias a partir de hoje, para o
 * exemplo não envelhecer.
 *
 * Meus anúncios apontam para lotes reais do catálogo de exemplo (Losartana
 * LS4471 e Neosaldina NS4417), para pôr à venda, aceitar e entregar mexerem no
 * mesmo estoque que o resto da demonstração mostra.
 */

import { getExpiryStatus } from "@/lib/utils/expiry"
import { suggestedPrice } from "@/lib/utils/network"
import type { NetworkBase, ReceivedSeed } from "@/lib/utils/network-state"
import type { NetworkOffer, NetworkOrder, NetworkPharmacy, ProductUnit } from "@/lib/types"
import { isoAtLocalTime, isoInDays, mockToday } from "./catalog"

const PHARMACIES: NetworkPharmacy[] = [
  {
    id: "ph1",
    tradeName: "Drogaria Bonfim",
    district: "Bonfim",
    city: "Salvador",
    state: "BA",
    phone: "71998124471",
    distanceKm: 7.8,
  },
  {
    id: "ph2",
    tradeName: "Farmácia Rio Vermelho",
    district: "Rio Vermelho",
    city: "Salvador",
    state: "BA",
    phone: "71987332190",
    distanceKm: 4.1,
  },
  {
    id: "ph3",
    tradeName: "Drogaria Itapuã",
    district: "Itapuã",
    city: "Salvador",
    state: "BA",
    phone: "71996410388",
    distanceKm: 21.5,
  },
  {
    id: "ph4",
    tradeName: "Farmácia Pituba Saúde",
    district: "Pituba",
    city: "Salvador",
    state: "BA",
    phone: "71992775013",
    distanceKm: 5.6,
  },
  {
    id: "ph5",
    tradeName: "Farmácia da Graça",
    district: "Graça",
    city: "Salvador",
    state: "BA",
    phone: "71988156624",
    distanceKm: 1.9,
  },
  {
    id: "ph6",
    tradeName: "Drogaria Vilas",
    district: "Vilas do Atlântico",
    city: "Lauro de Freitas",
    state: "BA",
    phone: "71995023317",
    distanceKm: 27.3,
  },
]

const pharmacy = (id: string) => PHARMACIES.find((p) => p.id === id) ?? PHARMACIES[0]

/** [farmácia, produto, marca, lote, vence em N dias, disponível, custo de referência, anunciado há N dias, unidade?] */
type OfferSeed = [string, string, string, string, number, number, number, number, ProductUnit?]

// prettier-ignore
const OFFERS: OfferSeed[] = [
  ["ph1", "Nimesulida 100mg, 12 comprimidos", "EMS", "NM3381", 22, 36, 590, 1],
  ["ph2", "Omeprazol 20mg, 28 cápsulas", "EMS", "OM7745", 41, 20, 762, 2],
  ["ph3", "Paracetamol 750mg, 20 comprimidos", "Medley", "PC1182", 6, 50, 498, 0],
  ["ph4", "Loratadina 10mg, 12 comprimidos", "Neo Química", "LR5520", 33, 40, 845, 3],
  ["ph5", "Cetaphil Loção Hidratante, 200ml", "Galderma", "CT8803", 57, 8, 4890, 4],
  ["ph1", "Dipirona Gotas 500mg/ml, 20ml", "Neo Química", "DG2207", 12, 30, 612, 1],
  ["ph4", "Ensure Pó Baunilha, 400g", "Abbott", "EN6619", 64, 10, 6290, 2],
  ["ph6", "Redoxon Vitamina C 1g, 10 comprimidos efervescentes", "Bayer", "RX4410", 18, 24, 2190, 0],
  ["ph2", "Episol Color FPS 70, 40g", "Mantecorp", "EP9031", 47, 12, 5480, 5],
  ["ph6", "Simeticona Gotas 75mg/ml, 15ml", "Medley", "SM2214", 26, 18, 455, 1],
]

/**
 * Foto de cada oferta, por lote (issue 081, pedido do Marcus): a embalagem de
 * verdade, baixada de lojas online para a demonstração (fontes na issue). Os
 * direitos são de quem fotografou; numa versão real, cada farmácia envia a sua
 */
const PHOTOS: Record<string, string> = {
  NM3381: "nimesulida-ems",
  OM7745: "omeprazol-ems",
  PC1182: "paracetamol-medley",
  LR5520: "loratadina-neo-quimica",
  CT8803: "cetaphil-locao",
  DG2207: "dipirona-gotas-neo-quimica",
  EN6619: "ensure-po-baunilha",
  RX4410: "redoxon-1g",
  EP9031: "episol-color-fps70",
  SM2214: "simeticona-gotas-medley",
}

function buildOffer(
  [ph, name, brand, lotCode, days, available, cost, ago, unit]: OfferSeed,
  i: number,
): NetworkOffer {
  const expiresAt = isoInDays(days)
  return {
    id: `oferta-${i + 1}`,
    pharmacy: pharmacy(ph),
    productName: name,
    brand,
    unit: unit ?? "un",
    lotCode,
    expiresAt,
    expiryStatus: getExpiryStatus(expiresAt, 30, mockToday()),
    available,
    // A Drogaria Vilas arredonda o preço para baixo: quem anuncia pode mudar o sugerido
    unitPrice: ph === "ph6" ? Math.floor(suggestedPrice(cost, days) / 10) * 10 : suggestedPrice(cost, days),
    referencePrice: cost,
    createdAt: isoAtLocalTime(ago, "08:40"),
    photoUrl: PHOTOS[lotCode] ? `/rede/produtos/${PHOTOS[lotCode]}.jpg` : null,
  }
}

function placedOrder(
  id: string,
  number: string,
  offer: NetworkOffer,
  quantity: number,
  status: NetworkOrder["status"],
  daysAgo: number,
): NetworkOrder {
  return {
    id,
    number,
    side: "placed",
    pharmacy: offer.pharmacy,
    listingId: offer.id,
    productName: offer.productName,
    unit: offer.unit,
    lotCode: offer.lotCode,
    expiresAt: offer.expiresAt,
    expiryStatus: offer.expiryStatus,
    quantity,
    unitPrice: offer.unitPrice,
    status,
    createdAt: isoAtLocalTime(daysAgo, "10:15"),
    updatedAt: isoAtLocalTime(Math.max(0, daysAgo - 1), "14:30"),
  }
}

function received(
  id: string,
  number: string,
  listingId: string,
  ph: string,
  quantity: number,
  status: ReceivedSeed["status"],
  daysAgo: number,
  time: string,
): ReceivedSeed {
  const createdAt = isoAtLocalTime(daysAgo, time)
  return { id, number, listingId, pharmacy: pharmacy(ph), quantity, status, createdAt, updatedAt: createdAt }
}

export function mockNetwork(): NetworkBase {
  const offers = OFFERS.map(buildOffer)
  return {
    offers,
    listings: [
      // Losartana LS4471 (vence em 16 dias) e Neosaldina NS4417 (27 dias), do catálogo de exemplo
      {
        id: "anuncio-1",
        productId: "p21",
        lotId: "p21-l1",
        lotCode: "LS4471",
        expiresAt: isoInDays(16),
        quantity: 40,
        unitPrice: suggestedPrice(918, 16),
        createdAt: isoAtLocalTime(3, "09:05"),
      },
      {
        id: "anuncio-2",
        productId: "p5",
        lotId: "p5-l1",
        lotCode: "NS4417",
        expiresAt: isoInDays(27),
        quantity: 30,
        unitPrice: 1090,
        createdAt: isoAtLocalTime(2, "16:20"),
      },
    ],
    received: [
      received("recebido-1", "1042", "anuncio-1", "ph1", 12, "pending", 0, "07:48"),
      received("recebido-2", "1039", "anuncio-1", "ph2", 20, "accepted", 1, "11:02"),
      received("recebido-3", "1044", "anuncio-2", "ph3", 10, "pending", 0, "07:55"),
    ],
    placed: [
      placedOrder("compra-1", "2117", offers[4], 4, "accepted", 1),
      placedOrder("compra-2", "2098", offers[5], 10, "delivered", 4),
    ],
  }
}

/**
 * O código 2D da caixa de remédio (issue 083). Desde a RDC 157/2017 da Anvisa,
 * a embalagem traz um GS1 DataMatrix com o GTIN (01), o registro na Anvisa
 * (713), o número de série (21), a validade (17, AAMMDD) e o lote (10). Ler
 * esse código diz qual lote está na mão, o que o código de barras comum, igual
 * para todos os lotes do produto, não diz.
 *
 * Aceita o texto cru do leitor (os campos de tamanho variável terminam no
 * caractere GS; às vezes vem o prefixo "]d2") e o texto legível, com os
 * identificadores entre parênteses, que é o impresso embaixo do código.
 */

export type Gs1Read = {
  /** GTIN-14, como vem no código */
  gtin: string
  lot: string | null
  /** "AAAA-MM-DD", o formato do campo de data */
  expiresAt: string | null
  serial: string | null
}

const GS = "\u001d"

/** Identificadores de tamanho fixo: não precisam de separador depois */
const FIXED: Record<string, number> = { "01": 14, "02": 14, "11": 6, "15": 6, "17": 6 }
/** De tamanho variável, até o GS ou o fim, com o tamanho máximo do padrão */
const VARIABLE: Record<string, number> = { "10": 20, "21": 20, "713": 20, "240": 30 }

/** AAMMDD do GS1. Dia 00 é o último dia do mês, como manda o padrão */
export function gs1Date(value: string): string | null {
  if (!/^\d{6}$/.test(value)) return null
  const year = 2000 + Number(value.slice(0, 2))
  const month = Number(value.slice(2, 4))
  let day = Number(value.slice(4, 6))
  if (month < 1 || month > 12) return null
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate()
  if (day === 0) day = last
  if (day > last) return null
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
}

function fields(text: string): Map<string, string> | null {
  const found = new Map<string, string>()
  // Legível: "(01)07891058001155(17)261203(10)L2318"
  if (text.startsWith("(")) {
    const pattern = /\((\d{2,4})\)([^(]*)/g
    for (const [, ai, value] of text.matchAll(pattern)) found.set(ai, value.replaceAll(GS, "").trim())
    return found.size > 0 ? found : null
  }
  // Cru: "0107891058001155" "17261203" "10L2318" GS "21..."
  // O ZXing e alguns leitores mandam o FNC1 do começo como um GS: ele só marca que é GS1
  let rest = text.replace(/^\]d2/, "").replace(/^\u001d+/, "")
  if (!rest.startsWith("01") && !rest.startsWith("02")) return null
  while (rest.length > 0) {
    if (rest.startsWith(GS)) {
      rest = rest.slice(1)
      continue
    }
    const fixed = Object.keys(FIXED).find((ai) => rest.startsWith(ai))
    const variable = Object.keys(VARIABLE).find((ai) => rest.startsWith(ai))
    if (variable && (!fixed || variable.length > fixed.length)) {
      const body = rest.slice(variable.length)
      const end = body.indexOf(GS)
      const value = (end === -1 ? body : body.slice(0, end)).slice(0, VARIABLE[variable])
      found.set(variable, value)
      rest = body.slice(value.length)
    } else if (fixed) {
      const value = rest.slice(fixed.length, fixed.length + FIXED[fixed])
      if (value.length < FIXED[fixed]) break
      found.set(fixed, value)
      rest = rest.slice(fixed.length + FIXED[fixed])
    } else {
      // Identificador que o Valide não usa: o que já foi lido continua valendo
      break
    }
  }
  return found
}

/** O que o código 2D diz, ou null quando o texto não é um código GS1 com GTIN */
export function parseGs1(raw: string): Gs1Read | null {
  const text = raw.trim()
  if (text.length < 16) return null
  const found = fields(text)
  const gtin = found?.get("01") ?? found?.get("02")
  if (!found || !gtin || !/^\d{14}$/.test(gtin)) return null
  return {
    gtin,
    lot: found.get("10") || null,
    expiresAt: found.has("17") ? gs1Date(found.get("17")!) : null,
    serial: found.get("21") || null,
  }
}

/**
 * Os jeitos de o mesmo número estar no cadastro: o GTIN-14 tem zeros à
 * esquerda que o EAN-13, o UPC e o EAN-8 da caixa não têm.
 */
export function barcodeCandidates(gtin: string): string[] {
  const list = [gtin]
  for (const cut of [1, 2, 6]) {
    if (/^0+$/.test(gtin.slice(0, cut))) list.push(gtin.slice(cut))
  }
  return list
}

/** O lote do produto com o número lido, sem diferença de maiúscula */
export function findLotByCode<T extends { code: string }>(
  lots: T[],
  code: string | null | undefined,
): T | null {
  const wanted = code?.trim().toLowerCase()
  if (!wanted) return null
  return lots.find((lot) => lot.code.toLowerCase() === wanted) ?? null
}

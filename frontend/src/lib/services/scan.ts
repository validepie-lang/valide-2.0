import { getProducts } from "@/lib/services/products"
import { barcodeCandidates, parseGs1, type Gs1Read } from "@/lib/utils/gs1"
import type { Product } from "@/lib/types"

export type Scanned = {
  /** o que mostrar na busca: o código de barras do código 2D, ou o texto digitado */
  term: string
  /** o que o código 2D da caixa disse (lote e validade), quando foi ele */
  read: Gs1Read | null
  /** o produto do código exato: abre direto */
  exact: Product | null
  results: Product[]
}

/**
 * O que a busca da entrada e da saída geral recebeu (issues 042, 063 e 083):
 * o código de barras ou o código interno exato, o nome, ou o código 2D da
 * caixa de remédio. Do código 2D sai o GTIN, que acha o produto pelo código
 * de barras do cadastro (o EAN-13 é o GTIN-14 sem o zero da frente), e o lote
 * e a validade lidos seguem para a tela do produto.
 */
export async function findScanned(raw: string, perPage: number): Promise<Scanned> {
  const read = parseGs1(raw)
  if (read) {
    const codes = barcodeCandidates(read.gtin)
    for (const code of codes) {
      const { data } = await getProducts({ search: code, perPage })
      const exact = data.find((p) => p.barcode === code)
      if (exact) return { term: code, read, exact, results: [exact] }
    }
    return { term: codes[codes.length - 1], read, exact: null, results: [] }
  }

  const term = raw.trim()
  const { data } = await getProducts({ search: term, perPage })
  const exact = data.find((p) => p.barcode === term || p.sku.toLowerCase() === term.toLowerCase()) ?? null
  return { term, read: null, exact, results: data }
}

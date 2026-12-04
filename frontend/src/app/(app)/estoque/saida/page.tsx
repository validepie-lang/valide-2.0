import { redirect } from "next/navigation"
import { PageHeader } from "@/components/layout/page-header"
import { EntrySearch } from "@/components/products/entry-search"
import { findScanned } from "@/lib/services/scan"
import { HOME_BACK, isFromHome, keepOrigin } from "@/lib/utils/origin"

export const metadata = { title: "Registrar saída" }

/** Quantos resultados mostrar: quem bipou quer um, quem escreveu o nome escolhe entre poucos */
const MAX_RESULTS = 8

/**
 * Saída geral (issue 063): registrar uma saída sem abrir o produto antes, pela
 * Home ou por Movimentações. É o passo 1 da entrada geral (issue 042, Inventar
 * e Mobile App For Inventory, Behance) com outra pergunta; escolhido o produto,
 * abre a saída que já existe (`/estoque/[id]/baixa`), com o primeiro lote que
 * não venceu já marcado, ou o lido no código 2D da caixa (issue 083).
 */
export default async function SaidaGeralPage({
  searchParams,
}: {
  searchParams: Promise<{ busca?: string; origem?: string }>
}) {
  const query = await searchParams
  const term = query.busca?.trim()
  // Veio do Início: Voltar e o fim da saída levam de volta a ele
  const fromHome = isFromHome(query.origem)

  let results = null
  let shown = term
  if (term) {
    const scan = await findScanned(term, MAX_RESULTS)
    // Código exato (o que o leitor manda) abre a saída do produto sem passar pela lista;
    // o código 2D da caixa leva junto o lote lido, que já vem marcado (issue 083)
    if (scan.exact) {
      const lot = scan.read?.lot ? `?lotelido=${encodeURIComponent(scan.read.lot)}` : ""
      redirect(keepOrigin(`/estoque/${scan.exact.id}/baixa${lot}`, fromHome))
    }
    results = scan.results
    shown = scan.term
  }

  return (
    <div>
      <PageHeader
        title="Registrar saída"
        description="Venda, avaria, roubo, vencimento ou consumo interno: primeiro o produto, depois o lote e a quantidade."
        back={fromHome ? HOME_BACK : { href: "/estoque/movimentacoes", label: "Voltar às movimentações" }}
      />
      <div className="max-w-3xl">
        <EntrySearch term={shown} results={results} mode="exit" fromHome={fromHome} />
      </div>
    </div>
  )
}

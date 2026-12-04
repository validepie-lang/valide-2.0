import { Info } from "lucide-react"
import { Card, CardTitle } from "@/components/ui/card"
import { StockPreviewRow } from "@/components/products/stock-preview-row"
import { formatQuantity } from "@/lib/utils/format"
import type { Lot, Product } from "@/lib/types"

/**
 * "Como o estoque fica" da entrada (issue 028), com os lotes que já existem
 * para não repetir um código. Saiu de `entry-form.tsx` na issue 072, quando o
 * formulário ganhou fornecedor e nota fiscal.
 *
 * Issue 083: a lista de lotes saiu daqui, porque a escolha do lote já os
 * mostra; com um lote que já existe escolhido, diz como ele fica.
 */
export function EntrySummary({
  product,
  quantity,
  lot,
}: {
  product: Product
  quantity: string
  /** o lote que já existe e recebe a entrada; null é lote novo */
  lot?: Lot | null
}) {
  const amount = Number(quantity)
  const valid = quantity !== "" && Number.isFinite(amount) && amount > 0
  const qty = (n: number) => formatQuantity(n, product.unit)
  return (
    <Card>
      <CardTitle>Como o estoque fica</CardTitle>
      <dl className="mt-4 space-y-3">
        <StockPreviewRow label="Total agora" value={qty(product.totalQuantity)} />
        <StockPreviewRow
          label="Entrando"
          value={valid ? formatQuantity(amount, product.unit, { signed: true }) : "nada ainda"}
        />
        {lot ? (
          <StockPreviewRow
            label={`Fica no lote ${lot.code}`}
            value={qty(lot.quantity + (valid ? amount : 0))}
          />
        ) : null}
        <StockPreviewRow
          label="Fica no total"
          value={qty(product.totalQuantity + (valid ? amount : 0))}
          strong
          className="border-t border-line pt-3"
        />
      </dl>

      {product.lots.length === 0 ? (
        <p className="mt-5 text-body text-fg-muted">Nenhum lote ainda. Este será o primeiro.</p>
      ) : null}

      {/* Decisão de 10/10: a entrada grava ENTRADA no histórico, como a saída */}
      <p className="mt-5 flex gap-2 rounded-md bg-sunken p-3 text-label text-fg-muted">
        <Info className="size-4 shrink-0" aria-hidden />
        Seu nome, a data e a hora entram no histórico do produto automaticamente.
      </p>
    </Card>
  )
}

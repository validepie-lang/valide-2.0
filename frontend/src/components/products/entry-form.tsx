"use client"

import { UnsavedGuard } from "@/components/ui/unsaved-guard"
import { PackagePlus } from "lucide-react"
import { Button, LinkButton } from "@/components/ui/button"
import { Card, CardSubtitle, CardTitle } from "@/components/ui/card"
import { FormFailure, SubmitLabel } from "@/components/ui/form-status"
import { LotFields } from "@/components/products/lot-fields"
import { EntryLotChoice, RestockFields, SameLotNotice } from "@/components/products/entry-lot-choice"
import { EntrySummary } from "@/components/products/entry-summary"
import { EntryOriginFields } from "@/components/products/entry-origin-fields"
import { useEntryForm } from "@/components/products/use-entry-form"
import type { Product } from "@/lib/types"

/**
 * Entrada de um lote num produto que já existe (issue 028).
 *
 * Abre do detalhe do produto, como o "Adjust Stock" do Inventar (Behance), e
 * repete o desenho da saída: campos à esquerda, o resultado à direita antes de
 * gravar. O botão de registrar nunca fica desabilitado (Primer, Saving).
 * Endpoint: POST /products/:id/lots, que grava também a ENTRADA no histórico.
 * Código de lote repetido no mesmo produto é recusado (decisões de 10/10).
 *
 * Desde a issue 054 grava: valida ao enviar (Primer, Forms), envia por server
 * action e, gravado, volta para onde o resultado aparece com a confirmação no
 * topo (Primer, Saving): o produto, ou a busca da entrada geral, para o
 * próximo da caixa que chegou.
 *
 * Issue 083: com lotes no produto, "Para qual lote?" vem antes dos campos.
 * Lote que já existe pede só a quantidade e soma a ele (`POST
 * /products/:id/lots/:lotId/entries`, v36); número repetido em "Lote novo"
 * oferece somar, em vez de só recusar. O lote lido no código 2D da caixa já
 * vem escolhido, ou, se ainda não existe, preenchido como lote novo.
 */
export function EntryForm({
  product,
  soonThresholdDays,
  backHref = `/estoque/${product.id}`,
  focusLot = false,
  returnTo = "product",
  suppliers = [],
  read = null,
}: {
  product: Product
  soonThresholdDays: number
  /** para onde "Voltar sem registrar" leva: o produto, ou a busca da entrada geral (issue 042) */
  backHref?: string
  /** foco no número do lote ao abrir: quem acabou de bipar segue digitando (issue 042) */
  focusLot?: boolean
  /** depois de gravar: o produto, ou a busca da entrada geral (issue 054) */
  returnTo?: "product" | "entry"
  /** fornecedores que já existem na conta, para sugerir (issue 072, item 22) */
  suppliers?: string[]
  /** lote e validade ("AAAA-MM-DD") lidos no código 2D da caixa (issue 083) */
  read?: { code: string; expiresAt: string | null } | null
}) {
  const form = useEntryForm({ product, focusLot, returnTo, read })
  const { lots, target, lot, setLot, saving, existing, same, errors, ids } = form

  return (
    <UnsavedGuard>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void form.save()
        }}
        className="grid gap-4 lg:grid-cols-3"
      >
        <Card className="lg:col-span-2 lg:self-start">
          <CardTitle>O lote que está chegando</CardTitle>
          <CardSubtitle>
            {lots.length > 0
              ? "Chegou mais de um lote que já está aqui? Escolha o lote e informe só a quantidade."
              : "O número do lote e a validade vêm impressos na caixa, perto do código de barras."}
          </CardSubtitle>
          {lots.length > 0 ? (
            <EntryLotChoice
              lots={lots}
              value={target}
              onChange={form.setTarget}
              unit={product.unit}
              readCode={read?.code}
            />
          ) : null}
          <div className="mt-5">
            {existing ? (
              <RestockFields
                lot={existing}
                unit={product.unit}
                id={ids.quantity}
                value={lot.quantity}
                error={errors.quantity}
                readOnly={saving}
                onChange={(quantity) => setLot((current) => ({ ...current, quantity }))}
                readExpiresAt={
                  read?.code.toLowerCase() === existing.code.toLowerCase() ? read.expiresAt : null
                }
              />
            ) : (
              <>
                {/* Sem `takenCodes`: o número repetido vira "Somar ao lote", logo abaixo */}
                <LotFields
                  lot={lot}
                  index={0}
                  heading={null}
                  removable={false}
                  errors={errors}
                  readOnly={saving}
                  soonThresholdDays={soonThresholdDays}
                  onChange={(patch) => setLot((current) => ({ ...current, ...patch }))}
                  onRemove={() => undefined}
                />
                {same ? <SameLotNotice lot={same} onUse={() => form.sumToLot(same.id)} /> : null}
              </>
            )}
          </div>
          <EntryOriginFields
            value={form.origin}
            errors={form.originErrors}
            suppliers={suppliers}
            readOnly={saving}
            onChange={(patch) => form.setOrigin((current) => ({ ...current, ...patch }))}
          />
        </Card>

        <aside aria-label="Resumo" className="flex flex-col gap-4">
          <EntrySummary product={product} quantity={lot.quantity} lot={existing} />

          <div className="flex flex-col gap-2">
            {form.failure ? <FormFailure message={form.failure} /> : null}
            <Button type="submit" size="lg" aria-busy={saving}>
              <SubmitLabel saving={saving} icon={PackagePlus}>
                Registrar entrada
              </SubmitLabel>
            </Button>
            <LinkButton data-discard href={backHref} variant="ghost">
              Voltar sem registrar
            </LinkButton>
          </div>
        </aside>
      </form>
    </UnsavedGuard>
  )
}

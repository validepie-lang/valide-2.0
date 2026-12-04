# SPEC: O lote certo na bipagem

**Issue:** `docs/04-issues/083-lote-certo-na-bipagem.md` (sem PRD: muda fluxos que já existem, a entrada da 028 e 042 e a saída da 047 e 063)
**Autor:** Marcus Campos
**Data:** 15/10/2026
**Status:** aprovada
**Etapa da esteira:** 4 de 12

## 1. Resumo técnico

A entrada ganha a escolha do lote (os que existem e "Lote novo"); escolher um que existe envia só a quantidade para um endpoint novo. A saída marca o primeiro lote que não venceu e recusa venda de lote vencido. Uma função pura lê o código 2D da caixa (GS1); as buscas da entrada e da saída usam o GTIN para achar o produto e passam o lote lido adiante pela URL.

## 2. Rotas

| Rota | Muda |
| --- | --- |
| `/estoque/entrada?busca=` | Código 2D abre `?produto=&lido=&lotelido=&validadelida=` |
| `/estoque/entrada?produto=` | Lê `lotelido` e `validadelida`; mostra o que foi lido |
| `/estoque/saida?busca=` | Código 2D abre `/estoque/:id/baixa?lotelido=` |
| `/estoque/:id/baixa` | Lê `lotelido` e marca o lote |
| `/estoque/:id/entrada` | Também tem a escolha do lote |

## 3. Arquivos

### A criar

| Caminho | O que é |
| --- | --- |
| `src/lib/utils/gs1.ts` e `.test.ts` | Lê o código 2D; GTIN para código de barras; acha o lote pelo número |
| `src/lib/services/scan.ts` | `findScanned(termo)`: o produto pelo código exato ou pelo GTIN do código 2D, com o lote lido |
| `src/components/products/entry-lot-choice.tsx` | "Para qual lote?": os lotes do produto e "Lote novo" |
| `src/components/products/exit-details-card.tsx` | "O que está saindo", tirado do `exit-form.tsx` (passaria de 200 linhas) |
| `src/components/products/use-entry-form.ts` | **Entrou na execução:** o estado e o envio da entrada, tirados do `entry-form.tsx` (passava de 200 linhas) |

### A modificar

| Caminho | O que muda |
| --- | --- |
| `src/lib/utils/lot-draft.ts` e `.test.ts` | `validateRestock`: a quantidade da entrada num lote que existe |
| `src/lib/utils/exit-draft.ts` e `.test.ts` | Lote vencido não sai como Venda nem Consumo interno; `defaultExitLot` |
| `src/lib/utils/demo-journal.ts` e `.test.ts` | Entrada `restock`: soma ao lote e vira ENTRADA no histórico |
| `src/lib/services/lots.ts`, `src/lib/actions/lots.ts` | `restockLot` / `addToLot` |
| `src/lib/services/movements.ts` | O simulado recusa venda de lote vencido, como o servidor |
| `src/components/products/entry-form.tsx`, `entry-summary.tsx` | A escolha do lote; o resumo diz como o lote escolhido fica |
| `src/components/products/exit-form.tsx`, `exit-lot-picker.tsx` | Lote marcado, motivo em Vencimento, o lote lido |
| `src/components/products/entry-search.tsx`, `camera-scan.tsx` | Texto do código 2D; a câmera lê DataMatrix |
| `src/app/(app)/estoque/entrada/page.tsx`, `saida/page.tsx`, `[id]/baixa/page.tsx` | Usam `findScanned` e passam o lote lido |
| `src/components/help/help-content.tsx` | **Entrou na execução:** a resposta "Chegou mercadoria" fala da escolha do lote e do código 2D |
| Documentos | `business-rules.md` 2 e 3, decisão em `technical-decisions.md`, `api-contract.md` e `para-o-pedro.md` (v36), fila |

### A reutilizar

`ExitLotPicker` (o desenho do cartão de lote), `LotFields`, `QuantityStepper`, `EntryOriginFields`, `ScanSignal`, `StatusChip`, `record` do registro da demonstração.

## 4. Dados

```ts
/** POST /products/:id/lots/:lotId/entries (v36) */
type RestockInput = { quantity: number; supplier: string | null; invoiceNumber: string | null }
/** registro da demonstração */
{ t: "restock"; at; id; productId; lotId; lotCode; quantity; supplier?; invoiceNumber? }
```

## 5. Regras

- Lote existente: número e validade não mudam; a quantidade soma; a ENTRADA tem fornecedor e nota na observação, como a entrada de lote novo
- Lote vencido pode receber entrada (o aviso da 028 continua: existe para ser descartado)
- Saída: lote vencido não sai como `sale` nem `internal` (`422 EXPIRED_LOT_EXIT`). Avaria, roubo e vencimento passam
- Código 2D sem produto no estoque: a busca mostra "Nenhum produto" com o código de barras, e "Cadastrar produto" já com ele

## 6. Estados

Carregando e erro são os da entrada e da saída de hoje. Produto sem lote: a entrada mostra só o lote novo, sem a escolha. Lote lido que não existe, na saída: aviso em cima da lista.

## 7. Contrato (v36, proposto, não enviado)

- `POST /products/:id/lots/:lotId/entries` `{ quantity, supplier?, invoiceNumber? }` → `201 { lot, movement }`. `404 LOT_NOT_FOUND`
- `POST /movements/out`: `422 EXPIRED_LOT_EXIT` para venda ou consumo interno de lote vencido
- `GET /products?search=`: o front manda o EAN-13 tirado do GTIN-14 (sem o zero da frente)

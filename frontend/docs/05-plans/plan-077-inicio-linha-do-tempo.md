# Plano 077: Início, linha do tempo de vencimentos

## Como

- Colunas em HTML e CSS, sem Recharts: cada coluna é um link (`?prazo=vencidos` ou `?prazo=<início da semana>`), então a escolha funciona no servidor, pelo teclado e sem JavaScript, e o leitor de tela lê o nome de cada uma
- A página lê `prazo`, escolhe a coluna (`pickBucket`) e pede os lotes dela pelo `GET /lots` do calendário (v17), que ganha o valor de cada lote e `expiresFrom` opcional (v31)
- Os totais saem do `GET /dashboard`: `lotTotals` (vencidos e 30 dias, lotes e valor) e, por semana, `soonLotCount` e `value` (v31)

## Arquivos

| Arquivo | Mudança |
| --- | --- |
| `src/lib/types/index.ts` | `ExpiryWeekPoint.soonLotCount` e `value`; `DashboardData.lotTotals`; `CalendarLot.value` |
| `src/lib/mocks/dashboard.ts` | Semanas com a parte dentro dos 30 dias e o valor; totais de lotes; só lote com quantidade |
| `src/lib/services/lots.ts` | `getLotsExpiring` com `from` opcional e o valor do lote |
| `src/lib/utils/expiry-timeline.ts` e `.test.ts` (novos) | As colunas, a escolha pelo endereço, o intervalo de datas, a altura de cada parte |
| `src/components/dashboard/expiry-timeline.tsx` (novo) | O cartão: topo, colunas e a lista |
| `src/components/dashboard/expiry-timeline-bars.tsx` (novo) | As colunas com trilho |
| `src/components/dashboard/expiry-timeline-lots.tsx` (novo) | A lista da coluna escolhida |
| `src/app/(app)/page.tsx` | Troca os três blocos pelo cartão; lê `prazo` |
| `src/components/dashboard/expiry-week-chart.tsx`, `expiry-week-headline.ts`, `expiring-soon-list.tsx` | Saem (só a Home usava) |
| `src/app/(app)/estoque/calendario/*` | Nada muda; o tipo ganha `value`, que ele ignora |
| Documentos | issue, contrato v31 (`api-contract.md`, `para-o-pedro.md`), `design-system.md` 14.5 (gráfico de vencimentos), validação, `ficou-de-fora.md` |

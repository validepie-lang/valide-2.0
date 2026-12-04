# Plano 084: Fotos dos produtos em todo o estoque

## Como

1. Busca de imagens por produto (nome, apresentação e marca), dez candidatas; baixar as de lojas e catálogos; prancha com as candidatas e escolha uma a uma: a embalagem certa, inteira, sobre fundo branco, sem montagem
2. 640 x 640 px, JPEG, fundo branco, em `public/produtos/<produto>.jpg`; `mocks/product-photos.ts` liga nome e foto, e o catálogo preenche `photoUrl`
3. `photoUrl` opcional nos itens de lote (`ExpiringSoonItem`, que o `CalendarLot` herda, e `ListableLot`), preenchido pelos serviços simulados com a foto do produto
4. `ProductArt` (o quadro com foto ou desenho, da loja) nas listas; `ProductPhoto` do detalhe com `object-contain` e `bg-photo`
5. Conferência por CDP: estoque, detalhe, entrada, Início, calendário, Retirar vencidos, Meus anúncios, Lide; 1440 e 360, claro e escuro

## Arquivos

| Arquivo | Mudança |
| --- | --- |
| `public/produtos/*.jpg` (novos) | As fotos |
| `src/lib/mocks/product-photos.ts` (novo) | Nome do produto → foto |
| `src/lib/mocks/catalog.ts` | `photoUrl` do produto |
| `src/lib/types/index.ts` | `photoUrl?` em `ExpiringSoonItem` e `ListableLot` |
| `src/lib/services/lots.ts`, `dashboard.ts`, `network.ts`, `lide.ts` (e o que montar lote) | Levam a foto do produto |
| `src/components/products/product-table.tsx`, `product-photo.tsx`, `entry-search.tsx`, `discard-row.tsx` | Miniatura; foto inteira no detalhe |
| `src/app/(app)/estoque/entrada/page.tsx` | Foto no cartão do produto |
| `src/components/dashboard/expiry-timeline-lots.tsx`, `shelf-tip-card.tsx` | Miniatura |
| `src/components/calendar/expiry-day.tsx` | Miniatura |
| `src/components/network/listable-lots.tsx`, `src/components/lide/lide-answer.tsx` | A foto no lugar do desenho |
| `src/components/network/product-art.tsx` | **Entrou na execução:** tamanho `row` (40 px) e `sizes` por tamanho |
| `src/app/(app)/estoque/retirar-vencidos/page.tsx`, `src/components/products/discard-batch.tsx` | **Entrou na execução:** a foto na linha de Retirar vencidos |
| `src/lib/mocks/dashboard.ts`, `src/lib/utils/network-state.ts` | **Entrou na execução:** levam a foto do produto (no lugar de `network.ts` e `dashboard.ts` dos serviços, que só repassam) |
| Documentos | issue, validação, `api-contract.md` e `para-o-pedro.md` (v37: `photoUrl` nos lotes), fila |

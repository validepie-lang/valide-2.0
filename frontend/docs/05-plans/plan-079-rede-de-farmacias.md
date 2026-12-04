# Plano 079: Rede de farmácias, vender o lote antes de vencer

## Como

- O estado da rede é o exemplo (`mocks/network.ts`) com o registro da demonstração aplicado por uma função pura (`utils/network.ts`), como os produtos na issue 071. Três entradas novas no registro: `listing` (anunciar), `order` (pedir) e `netOp` (tirar anúncio, aceitar, recusar, entregar). Cancelar pedido tira a entrada `order` do registro
- Entregar grava também a entrada `exit` com motivo `sale`, pelo mesmo `registerExit` da saída comum, então Movimentações, estoque e Início mudam sozinhos
- Desconto sugerido sobre o custo: até 15 dias, 50%; até 30, 35%; até 60, 20%; depois, 10%. A conta é sugestão na tela; quem grava o preço é quem anuncia, e o servidor confere
- As abas são rotas (`TabsNav`), e a busca e a ordem da vitrine moram na URL
- Cargo: `canTradeOnNetwork` (Farmacêutico e Administrador) esconde os botões; o servidor bloqueia

## Arquivos

Os da SPEC, seção 3, com estas mudanças na execução:

| Arquivo | Mudança |
| --- | --- |
| `src/lib/utils/network-state.ts` (novo) | **Entrou na execução:** o estado com o registro aplicado saiu de `network.ts`, que ficaria com duas responsabilidades |
| `src/components/network/expiry-line.tsx` (novo) | **Entrou na execução:** chip, data e distância, repetidos em quatro componentes |
| `src/components/network/network-header.tsx` (novo) | **Entrou na execução:** cabeçalho e abas no lugar do `layout.tsx`, porque o layout não recebe o `?cargo=` da demonstração |
| `src/app/(app)/rede/layout.tsx` | **Saiu:** ver acima |
| `src/components/products/product-lots-section.tsx` | **Saiu:** é a seção da edição; o detalhe (070) não a usa |
| `src/components/products/lot-situation.tsx`, `product-overview.tsx`, `src/app/(app)/estoque/[id]/page.tsx` | **Entraram na execução:** "Pôr à venda na rede" no cartão de situação do detalhe, com o cargo vindo da página |
| `src/components/help/help-content.tsx` | **Entrou na execução:** a resposta "Como vendo para outra farmácia um lote que vai vencer?" e o comentário que ainda dizia que a dica do Início levava à resposta dos vencidos (regra 10 da skill de design: texto que cita a interface acompanha a interface) |

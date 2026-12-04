# Plano 080: Rede de farmácias com cara de loja

## Como

- **Forma do produto** tirada do nome por uma função pura (`utils/product-form.ts`): "gotas" é frasco de gotas, "pó" é lata, creme/gel/FPS/gramas é bisnaga, comprimido/cápsula/drágea é cartela, ml/loção é frasco, o resto é caixa. O desenho (`product-art.tsx`) é SVG com as cores do tema (base neutra e um toque da marca), sem cor de status
- **Carrinho** num cookie próprio (`valide_carrinho`, só `offerId` e quantidade), lido no servidor para a contagem e a página; gravado por server action. É estado da tela, não dado do servidor: o envio faz um `POST /network/orders` por lote, como o "Pedir" da 079
- As contas do carrinho (agrupar por farmácia, limitar ao disponível, marcar esgotado, totais) em `utils/cart.ts`, com teste
- A oferta por id vem de `GET /network/offers/:id` (v34); no simulado, do mesmo estado da vitrine

## Arquivos

| Arquivo | Mudança |
| --- | --- |
| `src/lib/types/index.ts` | `NetworkOffer.photoUrl`, `CartItem` |
| `src/lib/utils/product-form.ts`, `src/lib/utils/cart.ts` (novos) e testes | Forma do produto; contas do carrinho |
| `src/lib/mocks/network.ts` | `photoUrl: null` |
| `src/lib/services/network.ts` | `getOffer(id)` |
| `src/lib/services/cart.ts` (novo) | Ler e gravar o cookie do carrinho, a visão do carrinho, enviar |
| `src/lib/actions/network.ts` | Pôr no carrinho, mudar, tirar, enviar; sai `orderFromOffer` |
| `src/components/network/product-art.tsx` (novo) | O desenho ou a foto |
| `src/components/network/add-to-cart.tsx` (novo) | "Adicionar" no cartão; quantidade e total na página da oferta |
| `src/components/network/cart-lines.tsx`, `cart-summary.tsx`, `cart-link.tsx` (novos) | Carrinho e o link com a contagem |
| `src/components/network/offer-card.tsx`, `listable-lots.tsx`, `network-header.tsx` | Imagem, selo, link e o carrinho |
| `src/components/network/order-dialog.tsx` | Sai |
| `src/app/(app)/rede/page.tsx`, `compras/page.tsx` | Carrinho na vitrine; aviso de vários pedidos enviados |
| `src/app/(app)/rede/oferta/[id]/page.tsx`, `src/app/(app)/rede/carrinho/page.tsx` (novos) | Página da oferta e carrinho |
| `src/components/dashboard/shelf-tip-card.tsx`, `src/app/(app)/page.tsx` | O cartão do Início vira prévia dos lotes à venda |
| `public/inicio/farmaceutica-prateleira.jpg` | Sai |
| Documentos | issue, `api-contract.md` e `para-o-pedro.md` (v34), validação, `ficou-de-fora.md` (fila) |
| `src/components/help/help-content.tsx` | **Entrou na execução:** a resposta da rede diz que a compra passa pelo carrinho |

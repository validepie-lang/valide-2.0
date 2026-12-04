# Issue 080: Rede de farmácias com cara de loja: produto, página da oferta e carrinho

**Origem:** pedido do Marcus em 14/10/2026, depois da 079: "mais cara de e-commerce" (escolheu foto do produto, página de cada oferta, carrinho e selo de desconto). No meio, pediu também para trocar a foto da farmacêutica do cartão do Início, que "não tem nada a ver com e-commerce".
**PRD e SPEC:** os da 079 (`prd-rede-de-farmacias.md`, `spec-rede-de-farmacias.md`); esta issue é a segunda fase, com o que muda abaixo.
**Status:** executada e validada.
**Depende de:** 079. Contrato v34 (foto e a oferta por id); até lá, dado simulado.

## Referências

| Fonte | Avaliação | O que veio dela |
| --- | --- | --- |
| E-Commerce. Sprout Eco Food Market (Behance) | 1.397 curtidas | Página do produto: imagem grande à esquerda; à direita o nome, a situação em selo, os atributos em lista e uma caixa com total, quantidade (− e +) e "Add to cart". "People also like" com cartões pequenos, selo de desconto e "Add". Checkout com "Your order" à direita: cada item com miniatura, quantidade e remover; subtotal, total e um botão só. "Cart: 6" no topo |
| ShoreTrade, Apps (Behance, issue 079) | 4.675 curtidas | O pedido separado por quem vende: no B2B cada fornecedor recebe o seu |
| Medibazar, Medical eCommerce (Behance) | 2.771 curtidas | Loja de produto de saúde: o produto em destaque sobre fundo claro, preço e desconto juntos no cartão |

## Faz

- **Imagem do produto:** sem foto (o exemplo não tem), um desenho neutro da forma do produto, tirado do nome: cartela de comprimidos, frasco de gotas, frasco, bisnaga, lata ou caixa. Com foto (`photoUrl`, v34), a foto. Na vitrine, na página da oferta, no carrinho, nos lotes que podem ir à venda e no Início
- **Selo de desconto** sobre a imagem ("−50%"), na cor da marca
- **Página da oferta** (`/rede/oferta/[id]`): imagem, nome, validade, atributos (marca, lote, validade, quem vende, distância, anunciado em), caixa de compra com total, quantidade e "Adicionar ao carrinho", e "Mais desta farmácia"
- **Carrinho** (`/rede/carrinho`): lotes agrupados por farmácia (cada farmácia recebe o seu pedido), quantidade e remover em cada item, resumo à direita com o total e quanto fica abaixo do custo, e "Enviar N pedidos". "Carrinho" com a contagem no cabeçalho da Rede. Mora num cookie do navegador
- **Cartão da vitrine:** a imagem e o selo no alto, o nome leva à página da oferta, e "Adicionar" no lugar de "Pedir" (a janela de pedir sai)
- **Início:** o cartão com a foto da farmacêutica vira uma prévia: os três lotes seus que vencem antes e podem ir à venda, cada um com o desenho, o preço sugerido e o selo, e "Pôr à venda"

## Não faz

- Pagamento, frete e endereço no carrinho (continuam fora do Valide, decisão de 14/10)
- Avaliação de farmácia ou de produto
- Foto real de produto de marca: o exemplo não tem, e usar foto de embalagem de marca sem licença não pode

## Critérios de aceite

- [x] Vitrine: cada cartão com imagem e selo; o nome abre a página da oferta
- [x] Adicionar na vitrine e na página da oferta: o cabeçalho mostra a contagem; o botão vira "No carrinho"
- [x] Carrinho: agrupa por farmácia, muda quantidade (até o disponível), remove; o total fecha com a soma das linhas
- [x] Enviar: um pedido por lote, todos em Minhas compras esperando resposta; o carrinho esvazia
- [x] Oferta esgotada no carrinho aparece marcada e não vai no envio
- [x] Início: sem a foto; três lotes reais com preço sugerido e "Pôr à venda"
- [x] Balconista vê sem botões de compra
- [x] 360, 1440, claro e escuro, teclado

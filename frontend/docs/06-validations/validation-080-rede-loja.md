# Validação 080: Rede de farmácias com cara de loja

**Data:** 14/10/2026
**Como:** Chrome headless por script (`cdp080.mjs`, passos `loja`, `cartao`, `largo`, `loja360`, `lojaescuro`, `lojabalconista`), em 1440 e 360, claro e escuro, no modo de demonstração.
**Capturas:** `telas-novas/080/`

## Resultado

| Critério | Resultado |
| --- | --- |
| Vitrine | Cada cartão com o desenho do produto (cartela, frasco de gotas, bisnaga, frasco, lata) e o selo "−50%" na cor da marca; o nome abre `/rede/oferta/<id>` |
| Adicionar | Paracetamol, Dipirona e Loratadina: o cabeçalho passa a "Carrinho 3" e o botão do cartão vira "No carrinho" |
| Página da oferta | Cetaphil: imagem, "No prazo 10/12/2026 vence em 57 dias", atributos (marca, lote, validade, disponível, quem vende, distância, anunciado em), caixa com total e quantidade. 3 un, "Adicionar ao carrinho": "No carrinho. Ver o carrinho" e "Carrinho 4"; "Mais de Drogaria Bonfim" embaixo |
| Carrinho | Quatro farmácias, cada uma com subtotal; "−" no Paracetamol leva de 50 a 49 un e o total da linha a R$ 122,01; resumo "Lotes 4 · Abaixo do custo R$ 310,75 · Total R$ 601,57", "Enviar 4 pedidos" |
| Enviar | Vai para `/rede/compras?enviados=4`: "4 pedidos enviados", os quatro esperando resposta e destacados; o carrinho fica vazio ("Seu carrinho está vazio", "Ver a vitrine") |
| Esgotado | Coberto pelo teste de `cartView`: a linha esgotada sai do envio e aparece em "Esgotaram desde que você pôs no carrinho", com "Tirar" |
| Início | A foto saiu. "Venda o que vai vencer · 62 lotes seus podem ir para a vitrine da rede": Cataflam R$ 14,30 −50%, Amoxil BD R$ 21,35 −50%, Centrum Homem R$ 23,81 −50%, e "Pôr à venda" |
| Balconista | Nenhum "Adicionar", sem carrinho no cabeçalho, sem caixa de compra na oferta; o carrinho por link direto mostra "sem permissão" |
| Celular | 360 nas quatro telas, sem rolagem para o lado |
| Escuro | Vitrine, oferta e carrinho legíveis; o desenho fica em tom escuro sobre o fundo escuro |
| `tsc`, lint, testes | Sem erro; 254 testes passam (4 novos: forma do produto, carrinho por item, cookie, agrupar e limitar) |

## Defeitos achados no teste e corrigidos

- O desconto aparecia duas vezes no cartão (selo na imagem e pílula "50% abaixo"): com a imagem, fica só o selo
- O desenho ocupava pouco do quadro: tamanho por formato de quadro
- No celular o Início passou a 391 px: o nome longo do lote no cartão escuro alargava a coluna da grade (`min-w-0` no cartão)
- O botão do cartão do Início encostava no último lote

## Fica para depois

- Pagamento, frete e endereço (fora do Valide, decisão de 14/10)
- Foto real de produto: o exemplo não tem; com a v34 a foto de quem vende aparece no lugar do desenho

# Issue 079: Rede de farmácias, vender o lote antes de vencer

**Origem:** ideia da equipe, trazida pelo Marcus em 14/10/2026: o Valide vira uma rede de farmácias com um espaço de comércio para pôr à venda o lote perto de vencer e receber pedidos de outras farmácias. "Não vamos descartar mais": o cartão do Início muda. Ele pediu "algo só visual de comércio", sem backend.
**PRD:** `docs/02-prd/prd-rede-de-farmacias.md`. **SPEC:** `docs/03-specs/spec-rede-de-farmacias.md`.
**Status:** executada e validada.
**Depende de:** 078. Contrato v33 para o Pedro (anúncio, vitrine, pedido); até lá, dado simulado que guarda no navegador.

## Decisões do Marcus (14/10)

| Pergunta | Resposta |
| --- | --- |
| Quem compra | Só farmácias da rede |
| Preço | Desconto sugerido pelos dias que faltam; quem anuncia pode mudar |
| Até onde o pedido anda | Pedido, aceite e entrega; pagamento e frete combinados fora |
| Quais lotes | Qualquer lote ainda válido |

## Referências

| Fonte | Avaliação | O que veio dela |
| --- | --- | --- |
| ShoreTrade, Apps (Behance) | 4.675 curtidas | Marketplace B2B de pescado, perecível como o lote: a oferta mostra o preço por unidade, quanto resta e quem vende; os pedidos se separam por situação; o vendedor tem "à venda" e "vendido" |
| Medical marketplace (Behance) | 324 curtidas | Produtos médicos entre empresas: código, fornecedor, quantidade e preço numa linha, a situação do pedido em selo, número e data no pedido |
| Ctrl Panel, Ecommerce Management (Behance, issue 041) | 1.432 curtidas | Lista de pedidos com a situação e a ação de cada um na própria linha |
| WhatsApp, clique para conversar (issue 078) | | O contato entre as farmácias com a mensagem pronta, sem servidor de mensagem |

## Faz

- **Menu:** item "Rede" no trilho
- **Comprar (`/rede`):** vitrine de cartões, como a oferta do ShoreTrade: validade com o chip de status, produto, lote, preço por unidade com o custo de referência riscado e o desconto, quanto resta, farmácia e distância. Busca e ordem (vence antes, maior desconto, mais perto). "Pedir" abre a janela com quantidade e total
- **Meus anúncios (`/rede/anuncios`):** três números no topo (à venda, esperando resposta, já recuperado), os anúncios com "Tirar da vitrine" e os lotes que podem ir à venda, do que vence antes, com o preço sugerido e "Pôr à venda"
- **Pedidos recebidos (`/rede/pedidos`):** esperando resposta (Aceitar, Recusar), aceitos (Marcar como entregue, WhatsApp), entregues e recusados
- **Minhas compras (`/rede/compras`):** a situação de cada compra; cancelar enquanto não houve resposta; WhatsApp quando aceita
- **Entregue:** grava a SAÍDA do lote com motivo Venda, que aparece em Movimentações
- **Início:** o cartão com foto passa a "Venda o que vai vencer", com "Pôr à venda" para Meus anúncios
- **Detalhe do produto:** "Pôr à venda na rede" no cartão de situação do lote que vence primeiro, quando ele ainda é válido

## Não faz

- Venda ao público, pagamento, frete, carrinho
- Lote vencido à venda
- Entrada automática do lote comprado no estoque de quem compra
- "Pôr à venda" na linha do tempo do Início; item na barra do celular; aviso no sino
- Backend

## Critérios de aceite

Os da SPEC, seção 10. Todos conferidos em `docs/06-validations/validation-079-rede-de-farmacias.md`.

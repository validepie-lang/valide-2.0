# Validação 079: Rede de farmácias, vender o lote antes de vencer

**Data:** 14/10/2026
**Como:** Chrome headless por script (`cdp079.mjs`, passos `fluxo`, `mov`, `balconista`, `celular`, `escuro`), em 1440 e 360, claro e escuro, no modo de demonstração, com o mesmo perfil do navegador entre os passos para o registro (cookie) valer.
**Capturas:** `telas-novas/079/`

## Resultado

| Critério da SPEC | Resultado |
| --- | --- |
| O cartão do Início leva a Meus anúncios | "Venda o que vai vencer", "Pôr à venda" → `/rede/anuncios` |
| Pôr à venda | Cataflam CF3345 (vence em 3 dias, custo R$ 28,60): sugerido R$ 14,30, "50% abaixo do custo, porque vence em 3 dias"; "Se vender tudo, voltam R$ 71,50 / Se vencer, a perda é de R$ 143,00". Gravado: aparece em "Na vitrine" e sai de "Pode ir à venda"; "À venda na vitrine" passa de R$ 446 para R$ 518 em 3 anúncios |
| Pedir | Paracetamol (50 un): 200 é recusado com "Esta oferta tem 50 un disponíveis. Confira a quantidade."; 20 un dão R$ 49,80. Vai para `/rede/compras?pedido=…`, com "Pedido 1792 enviado para Drogaria Itapuã" e a linha destacada, "Esperando resposta". Na vitrine, o Paracetamol passa a 30 un |
| Cancelar | O pedido some de Minhas compras |
| Aceitar | 1042 (Bonfim, 12 un de Losartana) vai para "Para entregar", com "Conversar pelo WhatsApp" (`wa.me/5571998124471?text=Olá, Drogaria Bonfim! … Aceitamos o pedido 1042 … total R$ 71,64. Vamos combinar a entrega e o pagamento?`) |
| Recusar | 1044 (Itapuã) vai para "Recusados"; o anúncio da Neosaldina sai da vitrine depois disso |
| Entregar | 1039 (Rio Vermelho, 20 un) vai para "Entregues". Em Movimentações, no topo: "Losartana … Lote LS4471. Venda pela rede para Farmácia Rio Vermelho, pedido 1039 · Saída, venda · −20 un". "Já recuperado pela rede": R$ 119 |
| Tirar da vitrine com pedido aceito | Recusado: "Este anúncio tem pedido esperando resposta ou para entregar. Resolva os pedidos antes de tirá-lo da vitrine." |
| Detalhe do produto | "Pôr à venda na rede" no cartão "Lote LS4471 vence em 16 dias", só com lote ainda válido |
| Balconista (`?cargo=balconista`) | Nenhum "Pedir", nenhum botão nos pedidos, e a linha "Quem anuncia, compra e responde pedidos é o Farmacêutico ou o Administrador." |
| Vazio | Vitrine sem resultado: "Nenhum lote à venda com esse nome" e "Ver a vitrine inteira"; textos para anúncios, pedidos e compras vazios |
| Celular | 360: largura 360 nas quatro abas; abas e ordem rolam para o lado; vitrine em uma coluna |
| Escuro | Vitrine, anúncios, pedidos e a janela de pôr à venda legíveis |
| Ajuda | Resposta nova "Como vendo para outra farmácia um lote que vai vencer?", em Entrada e saída, com os quatro passos e os links para a rede |
| Cores | Validade só no chip; desconto e situação do pedido neutros ou na cor da marca |
| `tsc`, lint, testes | Sem erro; 250 testes passam (11 novos: desconto sugerido, vitrine, quantidade, registro aplicado, lotes à venda, mensagem do WhatsApp) |

## Defeitos achados no teste e corrigidos

- O "Pôr à venda" do produto tinha ido para a seção de lotes da **edição**, porque o detalhe (070) não usa aquela seção: passou para o cartão de situação do lote, no detalhe
- Pedidos recebidos: o preço quebrava ("por" / "un") e o total não alinhava de um grupo para o outro: a linha virou uma grade de colunas fixas; o selo "Esperando resposta" repetia o título do grupo e saiu de lá (fica em Minhas compras)
- "Conversar pelo WhatsApp" e "Marcar como entregue" quebravam em duas linhas no desktop: coluna das ações mais larga
- Cartão da oferta: o fio do rodapé encostava no custo riscado
- Janela de pedir: "R$ 49,80 abaixo do custo" ao lado do total de R$ 49,80 parecia o mesmo número: virou "a menos que o custo de quem vende"
- Celular: os três números de Meus anúncios empilhados ocupavam a primeira tela; os dois menores ficam lado a lado. "sugerido, 50% abaixo do custo" quebrava em três linhas: virou "50% abaixo do custo", e o subtítulo da seção diz que o preço é sugerido

## Fica para depois

- "Pôr à venda" direto da linha do tempo do Início
- Rede na barra do celular (continua com seis destinos; no celular chega-se pelo cartão do Início)
- Aviso no sino de pedido novo; entrada automática do lote comprado

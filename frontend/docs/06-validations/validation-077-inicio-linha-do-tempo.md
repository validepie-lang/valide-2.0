# Validação 077: Início, linha do tempo de vencimentos

**Data:** 14/10/2026
**Como:** Chrome headless por script (`cdp077.mjs`, um passo por vez), em 1440, 1024 e 360, claro e escuro, começando sem cookies (modo de demonstração).
**Capturas:** `telas-novas/077/` (`antes.png` é a captura que o Marcus mandou)

## Antes e depois

| Antes | Depois |
| --- | --- |
| Três blocos: gráfico de lotes por semana, "Retirar da prateleira" (produtos) e a tabela dos 30 dias (produtos) | Um cartão: custo e lotes dos 30 dias no topo, Vencidos e 8 semanas em colunas, a lista da coluna escolhida embaixo |
| As cinco barras âmbar somavam 25 lotes e a tabela dizia "Ver os 23" | Tudo em lotes: 23 no topo é a soma das partes âmbar |
| A semana de 12/11 inteira em âmbar | A semana que atravessa os 30 dias mostra a parte dentro (âmbar) e a de depois (base) |
| Título "As semanas de 22 out e 5 nov concentram 6 lotes cada" | Número no topo: "R$ 8.128 em 23 lotes, a preço de custo" |
| Tabela de quatro colunas esticada em 1.900px | Lista em duas colunas, com o custo de cada lote e o nome inteiro |

## Resultado

| Critério | Resultado |
| --- | --- |
| Fecha com o Valor em risco | Vencidos R$ 560,27 + 30 dias R$ 8.128 = R$ 8.688, o número do cartão de cima |
| Partes âmbar | 4 + 6 + 5 + 6 + 2 (parte de 12/11) = 23, o número do topo |
| Escolher a semana | Clicar em 22 out: endereço `?prazo=2026-10-22`, a coluna com `aria-current`, a lista "Semana de 22 a 28/10 · 6 lotes · R$ 1.842,80" com "Ver no calendário" |
| Voltar | O voltar do navegador devolve a escolha anterior (`?prazo=2026-10-29`) |
| Teclado | Tab chega em "Vencidos: 6 lotes, R$ 560,27" (cada coluna tem nome para leitor de tela); Enter na de 29/10 troca a lista |
| Vencidos | Escolhida por padrão quando há vencido: seis lotes, do mais antigo, e "Retirar os 6" |
| Coluna sem lote | 3 dez mostra 0, trilho vazio; a lista diz "Nenhum lote vence nesta semana." |
| Larguras | 1440 e 1024 alinhados; 360: página com 360, as colunas rolam dentro do cartão com alvo de 44px, lista numa coluna |
| Escuro | Trilho, partes e a coluna escolhida legíveis |
| `tsc`, lint, testes, build | Sem erro; 232 testes passam (8 novos: colunas, escolha pelo endereço, intervalo de datas, altura das partes) |

## Defeitos achados no teste e corrigidos

- O número do topo saiu em 24px e não puxava a leitura: passou a 32px da tela média em diante
- A coluna escolhida quase não aparecia, porque a barra cheia escondia o contorno do trilho: a coluna inteira ganha o fundo da marca

## Depois da publicação (14/10/2026): um valor em risco só, e o valor de cada coluna

| Critério | Resultado |
| --- | --- |
| Cartão de cima | "R$ 8.688", barra e legenda "R$ 560 vencidos · R$ 8.128 a vencer" |
| Topo da linha do tempo | Vencidos: "Vencidos, para retirar R$ 560 em 6 lotes"; 22/10: "Semana de 22 a 28/10 R$ 1.843 em 6 lotes" |
| Valor por coluna | R$ 560, 778, 1.843, 2.099, 2.447, 2.513, 802, 1.038 e 0 |
| Semana que atravessa os 30 dias | 12/11: "R$ 2.513 em 4 lotes" e "R$ 962 vencem dentro dos 30 dias e entram no valor em risco; o resto vence depois" |
| Soma | 778 + 1.843 + 2.099 + 2.447 + 962 = 8.129 em reais inteiros, os R$ 8.127,96 do "a vencer" (cada número arredondado sozinho; o valor com centavos aparece ao passar o mouse) |
| Testes | 233 (1 novo: a semana que atravessa a janela) |

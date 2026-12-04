# Issue 077: Início, linha do tempo de vencimentos

**Origem:** pedido do Marcus em 14/10/2026. A parte do Início abaixo dos indicadores (gráfico por semana, "Retirar da prateleira" e "Vencem nos próximos 30 dias") estava "solta, dispersa, fraca e pouco visual". Ele escolheu a direção "um cartão só".
**Status:** executada e validada.
**Depende de:** 076. Contrato v31 para o Pedro (valor por semana, totais de lotes, valor do lote); até lá, dado simulado.

## Diagnóstico

| Onde | Problema |
| --- | --- |
| Os três blocos | Respondem à mesma pergunta ("o que vence e quando") em três formas sem ligação: a barra não leva a lugar nenhum, a tabela não se organiza por semana, e o cartão de vencidos fica no meio |
| Unidades | O gráfico conta **lotes**; "Retirar os 6" e "Ver os 23" contam **produtos**. As cinco barras âmbar somam 25 e a tabela diz 23 |
| Semana que atravessa os 30 dias | A barra de 12/11 é toda âmbar, mas parte dos lotes dela vence depois da janela de A vencer |
| Gráfico | Sem número que puxe a leitura; o título descreve um empate; metade do card vazia; dois tons de âmbar parecem duas categorias |
| Tabela | Quatro colunas esticadas em 1.900px, repetindo o que o gráfico já mostra |

## Referências

| Fonte | Avaliação | O que veio dela |
| --- | --- | --- |
| Holo AI, Branding e Dashboard (Behance) | 2.103 curtidas | O cartão começa por um número grande com o contexto embaixo; barras finas, uma destacada, com uma etiqueta do valor em cima |
| MediLab, Medical Dashboard (Behance) | 1.755 curtidas | Barras sobre um trilho de fundo da altura toda: o cartão não fica vazio e a proporção se lê sem eixo |
| Ctrl Panel, Ecommerce Management (Behance, issue 041) | 1.432 curtidas | O gráfico funciona como filtro da lista embaixo dele |
| Inventra AI, Inventory SaaS (Behance) | 367 curtidas | Valor em dinheiro no topo do gráfico de estoque, com o pico destacado |

## Faz

- **Um cartão** no lugar dos três blocos: no topo, quanto custa o que vence nos próximos 30 dias e em quantos lotes; embaixo, as colunas e a lista
- **Colunas:** "Vencidos" (vermelho, status Vencido) e as 8 semanas seguintes, cada uma num trilho da altura toda. A parte dos lotes da semana que já está dentro dos 30 dias fica em âmbar e o resto na base neutra, então a semana que atravessa a janela mostra os dois
- **Escolher a coluna** (link, funciona sem JavaScript e pelo teclado) mostra embaixo os lotes dela, com o valor de cada um, e a ação certa: "Retirar os N" em Vencidos, "Ver no calendário" nas semanas. A coluna escolhida ganha o trilho na cor da marca e a etiqueta com o valor
- **Uma unidade:** lotes, no cartão inteiro. O dinheiro fecha com o "Valor em risco" de cima: vencidos mais os 30 dias
- Lista em duas colunas na tela grande, sem cortar o nome do produto
- No celular, as colunas rolam para o lado dentro do cartão, com alvo de 44px

## Não faz

- Mapa de calor pasta × semana (opção que o Marcus não escolheu)
- Comparação com a semana anterior por coluna
- Mudar o cartão "Valor em risco", os quatro estados, a rosca por pasta e a dica

## Critérios de aceite

- [x] Vencidos mais os 30 dias, em reais, dá o "Valor em risco" do cartão de cima
- [x] A soma das partes âmbar dá o número de lotes do topo
- [x] Clicar numa semana troca a lista e o endereço (`?prazo=`); voltar no navegador volta a escolha
- [x] Pelo teclado: Tab passa pelas colunas, Enter escolhe
- [x] Coluna sem lote mostra 0 e a lista diz que não há nada naquela semana
- [x] 360, 768, 1024 e 1440, claro e escuro

## Depois da publicação (14/10/2026)

O Marcus viu dois "valores em risco" diferentes na tela: R$ 8.688 no cartão de cima e R$ 8.128 no topo da linha do tempo. Os dois estavam certos (o primeiro é vencidos mais 30 dias, o segundo só os 30 dias), mas nada na tela mostrava a relação. Ele pediu também que cada coluna tivesse o seu valor, e que clicar calculasse o valor dela.

- O topo da linha do tempo passa a mostrar a **coluna escolhida**: "Vencidos, para retirar R$ 560 em 6 lotes", "Semana de 22 a 28/10 R$ 1.843 em 6 lotes"
- **Cada coluna mostra o seu valor** embaixo da data
- O cartão "Valor em risco" divide a barra e a legenda **em reais** ("R$ 560 vencidos", "R$ 8.128 a vencer"), não mais em produtos: as duas partes somam o número grande, e a de Vencidos é a mesma da coluna. As contagens continuam nos cartões de estado
- A semana que atravessa os 30 dias diz quanto dela entra no valor em risco ("R$ 962 vencem dentro dos 30 dias e entram no valor em risco; o resto vence depois"). Pede `soonValue` por semana (v31)
- A lista de baixo não repete nome e valor: "6 lotes, do que venceu há mais tempo"

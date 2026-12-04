# Validação 083: O lote certo na bipagem

**Data:** 15/10/2026
**Como:** Chrome headless por script (`cdp083.mjs`, passos `entrada`, `repetido`, `2d`, `saida`, `telas`), 1440 e 360, claro e escuro, no modo de demonstração. Os códigos 2D de teste foram gerados no padrão GS1 DataMatrix e lidos pelo ZXing no navegador.
**Capturas:** `telas-novas/083/`, com os dois códigos 2D de teste para mostrar a câmera lendo (`codigo-2d-dipirona-L2318.png`, lote que existe; `codigo-2d-dipirona-lote-novo.png`, lote L9001, que não existe)

## Resultado

| Caso | Resultado |
| --- | --- |
| Bipar o código de barras da Dipirona Sódica | Abre a entrada com "Para qual lote?": L2291 (Vencido), L2318 (No prazo) e "Lote novo", marcado; foco no número do lote |
| Escolher L2318 e informar 6 | Só "Quantidade que chegou", com "Soma ao lote L2318, que tem 62 un."; resumo "Fica no lote L2318 68 un", "Fica no total 82 un" |
| Registrar | "Entrada de 6 un do lote L2318 registrada"; o produto mostra L2318 com 68 un; Movimentações mostra a ENTRADA de hoje |
| Losartana: digitar "ls4602" em Lote novo | "Este produto já tem o lote LS4602, que vence em 20/04/2027. Chegou mais dele?" com "Somar ao lote LS4602"; o botão escolhe o lote e põe o foco na quantidade; enviar vazio diz "Informe quanto chegou deste lote." |
| Código 2D com o lote L2318 | Entrada abre com L2318 escolhido ("lido na caixa"), foco na quantidade e "Lido do código 2D: lote L2318, validade …" |
| Código 2D com validade diferente da do lote | Aviso neutro: "A validade lida na caixa, 03/12/2026, é diferente da do lote L2318, 25/11/2026. Confira a caixa: se for outro lote, escolha Lote novo." |
| Código 2D com o lote L9001, que não existe | Lote novo marcado, número L9001 e validade 31/03/2028 preenchidos |
| Código 2D de produto que não está no estoque | "Nenhum produto" com o código de barras, e "Cadastrar produto" |
| Saída da Dipirona | Marca o L2318 ("vence primeiro"), não o L2291 vencido |
| Escolher o L2291 | Motivo vira Vencimento sozinho; trocar para Venda: "Este lote está vencido: não pode ser vendido nem usado. Registre como Vencimento ou troque de lote."; enviar fica na tela |
| Balconista, L2291 e Venda | "… Troque de lote; o descarte é do farmacêutico ou do administrador." |
| Código 2D do L2291 na saída | Abre a saída com o L2291 marcado ("lido na caixa") e o motivo em Vencimento |
| Código 2D de lote que o produto não tem, na saída | "O lote ZZ77, lido na caixa, não está no estoque deste produto. Confira a caixa ou escolha o lote abaixo." |

| Critério | Resultado |
| --- | --- |
| Celular | Cartões de lote empilham; 360 sem rolagem para o lado na entrada e na saída |
| Escuro | Cartões, barra de situação e seleção legíveis |
| Teclado | Os lotes são rádios num `fieldset` com legenda; setas trocam o lote |
| `tsc`, lint, testes | Sem erro; 282 testes passam (23 novos: código 2D, soma no lote, lote vencido na saída, lote marcado) |

## Defeitos achados no teste e corrigidos

- O código 2D lido de verdade vem com um GS no começo (o FNC1), e o leitor recusava: o GS do começo é ignorado; o texto exato da leitura virou teste
- A validade lida diferente da do lote cadastrado passava calada: agora avisa, sem bloquear
- "ainda está no prazo" no texto da saída usava o nome de um estado de validade: virou "entre os que não venceram"
- O formulário de entrada e o de saída passaram de 200 linhas: o estado da entrada foi para `use-entry-form.ts`, e "O que está saindo" para `exit-details-card.tsx`

## Fica para depois

- Leitor 2D que não manda o separador GS no meio do código (o lote no fim é lido de qualquer jeito)
- Contrato v36 com o Pedro

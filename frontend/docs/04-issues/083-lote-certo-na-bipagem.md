# Issue 083: O lote certo na bipagem

**Origem:** pedido do Marcus em 15/10/2026: "se tiver o mesmo produto em lotes diferentes, dar para escolher o lote certo de vencimento, para não gerar gargalo na operação", conferindo a bipagem. A conferência achou três pontos e ele aprovou a recomendação ("pode seguir").
**SPEC:** `docs/03-specs/spec-lote-certo-na-bipagem.md`.
**Status:** executada e validada (`docs/06-validations/validation-083-lote-certo-na-bipagem.md`).
**Depende de:** 074 (bipagem e câmera). Contrato v36 para o Pedro (anotado, não enviado).

## O que a conferência achou

| Onde | Problema | Efeito no balcão |
| --- | --- | --- |
| Entrada depois de bipar | O formulário abre com o lote em branco e não mostra os lotes que o produto já tem. Mais caixas de um lote já cadastrado são recusadas ("Este produto já tem o lote X") | O operador para: não tem como somar ao lote que já existe |
| Saída | O lote marcado é o que vence primeiro, mesmo vencido. Na Dipirona Sódica, o L2291 venceu há 12 dias e vinha marcado para venda | Venda de lote vencido com um clique |
| Código de barras comum | É o mesmo para todos os lotes do produto | Bipar nunca diz qual lote está na mão |

## Referências

| Fonte | Avaliação | O que veio dela |
| --- | --- | --- |
| [Inventar](https://www.behance.net/gallery/186729165/Inventar-inventory-and-Warehouse-Management-system) (Fikri Studio, Behance, issues 028 e 049) | 524 curtidas | "Adjust Stock": escolher o item que já existe e informar só a quantidade |
| Mobile App For Inventory (Behance, issue 042) | | Leu o código, o item já vem escolhido; a pessoa só confirma a quantidade |
| A escolha de lote da saída (issue 047) | | Os mesmos cartões com a barra de situação, agora também na entrada |
| [Guia de Codificação de Medicamentos](https://www.gs1br.org/conteudo/materiais-tecnicos/MateriaisTecnicos/Guia%20de%20Apoio%20%C3%A0%20Codifica%C3%A7%C3%A3o%20de%20Medicamentos.pdf) (GS1 Brasil, RDC 157/2017 da Anvisa) | | O DataMatrix da caixa: GTIN (01), registro (713), série (21), validade (17) e lote (10) |

## Faz

- **Entrada: os lotes que já existem.** Depois de bipar (ou de abrir pelo produto), "Para qual lote?" mostra os lotes do produto, do que vence primeiro ao último, e "Lote novo". Escolhido um lote que já existe, só a quantidade (e fornecedor e nota, opcionais): o número e a validade são os do lote. A entrada soma ao lote e grava a ENTRADA no histórico
- **Número repetido vira atalho.** Em "Lote novo", digitar um número que o produto já tem mostra "Este produto já tem o lote X, que vence em dd/mm/aaaa" com "Somar ao lote X"
- **Saída: o lote marcado é o primeiro que não venceu.** Lote vencido continua na lista, mas não pode sair como Venda nem como Consumo interno. Escolher um lote vencido já põe o motivo em Vencimento (para quem pode descartar)
- **Código 2D da caixa (DataMatrix).** Bipado no leitor 2D ou lido pela câmera, o Valide acha o produto pelo GTIN e já marca o lote lido, na entrada e na saída. Lote que ainda não existe abre como lote novo, com número e validade preenchidos. Lote lido que não está no estoque, na saída, é avisado
- **Validade lida diferente:** se a validade do código 2D não é a do lote cadastrado com o mesmo número, a entrada avisa (sem bloquear): pode ser outro lote
- **Câmera** lê também o DataMatrix, no leitor do navegador e no ZXing

## Não faz

- Leitor 2D que não manda o separador GS: o lote no fim do código é lido; no meio, depende de o leitor estar configurado para mandar o separador (o padrão dos leitores 2D)
- Guardar o número de série (21): é da rastreabilidade da Anvisa, que o Valide não faz
- Juntar dois lotes com números diferentes

## Critérios de aceite

- [x] Entrada de produto com lotes mostra "Para qual lote?"; escolher um lote existente pede só a quantidade e soma a ele, com a ENTRADA no histórico
- [x] Número repetido em "Lote novo" oferece "Somar ao lote X"
- [x] Saída marca o primeiro lote que não venceu; venda de lote vencido é recusada com a explicação
- [x] Código 2D na busca da entrada e da saída abre o produto com o lote lido marcado; lote novo vem preenchido
- [x] 360 e 1440, claro e escuro, teclado

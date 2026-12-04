# Validação: voltar ao Início (correção de 16/10/2026)

**Pedido do Marcus:** "Na home, quando clica em Registrar saída ou Adicionar produto, ele leva para outra aba e não para a home. Quando sair dela, tem que voltar para a home." Caminho curto (bug pontual): os dois botões do Início (issue 063) abriam telas do Estoque, e Voltar e Cancelar delas levavam ao Estoque.

**Correção:** os botões do Início levam `origem=inicio`, que segue pela busca, pela escolha do produto e pela gravação (`src/lib/utils/origin.ts`). Com ela, Voltar, "Voltar sem registrar" e "Voltar sem salvar" levam ao Início, e a confirmação no produto oferece "Voltar ao início". Quem entra pelo Estoque ou por Movimentações continua voltando para lá.

| Caminho (CDP, 1440) | Resultado |
| --- | --- |
| Início, Registrar saída | `/estoque/saida?origem=inicio`, "Voltar ao início" |
| Busca "dipirona" | O resultado abre `/estoque/p1/baixa?origem=inicio` |
| Saída do produto | "Voltar ao início" e "Voltar sem registrar" levam a `/` |
| Registrar 1 un | Confirmação no produto com "Desfazer"; "Voltar ao início" leva a `/` |
| Início, Adicionar produto | "Voltar ao início" e "Voltar sem salvar" levam a `/` |
| Estoque, Adicionar produto | Continua "Voltar ao estoque" |
| Movimentações, Registrar saída | Continua "Voltar às movimentações" |
| `tsc`, lint, testes | Sem erro; 285 testes passam |

Fica de fora: o código bipado pela câmera e o "Desfazer" não levam a origem (voltam ao produto, como antes).

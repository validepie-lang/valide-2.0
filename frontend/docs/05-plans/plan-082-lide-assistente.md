# Plano 082: Lide, o assistente do Valide

## Como

- `lide-intents.ts`: o texto vira uma intenção (`health`, `report`, `price`, `risk`, `expiring`, `network`, `greeting`, `product`, `unknown`), na ordem em que a mais específica ganha; saúde sempre primeiro. Sem acento e em minúsculas. O período sai do texto: "semana" e "hoje" são 7 dias, o resto é a janela de A vencer
- `services/lide.ts` monta a resposta com os serviços de sempre, então os números são os mesmos das telas
- O painel é de cliente: guarda as mensagens na aba (sessionStorage, com try/catch), mostra "digitando…" pelo menos 600 ms para a resposta não piscar
- O relatório vem com a planilha pronta em texto; o navegador baixa com o `download.ts` que já existe

## Arquivos

Os da SPEC, seção 3, e `src/components/lide/lide-conversation.ts` (**entrou na execução**: as mensagens e o guardar na aba saíram do painel, que passava de 200 linhas).

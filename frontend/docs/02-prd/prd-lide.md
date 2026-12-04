# PRD: Lide, o assistente do Valide

**Autor:** Marcus Campos
**Data:** 15/10/2026
**Status:** aprovado (Marcus, 14/10/2026: "nome: LIDE; de resto, aprovado")
**Etapa da esteira:** 3 de 12

## 1. Problema

As respostas que a farmácia procura ("o que vence esta semana?", "quanto estou perdendo?", "por quanto vendo este lote?") estão espalhadas pelo Início, pelo calendário e pela rede. Quem está no balcão quer perguntar e receber a resposta pronta, sem saber em que tela ela mora.

## 2. Para quem

| Perfil | Cargo | Contexto de uso |
| --- | --- | --- |
| Balconista | Balconista | Entre um atendimento e outro, pergunta o que vence e onde está |
| Dono ou responsável | Farmacêutico ou Administrador | Pergunta quanto está em risco, por quanto vender e pede o relatório |

## 3. Por que importa

Dá um jeito mais fácil de chegar à informação, e é a ideia da equipe para o pitch: um assistente que conversa com os dados da farmácia.

## 4. Resultado esperado

Um botão no canto inferior direito abre uma conversa. A pessoa toca numa sugestão ou escreve, e recebe a resposta com os dados de agora e o botão para a tela certa.

## 5. Escopo

### Entra

- O botão e o painel de conversa, em todas as telas da área logada
- Cinco perguntas: o que vence (na semana ou no mês), quanto está em risco, preço sugerido para vender pela rede, relatório de vencimentos (com planilha), como vender na rede
- Pergunta sobre um produto pelo nome: os lotes dele, quando vencem e o preço sugerido
- Recusa educada para pergunta de saúde (dose, indicação, efeito): bula e farmacêutico

### Não entra (e por quê)

- **IA de verdade** (Claude ou outra): pede um servidor com a chave, trabalho do Pedro, e pode inventar resposta sobre remédio. A tela fica pronta para receber a IA depois, pelo contrato
- **Responder sobre saúde:** não é papel do sistema de estoque
- **Guardar a conversa no servidor:** a conversa vive na aba do navegador

## 6. Histórias de usuário

- Como balconista, quero perguntar o que vence esta semana, para separar antes de perder
- Como dono, quero perguntar quanto tenho em risco, para decidir o que fazer hoje
- Como farmacêutico, quero perguntar por quanto vender a dipirona, para pôr na rede
- Como dono, quero pedir o relatório de vencimentos, para mandar ao contador ou à equipe

## 7. Regras de negócio envolvidas

As que já existem: valor em risco (regra 8), janela de A vencer (1.2), desconto sugerido da rede (10). Nenhuma regra nova.

## 8. Dependências do backend

| Preciso de | De quem | Já existe no contrato? |
| --- | --- | --- |
| Os dados das respostas | Pedro | Sim: `GET /dashboard`, `GET /lots`, `GET /products`, `GET /network/listable-lots` |
| IA de verdade, no futuro | Pedro | Não. Proposto como v35 (`POST /assistant/messages`), sem pressa |

## 9. Critérios de sucesso

- Cada sugestão responde com os mesmos números das telas (regra "números da tela fecham")
- Pergunta fora do que o Lide sabe nunca fica sem resposta: ele diz o que sabe fazer

## 10. Riscos

| Risco | Impacto | Resposta |
| --- | --- | --- |
| Parecer IA e não ser | Médio na banca | O painel diz "respostas com os dados do seu estoque"; a apresentação explica que a IA entra depois |
| Pergunta de saúde | Alto | Recusa, com bula e farmacêutico |

## 11. Perguntas em aberto

- [ ] (Pedro) Quando houver IA: qual modelo, onde fica a chave, e o que ela pode ler

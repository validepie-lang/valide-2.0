# Validação 082: Lide, o assistente do Valide

**Data:** 15/10/2026
**Como:** Chrome headless por script (`cdp082.mjs`, passos `lide`, `chip`, `lide360`, `lideescuro`), 1440 e 360, claro e escuro, no modo de demonstração.
**Capturas:** `telas-novas/082/`

## Resultado

| Pergunta | Resposta do Lide |
| --- | --- |
| (abrir) | "Oi, Marcus! Sou o Lide…", as cinco sugestões, foco no campo |
| O que vence esta semana? | "4 lotes vencem nos próximos 7 dias: R$ 778 a preço de custo", os 4 lotes com chip e data, "Ver no calendário" |
| Quanto tenho em risco? | "R$ 8.688 em risco": R$ 560 vencidos (6 lotes) e R$ 8.128 a vencer (23 lotes), os mesmos números do Início, e "Ver produtos em risco" |
| Que preço você sugere para vender? | A tabela de desconto e os 5 lotes que vencem antes, com a foto ou o desenho, preço sugerido e "−50%", e "Pôr à venda" |
| Gere um relatório de vencimentos | Vencidos (6) R$ 560, até 7 dias (4) R$ 778, de 8 a 30 dias (19) R$ 7.350: 29 lotes e R$ 8.688, fechando com o Início; "Baixar planilha" |
| Como vendo na rede? | Os quatro passos e "Abrir Meus anúncios" |
| dipirona | "Achei 2 produtos com "dipirona": 3 lotes. O L2291 (Dipirona Sódica…) venceu há 12 dias", os lotes e "Ver no estoque" |
| Quando vence a losartana? | "O LS4471 vence em 16 dias; para vender pela rede, sugiro 35% abaixo do custo", os 2 lotes e "Abrir o produto" |
| posso tomar dipirona com café? | Recusa: bula e farmacêutico; sugere quando vence e por quanto vender |
| qual a capital da França | "Ainda não sei responder isso. Eu sei falar do seu estoque…" com as sugestões |

| Critério | Resultado |
| --- | --- |
| Navegar | A conversa continua depois de ir para outra tela (guardada na aba) |
| Teclado | Abre com foco no campo; Enter envia; Esc fecha e o foco volta ao botão |
| Celular | Painel em tela cheia, botão acima da barra de baixo; 360 sem rolagem para o lado |
| Escuro | Painel, balões e cartões legíveis |
| `tsc`, lint, testes | Sem erro; 259 testes passam (5 novos: intenções, saúde primeiro, produto, relatório em planilha) |

## Defeitos achados no teste e corrigidos

- "Quando vence a dipirona?" caía na lista geral de vencimentos: com produto citado, a resposta é do produto
- "dipirona" acha dois produtos (Sódica e Gotas) e o texto falava de um só: diz quantos achou e leva à busca do estoque
- O painel passou de 200 linhas: a conversa (mensagens, saudação, guardar na aba) foi para `lide-conversation.ts`

## Fica para depois

- IA de verdade (v35, com o Pedro)

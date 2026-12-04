# SPEC: Lide, o assistente do Valide

**PRD de origem:** `docs/02-prd/prd-lide.md`
**Autor:** Marcus Campos
**Data:** 15/10/2026
**Status:** aprovada
**Etapa da esteira:** 4 de 12

## 1. Resumo técnico

Um botão flutuante e um painel de conversa (componentes de cliente) montados no `AppShell`. A pergunta vai a uma server action, que reconhece a intenção por palavras-chave (função pura com teste) e monta a resposta em blocos com os serviços que já existem. Nenhum endpoint novo agora.

## 2. Rotas

Nenhuma. O painel vive sobre todas as telas da área logada.

## 3. Arquivos

### A criar

| Caminho | O que é |
| --- | --- |
| `src/lib/utils/lide-intents.ts` e `.test.ts` | Intenção a partir do texto; a planilha do relatório |
| `src/lib/services/lide.ts` | Monta a resposta com os serviços |
| `src/lib/actions/lide.ts` | `askLide(texto)` |
| `src/components/lide/lide-launcher.tsx` | O botão e o estado aberto/fechado |
| `src/components/lide/lide-panel.tsx` | Cabeçalho, conversa, sugestões e campo |
| `src/components/lide/lide-answer.tsx` | Os blocos da resposta |

### A modificar

| Caminho | O que muda |
| --- | --- |
| `src/lib/types/index.ts` | `LideAnswer` e os blocos |
| `src/components/layout/app-shell.tsx` | Monta o Lide |
| Documentos | `api-contract.md` e `para-o-pedro.md` (v35, futuro), fila |

### A reutilizar

`getLotsExpiring`, `getDashboard`, `getProducts`, `getListableLots`, `StatusChip`, `ProductArt`, `suggestedPrice`, `downloadText` (ou equivalente em `utils/download.ts`), `Logo`.

## 4. Dados

```ts
type LideBlock =
  | { kind: "lots"; lots: CalendarLot[]; total: number; link?: LideLink }
  | { kind: "risk"; total: number; expired: LotTotal; soon: LotTotal }
  | { kind: "prices"; lots: (ListableLot & { price: number; discount: number })[]; link?: LideLink }
  | { kind: "report"; title: string; rows: { label: string; lotCount: number; value: number }[]; csv: string; fileName: string }
  | { kind: "steps"; steps: string[]; link?: LideLink }
type LideLink = { href: string; label: string }
interface LideAnswer { text: string; blocks: LideBlock[]; suggestions: string[] }
```

## 5. Comportamento

1. O botão abre o painel; o foco vai ao campo. Esc ou o "Fechar" fecham, e o foco volta ao botão
2. A primeira mensagem do Lide cumprimenta pelo primeiro nome e mostra as sugestões
3. Tocar numa sugestão ou enviar o texto põe a pergunta na conversa, mostra "digitando…" e depois a resposta
4. A conversa fica guardada na aba (sessionStorage) enquanto a pessoa navega; "Nova conversa" recomeça

## 6. Estados

| Estado | O que mostra |
| --- | --- |
| Esperando | "Lide está digitando…" com três pontos (sem animação com `prefers-reduced-motion`) |
| Sem resposta do servidor | Mensagem do Lide: "Não consegui olhar o estoque agora. Tente de novo em instantes." |
| Não entendeu | O que ele sabe fazer, com as sugestões |
| Saúde | Recusa: bula e farmacêutico |

## 7. Design

Painel no padrão do GlowAI (Behance): data no topo, balões com hora, sugestões acima do campo, "Enviar". Resposta em cartões, como o resumo do Sisense AI Assistant. Cores: balão da pessoa em `bg-primary`, do Lide em `bg-sunken`; o botão em `bg-rail` com o V em lavanda (assinatura só sobre o escuro). Validade só no chip.

| Largura | Comportamento |
| --- | --- |
| 360px | Painel em tela cheia; o botão acima da barra de baixo |
| 768px e mais | Painel de 400 × 600 no canto inferior direito |

## 8. Critérios de aceite

- [ ] As cinco sugestões respondem com os números das telas
- [ ] "dipirona" responde com os lotes e o preço sugerido
- [ ] "posso tomar dipirona com café?" é recusada com bula e farmacêutico
- [ ] O relatório baixa uma planilha
- [ ] Teclado: abrir, escrever, enviar, fechar com Esc
- [ ] 360 e 1440, claro e escuro

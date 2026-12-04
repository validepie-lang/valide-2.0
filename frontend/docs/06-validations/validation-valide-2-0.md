# Validação: o valide-2.0 no repositório (09/11/2026)

**Pedido do Marcus:** "atualize nosso repo levando esse em consideração e coloque no ar", com o link de `validepie-lang/valide-2.0` (um commit do Antônio, "first commit", 07/11). Escolha dele: publicar só o repositório e o site; o backend fica para depois.

## O que o valide-2.0 tem

| Parte | Comparado com o nosso | O que entrou |
| --- | --- | --- |
| `frontend/` | Cópia do nosso commit `b21404f` (14/10, issue 076): 6 arquivos diferentes, 69 mais velhos que os nossos, 302 dos nossos não existiam lá | Só o que o Antônio mudou: `services/auth.ts` (login e sair no backend), o formulário de Entrar e o Sair do menu da conta. O CSV de exemplo da 051 mudou só no fim de linha; o `package-lock.json` perdeu os campos `"libc": ["glibc"]`, o que um npm mais antigo faz, sem mudar dependência. Os dois ficaram como os nossos |
| `backend/` | Novo: FastAPI, rotas de auth, empresa, pessoas, pastas, produtos, extras, lotes, movimentações e dashboard, sob `/api/v1` | Entrou inteiro, sem mudança |
| `database.py`, `supabase/`, `aplicar_migrations*.py` | A pasta `Banco/` de 07/10 foi para a raiz, com `database.py` reescrito, a 001 revista e as migrations 003 a 005 | Entraram; `Banco/` saiu do repositório |
| `README.md`, `CONTRIBUINDO.md` | Iguais aos nossos | O README agora diz quem cuida do backend e do banco e como subir |

## Conferido

| Caso (CDP, modo demonstração) | Resultado |
| --- | --- |
| Entrar, 1440, 360 e escuro | O desenho da 085, sem rolagem para o lado; "Esqueci a senha" leva a `/esqueci-a-senha` |
| Entrar com qualquer senha | Leva ao Início (a demonstração entra direto, como antes) |
| Menu da conta, Sair da conta | Leva a `/login` |
| `tsc`, lint, testes, `next build` | Sem erro; 285 testes passam |
| O `.env.example` do valide-2.0 (público) | Sem host e sem senha: só os valores padrão |

## Fica para depois

- Publicar o backend e ligar a área `auth`: o Antônio confirma o banco do Supabase (migrations 003 a 005); a equipe escolhe onde o backend roda; o Next reescreve `/api/v1` para ele
- Trocar a senha do Supabase: o `Banco/.env` esteve no repositório privado desde 07/10 e continua no histórico
- O backend pede Python 3.10 ou mais novo; este computador tem o 3.9, então ele não foi rodado aqui

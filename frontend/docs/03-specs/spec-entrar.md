# SPEC: Entrar, refeito pelas melhores telas de login do nicho

**Issue:** `docs/04-issues/085-entrar.md`
**Autor:** Marcus Campos
**Data:** 15/10/2026
**Status:** aprovada
**Etapa da esteira:** 4 de 12

## 1. Resumo técnico

O layout de autenticação passa a ter a coluna do formulário (logo, conteúdo centrado, rodapé) e um painel recuado, de cantos arredondados, com a marca (frase grande e um cartão), a partir do exemplo que o Marcus mandou. O carrossel (1ª versão) e a prateleira (2ª) saíram a pedido dele. Entra `/esqueci-a-senha`, que manda o usuário a uma server action; o pedido vira aviso no sino e marca a pessoa em Pessoas. No simulado, o pedido fica no registro da demonstração.

## 2. Rotas

| Rota | Tipo | Quem acessa |
| --- | --- | --- |
| `/login` | Server Component | Todos |
| `/esqueci-a-senha` | Server Component com formulário de cliente | Todos |
| `/cadastro-empresa` | Server Component | Todos |

## 3. Arquivos

### A criar

| Caminho | O que é |
| --- | --- |
| `src/components/auth/auth-brand-panel.tsx` | A metade da marca: logo, frase, apoio, o cartão com os dois valores e as barras |
| `src/components/auth/auth-tabs.tsx` | Entrar e Cadastrar farmácia lado a lado |
| `src/components/auth/password-request-form.tsx` | O formulário de "Esqueci a senha" e a confirmação |
| `src/app/(auth)/esqueci-a-senha/page.tsx` | A página |
| `src/lib/actions/auth.ts` | `requestPassword(login)` |
| `src/lib/services/password-requests.ts` | `POST /auth/password-requests`; os pedidos do simulado |

### A modificar

| Caminho | O que muda |
| --- | --- |
| `src/app/(auth)/layout.tsx` | Cabeçalho, coluna centrada, rodapé, painel recuado |
| `src/app/(auth)/login/page.tsx` | O formulário novo, sem o logo (vai para o cabeçalho) |
| `src/app/(auth)/cadastro-empresa/page.tsx` | Sem o logo, com as abas |
| `src/components/auth/signup-company-form.tsx` | Sem "Já tenho conta" (as abas fazem isso) |
| `src/components/layout/theme-toggle.tsx` | `tone="text"`: "Modo escuro" ou "Modo claro" com o nome, no rodapé |
| `src/components/auth/auth-showcase.tsx` | Sai: a prateleira mostra as situações no lugar da lista |
| `src/lib/utils/demo-journal.ts` e `.test.ts` | Entrada `pwreq` |
| `src/lib/services/notifications.ts` | O pedido vira aviso |
| `src/lib/services/users.ts`, `src/lib/services/session.ts` (getUsers) | `passwordRequestedAt` na pessoa; senha nova limpa o pedido |
| `src/lib/types/index.ts` | `User.passwordRequestedAt?` |
| `src/components/users/user-manager.tsx` | "Pediu senha nova" na linha |
| `src/components/users/user-badges.tsx` | **Entrou na execução:** o selo de cargo saiu de `user-manager.tsx` (passaria de 200 linhas), junto com o selo novo |
| Documentos | `api-contract.md` e `para-o-pedro.md` (v38), `ficou-de-fora.md`, `design-system.md` 14.9 (painel de entrar) |

### A reutilizar

`Logo`, `Field`, `Input`, `PasswordInput`, `Button`, `StatusChip`, `ProductArt`, `record` e `unrecord` do registro.

## 4. Regras

- A resposta de "Esqueci a senha" é a mesma para usuário que existe e que não existe (não revela quem está cadastrado). O servidor limita pedidos repetidos (`429`)
- Pedido de pessoa bloqueada não avisa ninguém
- Gravar uma senha nova para a pessoa em Pessoas limpa o pedido
- O painel não existe no celular (só a partir de 1024)

## 5. Estados

Formulário: enviando, enviado, erro de conexão (com o que fazer). Painel: fixo, sem movimento.

## 6. Contrato (v38, proposto, não enviado)

- `POST /auth/password-requests` `{ login }` → `202` sempre; `429 TOO_MANY_REQUESTS`
- Aviso `user_change` para os administradores: "<nome> pediu uma senha nova", com link para Pessoas
- `User.passwordRequestedAt: string | null`; `PATCH /users/:id` com `password` limpa

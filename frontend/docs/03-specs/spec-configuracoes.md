# SPEC: Configurações (foto, logotipo, linhas, salvar por seção)

**Issue:** `docs/04-issues/086-configuracoes.md` (sem PRD: muda Meu perfil e Empresa, das issues 033 e 059)
**Autor:** Marcus Campos
**Data:** 15/10/2026
**Status:** aprovada
**Etapa da esteira:** 4 de 12

## 1. Resumo técnico

Cada seção de Meu perfil e de Empresa vira um formulário próprio, com Cancelar e Salvar no cabeçalho, que aparecem quando a seção muda. As linhas passam a ter o rótulo à esquerda a partir de `lg`. Foto da pessoa e logotipo gravam na hora, como a foto em Pessoas (078). Na demonstração, uma miniatura feita no navegador fica num cookie, para aparecer no alto, no Início e na folha impressa.

## 2. Rotas

| Rota | Muda |
| --- | --- |
| `/configuracoes` | Sua foto; linhas; Seus dados e Senha com Cancelar e Salvar; "Sair dos outros aparelhos" |
| `/configuracoes/empresa` | Logotipo; linhas; quatro seções que gravam sozinhas; segundo telefone |
| `/` | O logotipo ao lado do nome da farmácia |
| `/estoque/retirar-vencidos` | O logotipo na folha impressa |

## 3. Arquivos

### A criar

| Caminho | O que é |
| --- | --- |
| `src/components/settings/setting-row.tsx` | A linha: rótulo e explicação à esquerda, campo à direita (`lg`) |
| `src/components/settings/section-actions.tsx` | "Alterações não salvas", Cancelar e Salvar de uma seção |
| `src/components/settings/use-section-form.ts` | Se a seção mudou, comparando com o que estava salvo; Cancelar |
| `src/components/settings/company-section-form.tsx` | Uma seção de Empresa que grava sozinha |
| `src/components/settings/image-field.tsx` | Enviar, trocar e remover foto ou logotipo |
| `src/lib/utils/image-thumb.ts` | Miniatura no navegador (canvas), para a demonstração |
| `src/lib/utils/demo-image.ts` e `.test.ts` | Confere a miniatura que chega ao servidor (tipo, tamanho, base64) |
| `src/lib/services/demo-images.ts` | Os cookies da foto e do logotipo da demonstração |

### A modificar

| Caminho | O que muda |
| --- | --- |
| `src/components/layout/settings-section.tsx` | `actions` no cabeçalho (no celular, no fim) |
| `src/components/settings/company-fields.tsx` | As quatro seções em linhas, com o segundo telefone |
| `src/components/settings/profile-name-form.tsx`, `password-form.tsx` | Linhas e ações na seção; "Sair dos outros aparelhos" |
| `src/app/(app)/configuracoes/page.tsx`, `empresa/page.tsx` | As seções novas |
| `src/lib/utils/settings-draft.ts` e `.test.ts` | `secondaryPhone`; telefone com DDD |
| `src/lib/services/settings.ts`, `src/lib/actions/settings.ts` | Foto, logotipo, `signOutOthers` |
| `src/lib/services/session.ts` | A foto e o logotipo da demonstração na sessão e em Pessoas |
| `src/lib/types/index.ts`, `src/lib/mocks/session.ts` | `Company.secondaryPhone` |
| `src/components/layout/header-actions.tsx` | A foto no alto |
| `src/app/(app)/page.tsx`, `src/components/products/discard-print-sheet.tsx`, `retirar-vencidos/page.tsx` | O logotipo |
| `src/lib/services/demo-store.ts` | "Apagar o que a demonstração guardou" apaga também a foto e o logotipo |
| Documentos | contrato v39, `para-o-pedro.md`, fila (086 feita, 092 criada) |

### A remover

`src/components/settings/company-form.tsx` (um formulário só, com Salvar no fim).

## 4. Dados

```ts
interface Company { /* ... */ secondaryPhone: string | null } // v39
/** POST /auth/password (v39) */
type PasswordChange = { currentPassword: string; newPassword: string; signOutOthers: boolean }
```

Miniatura da demonstração: `data:image/(webp|jpeg|png);base64,...`, até 3.800 caracteres, num cookie por imagem (`valide_foto`, `valide_logo`). Com a API ligada, o arquivo vai inteiro e a miniatura é ignorada.

## 5. Regras

- Salvar uma seção de Empresa manda o `PATCH /companies/current` com as outras seções como estavam salvas
- Seção com mudança: o aviso de sair sem salvar (046) continua valendo
- Segundo telefone opcional; preenchido, 10 ou 11 números com DDD
- Foto e logotipo: JPG, PNG ou WebP, até 2 MB (os da 070 e da 078)

## 6. Estados

Enviando, erro do envio (a imagem de antes continua), salvo ao lado do botão; seção sem mudança não mostra botões. Empresa sem permissão: o `NoPermission` de hoje.

## 7. Contrato (v39, proposto, não enviado)

- `POST /users/me/photo` (multipart, `foto`) → `{ avatarUrl }`; `DELETE /users/me/photo`
- `POST /companies/current/logo` (multipart, `logo`) → `{ logoUrl }`; `DELETE /companies/current/logo`. Só administrador
- `Company.secondaryPhone`, no `GET /auth/me` e no `PATCH /companies/current`
- `POST /auth/password` aceita `signOutOthers`: encerra as outras sessões da pessoa

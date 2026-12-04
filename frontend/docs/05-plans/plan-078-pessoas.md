# Plano 078: Pessoas com foto, telefone e a mensagem de acesso pronta para enviar

## Como

- O telefone vai junto do nome no `POST /users` e no `PATCH /users/:id`, só dígitos ou `null`
- A foto usa o mesmo caminho da foto do produto: server action com `FormData`, `photoFileError` conferindo antes, o simulado devolve `null` e a tela mostra o arquivo que já está no navegador
- A mensagem de acesso é montada no navegador com o que a pessoa acabou de digitar; nada dela vai ao servidor nem fica guardado

## Arquivos

| Arquivo | Mudança |
| --- | --- |
| `src/lib/types/index.ts` | `User.phone` |
| `src/lib/mocks/session.ts` | Telefone em parte da equipe |
| `src/lib/utils/user-contact.ts` e `.test.ts` (novos) | Telefone (dígitos, formato, erro), link do WhatsApp, a mensagem de acesso |
| `src/lib/utils/user-draft.ts` e `.test.ts` | `phone` no rascunho e na validação |
| `src/lib/services/users.ts`, `src/lib/actions/users.ts` | `phone` no criar e editar; enviar e remover foto (v32) |
| `src/components/ui/avatar.tsx` | Mostra a foto quando há |
| `src/components/users/user-form-dialog.tsx` | Campo de telefone, a foto na edição, e o painel da mensagem depois de salvar com senha |
| `src/components/users/user-photo-field.tsx` (novo) | Enviar, trocar e remover a foto |
| `src/components/users/access-message.tsx` (novo) | A mensagem pronta, "Enviar pelo WhatsApp" e "Copiar mensagem" |
| `src/components/users/user-manager.tsx` | Telefone e foto na lista; passa a senha salva para a janela mostrar a mensagem |
| `src/components/users/user-form-fields.tsx` (novo) | **Entrou na execução:** os campos saíram da janela, que passava de 200 linhas |
| `src/app/(app)/configuracoes/usuarios/page.tsx` | **Entrou na execução:** passa o nome da farmácia, que vai na mensagem |
| Documentos | issue, contrato v32 (`api-contract.md`, `para-o-pedro.md`), validação, `ficou-de-fora.md` |

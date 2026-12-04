# Validação 078: Pessoas com foto, telefone e a mensagem de acesso pronta para enviar

**Data:** 14/10/2026
**Como:** Chrome headless por script (`cdp078.mjs`, um passo por vez), em 1440 e 360, claro e escuro, no modo de demonstração.
**Capturas:** `telas-novas/078/`

## Resultado

| Critério | Resultado |
| --- | --- |
| Adicionar com telefone (72, 111) | "Ana Paula Lima", `ana.lima`, telefone "(71) 99876-1234": a janela vira "Passe o acesso para Ana", com a mensagem (usuário, senha, onde entrar, trocar em Meu perfil) |
| WhatsApp | `https://wa.me/5571998761234?text=…` com a mensagem codificada; o foco cai em "Enviar pelo WhatsApp" |
| Copiar | "Mensagem copiada." |
| Lista | "ana.lima · (71) 99876-1234" e o cargo; a janela fecha em "Concluir" |
| Telefone incompleto | "71 9912": "Escreva o DDD e o número, como (71) 99123-4456.", com o foco no campo |
| Sem telefone | Só "Copiar mensagem", com "Sem telefone cadastrado: copie a mensagem e passe para a pessoa…" |
| Senha nova na edição | "Passe o acesso para Juliana", "Sua senha nova do Valide…", WhatsApp com o telefone dela |
| Editar sem senha | Salva e fecha, como antes |
| Foto (71) | Juliana: "Foto enviada.", a foto na janela e na lista no lugar das iniciais |
| Celular | 360: largura 360, as três ações uma por linha com WhatsApp no alto |
| Escuro | Mensagem, dica e botões legíveis |
| `tsc`, lint, testes | Sem erro; 239 testes passam (6 novos: telefone, mensagem, link do WhatsApp, telefone no rascunho) |

## Defeitos achados no teste e corrigidos

- "Mande a mensagem para ela entrar" depois do nome supunha o gênero da pessoa: virou "para a pessoa entrar"
- No celular o telefone quebrava no hífen ("99612-" / "0458"): o número fica numa linha só
- A janela de pessoa passou de 200 linhas: os campos foram para `user-form-fields.tsx`

# Issue 078: Pessoas com foto, telefone e a mensagem de acesso pronta para enviar

**Origem:** decisão do Marcus em 11/10/2026 sobre o que ficou de fora (itens 71, 72 e 111). Em 14/10 ele mandou seguir ("siga para pessoas").
**Status:** executada e validada.
**Depende de:** 077. Contrato v32 para o Pedro (telefone e foto da pessoa); até lá, dado simulado. Banco: duas colunas novas em `usuarios` (Antônio).

## Referências

| Fonte | Avaliação | O que veio dela |
| --- | --- | --- |
| HR Management Dashboard (Behance, issue 037) | 1.074 curtidas | Foto da pessoa na lista, com as iniciais quando não há foto |
| User Page (Behance, issue 040) | 547 curtidas | Foto no alto da ficha da pessoa, com "Enviar foto" ao lado, e o telefone entre os dados de contato |
| Google Workspace, console do administrador (redefinir senha) | | Depois de definir a senha de outra pessoa, a tela oferece copiar a senha e enviá-la, em vez de só fechar |
| WhatsApp, "Como usar o clique para conversar" (faq.whatsapp.com) | | O link `wa.me/<número>?text=` abre a conversa com a mensagem escrita, sem servidor de envio |
| LGPD, art. 6º, III (princípio da necessidade) | | Guardar só o dado pessoal necessário para a finalidade |

## O que muda em cada item

- **71, foto:** na janela de editar pessoa, a foto com "Enviar foto", "Trocar foto" e "Remover", como a foto do produto (070): JPG, PNG ou WebP até 2 MB, conferidos antes de enviar. A lista mostra a foto no lugar das iniciais
- **72, dados pessoais:** só o **telefone**, opcional, com DDD. Endereço e data de nascimento não entram: o Valide não é sistema de RH e não usa esses dados para nada, e a LGPD manda guardar só o necessário. O telefone tem uso: o item 111. A janela diz isso no próprio campo
- **111, avisar a senha:** sem e-mail no banco e sem servidor de SMS, quem avisa é quem administra, como hoje. A diferença: depois de adicionar a pessoa ou definir uma senha nova, a janela mostra a mensagem pronta (nome, usuário, senha, endereço de entrada e o lembrete de trocar a senha em Meu perfil) com "Enviar pelo WhatsApp", quando há telefone, e "Copiar mensagem". A senha fica só na memória da janela e some quando ela fecha

## Não faz

- Endereço, data de nascimento, documento (ver acima)
- Convite por e-mail (item 70, não entra) e obrigar a troca no primeiro acesso (item 73, não entra)
- Enviar a mensagem pelo servidor
- Foto na hora de adicionar: a foto precisa da pessoa já criada; adiciona e depois edita

## Critérios de aceite

- [x] Enviar foto de uma pessoa: aparece na janela e na lista; tipo ou tamanho errado é recusado antes de enviar
- [x] Telefone opcional: vazio passa; incompleto ("71 9912") é recusado com o que fazer; salvo aparece formatado na lista
- [x] Adicionar pessoa com telefone: a janela mostra a mensagem e "Enviar pelo WhatsApp" abre `wa.me/55...` com a mensagem; "Copiar mensagem" copia
- [x] Sem telefone, só "Copiar mensagem", com a dica de cadastrar o telefone
- [x] Editar sem trocar a senha fecha a janela como hoje; com senha nova, mostra a mensagem
- [x] 360 e 1440, claro e escuro, teclado

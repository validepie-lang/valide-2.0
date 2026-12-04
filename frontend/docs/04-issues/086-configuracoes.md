# Issue 086: Configurações

**Origem:** a fila do que ficou de fora (`docs/08-project/ficou-de-fora.md`), itens 28, 40, 41, 113 e 115, decididos "entra" pelo Marcus em 11/10. Ele aprovou começar em 15/10 ("pode seguir").
**SPEC:** `docs/03-specs/spec-configuracoes.md` (sem PRD: muda telas que já existem, as da 033 e da 059).
**Status:** em execução.
**Depende de:** contrato v39 para o Pedro (anotado, não enviado).

## O item 116 saiu desta issue

Matriz e filiais de verdade mudam o modelo inteiro: cada unidade com o seu estoque, a troca de unidade em todas as telas, e o banco nem tem empresa. Cadastrar filial sem poder trocar de estoque seria um controle que não faz nada (design-system.md 14, regra 6). O Marcus decidiu em 15/10: vira a **issue 092**, com PRD, conversada com o Pedro e o Antônio.

## Referências

| Fonte | Avaliação | O que veio dela |
| --- | --- | --- |
| [My Account Page / My Profile Page / Settings Page](https://www.behance.net/gallery/161417943/My-Account-Page-My-Profile-Page-Settings-Page) (Behance) | 7.780 visualizações; a origem dos itens 40 e 41 | O rótulo e a explicação à esquerda, o campo à direita, um fio entre as linhas; "Cancel" e "Save Changes" no cabeçalho da seção; a foto ao lado do envio (`ref-my-account-page.png`) |
| [Profile Setting UI Design](https://www.behance.net/gallery/187458035/Profile-Setting-Ui-Design) (CarWay, Behance) | 793 curtidas, a mais curtida de "profile settings saas" | A segurança na própria configuração da conta: os aparelhos conectados e "Remove device" (`ref-profile-setting.png`) |
| [User Page](https://www.behance.net/gallery/184520011/User-Page) (Behance, issue 078) | 547 curtidas | A foto no alto da ficha, com enviar e remover ao lado; já é o desenho da foto em Pessoas |
| Pesquisa da busca "account settings dashboard" (Behance, por apreciações) | Engine Dashboard, 5.420 curtidas | Olhado e não usado: é painel de consumo, não formulário |

## Faz

- **Foto da própria pessoa (28):** em Meu perfil, "Sua foto", com Enviar foto, Trocar e Remover. Aparece no alto, ao lado do sino, e em Pessoas
- **Logotipo da farmácia (28):** em Empresa, com Enviar logotipo, Trocar e Remover. Aparece no Início, ao lado do nome, e na folha de retirada impressa
- **Rótulo à esquerda (40):** a partir de 1024 px, cada linha tem o rótulo e a explicação à esquerda e o campo à direita, com um fio entre as linhas. Abaixo disso, o rótulo volta para cima do campo
- **Cancelar e Salvar no cabeçalho de cada seção (41):** cada seção grava sozinha. Os dois botões aparecem quando a seção tem mudança, com "Alterações não salvas"; Cancelar volta ao que estava salvo. No celular ficam no fim da seção, onde o polegar está
- **Sair dos outros aparelhos (113):** "Sair dos outros aparelhos" ao trocar a senha, marcado de saída
- **Segundo telefone (115):** opcional, "Ex.: o WhatsApp da loja"

## Não faz

- Matriz e filiais (116): issue 092
- Recortar a foto: o envio guarda a imagem inteira; a tela mostra no círculo
- Lista dos aparelhos conectados, como no CarWay: o contrato não tem sessões. Fica anotado como próximo passo na validação

## Critérios de aceite

- [ ] Foto e logotipo enviados aparecem no alto, no Início e na folha impressa; remover volta às iniciais e ao nome sozinho
- [ ] Rótulo à esquerda a partir de 1024; em cima no celular
- [ ] Mudar um campo mostra Cancelar e Salvar só naquela seção; Cancelar volta o valor salvo; Salvar grava só aquela seção
- [ ] Trocar a senha com "Sair dos outros aparelhos" diz que os outros aparelhos vão pedir a senha nova
- [ ] Segundo telefone com menos de 10 números é recusado com a explicação
- [ ] 360, 1024 e 1440, claro e escuro, teclado

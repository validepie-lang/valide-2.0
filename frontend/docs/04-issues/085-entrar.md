# Issue 085: Entrar, refeito pelas melhores telas de login do nicho

**Origem:** fila do que ficou de fora (itens 29, 44 e 45, decididos em 11/10) e pedido do Marcus em 15/10/2026, no meio da issue: "melhore esse login. Olhe no Behance, analise os melhores ranqueados de tela de login do nosso nicho. A tela está muito feia, desordenada e a experiência do usuário está bem ruim."
**SPEC:** `docs/03-specs/spec-entrar.md`.
**Status:** executada e validada (`docs/06-validations/validation-085-entrar.md`). Refeita duas vezes no mesmo dia: (2) o Marcus achou o cabeçalho fraco e mandou tirar o carrossel; veio a prateleira; (3) "ainda com muita informação, quero algo mais simples, mais tranquilo", com um exemplo (tela de login do Kontaê). Vale a terceira.
**Depende de:** 078 (Pessoas cria a senha nova e passa pelo WhatsApp). Contrato v38 para o Pedro (anotado, não enviado).

## O que estava ruim (captura do Marcus, escuro, 1440)

| Onde | Problema |
| --- | --- |
| Logo | Duas vezes na mesma tela, uma em cada metade |
| Alinhamento | Formulário alinhado à esquerda, mas "Esqueceu a senha?", o cadastro e os termos centralizados: três eixos na mesma coluna |
| Espaço | O formulário ocupa um terço da metade esquerda e sobra uma faixa vazia à direita; o painel tem um terço de altura vazio entre a lista e o rodapé |
| Esqueci a senha | Uma frase longa, sem ação: quem esqueceu não tem o que fazer na tela |
| Painel | Uma lista parada, sem nada do produto; no escuro, as duas metades quase da mesma cor |

## Referências

Behance, buscas "pharmacy dashboard", "healthcare dashboard login", "login page", "sign in page" e "medical login", por apreciações, todos os tempos:

| Projeto | Avaliação | O que veio dele |
| --- | --- | --- |
| [Maise Dashboard UI Kit](https://www.behance.net/gallery/86738893/Maise-Dashboard-UI-Kit) | 5.713 curtidas, 54.344 visualizações | Cabeçalho fino com o logo à esquerda e a ação secundária à direita; o formulário no centro da coluna; "Lembrar de mim" e "Esqueci a senha" na mesma linha, acima do botão; rodapé discreto. Ao lado, a apresentação do produto com a tela dele e três pontos do que faz. Telas próprias de "Reset password", com um campo, um botão e "Voltar" |
| [Pharmacy CRM Software](https://www.behance.net/gallery/225132705/Pharmacy-CRM-Software-UIUX-Design) | 715 curtidas, 7.214 visualizações | A prateleira da farmácia como cenário, com a frase numa faixa embaixo |
| Medibazar, Medical eCommerce (Behance, issue 080) | 2.771 curtidas | O produto de saúde inteiro sobre fundo branco, em quadros iguais |
| [Free Login/Sign up Page UI](https://www.behance.net/gallery/114206061/Free-LoginSign-up-Page-UI) | 557 curtidas, 7.198 visualizações | O painel da imagem com cantos arredondados, recuado da borda, ao lado do formulário |
| [Login/ Sign Up UI/UX Page Template](https://www.behance.net/gallery/182557681/Login-Sign-Up-UIUX-Page-Template-Design) (issue 034) | 175 curtidas, 12.170 visualizações | "Don't have an account? Create an account" numa linha embaixo do botão |

## A terceira versão, a que vale (exemplo do Marcus)

O exemplo: a marca numa metade inteira, com o logo, uma frase grande em três linhas, uma linha de apoio e um cartão só do produto; o formulário na outra, com uma saudação, Entrar e Criar conta lado a lado, os campos, "Esqueci minha senha" embaixo da senha, o botão e, no rodapé, "Modo claro" e o ano. Aplicado ao Valide:

- **Marca:** "Saiba o que vence antes de virar perda." grande (60 px), "O Valide mostra, lote por lote, o que vence no estoque da farmácia e o que fazer com cada um.", e um cartão: R$ 560 vencidos, R$ 8.128 a vencer em 30 dias (os números do Início no exemplo) e as barras das próximas 8 semanas. Embaixo, "Os dados de cada farmácia ficam só na conta dela." Cor sólida, sem o degradê do exemplo (14.9)
- **Formulário:** "Que bom te ver", "Entre para ver o que vence na sua farmácia.", Entrar e Cadastrar farmácia lado a lado, usuário, senha, "Esqueci a senha" à direita embaixo da senha, Entrar. "Continuar conectado" saiu: nunca fez nada. Rodapé com "Modo escuro" e "© 2026 Valide"
- **Cadastro:** as mesmas abas no alto; "Já tenho conta" saiu (repetia a aba)
- **Ajustes finos (aprovada a base):** o gráfico virou a linha do tempo do Início em miniatura, com valores que somam os R$ 8.128; números sem cartão dentro do cartão; abas na largura dos campos; frase grande a 60 px só a partir de 1400 (em 1280 e 1366 quebrava em três linhas). Detalhe na validação

## Faz (primeira versão, o que continua)

- **Uma tela, um eixo:** o logo sozinho no alto da coluna (uma vez só); o formulário centrado na coluna, tudo alinhado à esquerda dentro dele; "Sua farmácia ainda não usa o Valide? Cadastrar farmácia" numa linha embaixo do botão; rodapé de uma linha
- **Formulário:** "Entrar no Valide", usuário, senha com o olho (045), "Continuar conectado" e "Esqueci a senha" na mesma linha, botão de largura inteira
- **Esqueci a senha (29):** `/esqueci-a-senha` pede o usuário e avisa quem administra a conta, que cria a senha nova em Pessoas e passa pelo WhatsApp (078). A resposta é a mesma exista ou não o usuário. Sem e-mail: o banco não guarda e-mail de usuário (v6). Quem administra vê o aviso no sino e "Pediu senha nova" na linha da pessoa
- **A prateleira (no lugar dos itens 44 e 45):** o painel, fixo, mostra uma prateleira com as embalagens de verdade (issue 084) e, em alguns produtos, a etiqueta da situação, como etiqueta de gôndola; a Dipirona está aberta no cartão do Valide: "Lote L2291 · 14 un · Vencido · Retirar da prateleira hoje". As situações são as do estoque de exemplo. Embaixo, "Saiba o que vence antes de virar perda."
- **Cadastro da empresa** no mesmo arranjo ("Já tenho conta" continua na etapa 1)

## Não faz

- Recuperar por e-mail ou SMS: o banco não guarda e-mail, e mandar código pede servidor de mensagens
- Entrar com Google (item 42): fora, decidido em 11/10
- Carrossel (44) e foto de pessoa (45): saíram depois de publicados, a pedido do Marcus; a prateleira cumpre o papel dos dois com o que é do Valide

## Critérios de aceite

- [x] Um logo, um eixo de alinhamento, nada centralizado fora do formulário
- [x] "Esqueci a senha" pede o usuário e confirma sem dizer se ele existe; o aviso chega no sino e em Pessoas
- [x] Painel fixo e simples, como o exemplo, em 1024 e 1440
- [x] Cadastro no mesmo arranjo
- [x] 360, 1024 e 1440, claro e escuro, teclado

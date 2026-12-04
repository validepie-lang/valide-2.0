# Validação 085: Entrar, refeito pelas melhores telas de login do nicho

**Data:** 15/10/2026
**Como:** pesquisa no Behance por apreciações, todos os tempos (roteiros `behance/browse.mjs` e `project.mjs` no scratchpad), e Chrome headless por script (`cdp085.mjs`, passos `login`, `auto`, `esqueci`, `fluxo`, `limpar`, `cadastro`), em 360, 1024 e 1440, claro e escuro.
**Capturas:** `telas-novas/085/`, com dois quadros de referência (`ref-maise-getting-started.png`, `ref-pharmacy-crm.png`).

## A pesquisa

Buscas "pharmacy dashboard", "healthcare dashboard login", "login page", "sign in page" e "medical login", por apreciações, todos os tempos. Dos mais bem avaliados do nicho, só o Maise Dashboard UI Kit (5.713 curtidas) mostra a tela de entrar inteira; o Pharmacy CRM Software (715) e o Free Login/Sign up Page UI (557) dão o painel com foto e o recuo de cantos redondos. As buscas recentes (último mês) traziam sites de clínica e landing pages, sem tela de login.

## Terceira versão, a que vale (mesmo dia)

"Ainda não tá legal. Tá com muita informação. Quero algo mais simples, porém mais tranquilo", com o exemplo da tela de login do Kontaê. Aplicado: marca à esquerda, inteira, frase grande e um cartão (R$ 560 vencidos, R$ 8.128 a vencer, 8 semanas); formulário à direita com "Que bom te ver", abas Entrar e Cadastrar farmácia, "Esqueci a senha" embaixo da senha, rodapé com "Modo escuro" e "© 2026 Valide". "Continuar conectado" e "Já tenho conta" saíram. Conferido em 360, 1024 e 1440, claro e escuro; "Esqueci a senha" e o aviso a quem administra seguem iguais.

### Ajustes finos (aprovada a base, "ajustes no gráfico, nas letras, no design")

| Onde | Antes (`ajuste-antes-1440.png`) | Depois |
| --- | --- | --- |
| Gráfico | 8 pílulas soltas, sem base nem eixo; a vermelha mais alta que âmbar, embora R$ 560 seja bem menos que cada semana | A linha do tempo do Início (077) em miniatura: Vencidos, um traço, e as 8 semanas, cada uma num trilho. As 4 primeiras somam os R$ 8.128 e a altura é o valor de cada uma; eixo com "hoje", "30 dias" na divisa onde o âmbar acaba e "8 sem." |
| Números | Cada um num cartão dentro do cartão | Sem a borda de dentro: uma linha entre os dois; "R$" menor e apagado, o número em destaque |
| Abas | Mais curtas que os campos | Na largura dos campos, entrar e cadastro |
| Rodapé do painel | Só o texto | Com o cadeado, ao lado de "Os dados de cada farmácia ficam só na conta dela." |
| Frase grande | 60 px desde 1280: três linhas em 1280 e 1366, e o painel passava 4 px da altura em 1366 × 768 e 52 px em 1280 × 720 | 60 px a partir de 1400; abaixo, 44 px em duas linhas. Medido em 1024 × 768, 1280 × 720, 1280 × 800, 1366 × 768, 1440 × 900 e 1920 × 1080: duas linhas, sem passar da altura |

Capturas: `login-1440`, `login-1366`, `login-1024`, `login-escuro-1440`, `login-escuro-1024`, `login-360` e `cadastro-1440`.

## Segunda versão (mesmo dia, substituída)

Publicada a primeira, o Marcus achou o cabeçalho fraco e o carrossel sem sentido: "deixar a tela fixa, tirar a cara de inteligência artificial, algo surpreendente". Mudou:

- O cabeçalho ficou só com o logo; "Cadastrar farmácia" desceu para uma linha embaixo do botão
- O painel virou a prateleira: 15 embalagens de verdade em três tábuas, etiquetas de situação penduradas como etiqueta de gôndola (Torsilax e Dipirona vencidos, Cataflam e Amoxil a vencer, Dramin sem validade, como no estoque de exemplo) e a Dipirona aberta no cartão do Valide, com "Retirar da prateleira hoje"
- Sem carrossel, sem foto de pessoa, sem pontos nem "Pausar"
- Defeitos achados: o cartão aberto cobria a etiqueta do Cataflam (reorganizado); em 1024 o cartão saía do painel e em 1280 as embalagens encostavam (tamanhos por largura); no celular "Cadastrar farmácia" quebrava no meio



## Resultado da primeira versão



| Caso | Resultado |
| --- | --- |
| Login, 1440 | Um logo, no cabeçalho, com "Sua farmácia ainda não usa o Valide? Cadastrar farmácia" à direita; o formulário no centro da coluna; "Continuar conectado" e "Esqueci a senha" na mesma linha; o painel recuado com a foto e a faixa sólida |
| Painel | Mensagem 1 (foto), 2 (as quatro situações) e 3 (o lote lido na bipagem, com a foto da Dipirona); os pontos escolhem cada uma |
| Troca sozinha | De 1 para 2 em 8 s; com "Pausar", fica parada (o botão vira "Continuar"); com menos movimento, não troca e o botão some |
| Teclado | Nenhum controle das mensagens escondidas recebe o foco (`inert`) |
| Esqueci a senha | Abre com o foco no usuário; vazio diz "Informe o seu usuário, o mesmo que você usa para entrar."; enviado mostra "Pedido enviado" com o mesmo texto para `juliana.ferreira` e para `ninguem.aqui` |
| Quem administra | O sino mostra "Juliana Ferreira pediu uma senha nova" (4 não lidos); Pessoas mostra "Pediu senha nova · 15 out, 20:16" na linha dela |
| Senha nova | Editar, senha nova, Salvar: abre "Passe o acesso para Juliana" (078); o selo some e o sino volta a 3 |
| Cadastro | No mesmo arranjo, com "Já usa o Valide? Entrar" no cabeçalho |
| Celular | Só o formulário, com o logo e "Cadastrar farmácia"; 360 sem rolagem para o lado |
| 1024 | A pergunta do cabeçalho só aparece a partir de 1280, para não quebrar em duas linhas |
| Escuro | O painel um tom acima do fundo; as prévias legíveis |
| `tsc`, lint, testes | Sem erro; 283 testes passam |

## Defeitos achados no teste e corrigidos

- A prévia da tela no painel saiu de canto reto: o `rounded-xl` está desligado no design system (raio grande é sinal de interface gerada, 14.9); voltou ao raio dos cartões
- Em 1024, "Sua farmácia ainda não usa o Valide?" quebrava em duas linhas
- O rodapé dizia "Ao entrar" também no cadastro
- Pessoas passou de 200 linhas com o selo novo: os selos foram para `user-badges.tsx`

## Fica para depois

- Recuperar por e-mail ou SMS, se o banco passar a guardar e-mail (com o Antônio)
- A tela não entra de verdade: "Entrar" leva ao Início até a B24 (`auth`) existir

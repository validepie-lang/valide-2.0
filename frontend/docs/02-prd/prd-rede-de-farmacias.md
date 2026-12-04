# PRD: Rede de farmácias, vender o lote antes de vencer

**Autor:** Marcus Campos
**Data:** 14/10/2026
**Status:** aprovado (decisões do Marcus em 14/10/2026, abaixo)
**Etapa da esteira:** 3 de 12

---

## 1. Problema

Lote que vence vira lixo e prejuízo. Hoje o Valide avisa com antecedência e, no fim, ajuda a retirar e registrar o descarte: o dinheiro já está perdido. O lote de Losartana que vence em 16 dias numa farmácia pode ser vendido em uma semana em outra, que tem mais saída daquele remédio. Falta o caminho entre as duas.

A equipe decidiu em 14/10/2026 que o Início para de ensinar a descartar ("não vamos descartar mais") e passa a levar a esse caminho.

## 2. Para quem

| Perfil | Cargo | Contexto de uso |
| --- | --- | --- |
| Quem vende | Farmacêutico ou Administrador | Vê no Início ou no produto um lote perto de vencer e o põe à venda para a rede, com o preço sugerido |
| Quem compra | Farmacêutico ou Administrador | Procura na vitrine o que tem saída na farmácia dele, com desconto, e faz o pedido |
| Balconista | Balconista | Vê a vitrine e os pedidos, para avisar o responsável. Não anuncia nem compra |

## 3. Por que importa

- Para a farmácia: recupera parte do custo de um lote que ia para o lixo, em vez de perder tudo
- Para a rede: compra mais barato um produto que ainda vai vender antes do vencimento
- Para o projeto: o Valide deixa de ser só um alarme e passa a resolver o problema que ele aponta. É o argumento central do pitch

Sem isso, o Valide termina a história no descarte, que é exatamente a perda que ele diz combater.

## 4. Resultado esperado

1. Pôr um lote à venda em dois toques, com preço sugerido pela proximidade do vencimento
2. Ver numa vitrine os lotes que outras farmácias da rede puseram à venda e fazer um pedido
3. Receber pedidos, aceitar ou recusar, e marcar como entregue; o lote sai do estoque como venda
4. Acompanhar as próprias compras

## 5. Escopo

### Entra

- Área "Rede" no menu, com quatro abas: Comprar, Meus anúncios, Pedidos recebidos, Minhas compras
- Pôr à venda: a partir de "Meus anúncios" (lista dos lotes que podem ir à venda) e do detalhe do produto
- Pedido: pedir → aceitar ou recusar → marcar entregue. Quem compra pode cancelar enquanto não houve resposta
- Contato entre as farmácias pelo WhatsApp, com a mensagem pronta (como na issue 078)
- O cartão com foto do Início troca de assunto: de "Tire os vencidos da prateleira" para pôr à venda o que vai vencer
- Tudo com dado simulado que guarda no navegador (issue 071), para a demonstração andar de ponta a ponta

### Não entra (e por quê)

- **Venda ao público:** só farmácias da rede compram (decisão do Marcus). Vender remédio ao consumidor pela internet tem regra própria da Anvisa
- **Pagamento e frete dentro do sistema:** combinados entre as farmácias, fora do Valide (decisão do Marcus). Sem carrinho, sem Pix, sem cartão
- **Lote vencido:** nunca vai à venda
- **Entrada automática do lote comprado no estoque de quem compra:** fica para depois. Quem compra registra a entrada como faz com qualquer fornecedor
- **Avaliação de farmácia, chat dentro do sistema, negociação de preço:** não pedidos; o WhatsApp cobre a conversa
- **Backend:** o Marcus pediu algo visual, sem servidor. O contrato registra os endpoints para o Pedro, mas nada é enviado sem o Marcus mandar

## 6. Histórias de usuário

- Como farmacêutico, quero pôr à venda o lote de Losartana que vence em 16 dias, para recuperar parte do custo em vez de descartar
- Como farmacêutico, quero ver um preço sugerido, para não ter de calcular desconto
- Como administrador, quero ver na vitrine o que outras farmácias vendem com desconto, para comprar o que tem saída aqui
- Como farmacêutico, quero aceitar um pedido e depois marcar entregue, para o lote sair do estoque como venda
- Como balconista, quero ver os pedidos que chegaram, para avisar o farmacêutico

## 7. Regras de negócio envolvidas

Novas, decididas pelo Marcus em 14/10/2026 e registradas em `business-rules.md` seção 10:

- Só farmácias da rede compram
- Qualquer lote ainda válido (A vencer ou No prazo) pode ir à venda; vencido não
- Preço sugerido: desconto sobre o custo de aquisição, maior quanto mais perto do vencimento. Quem anuncia pode mudar
- Pedido: pendente → aceito ou recusado → entregue. Entregue lança a SAÍDA do lote com motivo Venda (regra 3.1, já existente)

Propostas do frontend, a confirmar com o Pedro: quem anuncia, aceita e compra (Farmacêutico e Administrador, como o descarte, regra 5); a tabela de desconto.

## 8. Dependências do backend

| Preciso de | De quem | Já existe no contrato? |
| --- | --- | --- |
| Vitrine da rede, anúncios, pedidos e as ações do pedido | Pedro | Não. Proposto no contrato v33 |
| A primeira informação que cruza contas: a vitrine mostra lotes de outra farmácia | Pedro e Antônio | Não. Muda a regra 4 (multi-tenant): ver riscos |
| Telefone da farmácia (já existe em `Company.phone`) para o contato | Pedro | Sim |

## 9. Critérios de sucesso

- Na demonstração, pôr um lote à venda, ver o pedido de outra farmácia, aceitar, marcar entregue e ver a saída em Movimentações, sem sair do Valide
- O preço sugerido e o valor recuperado fecham com o custo do lote (regra "números da tela fecham")
- Nenhuma cor de status fora de validade

## 10. Riscos

| Risco | Impacto | Resposta |
| --- | --- | --- |
| Venda de medicamento entre farmácias tem regra sanitária (farmácia não é distribuidora; medicamento controlado da Portaria 344 tem escrituração própria) | Alto, se for para produção | Fora do escopo da demonstração. Pergunta aberta para a farmácia parceira e para a equipe antes de qualquer versão real |
| A vitrine cruza dados entre contas | Alto no backend | O que outra farmácia vê é só o anúncio (produto, lote, validade, quantidade, preço, nome e bairro), nunca o estoque. Decisão do Pedro e do Antônio |
| Parecer pronto quando é simulado | Médio na banca | A apresentação diz que é protótipo; o contrato está registrado |

## 11. Perguntas em aberto

- [ ] (Equipe e farmácia parceira) A venda entre farmácias é permitida como está? Exclui controlados?
- [ ] (Pedro) Quem anuncia e aceita: Farmacêutico e Administrador?
- [ ] (Pedro e Antônio) Tabelas novas: anúncio e pedido; a vitrine é a primeira leitura entre contas
- [ ] (Marcus) O lote comprado entra sozinho no estoque de quem comprou?

---

## Checklist antes de aprovar

- [x] O problema está descrito em linguagem de usuário, não de sistema
- [x] O escopo diz o que **não** entra
- [x] Nenhuma decisão de implementação vazou para cá (isso é da SPEC)
- [x] As regras de negócio citadas existem em `business-rules.md` ou estão marcadas como pergunta
- [x] Critérios de sucesso são verificáveis

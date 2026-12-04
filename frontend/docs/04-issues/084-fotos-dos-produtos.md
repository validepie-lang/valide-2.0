# Issue 084: Fotos dos produtos em todo o estoque

**Origem:** pedido do Marcus em 15/10/2026: "falta mais fotos visuais dos produtos, quero deixar o visual mais atrativo com fotos reais". Aprovada junto com a 083 ("pode seguir").
**Status:** executada e validada (`docs/06-validations/validation-084-fotos-dos-produtos.md`).
**Depende de:** 081 (o método das fotos e o token `--bg-photo`), 070 (o `photoUrl` do produto, contrato v26).

## Referências

| Fonte | Avaliação | O que veio dela |
| --- | --- | --- |
| [Inventar](https://www.behance.net/gallery/186729165/Inventar-inventory-and-Warehouse-Management-system) (Fikri Studio, Behance) | 524 curtidas | A miniatura do produto na primeira coluna da lista de estoque, antes do nome |
| Medibazar, Medical eCommerce (Behance, issue 080) | 2.771 curtidas | O produto de saúde sobre fundo claro, inteiro, sem corte |
| E-Commerce. Sprout Eco Food Market (Behance, issue 080) | 1.397 curtidas | Miniatura quadrada ao lado do nome nas listas curtas (o "Your order") |

## Faz

- Foto real da embalagem dos 84 produtos do catálogo de exemplo, da marca e da apresentação do cadastro, em `public/produtos/` (640 px, JPEG), escolhida uma a uma
- A foto aparece onde o produto aparece:
  - Estoque: miniatura na coluna do produto
  - Detalhe do produto: a foto grande, inteira (sem corte), sobre `bg-photo`
  - Busca da entrada e da saída geral, e o cartão do produto na entrada
  - Início: lotes da linha do tempo e a prévia do que dá para vender na rede
  - Calendário, Retirar vencidos, Meus anúncios e as respostas do Lide
- Sem foto, o desenho da forma do produto (o da loja, issue 080), nunca um quadro vazio

## Direitos das fotos

Os mesmos da 081: baixadas de lojas e catálogos para a demonstração; numa versão real, cada farmácia envia a foto do próprio produto (v26), ou a equipe licencia um banco de imagens. As origens ficam na tabela da validação.

## Não faz

- Foto em Movimentações, Perdas e nos avisos: são tabelas e listas densas, onde a miniatura empurra o que importa (hora, quantidade, valor)
- Enviar foto por lote: a foto é do produto

## Critérios de aceite

- [x] Os 84 produtos com a foto da embalagem certa (marca e apresentação)
- [x] Miniatura no estoque sem desalinhar a tabela; detalhe com a foto inteira
- [x] Início, calendário, entrada e saída, rede e Lide com a foto
- [x] 360 e 1440, claro e escuro

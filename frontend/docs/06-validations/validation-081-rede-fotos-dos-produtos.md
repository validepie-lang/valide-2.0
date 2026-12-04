# Validação 081: Foto de verdade de cada produto da vitrine

**Data:** 14/10/2026
**Como:** Chrome headless (`cdp080.mjs`, passos `loja360` e `lojaescuro`; `capturar.sh` para a página da oferta), 1440 e 360, claro e escuro.
**Capturas:** `telas-novas/081/`

| Critério | Resultado |
| --- | --- |
| Vitrine | As 10 ofertas com a foto da embalagem certa (marca e apresentação), selo de desconto por cima |
| Página da oferta | Ensure Pó Baunilha 400g com a lata grande; "Mais de Farmácia Pituba Saúde" com a Loratadina Neo Química |
| Carrinho | A miniatura do Paracetamol Medley na linha |
| Escuro | A foto em quadro branco sobre o cartão escuro, legível |
| Celular | 360 sem rolagem para o lado nas quatro telas |
| `tsc`, lint, testes | Sem erro; 254 testes passam |

## Achado no teste

- A captura rápida (`capturar.sh`, tempo virtual) fotografou a vitrine antes das fotos carregarem e os quadros saíram vazios; pela captura que espera a página, as fotos estão lá. Não é defeito da tela

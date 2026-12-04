# Issue 081: Foto de verdade de cada produto da vitrine

**Origem:** pedido do Marcus em 14/10/2026, depois da 080: "consegue a foto de cada um dos produtos que estão lá? Coloca a foto original dos produtos no marketplace."
**Status:** executada e validada.
**Depende de:** 080 (o campo `photoUrl` da oferta, contrato v34, já previa a foto; o desenho fica só para o produto sem foto).

## Faz

- As 10 ofertas da vitrine ganham a foto da embalagem de verdade, da marca e da apresentação da oferta, em `public/rede/produtos/` (640 px, JPEG)
- A foto aparece onde a oferta aparece: vitrine, página da oferta, "Mais desta farmácia" e carrinho
- Token novo `--bg-photo` (branco nos dois temas), para a foto com fundo branco não virar um quadrado claro dentro do quadro cinza; registrado em `design-system.md`
- "Simeticona Gotas 75mg/ml, 10ml" virou "15ml", que é a embalagem da foto

## Direitos das fotos

As fotos foram baixadas de lojas e catálogos online para a demonstração; os direitos são de quem fotografou ou do fabricante. Para o protótipo e o pitch, tudo bem; **numa versão real, cada farmácia envia a foto do próprio produto** (v34), ou a equipe licencia um banco de imagens de medicamentos.

| Arquivo | Origem |
| --- | --- |
| `nimesulida-ems.jpg` | https://cosmos.bluesoft.com.br/produtos/7896004704036-nimesulida-100mg-ems-caixa-12-comprimidos |
| `omeprazol-ems.jpg` | https://www.domifarma.com.br/omeprazol-20-mg-c-28-cp-p70046-p168535 |
| `paracetamol-medley.jpg` | https://consultaremedios.com.br/paracetamol-comprimido-medley/p |
| `loratadina-neo-quimica.jpg` | https://www.araujo.com.br/loratadina-10mg-neo-quimica-generico-com-12-comprimidos/79069.html |
| `cetaphil-locao.jpg` | https://shopee.com.br/Cetaphil-Loção-Hidratante-bisnaga-200-ml-i.977965422.22492896778 |
| `dipirona-gotas-neo-quimica.jpg` | https://www.drogariaessencialle.com.br/dipirona-sod-500mg-pet-gts-20ml-neo-p1246-p364 |
| `ensure-po-baunilha.jpg` | https://www.domifarma.com.br/ensure-400g-baunilha-p76853-p101334 |
| `redoxon-1g.jpg` | https://www.domifarma.com.br/redoxon-1g-eferv-c-10cpr-p64419-p92366 |
| `episol-color-fps70.jpg` | https://www.belezanaweb.com.br/mantecorp-episol-color-fps-70-pele-clara-protetor-solar-com-cor-40g |
| `simeticona-gotas-medley.jpg` | https://catalogohospitalar.com.br/simeticona-75mgml-medley-generico-gotas-com-15ml.html |

## Não faz

- Fotos dos meus lotes (Meus anúncios, Início): os produtos do catálogo de exemplo continuam com o desenho, como na 080

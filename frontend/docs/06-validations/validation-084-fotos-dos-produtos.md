# Validação 084: Fotos dos produtos em todo o estoque

**Data:** 15/10/2026
**Como:** busca de imagens por produto (nome, apresentação e marca), até cinco candidatas baixadas de cada, pranchas para escolher uma a uma (`f84-*.mjs` no scratchpad); a escolhida perde a borda branca e vai para 640 x 640 px, JPEG, fundo branco. Telas conferidas por Chrome headless (`cdp084.mjs`), 1440 e 360, claro e escuro.
**Capturas:** `telas-novas/084/`; `as-84-fotos.png` mostra as 84 fotos lado a lado.

## Resultado

| Tela | Resultado |
| --- | --- |
| Estoque | Miniatura de 40 px entre a barra de situação e o nome; 25 fotos na página, nenhuma quebrada; a linha não muda de altura |
| Detalhe do produto | A foto inteira, sem corte, sobre `bg-photo`, no alto da coluna da direita (antes cortava as bordas com `object-cover`) |
| Início | Miniatura nos lotes da linha do tempo e em "Venda o que vai vencer" |
| Calendário, Retirar vencidos | Miniatura em cada lote |
| Busca da entrada e da saída, cartão do produto na entrada | Miniatura em cada resultado e no produto escolhido |
| Rede, Meus anúncios | A foto no lugar do desenho em "Pode ir à venda" |
| Lide | "Que preço você sugere para vender?" mostra os 5 lotes com a foto |
| Celular | 360 sem rolagem da página para o lado (a tabela do Estoque rola dentro do cartão, a exceção de 12/10) |
| Escuro | A foto fica sobre o quadro branco de `bg-photo`, como na loja (081) |
| `tsc`, lint, testes | Sem erro; 282 testes passam |

## Defeitos achados e corrigidos

- Foto com muita margem branca (a embalagem pequena no meio) ficava miúda na miniatura: a borda branca é cortada antes de pôr no quadro
- Bepantol com um ícone no canto e soro com o selo "12 unidades" da loja: recortados à mão antes do corte da borda
- Dipirona Sódica 500mg com foto de 1g, Predsim com a foto do genérico: trocadas pelas da apresentação certa
- Soro fisiológico: a marca do exemplo passou de Equiplex para Farmax, a da embalagem da foto (como a Simeticona da 081)
- `ProductArt` pedia ao Next a foto no tamanho da tela inteira também na miniatura: cada tamanho diz quanto ocupa (`sizes`)

## Fica para depois

- O Amoxil BD só tinha foto pequena (132 x 200 px) da embalagem certa: aparece, mas sem nitidez no detalhe. Trocar quando houver uma melhor
- A Avène veio fotografada sobre mesa clara, não sobre fundo branco
- Na vitrine (Meus anúncios, "Na vitrine") e em Pedidos ainda sem miniatura

## Origem das fotos

Baixadas de lojas e catálogos online para a demonstração; os direitos são de quem fotografou ou do fabricante. Numa versão real, cada farmácia envia a foto do próprio produto (v26).

| Arquivo | Produto | Origem |
| --- | --- | --- |
| `dipirona-sodica-500mg-neo-quimica.jpg` | Dipirona Sódica 500mg, 20 comprimidos | https://www.farmamed.com.br/dipirona-sodica-500mg-com-20-comprimidos-greenpharma-p50026-p69557 |
| `dorflex-sanofi.jpg` | Dorflex, 36 comprimidos | https://www.drogaraia.com.br/dorflex-analgesico-36-comprimidos.html |
| `buscopan-composto-sanofi.jpg` | Buscopan Composto, 20 comprimidos | https://www.glicofarma.com/medicamentos/dor-e-febre/buscopan-composto-20-comprimidos |
| `novalgina-gotas-500mg-ml-sanofi.jpg` | Novalgina Gotas 500mg/ml, 20ml | https://www.princesadonorteonline.com.br/novalgina-gotas-20ml.html |
| `neosaldina-hypera.jpg` | Neosaldina, 30 drágeas | https://www.drogariamedfacil.com.br/neosaldina-30cpr |
| `torsilax-neo-quimica.jpg` | Torsilax, 30 comprimidos | http://oestepharma.com.br/produtos.php?busca=&ordem=2&linha=NEOQUIMICA |
| `advil-400mg-haleon.jpg` | Advil 400mg, 8 comprimidos | https://www.anossadrogaria.com.br/advil-400mg-com-8-capsulas/p |
| `benegrip-multi-hypera.jpg` | Benegrip Multi, 20 comprimidos | https://www.drogariaminasbrasil.com.br/benegrip-multi-dia-com-20-comprimidos |
| `rinosoro-jet-0-ache.jpg` | Rinosoro Jet 0,9%, 50ml | https://www.drogaraia.com.br/search?w=descongestionante |
| `allegra-120mg-sanofi.jpg` | Allegra 120mg, 10 comprimidos | https://farmaciahospitalsatelite.com/producto/allegra-120-mg-comprimidos-caja-10/ |
| `predsim-20mg-ems.jpg` | Predsim 20mg, 10 comprimidos | https://www.drogariaminasbrasil.com.br/predsim-20mg-c-10-comprimidos |
| `amoxil-bd-875mg-gsk.jpg` | Amoxil BD 875mg, 14 comprimidos | https://www.pesquisemedicamentos.com.br/site/medicamentos/209426/ampicilina/medicamentos_principios_nome/AMOXIL-BD-875MG-CX-14-COMP-GLAXOSMITHKLINE/ |
| `tylenol-750mg-kenvue.jpg` | Tylenol 750mg, 20 comprimidos | https://www.farmaconde.com.br/tylenol-750mg-caixa-20-comprimidos-revestidos/p |
| `xarelto-20mg-bayer.jpg` | Xarelto 20mg, 28 comprimidos | https://www.sams.com.mx/ip/xarelto-20-mg-28-comprimidos/000912572 |
| `aspirina-prevent-100mg-bayer.jpg` | Aspirina Prevent 100mg, 30 comprimidos | https://farmaciasdescontao.com.br/aspirina-prevent-100mg-100-comprimidos/16803-01 |
| `dramin-b6-dl-takeda.jpg` | Dramin B6 DL, 10 comprimidos | https://www.drogariapoleto.com.br/dramin-b6-50mg-10mg-30-comprimidos |
| `cataflam-pro-emulgel-30g-gsk.jpg` | Cataflam Pro Emulgel 30g | https://www.farmalife.com.br/cataflampro-emulgel-116mg-30g/p |
| `salonpas-adesivo-hisamitsu.jpg` | Salonpas Adesivo, 12 unidades | https://www.pasaralam.nl/herstellen/hisamitsu-salonpas-12-pleisters-42x65/ |
| `vick-vaporub-50g-p-g.jpg` | Vick Vaporub 50g | https://landazabalmedicalgroup.com/producto/vick-vaporub-x-50g-pg-cn/ |
| `lacto-purga-hypera.jpg` | Lacto Purga, 6 comprimidos | https://xfarmacia.com.br/produto/lacto-purga-6-comprimidos |
| `losartana-potassica-50mg-ems.jpg` | Losartana Potássica 50mg, 30 comprimidos | https://e.drogasul.med.br/antihipertensivo-gen/glosartana-potassica-50-mg-30-cpr-3591 |
| `omeprazol-20mg-medley.jpg` | Omeprazol 20mg, 28 cápsulas | https://www.santaluciadrogarias.com.br/omeprazol-20mg-28-caps---med-g---/p |
| `sinvastatina-20mg-ems.jpg` | Sinvastatina 20mg, 30 comprimidos | https://drogariaspovao.deliveryon.com.br/produtos/ver/739855 |
| `metformina-850mg-medley.jpg` | Metformina 850mg, 30 comprimidos | https://www.farmaciamadeira.com.br/metformina-mdl-mg-c-cp-rev-12868 |
| `atenolol-25mg-neo-quimica.jpg` | Atenolol 25mg, 30 comprimidos | https://www.martinsatacado.com.br/produto/atenolol-25mg-30cpr-neosul_1578 |
| `amoxicilina-500mg-medley.jpg` | Amoxicilina 500mg, 21 cápsulas | https://e.drogasul.med.br/antibiotico-generico/gamoxicilina-500-mg-21-cpr-3331 |
| `ibuprofeno-600mg-germed.jpg` | Ibuprofeno 600mg, 20 comprimidos | https://www.domifarma.com.br/ibuprofeno-600mg-c-20-cpr-p140264-p146255 |
| `azitromicina-500mg-ems.jpg` | Azitromicina 500mg, 5 comprimidos | https://farmanselmo.com.ve/producto/principal/unica/azitromicina-500-mg-x5-comp-genven |
| `cloridrato-de-sertralina-50mg-eurofarma.jpg` | Cloridrato de Sertralina 50mg, 30 comprimidos | https://farmaciapermanente.com.br/cloridrato-de-sertralina-50mg-medley-caixa-30-comprimidos-revestidos |
| `maleato-de-enalapril-10mg-neo-quimica.jpg` | Maleato de Enalapril 10mg, 30 comprimidos | https://www.santaluciadrogarias.com.br/mal-enalapril-10mg-30-cprs---neo--g---p-/p |
| `prednisona-20mg-medley.jpg` | Prednisona 20mg, 10 comprimidos | https://www.domifarma.com.br/prednisona-20mg-c-10cpr-p64062-p89917 |
| `dexametasona-creme-0-germed.jpg` | Dexametasona Creme 0,1%, 10g | https://shopee.com.br/Pomada-Acetato-de-Dexametasona-1-mg-g-Creme-(Bisnaga-10-g)-Prati-Donaduzzi-i.1515850562.23494315716 |
| `levotiroxina-sodica-50mcg-merck.jpg` | Levotiroxina Sódica 50mcg, 30 comprimidos | https://www.heb.com.mx/merck-eutirox-50-mcg-50-tab-levotiroxina-sodica-50-pz-106853/p |
| `cloridrato-de-metoclopramida-10mg-ems.jpg` | Cloridrato de Metoclopramida 10mg, 20 comprimidos | https://www.benavides.com.mx/farmacias-benavides-10-mg-metoclopramida-20-tabletas |
| `pantoprazol-40mg-eurofarma.jpg` | Pantoprazol 40mg, 28 comprimidos | https://www.puntofarma.com.py/producto/288691/pantocal-pantoprazol-40-mg-cont.-28-comprimidos |
| `hidroclorotiazida-25mg-neo-quimica.jpg` | Hidroclorotiazida 25mg, 30 comprimidos | https://ofertas.farmaxxi.com.br/produto/hidroclorotiazida-25mg-30-comprimidos/ |
| `ciprofloxacino-500mg-medley.jpg` | Ciprofloxacino 500mg, 14 comprimidos | https://www.medley.com.br/medicamentos/anti-infecciosos/cloridrato-de-ciprofloxacino |
| `nimesulida-100mg-germed.jpg` | Nimesulida 100mg, 12 comprimidos | https://www.drogariaminasbrasil.com.br/nimesulida |
| `cloridrato-de-fluoxetina-20mg-ems.jpg` | Cloridrato de Fluoxetina 20mg, 30 cápsulas | https://www.mundoboaforma.com.br/fluoxetina-emagrece-ou-engorda/ |
| `dipirona-monoidratada-gotas-prati-donaduzzi.jpg` | Dipirona Monoidratada Gotas, 10ml | https://www.medley.com.br/medicamentos/anti-inflamatorios-corticosteroides-analgesicos-e-antitermicos/dipirona-monoidratada |
| `protetor-solar-anthelios-fps-60-la-roche-posay.jpg` | Protetor Solar Anthelios FPS 60, 120g | https://www.farmamed.com.br/protetor-solar-infantil-la-roche-posay-anthelios-dermo-pediatrics-fps-60-120ml-p7899706135542-p59051 |
| `cerave-locao-hidratante-236ml-cerave.jpg` | CeraVe Loção Hidratante 236ml | https://cl-jumboweb-balancer-render-prod.ecomm.cencosud.com/cerave-locion-hidratante-236ml/p |
| `vichy-normaderm-gel-de-limpeza-300ml-vichy.jpg` | Vichy Normaderm Gel de Limpeza 300ml | https://www.sensefarma.com.br/normaderm-phytosolution-vichy-gel-de-limpeza-intensivo-300g |
| `neutrogena-hydro-boost-agua-em-gel-50g-neutrogena.jpg` | Neutrogena Hydro Boost Água em Gel 50g | https://www.jetfarma.com.br/neutrogena-hydro-boost-water-gel-50g.html |
| `episol-serum-fps-70-mantecorp.jpg` | Episol Sérum FPS 70, 60g | https://lista.mercadolivre.com.br/protetor-solar-facial-episol |
| `cetaphil-locao-hidratante-473ml-galderma.jpg` | Cetaphil Loção Hidratante 473ml | https://www.magazineluiza.com.br/cetaphil-advanced-moisturizer-galderma-locao-hidratante-pele-seca-e-sensivel-473ml/p/gd72eg282c/pf/hdcd/ |
| `bepantol-derma-solucao-50ml-bayer.jpg` | Bepantol Derma Solução 50ml | https://www.farma22.com.br/bepantol-derma-solucao-spray-50ml/p |
| `avene-thermal-agua-termal-300ml-pierre-fabre.jpg` | Avène Thermal Água Termal 300ml | https://www.farmacialeloir.com.ar/7-avene-agua-termal-spray-hidratante-calmante |
| `minancora-creme-preventivo-60g-minancora.jpg` | Minancora Creme Preventivo 60g | https://areademulher.r7.com/saude/pomada-minancora/ |
| `hidratante-nivea-body-milk-400ml-nivea.jpg` | Hidratante Nivea Body Milk 400ml | https://www.drogariaspacheco.com.br/locao-hidratante-body-milk-nivea-unissex-400ml/p |
| `creme-dental-colgate-total-12-colgate.jpg` | Creme Dental Colgate Total 12, 90g | https://www.farmamed.com.br/creme-dental-colgate-total-12-advanced-fresh-90g-p7891024135310-p65762 |
| `enxaguante-listerine-cool-mint-500ml-listerine.jpg` | Enxaguante Listerine Cool Mint 500ml | https://www.araujo.com.br/listerine-cool-mint-enxaguante-bucal-sem-alcool-500ml/69075.html |
| `sabonete-dove-original-90g-dove.jpg` | Sabonete Dove Original 90g | https://loja.supernovaera.com.br/sabonete-dove-original-pack-4un-90g/p |
| `desodorante-rexona-clinical-48g-rexona.jpg` | Desodorante Rexona Clinical 48g | https://www.magazineluiza.com.br/desodorante-rexona-clinical-clean-creme-antitranspirante-masculino-48g/p/220975600/me/mddt/ |
| `shampoo-pantene-restauracao-400ml-pantene.jpg` | Shampoo Pantene Restauração 400ml | https://www.decminas.com/126090-shampoo-pantene-restauracao-profunda-400-ml/p |
| `fio-dental-oral-b-essential-50m-oral-b.jpg` | Fio Dental Oral-B Essential 50m | https://www.precopopular.com.br/fio-dental-oral-b-50m-essential-floss/p |
| `alcool-em-gel-70-rioquimica.jpg` | Álcool em Gel 70%, 500ml | https://shopee.com.br/Álcool-em-Gel-70-500-ML-Ciclo-Farma-i.272994903.11419202985 |
| `absorvente-always-noturno-always.jpg` | Absorvente Always Noturno, 8 unidades | https://sigapinguim.com.br/loja/absorvente-always-noturno-suave-c-aba-8un/ |
| `aparelho-de-barbear-gillette-prestobarba-3-gillette.jpg` | Aparelho de Barbear Gillette Prestobarba 3, 4 unidades | https://www.farmaciareal.com.br/produto/aparelho-de-barbear-gillette-prestobarba-3-sensitive-com-4-unidades |
| `cotonete-johnson-s-johnson-s.jpg` | Cotonete Johnson's, 75 hastes | https://cbsmed.com.br/produto/haste-flexivel-cotonete-johnsons-c-75/ |
| `hidratante-labial-carmed-10g-cimed.jpg` | Hidratante Labial Carmed 10g | https://www.miess.com.br/carmed-hidratante-labial-sabor-cereja-10g-cimed-101552/p |
| `escova-dental-colgate-twister-colgate.jpg` | Escova Dental Colgate Twister | https://www.drogariaspacheco.com.br/escova-dental-colgate-twister-fresh-cabeca-compacta/p |
| `fralda-pampers-confort-sec-m-pampers.jpg` | Fralda Pampers Confort Sec M, 42 unidades | https://www.comper.com.br/fralda-infantil-pampers-confort-sec-tamanho-m-com-44-unidades/p |
| `lenco-umedecido-huggies-huggies.jpg` | Lenço Umedecido Huggies, 48 unidades | https://consultaremedios.com.br/lenco-umedecido-huggies-supreme-care-disney-baby/1-pacote-com-48-unidades/p |
| `pomada-hipoglos-45g-hipoglos.jpg` | Pomada Hipoglós 45g | https://www.drogariaminasbrasil.com.br/hipoglos-pomada-45-g |
| `shampoo-johnson-s-baby-200ml-johnson-s.jpg` | Shampoo Johnson's Baby 200ml | https://www.drogaraia.com.br/johnsons-baby-shampoo-neutro-200-ml.html |
| `mamadeira-avent-natural-260ml-philips-avent.jpg` | Mamadeira Avent Natural 260ml | https://www.apollopharmacy.in/otc/avent-natural-feeding-bot-scf033-10-260ml-1m |
| `chupeta-nuk-silicone-0-a-6-meses-nuk.jpg` | Chupeta Nuk Silicone 0 a 6 meses | https://www.starhouse.com.br/bebes/chupetas/chupeta-de-silicone-s1-0-6-meses-space-ursinho-boy-nuk-pa7333-1b |
| `leite-nan-comfor-1-nestle.jpg` | Leite Nan Comfor 1, 400g | https://www.beksghana.com/products/nestle-nan-comfort-1-400g |
| `termometro-digital-infantil-g-tech-g-tech.jpg` | Termômetro Digital Infantil G-Tech | https://mercado.carrefour.com.br/termometro-digital-g-tech-thgtspf-verde-e-branco-sapo-5014247/p |
| `redoxon-vitamina-c-1g-bayer.jpg` | Redoxon Vitamina C 1g, 30 comprimidos efervescentes | https://www.drogariashoper.com.br/vitamina-c-redoxon-1g-com-30-comprimidos-efervescentes |
| `omega-3-1000mg-sundown.jpg` | Ômega 3 1000mg, 60 cápsulas | https://www.farmaciaindiana.com.br/suplemento-alimentar-sundown-omega-3-fish-oil-1000mg-60-capsulas/p |
| `whey-protein-baunilha-900g-integralmedica.jpg` | Whey Protein Baunilha 900g | https://www.maiscorreios.com.br/whey-protein-integralmedica-my-whey-900g-pote-baunilha-996922/p |
| `centrum-homem-haleon.jpg` | Centrum Homem, 30 comprimidos | https://www.drogariaminasbrasil.com.br/centrum-homem-com-30-comprimidos |
| `magnesio-dimalato-60-capsulas-vitgold.jpg` | Magnésio Dimalato 60 cápsulas | https://nutrevix.com/11-habitos-poderosos-para-conquistar-paz-interior/ |
| `creatina-monohidratada-300g-max-titanium.jpg` | Creatina Monohidratada 300g | https://shopee.com.br/Creatina-Monohidratada-Pote-300g-100-Original-Max-Titanium-i.689262262.17807419781 |
| `colageno-verisol-30-saches-sanavita.jpg` | Colágeno Verisol 30 sachês | https://www.panvel.com/panvel/colageno-verisol-neutro-sanavita-display-c-30-saches/p-10001141 |
| `vitamina-d3-2000ui-vitafor.jpg` | Vitamina D3 2000UI, 60 cápsulas | https://shopee.com.br/Vitamina-D-Vita-D3-Vitafor-Imunidade-2000ui-60-Cápsulas-i.1537724182.22994345125 |
| `multivitaminico-a-z-vitgold.jpg` | Multivitamínico A-Z, 60 comprimidos | https://produto.mercadolivre.com.br/MLB-4058066738-multivitaminico-a-z-60-capsulas-500mg-nutrigenes-_JM |
| `suplemento-de-ferro-quelato-vitafor.jpg` | Suplemento de Ferro Quelato, 60 cápsulas | https://www.extrafarma.com.br/ferro-quelato-60-capsulas-500mg-unilife-172p19e95c541968/p |
| `soro-fisiologico-0-equiplex.jpg` | Soro Fisiológico 0,9% 500ml | https://shopee.com.br/Soro-Fisiológico-Farmax-Polyfarma-0-9-500ml-Kit-com-12-Soro-i.353082509.22291356130 |
| `alcool-70-liquido-1l-tupi.jpg` | Álcool 70% Líquido 1L | https://www.nivele.com.br/alcool-liquido-70--tupi-1l-92594/p |
| `termometro-clinico-digital-g-tech.jpg` | Termômetro Clínico Digital | https://e.drogasul.med.br/diversos/termometro-clinico-digital-gtech-modelo-th1027-branco-4376 |
| `esparadrapo-impermeavel-10cm-x-4-cremer.jpg` | Esparadrapo Impermeável 10cm x 4,5m | https://shopee.com.br/Esparadrapo-Impermeável-Branco-Cremer-1-unidade-10cm-X-4-5m-Original-i.476251564.21199301697 |

-- ============================================================
-- SISTEMA VALIDE - MIGRATION 008 - PRODUTOS FICTÍCIOS EXTRAS
-- ============================================================
-- PROPÓSITO:
--   O seed original (002/004) traz só 12 produtos. Para a Home ficar
--   representativa em demonstração, este script acrescenta mais 40 produtos
--   fictícios variados (medicamentos, genéricos, dermocosméticos, infantil,
--   suplementos e primeiros socorros), com lotes cobrindo TODAS as faixas
--   de validade:
--       vencido (dias <= 0) | a vencer (1..30) | no prazo (> 30) | sem lote
--   e alguns produtos abaixo do estoque mínimo (cartão "Estoque baixo").
--
-- NATUREZA:
--   DADOS DE HOMOLOGAÇÃO. Pode rodar no Postgres do Render e no Supabase.
--   É IDEMPOTENTE: usa ON CONFLICT DO NOTHING e NOT EXISTS, então pode ser
--   executada mais de uma vez sem duplicar produto, lote ou movimentação.
--
-- DEPENDE DE: 001, 003, 004 (schema, empresa padrão, pastas) e 006 (EAN único
--             por empresa). O usuário de entrada é resolvido pelo login
--             'balconista' (criado no seed 002).
--
-- DINHEIRO EM CENTAVOS.  Datas relativas a CURRENT_DATE.
-- ============================================================


-- ============================================================
-- 0. RESINCRONIZAR AS SEQUENCES (SERIAL)
-- ============================================================
-- O importador (importar_render.py) grava os IDs explícitos do export e não
-- avança as sequences. Sem isto, o próximo INSERT tentaria id=1 (já usado) e
-- cairia em violação de chave — e, com ON CONFLICT DO NOTHING, poderia até
-- pular linhas em silêncio. Aqui a sequência volta para MAX(id) + 1.
-- ============================================================
SELECT setval(pg_get_serial_sequence('public.pastas', 'id_pasta'),
              GREATEST((SELECT MAX(id_pasta) FROM public.pastas), 1), TRUE);
SELECT setval(pg_get_serial_sequence('public.produtos', 'id_produto'),
              GREATEST((SELECT MAX(id_produto) FROM public.produtos), 1), TRUE);
SELECT setval(pg_get_serial_sequence('public.lotes_estoque', 'id_lote'),
              GREATEST((SELECT MAX(id_lote) FROM public.lotes_estoque), 1), TRUE);
SELECT setval(pg_get_serial_sequence('public.historico_movimentacao', 'id_movimentacao'),
              GREATEST((SELECT MAX(id_movimentacao) FROM public.historico_movimentacao), 1), TRUE);


-- ============================================================
-- 1. PASTAS NOVAS
-- ============================================================
INSERT INTO public.pastas (id_empresa, nome) VALUES
(1, 'Genéricos'),
(1, 'Dermocosméticos'),
(1, 'Infantil'),
(1, 'Suplementos e Vitaminas'),
(1, 'Primeiros Socorros')
ON CONFLICT DO NOTHING;


-- ============================================================
-- 2. PRODUTOS (40 novos, EANs 7891234568001..7891234568040)
-- ============================================================
-- Colunas: ean, nome, principio, categoria, sku, marca, fornecedor,
--          unidade, minimo, maximo, custo (centavos), venda (centavos), pasta
-- ============================================================
INSERT INTO public.produtos (
    ean, nome_comercial, principio_ativo, categoria, id_empresa,
    sku, marca, fornecedor, unidade, estoque_minimo, estoque_maximo,
    custo_aquisicao, custo_operacional, preco_venda, id_pasta, fonte, ativo
)
SELECT v.ean, v.nome, v.principio, v.categoria, 1,
       v.sku, v.marca, v.fornecedor, v.unidade, v.min, v.max,
       v.custo, 0, v.venda,
       (SELECT id_pasta FROM public.pastas WHERE id_empresa = 1 AND nome = v.pasta),
       'manual', TRUE
FROM (VALUES
    ('7891234568001', 'Amoxicilina 875mg',            'Amoxicilina',            'Antibiótico',           'AMO-875', 'EMS',         'MedSupri Brasil',        'un', 40, 200, 1450, 3890, 'Antibióticos'),
    ('7891234568002', 'Cefalexina 500mg',             'Cefalexina',             'Antibiótico',           'CEF-500', 'Medley',      'MedSupri Brasil',        'un', 30, 150, 1280, 3450, 'Antibióticos'),
    ('7891234568003', 'Levofloxacino 500mg',          'Levofloxacino',          'Antibiótico',           'LEV-500', 'Sanofi',      'HiperMed',               'un', 20, 120, 2200, 5890, 'Antibióticos'),
    ('7891234568004', 'Claritromicina 500mg',         'Claritromicina',         'Antibiótico',           'CLA-500', 'Medley',      'HiperMed',               'un', 20, 100, 1980, 5290, 'Antibióticos'),
    ('7891234568005', 'Nimesulida 100mg',             'Nimesulida',             'Anti-inflamatório',     'NIM-100', 'Eurofarma',   'PharmaDistribuidora',    'un', 30, 200,  520, 1390, 'Medicamentos'),
    ('7891234568006', 'Loratadina 10mg',              'Loratadina',             'Antialérgico',          'LOR-010', 'Medley',      'PharmaDistribuidora',    'un', 30, 200,  340,  990, 'Medicamentos'),
    ('7891234568007', 'Desloratadina 5mg',            'Desloratadina',          'Antialérgico',          'DES-005', 'EMS',         'PharmaDistribuidora',    'un', 25, 150,  690, 1890, 'Medicamentos'),
    ('7891234568008', 'Pantoprazol 40mg',             'Pantoprazol',            'Protetor Gástrico',     'PAN-040', 'Medley',      'HiperMed',               'un', 30, 250,  560, 1490, 'Medicamentos'),
    ('7891234568009', 'Domperidona 10mg',             'Domperidona',            'Antiemético',           'DOM-010', 'Eurofarma',   'HiperMed',               'un', 20, 150,  470, 1290, 'Medicamentos'),
    ('7891234568010', 'Cinarizina 75mg',              'Cinarizina',             'Antivertiginoso',       'CIN-075', 'Medley',      'MedSupri Brasil',        'un', 25, 150,  380, 1090, 'Medicamentos'),
    ('7891234568011', 'Enalapril 10mg',               'Maleato de Enalapril',   'Anti-hipertensivo',     'ENA-010', 'Medley',      'HiperMed',               'un', 40, 400,  250,  720, 'Uso Contínuo'),
    ('7891234568012', 'Hidroclorotiazida 25mg',       'Hidroclorotiazida',      'Anti-hipertensivo',     'HID-025', 'EMS',         'HiperMed',               'un', 40, 400,  220,  660, 'Uso Contínuo'),
    ('7891234568013', 'Atenolol 50mg',                'Atenolol',               'Anti-hipertensivo',     'ATE-050', 'AstraZeneca', 'HiperMed',               'un', 40, 400,  240,  700, 'Uso Contínuo'),
    ('7891234568014', 'Levotiroxina 50mcg',           'Levotiroxina Sódica',    'Hormônio Tireoidiano',  'LTX-050', 'Merck',       'MedSupri Brasil',        'un', 50, 500,  290,  820, 'Uso Contínuo'),
    ('7891234568015', 'Glibenclamida 5mg',            'Glibenclamida',          'Antidiabético',         'GLI-005', 'Medley',      'HiperMed',               'un', 40, 400,  200,  600, 'Uso Contínuo'),
    ('7891234568016', 'Insulina NPH 100UI',           'Insulina Humana NPH',    'Antidiabético',         'INS-NPH', 'Novo Nordisk','Biocare Distribuidora',  'un', 15,  80, 3200, 7590, 'Uso Contínuo'),
    ('7891234568017', 'Protetor Solar FPS50',         'Óxido de Zinco',         'Dermocosmético',        'PRO-F50', 'La Roche-Posay','DermaBelle',           'un', 20, 120, 3800, 8990, 'Higiene e Beleza'),
    ('7891234568018', 'Creme Hidratante Corporal 400ml','Glicerina',             'Hidratante',            'CRE-HID', 'Nivea',       'DermaBelle',             'un', 25, 150, 1590, 3490, 'Higiene e Beleza'),
    ('7891234568019', 'Sabonete Facial 150ml',        'Ácido Glicólico',        'Limpeza Facial',        'SAB-FAC', 'Cetaphil',    'DermaBelle',             'un', 20, 100, 2190, 4890, 'Higiene e Beleza'),
    ('7891234568020', 'Shampoo Anticaspa 200ml',      'Piritionato de Zinco',   'Capilar',               'SHA-ANT', 'Head&Shoulders','DermaBelle',           'un', 25, 150, 1290, 2890, 'Higiene e Beleza'),
    ('7891234568021', 'Dipirona Gotas 10ml',          'Dipirona Sódica',        'Analgésico',            'DIP-GOT', 'Geolab',      'PharmaDistribuidora',    'un', 40, 300,  190,  590, 'Genéricos'),
    ('7891234568022', 'Paracetamol 500mg',            'Paracetamol',            'Analgésico',            'PAR-500', 'Prati',       'PharmaDistribuidora',    'un', 50, 500,  150,  490, 'Genéricos'),
    ('7891234568023', 'Ibuprofeno 400mg',             'Ibuprofeno',             'Anti-inflamatório',     'IBU-400', 'Germed',      'PharmaDistribuidora',    'un', 40, 400,  260,  690, 'Genéricos'),
    ('7891234568024', 'Omeprazol 40mg',               'Omeprazol',              'Protetor Gástrico',     'OME-040', 'Germed',      'HiperMed',               'un', 40, 400,  300,  780, 'Genéricos'),
    ('7891234568025', 'Losartana 100mg',              'Losartana Potássica',    'Anti-hipertensivo',     'LOS-100', 'Germed',      'HiperMed',               'un', 50, 500,  260,  740, 'Genéricos'),
    ('7891234568026', 'Sérum Ácido Hialurônico 30ml', 'Ácido Hialurônico',      'Dermocosmético',        'ACI-SER', 'Vichy',       'DermaBelle',             'un', 15,  80, 4900, 11900,'Dermocosméticos'),
    ('7891234568027', 'Protetor Solar FPS70 Facial',  'Dióxido de Titânio',     'Dermocosmético',        'PRO-F70', 'Vichy',       'DermaBelle',             'un', 15,  90, 4600, 10900,'Dermocosméticos'),
    ('7891234568028', 'Creme Antirrugas Noturno',     'Retinol',                'Dermocosmético',        'CRE-RUG', 'Olay',        'DermaBelle',             'un', 15,  80, 3900, 9490, 'Dermocosméticos'),
    ('7891234568029', 'Gel de Limpeza Antiacne',      'Ácido Salicílico',       'Dermocosmético',        'GEL-ACN', 'La Roche-Posay','DermaBelle',           'un', 18, 100, 3390, 7990, 'Dermocosméticos'),
    ('7891234568030', 'Fralda Descartável Tam M',     'Celulose',               'Infantil',              'FRA-TAM', 'Pampers',     'BabyCare Distribuidora', 'cx', 30, 200, 4290, 6990, 'Infantil'),
    ('7891234568031', 'Leite em Pó Infantil 800g',    'Leite em Pó',            'Infantil',              'LEI-INF', 'Nan',         'BabyCare Distribuidora', 'cx', 20, 120, 3890, 6290, 'Infantil'),
    ('7891234568032', 'Pomada para Assadura 45g',     'Óxido de Zinco',         'Infantil',              'POM-ASS', 'Bepantol',    'BabyCare Distribuidora', 'un', 25, 150, 1990, 3990, 'Infantil'),
    ('7891234568033', 'Soro Nasal Infantil 30ml',     'Cloreto de Sódio',       'Infantil',              'SOR-NAS', 'Neosoro',     'BabyCare Distribuidora', 'un', 30, 200,  890, 1990, 'Infantil'),
    ('7891234568034', 'Vitamina D 2000UI',            'Colecalciferol',         'Suplemento',            'VIT-D2K', 'Sundown',     'NutriMais',              'un', 30, 250, 1590, 3490, 'Suplementos e Vitaminas'),
    ('7891234568035', 'Ômega 3 1000mg',               'Óleo de Peixe',          'Suplemento',            'OME-3K',  'Vitafor',     'NutriMais',              'un', 25, 200, 2790, 5990, 'Suplementos e Vitaminas'),
    ('7891234568036', 'Vitamina C 500mg',             'Ácido Ascórbico',        'Suplemento',            'VIT-C5K', 'Sundown',     'NutriMais',              'un', 30, 250, 1290, 2990, 'Suplementos e Vitaminas'),
    ('7891234568037', 'Multivitamínico',              'Vitaminas',              'Suplemento',            'MUL-VIT', 'Centrum',     'NutriMais',              'un', 25, 200, 2490, 5490, 'Suplementos e Vitaminas'),
    ('7891234568038', 'Colágeno Hidrolisado',         'Colágeno',               'Suplemento',            'COL-HID', 'Sundown',     'NutriMais',              'un', 20, 150, 3290, 6990, 'Suplementos e Vitaminas'),
    ('7891234568039', 'Kit Curativo Adesivo 20un',    'Não se aplica',          'Primeiros Socorros',    'KIT-CUR', 'Band-Aid',    'MedSupri Brasil',        'cx', 25, 150,  990, 2190, 'Primeiros Socorros'),
    ('7891234568040', 'Álcool 70% 500ml',             'Etanol',                 'Antisséptico',          'ALC-070', 'Rioquímica',  'MedSupri Brasil',        'un', 35, 250,  690, 1590, 'Primeiros Socorros')
) AS v(ean, nome, principio, categoria, sku, marca, fornecedor, unidade, min, max, custo, venda, pasta)
ON CONFLICT DO NOTHING;


-- ============================================================
-- 3. LOTES (cobrindo vencido / a vencer / no prazo)
-- ============================================================
-- Colunas: ean, numero_lote, dias_para_vencer, quantidade_atual,
--          quantidade_inicial, dias_desde_a_entrada
-- Três produtos (Desloratadina, Omeprazol 40mg, Creme Antirrugas) ficam
-- SEM lote de propósito: alimentam "Validades pendentes" (status unknown).
-- ============================================================
INSERT INTO public.lotes_estoque (
    id_produto, numero_lote, data_validade, quantidade_atual,
    quantidade_inicial, data_entrada, id_usuario_entrada, ativo, data_fabricacao
)
SELECT p.id_produto, v.lote, CURRENT_DATE + v.dias, v.qtd, v.qtd_ini,
       CURRENT_TIMESTAMP - make_interval(days => v.dias_entrada),
       (SELECT id_usuario FROM public.usuarios WHERE login = 'balconista'),
       TRUE, (CURRENT_DATE + v.dias - INTERVAL '18 months')::date
FROM (VALUES
    -- ---- VENCIDOS (dias <= 0) ----
    ('7891234568002', 'L8-CEF-500-A', -18,  12,  90, 100),
    ('7891234568009', 'L8-DOM-010-A', -35,   6,  70, 120),
    ('7891234568019', 'L8-SAB-FAC-A',  -8,   4,  60, 110),
    ('7891234568033', 'L8-SOR-NAS-A', -70,   9, 100, 150),
    ('7891234568038', 'L8-COL-HID-A', -12,   3,  60,  90),
    -- ---- A VENCER (1..30 dias) ----
    ('7891234568035', 'L8-OME-3K-A',    3,  40,  90,  55),
    ('7891234568006', 'L8-LOR-010-A',   4,  35,  80,  45),
    ('7891234568014', 'L8-LTZ-050-A',   8,  30, 120,  60),
    ('7891234568001', 'L8-AMO-875-A',  11,   8,  60,  35),
    ('7891234568023', 'L8-IBU-400-A',  15,  15, 120,  80),
    ('7891234568013', 'L8-ATE-050-A',  19,  22, 100,  55),
    ('7891234568027', 'L8-PRO-F70-A',  22,  20,  50,  50),
    ('7891234568004', 'L8-CLA-500-A',  26,  22,  50,  40),
    ('7891234568040', 'L8-ALC-070-A',  26,  80, 120,  30),
    ('7891234568031', 'L8-LEI-INF-A',  28,  34,  60,  40),
    ('7891234568016', 'L8-INS-NPH-A',  29,   7,  40,  70),
    -- ---- NO PRAZO (> 30 dias) ----
    ('7891234568011', 'L8-ENA-010-B',  40, 120, 150,  12),
    ('7891234568003', 'L8-LEV-500-A', 260,  45,  60,  15),
    ('7891234568001', 'L8-AMO-875-B',  75,  95, 120,  20),
    ('7891234568005', 'L8-NIM-100-A', 200, 120, 150,  30),
    ('7891234568008', 'L8-PAN-040-A', 330, 150, 180,  18),
    ('7891234568010', 'L8-CIN-075-A', 110,  60,  80,  20),
    ('7891234568011', 'L8-ENA-010-A', 180, 200, 250,  25),
    ('7891234568012', 'L8-HID-025-A', 300, 260, 300,  15),
    ('7891234568014', 'L8-LTZ-050-B', 210, 180, 220,  20),
    ('7891234568015', 'L8-GLI-005-A', 150, 130, 160,  22),
    ('7891234568017', 'L8-PRO-F50-A', 365,  48,  60,  14),
    ('7891234568018', 'L8-CRE-HID-A', 400,  90, 120,  20),
    ('7891234568020', 'L8-SHA-ANT-A',  90,  70, 100,  25),
    ('7891234568021', 'L8-DIP-GOT-A', 120, 150, 200,  30),
    ('7891234568022', 'L8-PAR-500-A', 250, 300, 400,  20),
    ('7891234568025', 'L8-LOS-100-A', 280, 220, 260,  18),
    ('7891234568026', 'L8-ACI-SER-A', 340,  26,  40,  15),
    ('7891234568029', 'L8-GEL-ACN-A', 160,  40,  60,  20),
    ('7891234568030', 'L8-FRA-TAM-A', 250,  90, 120,  25),
    ('7891234568032', 'L8-POM-ASS-A', 190,  60,  90,  20),
    ('7891234568034', 'L8-VIT-D2K-A', 300, 110, 150,  25),
    ('7891234568036', 'L8-VIT-C5K-A', 220, 140, 180,  20),
    ('7891234568037', 'L8-MUL-VIT-A', 270,  90, 120,  20),
    ('7891234568039', 'L8-KIT-CUR-A', 400,  60,  90,  18)
) AS v(ean, lote, dias, qtd, qtd_ini, dias_entrada)
JOIN public.produtos p ON p.ean = v.ean AND p.id_empresa = 1
ON CONFLICT DO NOTHING;


-- ============================================================
-- 4. HISTÓRICO - ENTRADA INICIAL DE CADA LOTE NOVO
-- ============================================================
WITH novos AS (
    SELECT l.id_lote, l.quantidade_inicial, l.data_entrada, pr.fornecedor, l.numero_lote
      FROM public.lotes_estoque l
      JOIN public.produtos pr ON pr.id_produto = l.id_produto
     WHERE pr.id_empresa = 1
       AND l.numero_lote LIKE 'L8-%'
       AND NOT EXISTS (
           SELECT 1 FROM public.historico_movimentacao h WHERE h.id_lote = l.id_lote
       )
)
INSERT INTO public.historico_movimentacao (
    id_lote, id_usuario, tipo_movimentacao, quantidade,
    data_registro, justificativa, fornecedor, nota_fiscal
)
SELECT n.id_lote,
       (SELECT id_usuario FROM public.usuarios WHERE login = 'balconista'),
       'ENTRADA', n.quantidade_inicial, n.data_entrada,
       'Entrada inicial (base de homologação)', n.fornecedor, 'NF-' || n.numero_lote
FROM novos n;


-- ============================================================
-- 5. HISTÓRICO - MOVIMENTAÇÕES RECENTES (variedade na Home)
-- ============================================================
WITH movs AS (
    SELECT l.id_lote, (SELECT id_usuario FROM public.usuarios WHERE login = v.login) AS id_usuario,
           v.tipo, v.qtd, v.dias_atras, v.just, v.motivo
      FROM (VALUES
        ('L8-IBU-400-A', 'balconista',   'VENDA',    5, 1, 'Venda no balcão - cliente Pedro Souza', 'sale'),
        ('L8-HID-025-A', 'farmaceutico', 'AJUSTE',   3, 2, 'Ajuste após contagem física',           'internal'),
        ('L8-AMO-875-A', 'balconista',   'VENDA',   10, 3, 'Venda no balcão - cliente Ana Lima',    'sale'),
        ('L8-SOR-NAS-A', 'farmaceutico', 'DESCARTE', 9, 4, 'Descarte de lote vencido',              'expiry'),
        ('L8-PAR-500-A', 'balconista',   'VENDA',   40, 5, 'Venda no balcão - cliente Marta Dias',  'sale'),
        ('L8-DOM-010-A', 'farmaceutico', 'DESCARTE', 6, 6, 'Descarte de lote vencido',              'expiry')
      ) AS v(lote, login, tipo, qtd, dias_atras, just, motivo)
      JOIN public.lotes_estoque l ON l.numero_lote = v.lote
)
INSERT INTO public.historico_movimentacao (
    id_lote, id_usuario, tipo_movimentacao, quantidade,
    data_registro, justificativa, motivo
)
SELECT m.id_lote, m.id_usuario, m.tipo, m.qtd,
       CURRENT_TIMESTAMP - make_interval(days => m.dias_atras),
       m.just, m.motivo
FROM movs m
WHERE NOT EXISTS (
    SELECT 1 FROM public.historico_movimentacao h
     WHERE h.id_lote = m.id_lote
       AND h.tipo_movimentacao = m.tipo
       AND h.quantidade = m.qtd
);


-- ============================================================
-- FIM DA MIGRATION 008
-- ============================================================

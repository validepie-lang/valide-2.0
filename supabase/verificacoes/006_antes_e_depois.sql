-- Verificação da migration 006 (código de barras único por empresa).
-- Só LEITURA: pode rodar à vontade, antes e depois. Não altera nada.
--
-- Passo a passo no banco real:
--   1. Rode a PARTE A. Anote o resultado (é o "antes").
--   2. Rode a migration  supabase/migrations/006_ean_unico_por_empresa.sql
--   3. Rode a PARTE A de novo e a PARTE B.
--
-- A 006 é idempotente (pode rodar duas vezes) e não apaga nem altera dado:
-- troca uma restrição por um índice. Ela só falha se já existir o MESMO código de
-- barras duas vezes na MESMA empresa (a PARTE B diz quais).

-- ===== PARTE A: como está agora =====
-- A1. Restrições únicas de produtos (antes: uk_produtos_ean; depois: nenhuma de ean)
SELECT conname, pg_get_constraintdef(oid) AS definicao
  FROM pg_constraint
 WHERE conrelid = 'public.produtos'::regclass AND contype = 'u';

-- A2. Índices de ean (depois: uk_produtos_empresa_ean em (id_empresa, ean))
SELECT indexname, indexdef FROM pg_indexes
 WHERE schemaname = 'public' AND tablename = 'produtos' AND indexdef ILIKE '%ean%';

-- A3. Tamanho das colunas que o backend valida (devem ser cnpj 14, cep 8, site 150, login 60)
SELECT table_name, column_name, character_maximum_length
  FROM information_schema.columns
 WHERE table_schema = 'public'
   AND (table_name, column_name) IN
       (('empresas','cnpj'), ('empresas','cep'), ('empresas','site'), ('usuarios','login'), ('usuarios','nome'))
 ORDER BY 1, 2;

-- A4. As colunas "ativo" são boolean (o backend corrigido grava true/false)
SELECT table_name, column_name, data_type
  FROM information_schema.columns
 WHERE table_schema = 'public' AND column_name = 'ativo' ORDER BY 1;

-- ===== PARTE B: a migration pode rodar? (esperado: 0 linhas) =====
-- Mesmo código de barras repetido DENTRO da mesma empresa: se aparecer algo aqui, a 006 falha
-- no CREATE UNIQUE INDEX, e é preciso corrigir esses produtos antes.
SELECT id_empresa, ean, COUNT(*) AS vezes, array_agg(id_produto) AS produtos
  FROM public.produtos
 WHERE ean IS NOT NULL
 GROUP BY id_empresa, ean
HAVING COUNT(*) > 1;

-- ===== PARTE C: desfazer (só se for preciso, e SÓ se não houver o mesmo ean em duas empresas) =====
-- DROP INDEX IF EXISTS public.uk_produtos_empresa_ean;
-- ALTER TABLE public.produtos ADD CONSTRAINT uk_produtos_ean UNIQUE (ean);

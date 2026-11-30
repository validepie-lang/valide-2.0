-- 007_fechar_acesso_publico.sql
-- Auditoria de 30/11/2026, no banco real (Supabase hcgbvsnutyhzqwzhtras).
--
-- PROBLEMA (confirmado pelo catálogo e pelos alertas do próprio Supabase):
--   1. 6 tabelas sem RLS (empresas, pastas, notificacoes, produto_notas,
--      produto_alteracoes, importacoes) com SELECT/INSERT/UPDATE/DELETE liberados para
--      `anon`: quem tem a URL do projeto e a chave anon (que é pública por desenho)
--      lê e altera esses dados pela API REST do Supabase.
--   2. 4 views SECURITY DEFINER (vw_*) legíveis por `anon`. A view roda com o poder do
--      dono e ignora o RLS das tabelas de baixo: expõe usuários (login, nome, cargo),
--      produtos, lotes e validades de TODAS as farmácias.
--   3. `anon` e `authenticated` têm privilégio em todas as tabelas, mesmo naquelas com RLS
--      ligado e nenhuma política (a proteção hoje depende só de não haver política).
--   4. 3 funções de gatilho sem search_path fixo.
--
-- POR QUE É SEGURO: o Valide NÃO usa a API REST do Supabase nem a chave anon. O backend
-- conecta direto no Postgres como `postgres` (dono das tabelas, ignora o RLS). Nada do
-- sistema depende dos papéis anon e authenticated.
--
-- Idempotente. Não apaga nem altera dado. Se um dia o Valide passar a usar o Supabase Auth
-- ou o supabase-js no navegador, será preciso escrever políticas de RLS (hoje não há).

DO $$
DECLARE
    t   record;
    v   record;
    f   record;
BEGIN
    -- 1. RLS em toda tabela do schema public
    FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
    END LOOP;

    -- 2. Views passam a respeitar quem pergunta (Postgres 15 ou mais novo)
    IF current_setting('server_version_num')::int >= 150000 THEN
        FOR v IN SELECT viewname FROM pg_views WHERE schemaname = 'public' LOOP
            EXECUTE format('ALTER VIEW public.%I SET (security_invoker = true)', v.viewname);
        END LOOP;
    END IF;

    -- 3. Tira o acesso dos papéis públicos do Supabase (só se eles existirem: no Postgres
    --    comum, como o do Render, esta parte não faz nada)
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        REVOKE ALL ON ALL TABLES    IN SCHEMA public FROM anon;
        REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
        REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon;
        ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES    FROM anon;
        ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon;
        ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        REVOKE ALL ON ALL TABLES    IN SCHEMA public FROM authenticated;
        REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM authenticated;
        REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM authenticated;
        ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES    FROM authenticated;
        ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM authenticated;
        ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM authenticated;
    END IF;

    -- 4. Funções de gatilho com search_path fixo
    FOR f IN SELECT p.oid::regprocedure AS assinatura
               FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
              WHERE n.nspname = 'public' AND p.proname LIKE 'fn\_%' LOOP
        EXECUTE format('ALTER FUNCTION %s SET search_path = public, pg_temp', f.assinatura);
    END LOOP;
END
$$;

-- Desfazer (só se o sistema passar a usar a API REST do Supabase):
--   GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
--   e crie as políticas de RLS antes. NÃO devolva privilégio a `anon`.

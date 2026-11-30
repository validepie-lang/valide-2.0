-- Verificação da migration 007 (fechar acesso público). Só LEITURA.
-- Esperado DEPOIS: rls = true em todas as linhas; anon_le, anon_escreve e autenticado_le = false;
-- views com opcoes {security_invoker=true}. Rode também o alerta de segurança do Supabase
-- (Advisors > Security): os alertas rls_disabled_in_public e security_definer_view somem.
SELECT c.relname AS objeto,
       CASE c.relkind WHEN 'r' THEN 'tabela' WHEN 'v' THEN 'view' END AS tipo,
       c.relrowsecurity AS rls,
       has_table_privilege('anon', c.oid, 'SELECT') AS anon_le,
       (has_table_privilege('anon', c.oid, 'INSERT') OR has_table_privilege('anon', c.oid, 'UPDATE')
        OR has_table_privilege('anon', c.oid, 'DELETE')) AS anon_escreve,
       has_table_privilege('authenticated', c.oid, 'SELECT') AS autenticado_le,
       c.reloptions::text AS opcoes
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
 WHERE n.nspname = 'public' AND c.relkind IN ('r', 'v')
 ORDER BY c.relkind, c.relname;

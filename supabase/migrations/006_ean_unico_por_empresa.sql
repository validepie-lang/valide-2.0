-- 006_ean_unico_por_empresa.sql
-- Auditoria de segurança de 28/11/2026.
--
-- PROBLEMA: `produtos.ean` tinha UNIQUE no banco inteiro (uk_produtos_ean, da 001).
-- O Valide é multi-conta: duas farmácias vendem o mesmo remédio, com o mesmo
-- código de barras. Com a regra antiga, a segunda a cadastrar levava erro 500, e
-- o erro denunciava que OUTRA farmácia já tinha aquele código (vazamento entre
-- contas). A regra do contrato (BARCODE_TAKEN) já é "único dentro da conta".
--
-- CORREÇÃO: o código passa a ser único por empresa. Produto sem código (NULL)
-- continua podendo repetir, como antes.
--
-- Idempotente: pode rodar mais de uma vez.

ALTER TABLE public.produtos DROP CONSTRAINT IF EXISTS uk_produtos_ean;
DROP INDEX IF EXISTS public.uk_produtos_ean;

CREATE UNIQUE INDEX IF NOT EXISTS uk_produtos_empresa_ean
    ON public.produtos (id_empresa, ean)
    WHERE ean IS NOT NULL;

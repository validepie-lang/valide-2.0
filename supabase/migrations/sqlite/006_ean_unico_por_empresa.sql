-- 006 (SQLite): código de barras único por empresa. Ver a versão Postgres.
--
-- O banco novo já nasce sem o UNIQUE inline em `ean` (database.py). Um banco
-- local ANTIGO ainda o tem: o SQLite não sabe tirar uma restrição de coluna, então
-- apague data/valide.db e deixe o sistema recriá-lo. Este índice vale nos dois casos.

CREATE UNIQUE INDEX IF NOT EXISTS uk_produtos_empresa_ean
    ON produtos (id_empresa, ean)
    WHERE ean IS NOT NULL;

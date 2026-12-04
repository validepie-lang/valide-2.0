"""
semear_produtos_render.py
-------------------------
Aplica APENAS a migration 008 (produtos fictícios extras) no Postgres do
Render, para a Home ficar mais cheia em demonstração.

A seed é idempotente (ON CONFLICT DO NOTHING / NOT EXISTS), então pode ser
rodada mais de uma vez sem duplicar nada.

Uso:
  python semear_produtos_render.py

Requer RENDER_DATABASE_URL no .env.
"""
import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

import psycopg2

ARQUIVO = Path("supabase/migrations/008_seed_produtos_extra.sql")


def contagens(cur, titulo):
    print(titulo)
    for tabela in ("produtos", "lotes_estoque", "pastas", "historico_movimentacao"):
        cur.execute(f"SELECT COUNT(*) FROM public.{tabela}")
        print(f"  {tabela}: {cur.fetchone()[0]}")


def main():
    url = os.getenv("RENDER_DATABASE_URL")
    if not url:
        print("ERRO: RENDER_DATABASE_URL não definida no .env")
        return
    if not ARQUIVO.exists():
        print(f"ERRO: {ARQUIVO} não encontrado")
        return

    conn = psycopg2.connect(url)
    conn.autocommit = True
    cur = conn.cursor()

    cur.execute("SELECT login FROM public.usuarios ORDER BY id_usuario")
    logins = [r[0] for r in cur.fetchall()]
    print(f"Usuários no banco: {logins}")
    if "balconista" not in logins:
        print("ERRO: usuário 'balconista' não existe; a seed depende dele.")
        return

    contagens(cur, "\nAntes:")
    print(f"\nAplicando {ARQUIVO.name}...")
    cur.execute(ARQUIVO.read_text(encoding="utf-8"))
    print("OK")
    contagens(cur, "\nDepois:")

    cur.close()
    conn.close()
    print("\nSeed aplicada no Render com sucesso!")


if __name__ == "__main__":
    main()

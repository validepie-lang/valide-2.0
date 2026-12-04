"""
definir_fotos_render.py
-----------------------
Grava a foto (foto_url) dos produtos fictícios extras (migration 008) no
Postgres do Render, para as listas e a Home mostrarem a embalagem de cada um.

A foto é gerada pelo serviço de imagem do Trae (text_to_image): a URL fica
estável por produto, então o otimizador do Next e o navegador podem cacheá-la.

Uso:
  python definir_fotos_render.py            # grava as fotos
  python definir_fotos_render.py --limpar   # volta foto_url para NULL

Requer RENDER_DATABASE_URL no .env.
"""
import os
import sys
from urllib.parse import quote

from dotenv import load_dotenv

load_dotenv()

import psycopg2

BASE = "https://coresg-normal.trae.ai/api/ide/v1/text_to_image"
EAN_INICIO = "7891234568001"
EAN_FIM = "7891234568040"


def url_da_foto(nome: str, marca: str | None, pasta: str | None) -> str:
    """URL de geração com um prompt de foto de embalagem, estável por produto."""
    partes = [
        "professional product photo of a pharmacy item package",
        nome,
    ]
    if marca:
        partes.append(f"brand {marca}")
    if pasta:
        partes.append(pasta)
    partes.append("clean white background, e-commerce product shot, studio lighting, sharp focus")
    prompt = quote(", ".join(partes))
    return f"{BASE}?prompt={prompt}&image_size=square"


def main():
    url = os.getenv("RENDER_DATABASE_URL")
    if not url:
        print("ERRO: RENDER_DATABASE_URL não definida no .env")
        return

    limpar = "--limpar" in sys.argv

    conn = psycopg2.connect(url)
    conn.autocommit = True
    cur = conn.cursor()

    cur.execute(
        """
        SELECT p.ean, p.nome_comercial, p.marca, pa.nome
          FROM public.produtos p
          LEFT JOIN public.pastas pa ON pa.id_pasta = p.id_pasta
         WHERE p.id_empresa = 1
           AND p.ean BETWEEN %s AND %s
         ORDER BY p.ean
        """,
        (EAN_INICIO, EAN_FIM),
    )
    produtos = cur.fetchall()
    print(f"Produtos encontrados: {len(produtos)}")

    for ean, nome, marca, pasta in produtos:
        if limpar:
            cur.execute(
                "UPDATE public.produtos SET foto_url = NULL, updated_at = CURRENT_TIMESTAMP "
                "WHERE id_empresa = 1 AND ean = %s",
                (ean,),
            )
        else:
            cur.execute(
                "UPDATE public.produtos SET foto_url = %s, updated_at = CURRENT_TIMESTAMP "
                "WHERE id_empresa = 1 AND ean = %s",
                (url_da_foto(nome, marca, pasta), ean),
            )
        print(f"  {nome} -> {'NULL' if limpar else 'foto ok'}")

    cur.execute(
        "SELECT COUNT(*) FROM public.produtos "
        "WHERE id_empresa = 1 AND ean BETWEEN %s AND %s AND foto_url IS NOT NULL",
        (EAN_INICIO, EAN_FIM),
    )
    print(f"Produtos com foto: {cur.fetchone()[0]}")
    print("Fotos " + ("removidas" if limpar else "definidas") + " no Render.")

    cur.close()
    conn.close()


if __name__ == "__main__":
    main()

"""O servidor se recusa a subir inseguro em produção."""

import os
import subprocess
import sys

from .conftest import RAIZ


def _subir(extra: dict, codigo: str = "import backend.config as c; print('OK', c.EM_PRODUCAO)"):
    env = {k: v for k, v in os.environ.items() if k not in {"SESSION_SECRET", "DEMO_PASSWORD", "VALIDE_ENV", "SESSION_COOKIE_SECURE"}}
    env.update(extra)
    return subprocess.run([sys.executable, "-c", codigo], cwd=RAIZ, env=env, capture_output=True, text=True)


def test_producao_sem_segredo_nao_sobe():
    r = _subir({"VALIDE_ENV": "production"})
    assert r.returncode != 0 and "SESSION_SECRET" in r.stderr


def test_producao_com_o_segredo_antigo_do_repositorio_nao_sobe():
    r = _subir({"VALIDE_ENV": "production", "SESSION_SECRET": "troque-este-segredo-em-producao"})
    assert r.returncode != 0 and "SESSION_SECRET" in r.stderr


def test_producao_com_segredo_curto_nao_sobe():
    assert _subir({"SESSION_COOKIE_SECURE": "true", "SESSION_SECRET": "curto"}).returncode != 0


def test_producao_com_segredo_bom_sobe_e_nao_tem_senha_de_demonstracao():
    r = _subir(
        {"VALIDE_ENV": "production", "SESSION_SECRET": "x" * 48},
        "import backend.config as c; print('OK', c.EM_PRODUCAO, c.DEMO_PASSWORD)",
    )
    assert r.returncode == 0 and "OK True None" in r.stdout


def test_desenvolvimento_sem_segredo_sobe_com_um_aleatorio_diferente_a_cada_vez():
    codigo = "import backend.config as c; print(c.SESSION_SECRET)"
    a, b = _subir({}, codigo), _subir({}, codigo)
    assert a.returncode == 0 and b.returncode == 0
    segredos = {a.stdout.strip().splitlines()[-1], b.stdout.strip().splitlines()[-1]}
    assert len(segredos) == 2 and "troque-este-segredo-em-producao" not in segredos


def test_cors_com_asterisco_e_ignorado():
    r = _subir({"API_CORS_ORIGINS": "*, https://a.com/"}, "import backend.config as c; print(c.CORS_ORIGINS)")
    assert "['https://a.com']" in r.stdout


def test_producao_desliga_docs_e_liga_hsts():
    codigo = (
        "from fastapi.testclient import TestClient; from backend.main import app; "
        "c = TestClient(app); r = c.get('/api/v1/docs'); o = c.get('/api/v1/openapi.json'); "
        "h = c.get('/api/v1/auth/me').headers; "
        "print(r.status_code, o.status_code, h.get('strict-transport-security'))"
    )
    r = _subir(
        {
            "VALIDE_ENV": "production",
            "SESSION_COOKIE_SECURE": "true",
            "SESSION_SECRET": "y" * 48,
            "DB_ENGINE": "sqlite",
            "SQLITE_PATH": os.environ["SQLITE_PATH"],
        },
        codigo,
    )
    assert r.returncode == 0, r.stderr
    linha = r.stdout.strip().splitlines()[-1]
    assert linha.startswith("404 404 max-age=31536000"), linha


_SEM_DRIVER = "import sys; sys.modules['psycopg2'] = None; import database as d; print('ENGINE', d.DB_ENGINE)"


def test_producao_sem_driver_do_postgres_recusa_subir_em_vez_de_cair_para_sqlite():
    # Sem este cuidado o servidor subia "de pé" contra um SQLite local vazio no lugar do Supabase
    r = _subir({"VALIDE_ENV": "production", "DB_ENGINE": "postgres", "SESSION_SECRET": "z" * 48}, _SEM_DRIVER)
    assert r.returncode != 0 and "psycopg2" in r.stderr


def test_desenvolvimento_sem_driver_do_postgres_ainda_cai_para_sqlite_com_aviso():
    r = _subir({"DB_ENGINE": "postgres"}, _SEM_DRIVER)
    assert r.returncode == 0 and "ENGINE sqlite" in r.stdout and "AVISO" in r.stdout

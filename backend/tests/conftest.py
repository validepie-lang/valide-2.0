"""
Base dos testes de segurança do backend.

Cada execução cria um SQLite novo numa pasta temporária (nunca toca o
`data/valide.db` de ninguém), aplica as migrations locais e sobe a API em
processo com `TestClient`. Como rodar, da raiz do repositório:

    pip install -r backend/requirements-dev.txt
    python -m pytest backend/tests -q

As variáveis de ambiente precisam existir ANTES de importar `backend`, porque
`config.py` as lê na importação. Por isso o topo deste arquivo as define.
"""

import os
import subprocess
import sys
import tempfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent.parent
PASTA_TEMP = tempfile.mkdtemp(prefix="valide-testes-")
BANCO = str(Path(PASTA_TEMP) / "valide.db")

os.environ["DB_ENGINE"] = "sqlite"
os.environ["SQLITE_PATH"] = BANCO
os.environ["SESSION_SECRET"] = "segredo-de-teste-com-mais-de-trinta-e-dois-caracteres"
os.environ["DEMO_PASSWORD"] = "valide123"
os.environ.pop("VALIDE_ENV", None)
os.environ.pop("SESSION_COOKIE_SECURE", None)

if str(RAIZ) not in sys.path:
    sys.path.insert(0, str(RAIZ))

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from database import DatabaseConnection  # noqa: E402

# O SQLite nasce na primeira conexão (DDL + seed); só depois as migrations entram
DatabaseConnection.get_connection().close()
subprocess.run(
    [sys.executable, str(RAIZ / "aplicar_migrations_sqlite.py")],
    cwd=RAIZ,
    env={**os.environ},
    check=True,
    capture_output=True,
)

from backend import throttle  # noqa: E402
from backend.main import app  # noqa: E402
from backend.security import gerar_hash_senha  # noqa: E402

SENHA = "valide123"


@pytest.fixture(scope="session")
def api():
    """A API de pé, com o bootstrap das senhas de demonstração já rodado."""
    with TestClient(app) as cliente:
        yield cliente


@pytest.fixture(autouse=True)
def freio_zerado():
    """O freio de login guarda estado: cada teste começa sem falhas anotadas."""
    throttle.zerar_tudo()
    yield
    throttle.zerar_tudo()


_tokens: dict[str, str] = {}


def token_de(api, login: str, senha: str = SENHA) -> str:
    """Entra uma vez por usuário e guarda o cookie (cada login custa ~0,3 s)."""
    if login not in _tokens:
        resposta = api.post("/api/v1/auth/login", json={"login": login, "password": senha})
        assert resposta.status_code == 200, resposta.text
        _tokens[login] = resposta.cookies["valide_session"]
        api.cookies.clear()
    return _tokens[login]


def cliente_de(login: str, api) -> TestClient:
    """Um cliente com a sessão de `login`, separado dos outros."""
    cliente = TestClient(app)
    cliente.cookies.set("valide_session", token_de(api, login))
    return cliente


@pytest.fixture(scope="session")
def admin(api):
    return cliente_de("admin", api)


@pytest.fixture(scope="session")
def farmaceutico(api):
    return cliente_de("farmaceutico", api)


@pytest.fixture(scope="session")
def balconista(api):
    return cliente_de("balconista", api)


@pytest.fixture(scope="session")
def outra_empresa(api):
    """Uma segunda farmácia, com o seu administrador, para provar o isolamento."""
    import sqlite3

    banco = sqlite3.connect(BANCO)
    banco.execute(
        "INSERT INTO empresas (cnpj, razao_social, nome_fantasia) "
        "VALUES ('99999999000199', 'Outra LTDA', 'Outra Farmácia')"
    )
    id_empresa = banco.execute("SELECT MAX(id_empresa) FROM empresas").fetchone()[0]
    banco.execute(
        "INSERT INTO usuarios (nome, login, senha_hash, ativo, id_perfil, id_empresa) "
        "VALUES ('Dono B', 'donob', ?, 1, 3, ?)",
        (gerar_hash_senha(SENHA), id_empresa),
    )
    banco.commit()
    banco.close()
    return cliente_de("donob", api)

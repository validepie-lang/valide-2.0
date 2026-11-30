"""
Configuração do servidor Valide (`backend/`).

Lê o MESMO .env da raiz que o `database.py` usa, para não existirem duas
verdades sobre `DB_ENGINE`. Aqui ficam só os parâmetros do servidor HTTP:
sessão, CORS e o diretório da foto do produto.

Ver `frontend/CLAUDE.md` seção 3: o backend vive fora de `frontend/`, e o
frontend só conversa com ele por HTTP.
"""

import os
import secrets
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

from dotenv import load_dotenv

# Raiz do projeto (uma pasta acima de backend/). É onde mora o .env e o
# database.py. Entra no sys.path para `import database` funcionar de qualquer
# diretório de trabalho.
RAIZ = Path(__file__).resolve().parent.parent
if str(RAIZ) not in sys.path:
    sys.path.insert(0, str(RAIZ))

load_dotenv(RAIZ / ".env")

# --------------------------------------------------------------------------
# Ambiente
# --------------------------------------------------------------------------
_VERDADEIROS = {"1", "true", "sim", "yes"}


def _ligado(nome: str) -> bool:
    return os.getenv(nome, "false").strip().lower() in _VERDADEIROS


# `Secure` impede o cookie de trafegar em http://localhost, então fica
# desligado no desenvolvimento e ligado em produção (HTTPS).
SESSION_COOKIE_SECURE = _ligado("SESSION_COOKIE_SECURE")

# Produção = cookie Secure ligado, ou `VALIDE_ENV=production`. Em produção o
# servidor se recusa a subir com configuração insegura (segredo padrão, por
# exemplo), em vez de subir e deixar a falha aberta.
EM_PRODUCAO = SESSION_COOKIE_SECURE or os.getenv("VALIDE_ENV", "").strip().lower() in {
    "production",
    "producao",
    "prod",
}

# --------------------------------------------------------------------------
# Sessão (decisão de 16/09: cookie httpOnly, o front nunca vê o token)
# --------------------------------------------------------------------------
SESSION_COOKIE = "valide_session"
SESSION_TTL_HOURS = int(os.getenv("SESSION_TTL_HOURS", "12"))

# O segredo antigo era um texto fixo no repositório: quem o lesse forjava a
# sessão de qualquer pessoa, inclusive a do administrador. Esse texto agora é
# tratado como "sem segredo".
_SEGREDO_DO_REPOSITORIO = "troque-este-segredo-em-producao"
_SEGREDO_MINIMO = 32


def _segredo_da_sessao() -> str:
    """
    O segredo que assina a sessão. Vem de `SESSION_SECRET` (32 letras ou mais).

    Em produção, sem um segredo bom o servidor não sobe. No desenvolvimento,
    sem segredo, nasce um aleatório por processo: ninguém forja a sessão, e o
    custo é entrar de novo cada vez que o servidor reinicia.
    """
    valor = os.getenv("SESSION_SECRET", "").strip()
    if len(valor) >= _SEGREDO_MINIMO and valor != _SEGREDO_DO_REPOSITORIO:
        return valor
    if EM_PRODUCAO:
        raise RuntimeError(
            "SESSION_SECRET ausente, curto ou igual ao padrão do repositório. "
            f"Defina um segredo aleatório de {_SEGREDO_MINIMO}+ caracteres "
            '(python -c "import secrets; print(secrets.token_urlsafe(48))").'
        )
    print(
        "[valide] SESSION_SECRET não definido: usando um segredo aleatório deste "
        "processo (as sessões acabam quando o servidor reinicia)."
    )
    return secrets.token_urlsafe(48)


SESSION_SECRET = _segredo_da_sessao()

# --------------------------------------------------------------------------
# HTTP
# --------------------------------------------------------------------------
API_PREFIX = "/api/v1"

# Com cookie de sessão (`allow_credentials`), "*" não vale: o navegador recusa e
# o servidor não deve nem tentar. Só origens escritas por extenso.
CORS_ORIGINS = [
    origem.strip().rstrip("/")
    for origem in os.getenv("API_CORS_ORIGINS", "http://localhost:3000").split(",")
    if origem.strip() and origem.strip() != "*"
]

# Endereço público da API, para montar o link da foto do produto. Sem ele o
# servidor usa o endereço da requisição, que é o que o cliente mandou no
# cabeçalho Host: em produção, defina.
API_PUBLIC_URL = os.getenv("API_PUBLIC_URL", "").strip().rstrip("/")

# Quantas tentativas erradas de login cabem na janela (ver `throttle.py`).
LOGIN_MAX_FALHAS = int(os.getenv("LOGIN_MAX_FALHAS", "8"))
LOGIN_JANELA_MINUTOS = int(os.getenv("LOGIN_JANELA_MINUTOS", "15"))
# Atrás de proxy (Vercel, nginx), o IP de quem chamou vem no X-Forwarded-For.
# Só confie nele quando o proxy for seu: o cliente pode escrever qualquer coisa.
CONFIAR_NO_PROXY = _ligado("API_TRUST_PROXY")

# Senha inicial dos usuários de demonstração. O seed do banco tem hashes
# fictícios ("$2b$12$admin"), que não conferem com nada: na primeira subida o
# servidor troca esses placeholders por um hash real desta senha. Ver
# `security.py` e `main.py` (bootstrap_senhas_demo).
#
# Em produção a senha de demonstração só existe se for definida de propósito:
# o padrão "valide123" está no repositório, e dá-lo a contas reais seria
# entregar a conta.
DEMO_PASSWORD = os.getenv("DEMO_PASSWORD") or (None if EM_PRODUCAO else "valide123")

# Foto do produto (POST /products/:id/photo).
UPLOAD_DIR = RAIZ / "data" / "uploads"
FOTO_TAMANHO_MAXIMO = 2 * 1024 * 1024  # 2 MB, como o contrato manda
FOTO_TIPOS_ACEITOS = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}

# Teto de itens do PATCH /products/folder (contrato v25).
MAX_PRODUTOS_POR_MOVIMENTACAO_DE_PASTA = 500

# --------------------------------------------------------------------------
# Fuso da conta
# --------------------------------------------------------------------------
# A janela de "a vencer" e o "hoje" da classificação são do fuso da farmácia,
# não do servidor (ponto aberto 11 do contrato). O Windows não traz a base
# IANA, então há um pequeno mapa de reserva para os fusos brasileiros.
_FUSOS_RESERVA = {
    "America/Sao_Paulo": -3,
    "America/Bahia": -3,
    "America/Fortaleza": -3,
    "America/Recife": -3,
    "America/Belem": -3,
    "America/Cuiaba": -4,
    "America/Manaus": -4,
    "America/Porto_Velho": -4,
    "America/Rio_Branco": -5,
    "America/Noronha": -2,
}


def fuso(nome: str | None):
    """Devolve o tzinfo do fuso pedido, com reserva fixa quando falta a base IANA."""
    if nome:
        try:
            return ZoneInfo(nome)
        except Exception:
            horas = _FUSOS_RESERVA.get(nome)
            if horas is not None:
                return timezone(timedelta(hours=horas))
    return timezone.utc


def hoje_da_empresa(nome_fuso: str | None) -> date:
    """A data de hoje no fuso da conta."""
    return datetime.now(fuso(nome_fuso)).date()


def FUSOS_VALIDOS() -> set[str]:
    """Os nomes de fuso que a conta pode escolher: a base IANA, mais os da reserva."""
    from zoneinfo import available_timezones

    try:
        return set(available_timezones()) | set(_FUSOS_RESERVA)
    except Exception:
        return set(_FUSOS_RESERVA)

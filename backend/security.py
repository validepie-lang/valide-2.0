"""
Senha e token de sessão.

Duas decisões, e nenhuma delas inventa criptografia:

1. **Senha**: `hashlib.pbkdf2_hmac` com sal por usuário (biblioteca padrão).
   O formato guardado é `pbkdf2_sha256$<iterações>$<sal>$<derivado>`, tudo em
   base64 urlsafe. É conferível e não reversível, como qualquer hash sério.
   O seed do banco traz placeholders ("$2b$12$admin") que não passam por
   `hash_valido()`, e é assim que o servidor sabe que precisa semeá-los.

2. **Sessão**: token assinado com HMAC-SHA256 sobre o segredo
   (`SESSION_SECRET`), no formato `v2.<payload base64url>.<assinatura>`. O
   payload leva `uid`, `iat`, `exp` e `pv`, a impressão digital da senha
   guardada. Nada de dado sensível, e nada de tabela de sessão para manter.

   O `pv` é o que dá fim à sessão quando a senha muda: trocar a senha (a
   própria ou pelo administrador) muda o hash, o `pv` do token antigo deixa de
   conferir e todo aparelho já conectado cai no login. É a mesma coisa que
   "sair dos outros aparelhos", sem uma tabela de sessões.
"""

import base64
import hashlib
import hmac
import json
import os
import time

from .config import SESSION_SECRET, SESSION_TTL_HOURS

# OWASP (2023) pede 600 mil para PBKDF2-HMAC-SHA256. O hash guarda as iterações
# com que foi feito, então os antigos (120 mil) continuam valendo e sobem de
# nível no próximo login (`precisa_novo_hash`).
ITERACOES_PBKDF2 = 600_000
ALGORITMO_SENHA = "pbkdf2_sha256"
PREFIXO_TOKEN = "v2"

# Senha maior que isso nem chega ao hash: cada tentativa custa centenas de
# milissegundos de CPU, e um corpo de megabytes seria um jeito barato de
# derrubar o servidor.
SENHA_MAXIMA = 256


# --------------------------------------------------------------------------
# Base64 urlsafe sem "=" (cabe em cookie sem escapar nada)
# --------------------------------------------------------------------------
def _b64(dados: bytes) -> str:
    return base64.urlsafe_b64encode(dados).decode("ascii").rstrip("=")


def _de_b64(texto: str) -> bytes:
    recheio = "=" * (-len(texto) % 4)
    return base64.urlsafe_b64decode(texto + recheio)


# --------------------------------------------------------------------------
# Senha
# --------------------------------------------------------------------------
def gerar_hash_senha(senha: str) -> str:
    """Hash de uma senha nova, com sal aleatório."""
    sal = os.urandom(16)
    derivado = hashlib.pbkdf2_hmac("sha256", senha.encode("utf-8"), sal, ITERACOES_PBKDF2)
    return f"{ALGORITMO_SENHA}${ITERACOES_PBKDF2}${_b64(sal)}${_b64(derivado)}"


def hash_valido(hash_guardado: str | None) -> bool:
    """True quando o hash foi gerado por este módulo (o seed não gera)."""
    return bool(hash_guardado) and hash_guardado.startswith(f"{ALGORITMO_SENHA}$")


def precisa_novo_hash(hash_guardado: str | None) -> bool:
    """True quando o hash é válido mas foi feito com menos iterações que o atual."""
    if not hash_valido(hash_guardado):
        return False
    try:
        return int(hash_guardado.split("$")[1]) < ITERACOES_PBKDF2
    except (IndexError, ValueError):
        return True


_HASH_FALSO: str | None = None


def gastar_tempo_de_senha(senha: str) -> None:
    """
    Faz o mesmo trabalho de conferir uma senha, contra um hash que não é de
    ninguém. Usuário inexistente ou bloqueado passa por aqui: sem isso, a
    resposta rápida denuncia que o usuário não existe (14 ms contra 1 ms,
    medido em 28/11/2026).
    """
    global _HASH_FALSO
    if _HASH_FALSO is None:
        _HASH_FALSO = gerar_hash_senha(base64.b64encode(os.urandom(12)).decode("ascii"))
    senha_confere(senha, _HASH_FALSO)


def senha_confere(senha: str, hash_guardado: str | None) -> bool:
    """Compara em tempo constante. Hash malformado nunca confere."""
    if not hash_valido(hash_guardado) or len(senha) > SENHA_MAXIMA:
        return False
    try:
        _, iteracoes, sal, derivado = hash_guardado.split("$")
        esperado = _de_b64(derivado)
        calculado = hashlib.pbkdf2_hmac(
            "sha256", senha.encode("utf-8"), _de_b64(sal), int(iteracoes)
        )
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(esperado, calculado)


# --------------------------------------------------------------------------
# Token de sessão
# --------------------------------------------------------------------------
def _assinatura(payload: str) -> str:
    mac = hmac.new(SESSION_SECRET.encode("utf-8"), payload.encode("ascii"), hashlib.sha256)
    return _b64(mac.digest())


def impressao_da_senha(hash_guardado: str | None) -> str:
    """Resumo curto do hash da senha, para o token saber de que senha nasceu."""
    mac = hmac.new(
        SESSION_SECRET.encode("utf-8"), (hash_guardado or "").encode("utf-8"), hashlib.sha256
    )
    return _b64(mac.digest())[:16]


def criar_token(usuario_id: int, hash_da_senha: str | None) -> str:
    """Token da sessão para o id de usuário e a senha informados."""
    agora = int(time.time())
    payload = _b64(
        json.dumps(
            {
                "uid": usuario_id,
                "iat": agora,
                "exp": agora + SESSION_TTL_HOURS * 3600,
                "pv": impressao_da_senha(hash_da_senha),
            },
            separators=(",", ":"),
        ).encode("utf-8")
    )
    return f"{PREFIXO_TOKEN}.{payload}.{_assinatura(payload)}"


def ler_token(token: str | None) -> tuple[int, str] | None:
    """
    Devolve `(id do usuário, impressão da senha)`, ou None quando o token é
    inválido, foi adulterado ou venceu. Quem chama ainda precisa conferir a
    impressão contra a senha de hoje (`impressao_da_senha`).
    """
    if not token or len(token) > 1024:
        return None
    partes = token.split(".")
    if len(partes) != 3 or partes[0] != PREFIXO_TOKEN:
        return None
    _, payload, assinatura = partes
    if not hmac.compare_digest(assinatura, _assinatura(payload)):
        return None
    try:
        dados = json.loads(_de_b64(payload))
        if int(dados.get("exp", 0)) < int(time.time()):
            return None
        uid = dados.get("uid")
        impressao = dados.get("pv")
    except (ValueError, TypeError, AttributeError):
        return None
    if not isinstance(uid, int) or isinstance(uid, bool) or not isinstance(impressao, str):
        return None
    return uid, impressao

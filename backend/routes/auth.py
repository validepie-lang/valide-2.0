"""
Autenticação: entrar, sair, quem sou eu e trocar a própria senha.

A sessão vive em cookie httpOnly (`valide_session`), nunca no corpo da
resposta (decisão de 16/09). É este arquivo que grava e apaga o cookie.

Usuário inexistente, senha errada e usuário bloqueado respondem a MESMA
mensagem, de propósito: mensagem diferente permite descobrir quais logins
existem (contrato, seção de autenticação).
"""

from fastapi import APIRouter, Depends, Request, Response

from .. import throttle
from ..config import CONFIAR_NO_PROXY, SESSION_COOKIE, SESSION_COOKIE_SECURE, SESSION_TTL_HOURS
from ..db import conexao, consultar_um, executar, transacao
from ..deps import Sessao, corpo, sessao_atual
from ..errors import ApiError, erro_validacao
from ..security import (
    SENHA_MAXIMA,
    criar_token,
    gastar_tempo_de_senha,
    gerar_hash_senha,
    precisa_novo_hash,
    senha_confere,
)
from ..serialize import empresa as serializar_empresa
from ..serialize import usuario as serializar_usuario

router = APIRouter(tags=["auth"])

SENHA_MINIMA = 8
LOGIN_MAXIMO = 100
CREDENCIAIS_INVALIDAS = (
    "Usuário ou senha incorretos. Confira os dados e tente de novo."
)


def _origem(request: Request) -> str:
    """O IP de quem chamou. O X-Forwarded-For só vale com `API_TRUST_PROXY`."""
    if CONFIAR_NO_PROXY:
        encaminhado = request.headers.get("x-forwarded-for", "")
        primeiro = encaminhado.split(",")[0].strip()
        if primeiro:
            return primeiro[:64]
    return request.client.host if request.client else "desconhecida"


def _atributos_do_cookie() -> dict:
    return {
        "httponly": True,
        "samesite": "lax",
        "secure": SESSION_COOKIE_SECURE,
        "path": "/",
        "max_age": SESSION_TTL_HOURS * 3600,
    }


@router.post("/auth/login")
def entrar(request: Request, response: Response, dados: dict = Depends(corpo)):
    """Valida o par usuário/senha e devolve a sessão com o cookie."""
    login = str(dados.get("login") or "").strip()
    senha = str(dados.get("password") or dados.get("senha") or "")
    if not login or not senha:
        raise erro_validacao("Informe usuário e senha.")

    origem = _origem(request)
    espera = throttle.segundos_de_espera(login, origem)
    if espera:
        minutos = max(1, (espera + 59) // 60)
        raise ApiError(
            429,
            "TOO_MANY_ATTEMPTS",
            f"Muitas tentativas seguidas. Espere {minutos} minuto{'s' if minutos > 1 else ''} "
            "e tente de novo, ou peça a senha nova a quem administra a conta.",
            details={"retryAfterSeconds": espera},
        )

    with conexao() as conn:
        usuario = (
            consultar_um(
                conn,
                """
                SELECT u.*, pa.nivel, pa.nome_perfil
                  FROM usuarios u
                  JOIN perfil_acesso pa ON pa.id_perfil = u.id_perfil
                 WHERE LOWER(u.login) = LOWER(%(login)s)
                """,
                {"login": login[:LOGIN_MAXIMO]},
            )
            if len(login) <= LOGIN_MAXIMO and len(senha) <= SENHA_MAXIMA
            else None
        )
        confere = bool(usuario) and senha_confere(senha, usuario.get("senha_hash"))
        if not usuario or not confere:
            # Usuário que não existe gasta o mesmo tempo de quem existe
            if not usuario:
                gastar_tempo_de_senha(senha)
            throttle.registrar_falha(login, origem)
            raise ApiError(401, "INVALID_CREDENTIALS", CREDENCIAIS_INVALIDAS)
        if not int(usuario.get("ativo") or 0):
            # Bloqueado responde igual a "senha errada", e conta como tentativa
            throttle.registrar_falha(login, origem)
            raise ApiError(401, "INVALID_CREDENTIALS", CREDENCIAIS_INVALIDAS)
        empresa = consultar_um(
            conn,
            "SELECT * FROM empresas WHERE id_empresa = %(id)s",
            {"id": usuario["id_empresa"]},
        )

    throttle.limpar_usuario(login)

    # Hash feito com menos iterações que o atual sobe de nível agora, que a senha
    # certa está em mãos
    hash_atual = usuario.get("senha_hash")
    if precisa_novo_hash(hash_atual):
        hash_atual = gerar_hash_senha(senha)
        with transacao() as conn:
            executar(
                conn,
                "UPDATE usuarios SET senha_hash = %(hash)s WHERE id_usuario = %(id)s",
                {"hash": hash_atual, "id": usuario["id_usuario"]},
            )

    response.set_cookie(
        SESSION_COOKIE,
        criar_token(int(usuario["id_usuario"]), hash_atual),
        **_atributos_do_cookie(),
    )
    return {"user": serializar_usuario(usuario), "company": serializar_empresa(empresa)}


@router.post("/auth/logout", status_code=204)
def sair(response: Response):
    """Apaga o cookie da sessão. `204`, sem corpo."""
    response.delete_cookie(
        SESSION_COOKIE, path="/", samesite="lax", httponly=True, secure=SESSION_COOKIE_SECURE
    )


@router.get("/auth/me")
def eu(sessao: Sessao = Depends(sessao_atual)):
    """Quem está falando com a API e a empresa a que pertence."""
    return {
        "user": serializar_usuario(sessao.usuario),
        "company": serializar_empresa(sessao.empresa),
    }


@router.post("/auth/password", status_code=204)
def trocar_senha(
    response: Response,
    dados: dict = Depends(corpo),
    sessao: Sessao = Depends(sessao_atual),
):
    """
    Troca a própria senha, conferindo a atual (ponto aberto 10).

    Todas as outras sessões desta pessoa caem (o token carrega a impressão da
    senha); a resposta já traz o cookie novo, para quem trocou continuar dentro.
    """
    atual = str(dados.get("currentPassword") or "")
    nova = str(dados.get("newPassword") or "")
    if not senha_confere(atual, sessao.usuario.get("senha_hash")):
        raise ApiError(422, "WRONG_PASSWORD", "A senha atual não confere.")
    if len(nova) < SENHA_MINIMA:
        raise erro_validacao(f"A nova senha precisa de ao menos {SENHA_MINIMA} caracteres.")
    if len(nova) > SENHA_MAXIMA:
        raise erro_validacao(f"A nova senha tem até {SENHA_MAXIMA} caracteres.")

    novo_hash = gerar_hash_senha(nova)
    with transacao() as conn:
        executar(
            conn,
            """
            UPDATE usuarios
               SET senha_hash = %(hash)s, updated_at = CURRENT_TIMESTAMP
             WHERE id_usuario = %(id)s
            """,
            {"hash": novo_hash, "id": sessao.id},
        )
    response.set_cookie(SESSION_COOKIE, criar_token(sessao.id, novo_hash), **_atributos_do_cookie())

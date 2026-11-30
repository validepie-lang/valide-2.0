"""Sessão, login e senha: o que a auditoria de 28/11/2026 encontrou aberto."""

import base64
import hashlib
import hmac
import json
import time
from unittest import mock

from backend import throttle
from backend.security import (
    ITERACOES_PBKDF2,
    criar_token,
    gerar_hash_senha,
    ler_token,
    precisa_novo_hash,
    senha_confere,
)

from .conftest import SENHA, cliente_de, token_de


def _b64(dados: bytes) -> str:
    return base64.urlsafe_b64encode(dados).decode().rstrip("=")


def _forjar(segredo: bytes, uid: int = 1, prefixo: str = "v2") -> str:
    carga = _b64(
        json.dumps(
            {"uid": uid, "iat": 0, "exp": int(time.time()) + 3600, "pv": "x"}, separators=(",", ":")
        ).encode()
    )
    assinatura = _b64(hmac.new(segredo, carga.encode(), hashlib.sha256).digest())
    return f"{prefixo}.{carga}.{assinatura}"


def test_token_forjado_com_o_segredo_antigo_do_repositorio_nao_entra(api):
    # Antes da correção, este token (v1, segredo fixo no código) abria /auth/me como admin
    for prefixo in ("v1", "v2"):
        forjado = _forjar(b"troque-este-segredo-em-producao", prefixo=prefixo)
        api.cookies.set("valide_session", forjado)
        assert api.get("/api/v1/auth/me").status_code == 401
    api.cookies.clear()


def test_token_adulterado_ou_sem_assinatura_e_recusado(api):
    bom = token_de(api, "admin")
    corpo = bom.split(".")[1]
    for ruim in (bom[:-3] + "AAA", f"v2.{corpo}.", f"v2.{corpo}", "lixo", "", "v2..", "v2.a.b.c"):
        api.cookies.set("valide_session", ruim)
        assert api.get("/api/v1/auth/me").status_code == 401, ruim
    api.cookies.clear()


def test_token_vencido_e_recusado():
    with mock.patch("backend.security.time.time", return_value=time.time() - 13 * 3600):
        velho = criar_token(1, "hash")
    assert ler_token(velho) is None


def test_sem_cookie_toda_rota_protegida_responde_401(api):
    api.cookies.clear()
    for metodo, caminho in (
        ("get", "/api/v1/products"),
        ("get", "/api/v1/folders"),
        ("get", "/api/v1/users"),
        ("get", "/api/v1/movements"),
        ("get", "/api/v1/dashboard"),
        ("get", "/api/v1/companies/current"),
        ("post", "/api/v1/movements/out"),
        ("post", "/api/v1/products"),
        ("patch", "/api/v1/companies/current"),
        ("post", "/api/v1/auth/password"),
    ):
        assert getattr(api, metodo)(caminho).status_code == 401, caminho


def test_login_certo_grava_cookie_httponly_e_samesite(api):
    resposta = api.post("/api/v1/auth/login", json={"login": "balconista", "password": SENHA})
    assert resposta.status_code == 200
    cookie = resposta.headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=lax" in cookie and "path=/" in cookie
    assert "valide_session" not in resposta.text  # o token nunca vai no corpo
    api.cookies.clear()


def test_usuario_inexistente_e_senha_errada_dao_a_mesma_resposta(api):
    a = api.post("/api/v1/auth/login", json={"login": "admin", "password": "errada-errada"})
    b = api.post("/api/v1/auth/login", json={"login": "ninguem", "password": "errada-errada"})
    assert a.status_code == b.status_code == 401
    assert a.json() == b.json()


def test_usuario_inexistente_gasta_o_mesmo_trabalho_de_senha(api):
    with mock.patch("backend.routes.auth.gastar_tempo_de_senha") as gasto:
        api.post("/api/v1/auth/login", json={"login": "ninguem", "password": "qualquer-coisa"})
        api.post("/api/v1/auth/login", json={"login": "admin", "password": "qualquer-coisa"})
    assert gasto.call_count == 1  # só o inexistente; o existente já gastou ao conferir


def test_freio_de_tentativas_trava_e_informa_quando_voltar(api):
    for _ in range(8):
        assert (
            api.post("/api/v1/auth/login", json={"login": "mariana", "password": "errada-errada"}).status_code
            == 401
        )
    travada = api.post("/api/v1/auth/login", json={"login": "mariana", "password": SENHA})
    assert travada.status_code == 429  # nem a senha certa passa enquanto trava
    assert travada.json()["error"]["code"] == "TOO_MANY_ATTEMPTS"
    assert int(travada.headers["retry-after"]) > 0
    assert "minuto" in travada.json()["error"]["message"]
    # Outro usuário não é afetado pelo freio de mariana
    assert api.post("/api/v1/auth/login", json={"login": "balconista", "password": SENHA}).status_code == 200
    api.cookies.clear()


def test_acertar_a_senha_zera_a_contagem_do_usuario(api):
    for _ in range(5):
        api.post("/api/v1/auth/login", json={"login": "balconista", "password": "errada-errada"})
    assert api.post("/api/v1/auth/login", json={"login": "balconista", "password": SENHA}).status_code == 200
    for _ in range(5):
        api.post("/api/v1/auth/login", json={"login": "balconista", "password": "errada-errada"})
    assert api.post("/api/v1/auth/login", json={"login": "balconista", "password": SENHA}).status_code == 200
    api.cookies.clear()


def test_freio_por_origem_pega_quem_testa_um_usuario_atras_do_outro(api):
    for i in range(80):
        api.post("/api/v1/auth/login", json={"login": f"fantasma{i}", "password": "errada-errada"})
    assert (
        api.post("/api/v1/auth/login", json={"login": "balconista", "password": SENHA}).status_code == 429
    )


def test_senha_gigante_e_recusada_sem_gastar_cpu(api):
    inicio = time.perf_counter()
    r = api.post("/api/v1/auth/login", json={"login": "admin", "password": "a" * 200_000})
    assert r.status_code == 401
    assert time.perf_counter() - inicio < 0.5


def test_trocar_a_senha_derruba_as_outras_sessoes_e_mantem_a_atual(api):
    # Dois aparelhos da mesma pessoa
    aparelho_1 = api.post("/api/v1/auth/login", json={"login": "mariana", "password": SENHA}).cookies[
        "valide_session"
    ]
    api.cookies.clear()
    aparelho_2 = api.post("/api/v1/auth/login", json={"login": "mariana", "password": SENHA}).cookies[
        "valide_session"
    ]
    api.cookies.clear()

    from fastapi.testclient import TestClient

    from backend.main import app

    um = TestClient(app)
    um.cookies.set("valide_session", aparelho_1)
    dois = TestClient(app)
    dois.cookies.set("valide_session", aparelho_2)
    assert um.get("/api/v1/auth/me").status_code == 200

    troca = um.post(
        "/api/v1/auth/password", json={"currentPassword": SENHA, "newPassword": "OutraSenha-456"}
    )
    assert troca.status_code == 204
    assert "valide_session" in troca.headers["set-cookie"]  # cookie novo na mesma resposta

    assert um.get("/api/v1/auth/me").status_code == 200  # quem trocou continua dentro
    assert dois.get("/api/v1/auth/me").status_code == 401  # o outro aparelho caiu
    # A senha antiga já não entra; a nova entra
    assert api.post("/api/v1/auth/login", json={"login": "mariana", "password": SENHA}).status_code == 401
    assert (
        api.post("/api/v1/auth/login", json={"login": "mariana", "password": "OutraSenha-456"}).status_code
        == 200
    )
    # Devolve a senha para os outros testes
    api.post(
        "/api/v1/auth/password", json={"currentPassword": "OutraSenha-456", "newPassword": SENHA}
    )
    api.cookies.clear()


def test_trocar_senha_exige_a_atual_e_o_minimo(admin):
    assert admin.post("/api/v1/auth/password", json={"currentPassword": "errada", "newPassword": "NovaSenha-123"}).json()[
        "error"
    ]["code"] == "WRONG_PASSWORD"
    r = admin.post("/api/v1/auth/password", json={"currentPassword": SENHA, "newPassword": "curta"})
    assert r.status_code == 422


def test_admin_redefinir_a_senha_de_alguem_derruba_a_sessao_dele(api, admin):
    alvo = cliente_de("farmaceutico", api)
    assert alvo.get("/api/v1/auth/me").status_code == 200
    gente = admin.get("/api/v1/users").json()["data"]
    id_alvo = [u for u in gente if u["login"] == "farmaceutico"][0]["id"]
    assert admin.patch(f"/api/v1/users/{id_alvo}", json={"password": "Redefinida-789"}).status_code == 200
    assert alvo.get("/api/v1/auth/me").status_code == 401
    # restaura
    assert admin.patch(f"/api/v1/users/{id_alvo}", json={"password": SENHA}).status_code == 200
    from .conftest import _tokens

    _tokens.pop("farmaceutico", None)


def test_usuario_bloqueado_perde_a_sessao_na_hora(api, admin):
    mariana = cliente_de("mariana", api)
    assert mariana.get("/api/v1/auth/me").status_code == 200
    id_m = [u for u in admin.get("/api/v1/users").json()["data"] if u["login"] == "mariana"][0]["id"]
    admin.patch(f"/api/v1/users/{id_m}", json={"active": False})
    assert mariana.get("/api/v1/auth/me").status_code == 401
    assert api.post("/api/v1/auth/login", json={"login": "mariana", "password": SENHA}).status_code == 401
    admin.patch(f"/api/v1/users/{id_m}", json={"active": True})
    api.cookies.clear()


def test_hash_novo_usa_600_mil_iteracoes_e_o_antigo_sobe_de_nivel_no_login(api):
    assert ITERACOES_PBKDF2 >= 600_000
    assert not precisa_novo_hash(gerar_hash_senha("abc12345"))
    antigo = gerar_hash_senha("abc12345").replace(f"${ITERACOES_PBKDF2}$", "$120000$")
    # Trocar o texto das iterações quebra a conferência; o que importa é o aviso
    assert precisa_novo_hash(antigo)
    assert not senha_confere("abc12345", antigo)

    import hashlib as h
    import os

    from backend.security import _b64

    sal = os.urandom(16)
    derivado = h.pbkdf2_hmac("sha256", b"SenhaAntiga-1", sal, 120_000)
    hash_120k = f"pbkdf2_sha256$120000${_b64(sal)}${_b64(derivado)}"
    assert senha_confere("SenhaAntiga-1", hash_120k)  # o antigo continua valendo
    assert precisa_novo_hash(hash_120k)

    import sqlite3

    from .conftest import BANCO

    # Usuário só deste teste: trocar o hash de alguém derruba a sessão dele (é o
    # que se quer), então não se mexe nos usuários que os outros testes usam
    banco = sqlite3.connect(BANCO)
    banco.execute(
        "INSERT INTO usuarios (nome, login, senha_hash, ativo, id_perfil, id_empresa) "
        "VALUES ('Hash Antigo', 'hash.antigo', ?, 1, 1, 1)",
        (hash_120k,),
    )
    banco.commit()
    # Entra com a senha antiga, e o hash no banco passa a ter 600 mil
    r = api.post("/api/v1/auth/login", json={"login": "hash.antigo", "password": "SenhaAntiga-1"})
    assert r.status_code == 200
    novo = banco.execute("SELECT senha_hash FROM usuarios WHERE login='hash.antigo'").fetchone()[0]
    assert f"${ITERACOES_PBKDF2}$" in novo
    # A sessão emitida nesse login já nasce com a impressão do hash NOVO
    assert api.get("/api/v1/auth/me").status_code == 200
    banco.close()
    api.cookies.clear()


def test_logout_apaga_o_cookie(api):
    r = api.post("/api/v1/auth/logout")
    assert r.status_code == 204
    assert "valide_session" in r.headers["set-cookie"]
    assert 'max-age=0' in r.headers["set-cookie"].lower() or "expires" in r.headers["set-cookie"].lower()


def test_throttle_nao_cresce_sem_limite():
    for i in range(throttle.MAX_CHAVES + 500):
        throttle.registrar_falha(f"u{i}", f"ip{i}")
    assert len(throttle._falhas) <= throttle.MAX_CHAVES + 2

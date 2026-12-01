"""Entrada de dados: tipos, tamanhos, limites, foto enviada e cabeçalhos."""

import io

import pytest

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64
JPG = b"\xff\xd8\xff\xe0" + b"\x00" * 64
WEBP = b"RIFF\x24\x00\x00\x00WEBPVP8 " + b"\x00" * 32


@pytest.fixture()
def produto(admin):
    r = admin.post("/api/v1/products", json={"name": "Produto de teste de foto"})
    assert r.status_code == 201
    yield r.json()["id"]
    admin.delete(f"/api/v1/products/{r.json()['id']}")


# ---------------------------------------------------------------- empresa
@pytest.mark.parametrize(
    "corpo",
    [
        {"phone": {"a": 1}},
        {"phone": ["x"]},
        {"phone": 123},
        {"legalName": "A" * 5000},
        {"soonThresholdDays": -5},
        {"soonThresholdDays": 0},
        {"soonThresholdDays": 100000},
        {"soonThresholdDays": "abc"},
        {"soonThresholdDays": True},
        {"timezone": "Marte/Olimpo"},
        {"timezone": 7},
        {"email": "nao-e-email"},
        {"website": "javascript:alert(1)"},
        {"cnpj": "<script>"},
        {"cnpj": ""},
        {"cnpj": "123"},
        {"address": {"zipCode": "123"}},
        {"legalName": "   "},
        {"address": {"state": "Goiás"}},
        {"address": {"zipCode": "1" * 50}},
    ],
)
def test_empresa_recusa_dado_ruim_com_422_e_nao_com_500(admin, corpo):
    r = admin.patch("/api/v1/companies/current", json=corpo)
    assert r.status_code == 422, f"{corpo} -> {r.status_code} {r.text[:150]}"
    assert r.json()["error"]["code"] == "VALIDATION_ERROR"


def test_empresa_aceita_dado_bom_e_normaliza(admin):
    r = admin.patch(
        "/api/v1/companies/current",
        json={
            "email": "contato@farmacia.com.br",
            "website": "https://farmacia.com.br",
            "soonThresholdDays": 45,
            "timezone": "America/Sao_Paulo",
            "cnpj": "18.472.905/0001-20",
            "address": {"state": "go", "zipCode": "74000-000"},
        },
    )
    assert r.status_code == 200, r.text
    assert r.json()["address"]["state"] == "GO"
    # Máscara entra, dígitos ficam (cabe nas colunas de 14 e 8 do PostgreSQL)
    assert r.json()["cnpj"] == "18472905000120"
    assert r.json()["address"]["zipCode"] == "74000000"
    assert r.json()["soonThresholdDays"] == 45
    admin.patch("/api/v1/companies/current", json={"soonThresholdDays": 30})


# ---------------------------------------------------------------- números
@pytest.mark.parametrize(
    "campo,valor",
    [("salePrice", 10**12), ("acquisitionCost", 2**40), ("minStock", 10**10), ("salePrice", -1)],
)
def test_numeros_fora_do_limite_dao_422(admin, campo, valor):
    r = admin.post("/api/v1/products", json={"name": "Limite", campo: valor})
    assert r.status_code == 422, r.text


def test_lote_com_quantidade_absurda_da_422(admin, produto):
    r = admin.post(f"/api/v1/products/{produto}/lots", json={"code": "L-GRANDE", "expiresAt": "2030-01-01", "quantity": 10**12})
    assert r.status_code == 422


def test_usuario_com_login_estranho_ou_nome_enorme_e_recusado(admin):
    base = {"name": "Pessoa", "password": "Senha-12345", "role": "clerk"}
    for login in ("com espaço", "acentuação", "a" * 80, "a/b", "<b>x</b>"):
        r = admin.post("/api/v1/users", json={**base, "login": login})
        assert r.status_code == 422, login
    assert admin.post("/api/v1/users", json={**base, "login": "ok.login", "name": "N" * 300}).status_code == 422
    assert admin.post("/api/v1/users", json={**base, "login": "ok.login2", "password": "p" * 400}).status_code == 422


# ---------------------------------------------------------------- foto
def _enviar(admin, produto, conteudo, tipo="image/png", nome="foto.png"):
    return admin.post(f"/api/v1/products/{produto}/photo", files={"foto": (nome, io.BytesIO(conteudo), tipo)})


def test_foto_de_verdade_entra_e_sai_com_a_extensao_do_conteudo(admin, produto):
    for conteudo, tipo, ext in ((PNG, "image/png", ".png"), (JPG, "image/jpeg", ".jpg"), (WEBP, "image/webp", ".webp")):
        r = _enviar(admin, produto, conteudo, tipo)
        assert r.status_code == 200, r.text
        assert r.json()["photoUrl"].endswith(ext)


def test_html_disfarcado_de_png_e_recusado(admin, produto):
    r = _enviar(admin, produto, b"<html><script>alert(1)</script></html>", "image/png", "foto.png")
    assert r.status_code == 422 and r.json()["error"]["code"] == "PHOTO_NOT_ACCEPTED"


def test_svg_e_tipo_nao_aceito_sao_recusados(admin, produto):
    svg = b'<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'
    assert _enviar(admin, produto, svg, "image/svg+xml", "a.svg").status_code == 422
    assert _enviar(admin, produto, PNG, "application/pdf", "a.pdf").status_code == 422


def test_png_com_cabecalho_de_jpg_vira_a_extensao_do_conteudo(admin, produto):
    r = _enviar(admin, produto, PNG, "image/jpeg", "foto.jpg")
    assert r.status_code == 200 and r.json()["photoUrl"].endswith(".png")


def test_foto_maior_que_2mb_e_recusada(admin, produto):
    r = _enviar(admin, produto, PNG + b"\x00" * (2 * 1024 * 1024), "image/png")
    assert r.status_code == 422 and "2 MB" in r.json()["error"]["message"]


def test_corpo_gigante_e_barrado_antes_de_ler(admin, produto):
    r = _enviar(admin, produto, PNG + b"\x00" * (4 * 1024 * 1024), "image/png")
    assert r.status_code == 413 and r.json()["error"]["code"] == "PAYLOAD_TOO_LARGE"


def test_host_adulterado_nao_vira_o_endereco_da_foto(admin, produto, monkeypatch):
    from backend.routes import product_extras

    monkeypatch.setattr(product_extras, "API_PUBLIC_URL", "https://api.valide.exemplo")
    r = admin.post(
        f"/api/v1/products/{produto}/photo",
        files={"foto": ("f.png", io.BytesIO(PNG), "image/png")},
        headers={"Host": "evil.example.com"},
    )
    assert r.status_code == 200
    assert r.json()["photoUrl"].startswith("https://api.valide.exemplo/uploads/")
    assert "evil" not in r.json()["photoUrl"]


def test_foto_enviada_e_servida_como_imagem_e_nao_como_pagina(admin, produto):
    url = _enviar(admin, produto, PNG).json()["photoUrl"]
    caminho = "/uploads/" + url.rsplit("/", 1)[-1]
    r = admin.get(caminho)
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("image/png")
    assert r.headers["x-content-type-options"] == "nosniff"
    assert "sandbox" in r.headers["content-security-policy"]


def test_foto_nao_se_alcanca_por_caminho_fora_da_pasta(admin):
    for caminho in ("/uploads/../database.py", "/uploads/%2e%2e/database.py", "/uploads/..%2fdatabase.py"):
        assert admin.get(caminho).status_code in (400, 404)


def test_so_cargo_de_escrita_envia_foto(balconista, produto):
    r = balconista.post(f"/api/v1/products/{produto}/photo", files={"foto": ("f.png", io.BytesIO(PNG), "image/png")})
    assert r.status_code == 403


# ---------------------------------------------------------------- cabeçalhos e CORS
def test_resposta_da_api_leva_cabecalhos_de_protecao(admin):
    h = admin.get("/api/v1/auth/me").headers
    assert h["x-content-type-options"] == "nosniff"
    assert h["x-frame-options"] == "DENY"
    assert h["cache-control"] == "no-store"
    assert h["referrer-policy"] == "no-referrer"
    assert "frame-ancestors 'none'" in h["content-security-policy"]


def test_cors_so_libera_a_origem_configurada(api):
    ok = api.options(
        "/api/v1/auth/login",
        headers={"Origin": "http://localhost:3000", "Access-Control-Request-Method": "POST"},
    )
    assert ok.headers.get("access-control-allow-origin") == "http://localhost:3000"
    assert ok.headers.get("access-control-allow-credentials") == "true"
    mau = api.options(
        "/api/v1/auth/login",
        headers={"Origin": "https://evil.example.com", "Access-Control-Request-Method": "POST"},
    )
    assert "access-control-allow-origin" not in mau.headers


def test_erro_de_formato_nao_vaza_detalhe(admin):
    r = admin.get("/api/v1/products?perPage=abc")
    assert r.status_code == 422
    assert "Traceback" not in r.text and "File " not in r.text

"""Isolamento entre farmácias (IDOR) e permissão por cargo."""

import pytest

LOTE = {"code": "L-ISO-1", "expiresAt": "2030-12-31", "quantity": 10}


@pytest.fixture(scope="module")
def dados_da_b(outra_empresa):
    """O que a farmácia B cadastra; a A vai tentar alcançar tudo isso pelos ids."""
    pasta = outra_empresa.post("/api/v1/folders", json={"name": "Pasta secreta da B"})
    assert pasta.status_code == 201, pasta.text
    produto = outra_empresa.post(
        "/api/v1/products",
        json={"name": "Produto secreto da B", "folderId": pasta.json()["id"], "lots": [LOTE]},
    )
    assert produto.status_code == 201, produto.text
    p = produto.json()
    lote = p["lots"][0]["id"]
    saida = outra_empresa.post("/api/v1/movements/out", json={"lotId": lote, "quantity": 1, "reason": "sale"})
    assert saida.status_code == 200, saida.text
    usuarios = outra_empresa.get("/api/v1/users").json()["data"]
    return {
        "pasta": pasta.json()["id"],
        "produto": p["id"],
        "lote": lote,
        "movimento": saida.json()["id"],
        "usuario": [u for u in usuarios if u["login"] == "donob"][0]["id"],
    }


def test_admin_da_a_nao_alcanca_nada_da_b_pelos_ids(admin, dados_da_b):
    d = dados_da_b
    tentativas = [
        ("get", f"/products/{d['produto']}", None),
        ("patch", f"/products/{d['produto']}", {"name": "invadido"}),
        ("delete", f"/products/{d['produto']}", None),
        ("get", f"/products/{d['produto']}/notes", None),
        ("post", f"/products/{d['produto']}/notes", {"text": "invadido"}),
        ("get", f"/products/{d['produto']}/changes", None),
        ("post", f"/products/{d['produto']}/lots", {**LOTE, "code": "INVADIDO"}),
        ("delete", f"/products/{d['produto']}/lots/{d['lote']}", None),
        ("delete", f"/products/{d['produto']}/photo", None),
        ("post", "/movements/out", {"lotId": d["lote"], "quantity": 1, "reason": "sale"}),
        (
            "post",
            "/movements/out/batch",
            {"reason": "sale", "items": [{"lotId": d["lote"], "quantity": 1}]},
        ),
        ("post", f"/movements/{d['movimento']}/reverse", None),
        ("post", f"/movements/{d['movimento']}/adjust", {"quantity": 0, "note": "invadido"}),
        ("patch", f"/folders/{d['pasta']}", {"name": "invadida"}),
        ("delete", f"/folders/{d['pasta']}", None),
        ("patch", f"/users/{d['usuario']}", {"active": False, "password": "Invadido-123"}),
        ("patch", "/products/folder", {"productIds": [d["produto"]], "folderId": None}),
    ]
    for metodo, caminho, corpo in tentativas:
        r = getattr(admin, metodo)("/api/v1" + caminho, **({"json": corpo} if corpo is not None else {}))
        assert r.status_code == 404, f"{metodo.upper()} {caminho} -> {r.status_code} {r.text[:120]}"


def test_listas_da_a_nao_trazem_dado_da_b(admin, dados_da_b):
    for caminho in (
        "/products?perPage=100&active=all",
        "/folders",
        "/users",
        "/movements?perPage=100",
        "/dashboard",
        "/lots?expiresFrom=2020-01-01&expiresTo=2040-01-01",
    ):
        r = admin.get("/api/v1" + caminho)
        assert r.status_code == 200, caminho
        assert "Produto secreto da B" not in r.text and "Pasta secreta da B" not in r.text, caminho
        assert "donob" not in r.text, caminho


def test_a_b_continua_intacta_depois_das_tentativas(outra_empresa, dados_da_b):
    r = outra_empresa.get(f"/api/v1/products/{dados_da_b['produto']}")
    assert r.status_code == 200 and r.json()["name"] == "Produto secreto da B" and r.json()["active"]
    assert r.json()["lots"][0]["quantity"] == 9  # só a saída da própria B


def test_nao_da_para_colocar_produto_da_a_na_pasta_da_b(admin, dados_da_b):
    r = admin.post("/api/v1/products", json={"name": "Produto da A", "folderId": dados_da_b["pasta"]})
    assert r.status_code == 404


def test_o_cliente_nao_escolhe_a_empresa(admin, dados_da_b):
    """Mandar id de empresa no corpo ou na URL não muda de conta."""
    r = admin.post("/api/v1/products", json={"name": "Tentou outra conta", "companyId": 999, "id_empresa": 999})
    assert r.status_code == 201
    novo = r.json()["id"]
    assert admin.get(f"/api/v1/products/{novo}").status_code == 200
    admin.delete(f"/api/v1/products/{novo}")


def test_mesmo_codigo_de_barras_em_duas_farmacias(admin, outra_empresa):
    """Antes: UNIQUE no banco inteiro. A segunda farmácia levava 500 e descobria que a outra tinha o código."""
    ean = "7891000100103"
    a = admin.post("/api/v1/products", json={"name": "Dipirona da A", "barcode": ean})
    b = outra_empresa.post("/api/v1/products", json={"name": "Dipirona da B", "barcode": ean})
    assert a.status_code == 201, a.text
    assert b.status_code == 201, b.text
    # Dentro da mesma conta continua proibido, com a mensagem do contrato
    repetido = admin.post("/api/v1/products", json={"name": "Outra dipirona da A", "barcode": ean})
    assert repetido.status_code == 409 and repetido.json()["error"]["code"] == "BARCODE_TAKEN"


# ---------------------------------------------------------------- cargos
@pytest.mark.parametrize(
    "metodo,caminho,corpo",
    [
        ("post", "/users", {"name": "Fulano", "login": "fulano.teste", "password": "Senha-12345", "role": "clerk"}),
        ("patch", "/users/1", {"name": "Outro nome"}),
        ("post", "/folders", {"name": "Pasta do balconista"}),
        ("patch", "/companies/current", {"tradeName": "Mudei o nome"}),
        ("post", "/products", {"name": "Produto do balconista"}),
        ("post", "/movements/out", {"lotId": 1, "quantity": 1, "reason": "expiry"}),
        ("post", "/movements/1/adjust", {"quantity": 0, "note": "tentando ajustar"}),
        ("patch", "/products/folder", {"productIds": [1], "folderId": None}),
    ],
)
def test_balconista_nao_faz_o_que_e_de_cargo_maior(balconista, metodo, caminho, corpo):
    r = getattr(balconista, metodo)("/api/v1" + caminho, json=corpo)
    assert r.status_code == 403, f"{metodo.upper()} {caminho} -> {r.status_code} {r.text[:120]}"
    assert r.json()["error"]["code"] == "FORBIDDEN"


def test_farmaceutico_edita_produto_mas_nao_administra_a_conta(farmaceutico):
    assert farmaceutico.post("/api/v1/users", json={"name": "X", "login": "x.teste", "password": "Senha-12345", "role": "clerk"}).status_code == 403
    assert farmaceutico.post("/api/v1/folders", json={"name": "Nova"}).status_code == 403
    assert farmaceutico.patch("/api/v1/companies/current", json={"tradeName": "X"}).status_code == 403
    criado = farmaceutico.post("/api/v1/products", json={"name": "Produto do farmacêutico"})
    assert criado.status_code == 201
    farmaceutico.delete(f"/api/v1/products/{criado.json()['id']}")


def test_ninguem_muda_o_proprio_cargo_nem_se_bloqueia(admin):
    meu = [u for u in admin.get("/api/v1/users").json()["data"] if u["login"] == "admin"][0]["id"]
    assert admin.patch(f"/api/v1/users/{meu}", json={"active": False}).status_code == 403
    assert admin.patch(f"/api/v1/users/{meu}", json={"role": "clerk"}).status_code == 403


def test_cargo_inexistente_e_recusado(admin):
    r = admin.post("/api/v1/users", json={"name": "Y", "login": "y.teste", "password": "Senha-12345", "role": "superadmin"})
    assert r.status_code == 422

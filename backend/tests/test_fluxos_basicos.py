"""
Fluxos de ponta a ponta nos dois motores (SQLite e PostgreSQL).

Existem porque, na primeira rodada contra PostgreSQL de verdade (30/11/2026), apareceram
erros 500 que o SQLite escondia: bloquear e criar pessoa gravavam `1` e `0` numa coluna
boolean. Cada fluxo abaixo passa por SQL que só roda direito se os dois motores aceitam.
"""

from .conftest import SENHA, cliente_de


def test_criar_pessoa_entrar_bloquear_e_liberar(api, admin):
    r = admin.post(
        "/api/v1/users",
        json={"name": "Pessoa Nova", "login": "pessoa.nova", "password": "Senha-12345", "role": "clerk"},
    )
    assert r.status_code == 201, r.text
    assert r.json()["active"] is True
    id_nova = r.json()["id"]

    entrou = api.post("/api/v1/auth/login", json={"login": "pessoa.nova", "password": "Senha-12345"})
    assert entrou.status_code == 200
    api.cookies.clear()

    assert admin.patch(f"/api/v1/users/{id_nova}", json={"active": False}).json()["active"] is False
    assert api.post("/api/v1/auth/login", json={"login": "pessoa.nova", "password": "Senha-12345"}).status_code == 401
    assert admin.patch(f"/api/v1/users/{id_nova}", json={"active": True, "role": "pharmacist"}).json()["role"] == "pharmacist"
    assert api.post("/api/v1/auth/login", json={"login": "pessoa.nova", "password": "Senha-12345"}).status_code == 200
    api.cookies.clear()
    # Login é único (sem diferenciar maiúscula)
    repetido = admin.post(
        "/api/v1/users",
        json={"name": "Outra", "login": "PESSOA.NOVA", "password": "Senha-12345", "role": "clerk"},
    )
    assert repetido.status_code == 409 and repetido.json()["error"]["code"] == "LOGIN_TAKEN"


def test_pastas_criar_renomear_desativar_e_excluir_levando_os_produtos(admin):
    a = admin.post("/api/v1/folders", json={"name": "Pasta fluxo A"}).json()
    b = admin.post("/api/v1/folders", json={"name": "Pasta fluxo B"}).json()
    assert admin.post("/api/v1/folders", json={"name": "pasta FLUXO a"}).status_code == 409
    assert admin.patch(f"/api/v1/folders/{a['id']}", json={"name": "Pasta fluxo A2"}).json()["name"] == "Pasta fluxo A2"
    assert admin.patch(f"/api/v1/folders/{a['id']}", json={"active": False}).json()["active"] is False
    assert admin.patch(f"/api/v1/folders/{a['id']}", json={"active": True}).json()["active"] is True

    produto = admin.post("/api/v1/products", json={"name": "Produto na pasta", "folderId": a["id"]}).json()
    assert admin.delete(f"/api/v1/folders/{a['id']}").status_code == 409  # tem produto: pede destino
    assert admin.delete(f"/api/v1/folders/{a['id']}?moveTo={b['id']}").status_code == 204
    assert admin.get(f"/api/v1/products/{produto['id']}").json()["folderId"] == b["id"]
    assert admin.delete(f"/api/v1/folders/{b['id']}?moveTo=none").status_code == 204
    assert admin.get(f"/api/v1/products/{produto['id']}").json()["folderId"] is None
    admin.delete(f"/api/v1/products/{produto['id']}")


def test_produto_lote_saida_estorno_ajuste_e_historico(admin, farmaceutico):
    p = admin.post(
        "/api/v1/products",
        json={
            "name": "Produto do fluxo",
            "barcode": "7891234500017",
            "salePrice": 1590,
            "acquisitionCost": 800,
            "minStock": 5,
            "lots": [{"code": "FLX-1", "expiresAt": "2031-01-31", "quantity": 20}],
        },
    )
    assert p.status_code == 201, p.text
    pid = p.json()["id"]
    lote = p.json()["lots"][0]["id"]

    assert admin.patch(f"/api/v1/products/{pid}", json={"salePrice": 1790, "brand": "Marca X"}).status_code == 200
    mudancas = admin.get(f"/api/v1/products/{pid}/changes").json()["data"]
    assert any(m.get("field") == "salePrice" for m in mudancas)

    assert admin.post(f"/api/v1/products/{pid}/notes", json={"text": "Caixa amassada"}).status_code == 201
    assert len(admin.get(f"/api/v1/products/{pid}/notes").json()["data"]) == 1

    saida = admin.post("/api/v1/movements/out", json={"lotId": lote, "quantity": 5, "reason": "sale"})
    assert saida.status_code == 200, saida.text
    assert admin.get(f"/api/v1/products/{pid}").json()["totalQuantity"] == 15
    assert admin.post(f"/api/v1/movements/{saida.json()['id']}/reverse").status_code == 200
    assert admin.get(f"/api/v1/products/{pid}").json()["totalQuantity"] == 20

    descarte = admin.post("/api/v1/movements/out", json={"lotId": lote, "quantity": 2, "reason": "damage", "note": "caiu no chão"})
    assert descarte.status_code == 200, descarte.text
    ajuste = admin.post(f"/api/v1/movements/{descarte.json()['id']}/adjust", json={"quantity": 1, "note": "contei de novo"})
    assert ajuste.status_code == 200, ajuste.text
    assert admin.post(f"/api/v1/movements/{descarte.json()['id']}/adjust", json={"quantity": 0, "note": "outra vez"}).status_code == 409

    em_lote = admin.post(
        "/api/v1/movements/out/batch",
        json={"reason": "expiry", "note": "vencidos de teste", "items": [{"lotId": lote, "quantity": 1}]},
    )
    assert em_lote.status_code == 201, em_lote.text

    movs = admin.get(f"/api/v1/movements?productId={pid}&perPage=50")
    assert movs.status_code == 200 and movs.json()["meta"]["total"] >= 4

    # Entrada num lote novo e "desfazer" só dele
    novo = admin.post(f"/api/v1/products/{pid}/lots", json={"code": "FLX-2", "expiresAt": "2032-01-31", "quantity": 4})
    assert novo.status_code == 201, novo.text
    assert admin.delete(f"/api/v1/products/{pid}/lots/{novo.json()['id']}").status_code == 204

    assert admin.delete(f"/api/v1/products/{pid}").status_code == 204
    assert admin.get(f"/api/v1/products?search=Produto do fluxo&active=false").json()["meta"]["total"] == 1


def test_listagens_filtros_painel_e_calendario(admin):
    for caminho in (
        "/products?perPage=100",
        "/products?status=expired,soon&sort=value_desc",
        "/products?search=dipirona&sort=name_asc",
        "/products?belowMin=true",
        "/products/facets",
        "/dashboard",
        "/lots?expiresFrom=2026-01-01&expiresTo=2030-12-31",
        "/movements?type=out&from=2020-01-01",
        "/companies/current",
        "/auth/me",
    ):
        r = admin.get("/api/v1" + caminho)
        assert r.status_code == 200, f"{caminho} -> {r.status_code} {r.text[:150]}"


def test_balconista_registra_entrada_e_saida_de_venda(balconista, admin):
    p = admin.post("/api/v1/products", json={"name": "Produto do balcão"}).json()
    entrada = balconista.post(f"/api/v1/products/{p['id']}/lots", json={"code": "BAL-1", "expiresAt": "2030-06-30", "quantity": 8})
    assert entrada.status_code == 201, entrada.text
    venda = balconista.post("/api/v1/movements/out", json={"lotId": entrada.json()["id"], "quantity": 3, "reason": "sale"})
    assert venda.status_code == 200, venda.text
    assert balconista.post("/api/v1/movements/out", json={"lotId": entrada.json()["id"], "quantity": 99, "reason": "sale"}).status_code == 422
    admin.delete(f"/api/v1/products/{p['id']}")

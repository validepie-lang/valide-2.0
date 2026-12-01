import json, urllib.request, urllib.error
B = "http://localhost:8000/api/v1"
def call(method, path, body=None, cookie=None):
    h = {"Content-Type": "application/json"}
    if cookie: h["Cookie"] = "valide_session=" + cookie
    req = urllib.request.Request(B + path, data=json.dumps(body).encode() if body is not None else None, method=method, headers=h)
    try:
        r = urllib.request.urlopen(req); t = r.read().decode(); return r.status, (json.loads(t) if t else None), r.headers
    except urllib.error.HTTPError as e:
        t = e.read().decode(); return e.code, (json.loads(t) if t else None), e.headers
def login(u):
    s, b, h = call("POST", "/auth/login", {"login": u, "password": "valide123"})
    return h["Set-Cookie"].split("valide_session=")[1].split(";")[0]

A = login("admin"); Bk = login("donob")
# empresa B cria dados
s, pasta, _ = call("POST", "/folders", {"name": "Pasta da B"}, Bk); print("pasta B", s, pasta and pasta.get("id"))
s, prod, _ = call("POST", "/products", {"name": "Produto secreto B", "folderId": pasta["id"],
    "lots": [{"code": "LB1", "expiresAt": "2027-12-31", "quantity": 10}]}, Bk); print("produto B", s, prod and prod.get("id"))
pid = prod["id"]; lot = prod["lots"][0]["id"] if prod.get("lots") else None
s, mv, _ = call("POST", "/movements/out", {"lotId": lot, "quantity": 1, "reason": "sale"}, Bk); print("saida B", s, mv and mv.get("id"))
mid = mv["id"]
s, ub, _ = call("GET", "/users", None, Bk); uid_b = [u for u in (ub if isinstance(ub, list) else ub["data"]) if u["login"] == "donob"][0]["id"]

print("\n--- admin da empresa A tentando alcançar ids da empresa B")
tests = [
 ("GET", f"/products/{pid}", None), ("PATCH", f"/products/{pid}", {"name": "hack"}), ("DELETE", f"/products/{pid}", None),
 ("GET", f"/products/{pid}/notes", None), ("POST", f"/products/{pid}/notes", {"text": "x"}), ("GET", f"/products/{pid}/changes", None),
 ("POST", f"/products/{pid}/lots", {"code": "ZZ", "expiresAt": "2028-01-01", "quantity": 1}),
 ("DELETE", f"/products/{pid}/lots/{lot}", None),
 ("POST", "/movements/out", {"lotId": lot, "quantity": 1, "reason": "sale"}),
 ("POST", "/movements/out/batch", {"reason": "sale", "items": [{"lotId": lot, "quantity": 1}]}),
 ("POST", f"/movements/{mid}/reverse", {}), ("POST", f"/movements/{mid}/adjust", {"quantity": 1, "note": "abc def"}),
 ("PATCH", f"/folders/{pasta['id']}", {"name": "hack"}), ("DELETE", f"/folders/{pasta['id']}", None),
 ("PATCH", f"/users/{uid_b}", {"active": False, "password": "hackhack123"}),
 ("PATCH", "/products/folder", {"productIds": [pid], "folderId": None}),
]
for m, p, b in tests:
    s, r, _ = call(m, p, b, A)
    print(f"{m:6} {p:40} -> {s} {(r or {}).get('error', {}).get('code') if isinstance(r, dict) else ''}")
print("\n--- listas de A não podem conter dados de B")
for p in ("/products?perPage=100", "/folders", "/users", "/movements?perPage=100", "/dashboard", "/lots?expiresFrom=2020-01-01&expiresTo=2030-01-01"):
    s, r, _ = call("GET", p, None, A); txt = json.dumps(r, ensure_ascii=False)
    print(f"{p:60} -> {s} vazou_B={'Produto secreto B' in txt or 'Pasta da B' in txt or 'donob' in txt}")
print("\n--- B continua intacto?")
s, r, _ = call("GET", f"/products/{pid}", None, Bk); print("produto B:", s, r and r.get("name"), "ativo", r and r.get("active"))

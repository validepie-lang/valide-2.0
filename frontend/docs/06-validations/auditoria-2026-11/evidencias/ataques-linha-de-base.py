import base64, hashlib, hmac, json, time, urllib.request, urllib.error, http.client

B = "http://localhost:8000/api/v1"

def call(method, path, body=None, cookie=None, headers=None, raw=None):
    h = {"Content-Type": "application/json"}
    if cookie: h["Cookie"] = "valide_session=" + cookie
    if headers: h.update(headers)
    data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    req = urllib.request.Request(B + path, data=data, method=method, headers=h)
    try:
        r = urllib.request.urlopen(req)
        return r.status, r.read().decode(), r.headers
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode(), e.headers

def login(u="admin", p="valide123"):
    s, b, h = call("POST", "/auth/login", {"login": u, "password": p})
    c = h.get("Set-Cookie", "")
    tok = c.split("valide_session=")[1].split(";")[0] if "valide_session=" in c else None
    return s, tok, c

def b64(x): return base64.urlsafe_b64encode(x).decode().rstrip("=")

print("== A. token forjado com o segredo padrão do repositório")
secret = b"troque-este-segredo-em-producao"
payload = b64(json.dumps({"uid": 1, "iat": 0, "exp": int(time.time()) + 3600}, separators=(",", ":")).encode())
sig = b64(hmac.new(secret, payload.encode(), hashlib.sha256).digest())
forged = f"v1.{payload}.{sig}"
s, b, _ = call("GET", "/auth/me", cookie=forged)
print("  /auth/me com token forjado ->", s, b[:90])

print("== B. força bruta: 25 tentativas erradas seguidas")
codes = [call("POST", "/auth/login", {"login": "admin", "password": f"errada{i}"})[0] for i in range(25)]
print("  códigos:", sorted(set(codes)), "| algum 429?", 429 in codes)

print("== C. tempo de resposta: usuário existente vs inexistente (senha errada)")
def med(u):
    ts = []
    for _ in range(6):
        t = time.perf_counter(); call("POST", "/auth/login", {"login": u, "password": "x" * 10}); ts.append(time.perf_counter() - t)
    ts.sort(); return ts[len(ts) // 2] * 1000
print(f"  existe: {med('admin'):.0f} ms | não existe: {med('fantasma'):.0f} ms")

print("== D. cabeçalhos de segurança na resposta da API")
_, _, h = call("GET", "/auth/me")
for k in ("X-Content-Type-Options", "X-Frame-Options", "Cache-Control", "Referrer-Policy", "Strict-Transport-Security"):
    print(f"  {k}: {h.get(k)}")

print("== E. sessão sobrevive a troca de senha")
s, tok, ck = login()
print("  cookie:", ck[:160])
s2, _, _ = call("POST", "/auth/password", {"currentPassword": "valide123", "newPassword": "NovaSenha123"}, cookie=tok)
s3, _, _ = call("GET", "/auth/me", cookie=tok)
print("  troca de senha ->", s2, "| token antigo depois da troca ->", s3)
call("POST", "/auth/password", {"currentPassword": "NovaSenha123", "newPassword": "valide123"}, cookie=tok)

print("== F. logout e replay do mesmo token")
s, tok, _ = login()
call("POST", "/auth/logout", cookie=tok)
print("  token depois do logout ->", call("GET", "/auth/me", cookie=tok)[0])

print("== G. empresa: tipo errado em campo")
s, tok, _ = login()
print("  PATCH companies phone={} ->", call("PATCH", "/companies/current", {"phone": {"a": 1}}, cookie=tok)[:2])
print("  PATCH companies soonThresholdDays=-5 ->", call("PATCH", "/companies/current", {"soonThresholdDays": -5}, cookie=tok)[:2])
print("  PATCH companies legalName 5000 letras ->", call("PATCH", "/companies/current", {"legalName": "A" * 5000}, cookie=tok)[0])
print("  PATCH companies timezone lixo ->", call("PATCH", "/companies/current", {"timezone": "Marte/Olimpo"}, cookie=tok)[0])

print("== H. foto: HTML disfarçado de PNG + Host adulterado")
boundary = "----x"
html = b"<html><script>alert(1)</script></html>"
body = (f"--{boundary}\r\nContent-Disposition: form-data; name=\"foto\"; filename=\"a.png\"\r\nContent-Type: image/png\r\n\r\n").encode() + html + f"\r\n--{boundary}--\r\n".encode()
conn = http.client.HTTPConnection("localhost", 8000)
conn.request("POST", "/api/v1/products/1/photo", body=body, headers={"Cookie": "valide_session=" + tok, "Host": "evil.example.com", "Content-Type": f"multipart/form-data; boundary={boundary}"})
r = conn.getresponse(); print("  upload ->", r.status, r.read().decode()[:160])
print("== I. docs públicas em produção?")
print("  /docs ->", call("GET", "/docs")[0])

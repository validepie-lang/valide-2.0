"""
Servidor HTTP do Valide (`backend/`).

É o único lugar que monta a aplicação: middlewares, tratamento de erro,
arquivos de foto e os routers do contrato. Nenhuma regra de negócio mora aqui
— ela está no `database.py` (RBAC, FEFO, auditoria) e nas rotas.

Como subir (a partir da raiz do projeto):

    python -m uvicorn backend.main:app --reload --port 8000

O prefixo de tudo é `/api/v1`, então o login é `POST /api/v1/auth/login`.
Ver `frontend/docs/01-references/api-contract.md`.
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from .config import (
    API_PREFIX,
    CORS_ORIGINS,
    DEMO_PASSWORD,
    EM_PRODUCAO,
    SESSION_COOKIE_SECURE,
    UPLOAD_DIR,
)
from .db import consultar, executar, transacao
from .errors import ApiError, traduzir_erro_de_banco
from .routes import (
    auth,
    companies,
    dashboard,
    folders,
    lots,
    movements,
    product_extras,
    products,
    users,
)
from .security import gerar_hash_senha, hash_valido


# --------------------------------------------------------------------------
# Senhas de demonstração
# --------------------------------------------------------------------------
def bootstrap_senhas_demo() -> list[str]:
    """
    Troca os hashes fictícios do seed ("$2b$12$adminXXXX") por um hash real
    de `DEMO_PASSWORD`.

    Um hash de verdade sempre começa com "pbkdf2_sha256$", então qualquer
    linha fora desse formato é placeholder de demonstração. A troca é idempotente:
    na segunda subida não sobra nenhuma.

    Sem `DEMO_PASSWORD` (o caso da produção) nada é semeado: as contas que
    ainda têm hash fictício ficam sem acesso até alguém definir a senha pelo
    administrador. Semear "valide123" em conta real era entregar a conta.
    """
    if not DEMO_PASSWORD:
        with transacao() as conn:
            linhas = consultar(conn, "SELECT login, senha_hash FROM usuarios")
        sem_senha = [l["login"] for l in linhas if not hash_valido(l.get("senha_hash"))]
        if sem_senha:
            print(
                f"[valide] {len(sem_senha)} usuário(s) com senha fictícia do seed e sem "
                f"acesso ({', '.join(sem_senha)}): defina a senha pelo administrador."
            )
        return []
    with transacao() as conn:
        linhas = consultar(conn, "SELECT id_usuario, login, senha_hash FROM usuarios")
        pendentes = [linha for linha in linhas if not hash_valido(linha.get("senha_hash"))]
        for linha in pendentes:
            executar(
                conn,
                """
                UPDATE usuarios
                   SET senha_hash = %(hash)s, updated_at = CURRENT_TIMESTAMP
                 WHERE id_usuario = %(id)s
                """,
                {"hash": gerar_hash_senha(DEMO_PASSWORD), "id": linha["id_usuario"]},
            )
    return [linha["login"] for linha in pendentes]


@asynccontextmanager
async def ciclo(app: FastAPI):
    """Prepara a pasta da foto e semeia as senhas antes de aceitar requisição."""
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    semeados = bootstrap_senhas_demo()
    if semeados:
        # A senha só aparece no log fora da produção
        dica = "" if EM_PRODUCAO else f" — senha '{DEMO_PASSWORD}'"
        print(
            f"[valide] {len(semeados)} senha(s) de demonstração criadas "
            f"(logins: {', '.join(semeados)}){dica}."
        )
    yield


# A documentação interativa lista todas as rotas e aceita chamadas: em produção
# fica fora do ar (o contrato é `docs/01-references/api-contract.md`).
app = FastAPI(
    title="Valide API",
    version="1.0.0",
    openapi_url=None if EM_PRODUCAO else f"{API_PREFIX}/openapi.json",
    docs_url=None if EM_PRODUCAO else f"{API_PREFIX}/docs",
    redoc_url=None,
    lifespan=ciclo,
)


# --------------------------------------------------------------------------
# CORS
# --------------------------------------------------------------------------
# `allow_credentials=True` é obrigatório: a sessão viaja em cookie httpOnly, e
# sem isso o navegador descarta o cookie numa chamada de outra origem.
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"],
)


# --------------------------------------------------------------------------
# Cabeçalhos de segurança e teto do corpo
# --------------------------------------------------------------------------
# Maior corpo aceito em qualquer rota: a foto de 2 MB mais o envelope multipart.
# Sem teto, um único POST de centenas de megabytes enchia a memória do servidor.
CORPO_MAXIMO = 3 * 1024 * 1024

_CABECALHOS_DA_API = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    # Resposta é dado de uma conta: nem o navegador nem um proxy no meio guardam
    "Cache-Control": "no-store",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
}
# Foto enviada por usuário: serve só como imagem, nunca como página
_CABECALHOS_DO_UPLOAD = {
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Cross-Origin-Resource-Policy": "cross-origin",
    "Cache-Control": "private, max-age=3600",
}


@app.middleware("http")
async def protecoes(request: Request, call_next):
    tamanho = request.headers.get("content-length", "")
    if tamanho.isdigit() and int(tamanho) > CORPO_MAXIMO:
        return _resposta_de_erro(
            ApiError(413, "PAYLOAD_TOO_LARGE", "O envio é grande demais. Mande um arquivo menor.")
        )

    resposta = await call_next(request)

    if request.url.path.startswith("/uploads/"):
        cabecalhos = _CABECALHOS_DO_UPLOAD
    elif request.url.path.startswith(f"{API_PREFIX}/docs") or request.url.path.endswith(
        "openapi.json"
    ):
        cabecalhos = {"X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY"}
    else:
        cabecalhos = _CABECALHOS_DA_API
    for nome, valor in cabecalhos.items():
        resposta.headers[nome] = valor
    if SESSION_COOKIE_SECURE:
        resposta.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return resposta


# --------------------------------------------------------------------------
# Envelope de erro: { "error": { "code", "message" } }
# --------------------------------------------------------------------------
def _resposta_de_erro(erro: ApiError) -> JSONResponse:
    corpo = {"code": erro.code, "message": erro.message}
    if erro.details is not None:
        corpo["details"] = erro.details
    cabecalhos = {}
    if erro.status_code == 429 and isinstance(erro.details, dict):
        cabecalhos["Retry-After"] = str(erro.details.get("retryAfterSeconds", 60))
    return JSONResponse(
        status_code=erro.status_code, content={"error": corpo}, headers=cabecalhos
    )


@app.exception_handler(ApiError)
async def tratar_api_error(request: Request, erro: ApiError) -> JSONResponse:
    """Erro esperado: já traz status, código e mensagem em português."""
    return _resposta_de_erro(erro)


@app.exception_handler(RequestValidationError)
async def tratar_validacao(request: Request, erro: RequestValidationError) -> JSONResponse:
    """Corpo/parametro fora do formato: mesmo envelope, sem vazar detalhe interno."""
    return _resposta_de_erro(
        ApiError(422, "VALIDATION_ERROR", "Confira os dados enviados e tente de novo.")
    )


@app.exception_handler(Exception)
async def tratar_erro_inesperado(request: Request, erro: Exception) -> JSONResponse:
    """
    Rede de segurança. A regra de negócio do `database.py` continua sendo
    traduzida pelo `traduzir_erro_de_banco` (RBAC, estoque, lote ausente);
    o que sobrar é 500 sem detalhe técnico na resposta.
    """
    traduzido = traduzir_erro_de_banco(erro)
    if traduzido is not None:
        return _resposta_de_erro(traduzido)
    import traceback

    traceback.print_exc()
    return _resposta_de_erro(
        ApiError(500, "INTERNAL_ERROR", "Algo saiu errado no servidor. Tente de novo em instantes.")
    )


# --------------------------------------------------------------------------
# Foto do produto
# --------------------------------------------------------------------------
# O produto guarda o endereço completo (`.../uploads/<arquivo>`), então este
# `mount` é o que faz a imagem abrir. Ver `product_extras.py`.
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")


# --------------------------------------------------------------------------
# Rotas do contrato
# --------------------------------------------------------------------------
for modulo in (
    auth,
    companies,
    users,
    folders,
    products,
    product_extras,
    lots,
    movements,
    dashboard,
):
    app.include_router(modulo.router, prefix=API_PREFIX)


# --------------------------------------------------------------------------
# Sinal de vida
# --------------------------------------------------------------------------
# O cron de keep-alive bate aqui a cada 10 minutos para o Render não hibernar.
# Duas escolhas conscientes:
#
#   - não pede sessão, porque um ping não faz login e precisa de um 200 limpo
#     (401 obrigaria o serviço de cron a tratar erro como sucesso);
#   - não toca no banco. Cada consulta prenderia uma conexão à thread do
#     uvicorn até o processo morrer (ver `database.py`), e um ping a cada 10
#     minutos iria empilhando conexões paradas até estourar o limite do
#     Postgres. Aqui só interessa que o processo está de pé.
@app.get(f"{API_PREFIX}/health", tags=["health"])
async def sinal_de_vida() -> dict[str, str]:
    """200 seco para o monitoramento externo."""
    return {"status": "ok"}

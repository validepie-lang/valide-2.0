"""
A empresa da sessão (`/companies/current`).

O `PATCH` recebe só os campos que a tela de Configurações manda, com o
`address` parcial (a tela não tem complemento nem estado): o servidor junta
com o que já está gravado, para o que não veio não virar branco.

Mudar `soonThresholdDays` muda o `status` de todos os lotes — nada é
recalculado aqui, porque o status é derivado a cada leitura.
"""

import re

from fastapi import APIRouter, Depends

from ..config import FUSOS_VALIDOS
from ..db import conexao, consultar_um, executar, transacao
from ..deps import Sessao, corpo, sessao_atual
from ..errors import erro_validacao
from ..serialize import empresa as serializar_empresa

router = APIRouter(tags=["companies"])

# Campo do contrato -> coluna de `empresas`
_CAMPOS = {
    "cnpj": "cnpj",
    "legalName": "razao_social",
    "tradeName": "nome_fantasia",
    "stateRegistration": "inscricao_estadual",
    "cityRegistration": "inscricao_municipal",
    "taxRegime": "regime_tributario",
    "phone": "telefone",
    "email": "email",
    "website": "site",
    "timezone": "fuso_horario",
    "soonThresholdDays": "janela_a_vencer_dias",
}

# Campo do contrato -> coluna do endereço
_ENDERECO = {
    "zipCode": "cep",
    "street": "logradouro",
    "number": "numero",
    "complement": "complemento",
    "district": "bairro",
    "city": "cidade",
    "state": "uf",
}


# Tamanho máximo e rótulo de cada campo de texto: o que passa daqui o banco
# truncaria ou recusaria com 500, e nenhuma farmácia real chega perto.
_LIMITES = {
    # Tamanhos = os das colunas do PostgreSQL (migration 001/003): cnpj e cep guardam só dígitos
    "cnpj": (18, "O CNPJ"),
    "razao_social": (150, "A razão social"),
    "nome_fantasia": (150, "O nome fantasia"),
    "inscricao_estadual": (30, "A inscrição estadual"),
    "inscricao_municipal": (30, "A inscrição municipal"),
    "regime_tributario": (40, "O regime tributário"),
    "telefone": (20, "O telefone"),
    "email": (120, "O e-mail"),
    "site": (150, "O site"),
    "cep": (9, "O CEP"),
    "logradouro": (150, "A rua"),
    "numero": (20, "O número"),
    "complemento": (80, "O complemento"),
    "bairro": (80, "O bairro"),
    "cidade": (80, "A cidade"),
    "uf": (2, "O estado"),
}
_CNPJ = re.compile(r"^[0-9./-]+$")
_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_SITE = re.compile(r"^https?://[^\s]+$", re.IGNORECASE)
JANELA_MINIMA, JANELA_MAXIMA = 1, 365


def _texto(coluna: str, valor):
    """Texto limpo, ou None para limpar o campo. Tipo errado e tamanho ruim viram 422."""
    if valor is None:
        return None
    if not isinstance(valor, str):
        raise erro_validacao(f"{_LIMITES[coluna][1]} precisa ser um texto.")
    texto = valor.strip()
    limite, rotulo = _LIMITES[coluna]
    if len(texto) > limite:
        raise erro_validacao(f"{rotulo} tem até {limite} caracteres.")
    if coluna == "cnpj" and texto:
        if not _CNPJ.match(texto):
            raise erro_validacao("O CNPJ tem só números, ponto, barra e traço.")
        # A tela manda com máscara (18 letras); o banco guarda só os 14 dígitos
        texto = re.sub(r"\D", "", texto)
        if len(texto) != 14:
            raise erro_validacao("O CNPJ tem 14 números.")
    if coluna == "cep" and texto:
        texto = re.sub(r"\D", "", texto)
        if len(texto) != 8:
            raise erro_validacao("O CEP tem 8 números.")
    if coluna == "email" and texto and not _EMAIL.match(texto):
        raise erro_validacao("Confira o e-mail: falta o @ ou o domínio.")
    if coluna == "site" and texto and not _SITE.match(texto):
        raise erro_validacao("O site começa com http:// ou https://.")
    if coluna == "uf":
        texto = texto.upper()
        if texto and not re.fullmatch(r"[A-Z]{2}", texto):
            raise erro_validacao("O estado tem duas letras, como GO.")
    return texto or None


def _carregar(conn, id_empresa: int) -> dict:
    return consultar_um(
        conn, "SELECT * FROM empresas WHERE id_empresa = %(id)s", {"id": id_empresa}
    )


@router.get("/companies/current")
def mostrar(sessao: Sessao = Depends(sessao_atual)):
    return serializar_empresa(sessao.empresa)


@router.patch("/companies/current")
def editar(dados: dict = Depends(corpo), sessao: Sessao = Depends(sessao_atual)):
    sessao.exige_admin("Só quem administra a conta edita os dados da empresa.")

    colunas: dict = {}
    for campo, coluna in _CAMPOS.items():
        if campo in dados:
            colunas[coluna] = dados[campo]

    endereco = dados.get("address")
    if isinstance(endereco, dict):
        for campo, coluna in _ENDERECO.items():
            if campo in endereco:
                colunas[coluna] = endereco[campo]

    for coluna in list(colunas):
        if coluna in _LIMITES:
            colunas[coluna] = _texto(coluna, colunas[coluna])

    if "fuso_horario" in colunas:
        fuso_pedido = colunas["fuso_horario"]
        if not isinstance(fuso_pedido, str) or fuso_pedido.strip() not in FUSOS_VALIDOS():
            raise erro_validacao("Esse fuso horário não existe. Escolha um da lista.")
        colunas["fuso_horario"] = fuso_pedido.strip()

    if "janela_a_vencer_dias" in colunas:
        bruto = colunas["janela_a_vencer_dias"]
        try:
            if isinstance(bruto, bool):
                raise ValueError
            janela = int(bruto)
        except (TypeError, ValueError):
            raise erro_validacao("A janela de aviso precisa ser um número de dias.")
        if not JANELA_MINIMA <= janela <= JANELA_MAXIMA:
            raise erro_validacao(
                f"A janela de aviso vai de {JANELA_MINIMA} a {JANELA_MAXIMA} dias."
            )
        colunas["janela_a_vencer_dias"] = janela

    # Campo obrigatório nunca pode ser apagado por um valor em branco.
    for obrigatorio in ("cnpj", "razao_social", "nome_fantasia"):
        if obrigatorio in colunas and not colunas[obrigatorio]:
            raise erro_validacao("Este campo não pode ficar em branco.")

    if colunas:
        atribuicoes = ", ".join(f"{coluna} = %({coluna})s" for coluna in colunas)
        with transacao() as conn:
            executar(
                conn,
                f"""
                UPDATE empresas
                   SET {atribuicoes}, updated_at = CURRENT_TIMESTAMP
                 WHERE id_empresa = %(empresa)s
                """,
                {**colunas, "empresa": sessao.id_empresa},
            )

    with conexao() as conn:
        return serializar_empresa(_carregar(conn, sessao.id_empresa))

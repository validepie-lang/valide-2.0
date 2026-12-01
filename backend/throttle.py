"""
Freio de tentativas de login.

Sem ele, `POST /auth/login` aceitava tentativas sem fim: 25 senhas erradas
seguidas no mesmo usuário, todas respondidas, nenhuma barrada (medido em
28/11/2026). Com uma lista de senhas comuns, o administrador de qualquer
farmácia cairia em minutos.

Duas contas, as duas só de FALHAS (acertar a senha não gasta tentativa):

- por usuário: `LOGIN_MAX_FALHAS` erros na janela travam aquele usuário até a
  janela passar. O trava-tudo tem preço (quem erra de propósito atrasa o dono
  da conta), e é pago de olhos abertos: a janela é curta e o dono entra de novo
  quando ela acaba;
- por origem (IP): dez vezes esse limite, para quem testa um usuário atrás do
  outro (o freio por usuário nunca pega esse caso).

A contagem fica na memória do processo. Com vários processos ou servidores, cada
um conta o seu, e o limite real vira "limite × processos". Para escalar além de
um processo, o contador precisa ir para o banco ou para um Redis: está anotado
em `docs/06-validations/auditoria-seguranca-ux-2026-11-28.md`.
"""

import time
from collections import deque
from threading import Lock

from .config import LOGIN_JANELA_MINUTOS, LOGIN_MAX_FALHAS

JANELA_SEGUNDOS = LOGIN_JANELA_MINUTOS * 60
# Teto de chaves guardadas: quem varre mil usuários inventados não pode encher a memória.
MAX_CHAVES = 20_000

_falhas: dict[str, deque[float]] = {}
_trava = Lock()


def _limpar(chave: str, agora: float) -> deque[float]:
    fila = _falhas.get(chave)
    if fila is None:
        return deque()
    while fila and agora - fila[0] > JANELA_SEGUNDOS:
        fila.popleft()
    if not fila:
        _falhas.pop(chave, None)
    return fila


def _chaves(usuario: str, origem: str) -> tuple[tuple[str, int], tuple[str, int]]:
    return (
        (f"u:{usuario.strip().lower()[:100]}", LOGIN_MAX_FALHAS),
        (f"o:{origem}", LOGIN_MAX_FALHAS * 10),
    )


def segundos_de_espera(usuario: str, origem: str) -> int:
    """0 quando pode tentar; senão, quantos segundos faltam para a janela abrir."""
    agora = time.time()
    maior = 0
    with _trava:
        for chave, limite in _chaves(usuario, origem):
            fila = _limpar(chave, agora)
            if len(fila) >= limite:
                maior = max(maior, int(JANELA_SEGUNDOS - (agora - fila[0])) + 1)
    return maior


def registrar_falha(usuario: str, origem: str) -> None:
    agora = time.time()
    with _trava:
        if len(_falhas) >= MAX_CHAVES:
            for chave in list(_falhas):
                _limpar(chave, agora)
            # Ainda cheio de falhas recentes: descarta as mais antigas (o dict
            # guarda a ordem de inserção) até sobrar espaço para as duas chaves novas
            while len(_falhas) > MAX_CHAVES - 2:
                _falhas.pop(next(iter(_falhas)))
        for chave, _limite in _chaves(usuario, origem):
            _falhas.setdefault(chave, deque()).append(agora)


def limpar_usuario(usuario: str) -> None:
    """Entrou com a senha certa: o contador daquele usuário zera."""
    with _trava:
        _falhas.pop(f"u:{usuario.strip().lower()[:100]}", None)


def zerar_tudo() -> None:
    """Só para os testes."""
    with _trava:
        _falhas.clear()

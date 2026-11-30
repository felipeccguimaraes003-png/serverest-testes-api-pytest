"""Diário de bordo de cada teste: as chamadas HTTP que ele fez e as anotações que deixou.

A página do projeto usa isso para reproduzir a rodada passo a passo.
Nada de senha, token ou corpo de resposta: só método, rota, status e tempo.
"""
_atual = None
_fase = None
LIMITE = 16


def comecar():
    global _atual
    _atual = {"chamadas": [], "notas": []}
    return _atual


def fase(nome):
    """'preparo' (fixtures), 'teste' (o corpo do teste) ou None (limpeza, não registra)."""
    global _fase
    _fase = nome


def chamada(metodo, rota, status, ms):
    if _atual is None or _fase is None or len(_atual["chamadas"]) >= LIMITE:
        return
    _atual["chamadas"].append({"metodo": metodo, "rota": rota, "status": status, "ms": ms, "fase": _fase})


def anota(texto):
    """Deixa um recado na rodada, ex.: anota("estoque: 10 → 7"). Aparece no replay da página."""
    if _atual is not None:
        _atual["notas"].append(str(texto))


def atual():
    return _atual

"""Plugin que grava o resultado.json lido pela página do projeto.

Os números vêm só da execução: nada é calculado à mão nem inventado.
Cada teste precisa da marca @pytest.mark.caso("SR-XXX-000", "categoria").
"""
import json
import os
import platform
import subprocess
import time
from datetime import datetime, timezone
from pathlib import Path

import pytest
import requests

from suporte import registro
from suporte.api import BASE_URL

_casos = {}
_inicio = 0.0


def _nome(item):
    doc = (item.function.__doc__ or "").strip().splitlines()
    return doc[0].strip() if doc else item.name


def _explicacao(item):
    """Da segunda linha em diante da docstring: a explicação do caso, em português de gente."""
    doc = (item.function.__doc__ or "").strip().splitlines()[1:]
    return " ".join(linha.strip() for linha in doc if linha.strip())


@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_setup(item):
    registro.comecar()
    registro.fase("preparo")
    yield
    registro.fase(None)


@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_call(item):
    registro.fase("teste")
    yield
    registro.fase(None)


def _uma_linha(texto, limite=220):
    linha = " ".join(str(texto).split())
    return linha if len(linha) <= limite else linha[: limite - 1] + "…"


def _commit():
    sha = os.environ.get("GITHUB_SHA")
    if sha:
        return sha[:7]
    try:
        return subprocess.run(
            ["git", "rev-parse", "--short", "HEAD"], capture_output=True, text=True, check=True
        ).stdout.strip() or "local"
    except (OSError, subprocess.CalledProcessError):
        return "local"


def pytest_sessionstart(session):
    global _inicio
    _inicio = time.time()


@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_makereport(item, call):
    rel = (yield).get_result()
    marca = item.get_closest_marker("caso")
    if not marca:
        return
    caso_id, categoria = marca.args
    caso = _casos.setdefault(
        item.nodeid, {"id": caso_id, "nome": _nome(item), "status": "aprovado", "categoria": categoria}
    )
    if rel.when in ("setup", "call"):
        caso["duracaoMs"] = caso.get("duracaoMs", 0) + round(rel.duration * 1000)
        diario = registro.atual() or {"chamadas": [], "notas": []}
        caso["chamadas"] = diario["chamadas"]
        caso["notas"] = diario["notas"]
        explicacao = _explicacao(item)
        if explicacao:
            caso["explicacao"] = explicacao
    if caso["status"] == "falha":
        return  # a primeira falha (setup ou chamada) é a que explica o problema
    if rel.skipped and rel.when in ("setup", "call"):
        caso["status"] = "ignorado"
        motivo = rel.longrepr[2] if isinstance(rel.longrepr, tuple) else rel.longrepr
        caso["mensagem"] = _uma_linha(str(motivo).removeprefix("Skipped: "))
    elif rel.failed and rel.when in ("setup", "call"):
        caso["status"] = "falha"
        if call.excinfo and call.excinfo.errisinstance((requests.ConnectionError, requests.Timeout)):
            caso["categoria"] = "indisponibilidade"
            caso["mensagem"] = f"A API não respondeu em {BASE_URL}."
        elif call.excinfo:
            caso["mensagem"] = _uma_linha(call.excinfo.exconly().removeprefix("AssertionError: ").split("\nassert")[0])


def pytest_sessionfinish(session, exitstatus):
    if not _casos or hasattr(session.config, "workerinput"):
        return
    testes = sorted(_casos.values(), key=lambda c: c["id"])
    conta = lambda s: sum(1 for t in testes if t["status"] == s)  # noqa: E731
    run_id = os.environ.get("GITHUB_RUN_ID")
    resultado = {
        "schema": 1,
        "projeto": "pytest",
        "executadoEm": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
        "duracaoSegundos": round(time.time() - _inicio, 1),
        "commit": _commit(),
        "relatorioUrl": "relatorio.html",
        "ambiente": {
            "api": os.environ.get("SERVEREST_VERSAO", "ServeRest"),
            "baseUrl": BASE_URL,
            "ferramenta": f"pytest {pytest.__version__} · Python {platform.python_version()}",
        },
        "totais": {"aprovados": conta("aprovado"), "falhas": conta("falha"), "ignorados": conta("ignorado")},
        "testes": testes,
    }
    if run_id:
        servidor = os.environ.get("GITHUB_SERVER_URL", "https://github.com")
        resultado["execucaoUrl"] = f"{servidor}/{os.environ.get('GITHUB_REPOSITORY')}/actions/runs/{run_id}"
    destino = Path(session.config.rootpath, os.environ.get("RESULTADO_JSON", "site/resultado.json"))
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(json.dumps(resultado, ensure_ascii=False, indent=2), encoding="utf-8")

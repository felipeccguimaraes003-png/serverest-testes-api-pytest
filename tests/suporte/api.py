"""Cliente HTTP mínimo: só base URL, headers e timeout.

As asserções ficam nos testes, à vista de quem lê.
"""
import os
import time
from urllib.parse import urlencode

import requests

from suporte import registro

BASE_URL = os.environ.get("SERVEREST_URL", "http://localhost:3000").rstrip("/")
TIMEOUT = float(os.environ.get("SERVEREST_TIMEOUT", "10"))


class ClienteAPI:
    def __init__(self, base_url: str = BASE_URL, timeout: float = TIMEOUT):
        self.base_url = base_url
        self.timeout = timeout
        self.sessao = requests.Session()

    def _chamar(self, metodo, rota, token=None, **kwargs):
        headers = kwargs.pop("headers", {})
        if token:
            headers["Authorization"] = token
        inicio = time.perf_counter()
        resposta = self.sessao.request(
            metodo, f"{self.base_url}{rota}", headers=headers, timeout=self.timeout, **kwargs
        )
        params = kwargs.get("params")
        registro.chamada(
            metodo,
            rota + (f"?{urlencode(params)}" if params else ""),
            resposta.status_code,
            round((time.perf_counter() - inicio) * 1000),
        )
        return resposta

    def get(self, rota, **kw):
        return self._chamar("GET", rota, **kw)

    def post(self, rota, **kw):
        return self._chamar("POST", rota, **kw)

    def put(self, rota, **kw):
        return self._chamar("PUT", rota, **kw)

    def delete(self, rota, **kw):
        return self._chamar("DELETE", rota, **kw)

    def login(self, email, senha):
        return self.post("/login", json={"email": email, "password": senha})

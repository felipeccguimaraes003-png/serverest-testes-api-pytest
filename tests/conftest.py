import pytest
import requests

from suporte.api import ClienteAPI
from suporte.massa import Massa

pytest_plugins = ["suporte.placar"]


@pytest.fixture(scope="session")
def api():
    """Confere uma vez se a API responde. Se não responder, todos os testes falham na hora
    com o mesmo erro de conexão, e o placar mostra "API indisponível" em vez de esperar timeouts."""
    cliente = ClienteAPI()
    cliente.get("/produtos", params={"_id": "verificacao00000"})
    return cliente


@pytest.fixture
def massa(api):
    """Cada teste ganha sua própria massa e ela é apagada no final, passe ou falhe."""
    m = Massa(api)
    yield m
    try:
        admins = [u for u in m.usuarios if u.get("administrador") == "true" and u.get("token")]
        token_admin = admins[0]["token"] if admins else None
        if m.produtos and not token_admin:
            token_admin = m.novo_usuario(administrador=True)["token"]
        m.limpar(token_admin)
    except (requests.RequestException, AssertionError):
        pass  # limpeza não pode mascarar o resultado do teste


@pytest.fixture
def admin(massa):
    return massa.novo_usuario(administrador=True)


@pytest.fixture
def cliente(massa):
    return massa.novo_usuario(administrador=False)


@pytest.fixture
def produto(massa, admin):
    return massa.novo_produto(admin["token"], quantidade=10, preco=25)

"""Contrato: campos e tipos das respostas, e entradas inválidas recusadas."""
import json
from pathlib import Path

import pytest
from jsonschema import Draft202012Validator

from suporte.massa import SENHA, nome_produto_novo

SCHEMAS = Path(__file__).parent / "schemas"


def confere_contrato(corpo, nome):
    schema = json.loads((SCHEMAS / f"{nome}.json").read_text(encoding="utf-8"))
    erros = sorted(Draft202012Validator(schema).iter_errors(corpo), key=lambda e: list(e.path))
    assert not erros, f"contrato {nome} quebrado em {list(erros[0].path)}: {erros[0].message}"


@pytest.mark.caso("SR-CONT-001", "contrato")
def test_login_segue_contrato(api, cliente):
    """Login segue o contrato JSON

    Valido o formato da resposta do login com JSON Schema: campos, tipos e nenhum campo surpresa.
    """
    confere_contrato(api.login(cliente["email"], SENHA).json(), "login")


@pytest.mark.caso("SR-CONT-002", "contrato")
def test_lista_de_usuarios_segue_contrato(api, cliente):
    """Lista de usuários segue o contrato JSON

    Lista de usuários no formato que o Swagger promete. Contrato é contrato.
    """
    r = api.get("/usuarios", params={"_id": cliente["_id"]})
    assert r.json()["quantidade"] == 1, "o filtro por _id deveria trazer só o usuário criado"
    confere_contrato(r.json(), "lista_usuarios")


@pytest.mark.caso("SR-CONT-003", "contrato")
def test_lista_de_produtos_segue_contrato(api, produto):
    """Lista de produtos segue o contrato JSON

    Mesma coisa para produtos: preço inteiro, quantidade não negativa, ID com 16 caracteres.
    """
    r = api.get("/produtos", params={"_id": produto["_id"]})
    assert r.json()["quantidade"] == 1, "o filtro por _id deveria trazer só o produto criado"
    confere_contrato(r.json(), "lista_produtos")


@pytest.mark.caso("SR-CONT-004", "contrato")
def test_carrinho_segue_contrato(api, cliente, produto):
    """Carrinho segue o contrato JSON

    Carrinho no formato combinado, incluindo precoTotal e quantidadeTotal.
    """
    criado = api.post(
        "/carrinhos", token=cliente["token"], json={"produtos": [{"idProduto": produto["_id"], "quantidade": 2}]}
    )
    assert criado.status_code == 201, "pré-condição: carrinho não foi criado"
    confere_contrato(api.get(f"/carrinhos/{criado.json()['_id']}").json(), "carrinho")


@pytest.mark.caso("SR-CONT-005", "contrato")
def test_email_sem_arroba_e_recusado(api):
    """E-mail sem @ é recusado

    E-mail sem @ não é e-mail, é só um texto otimista. Tem que dar 400.
    """
    r = api.post(
        "/usuarios", json={"nome": "Sem Arroba", "email": "sem.arroba.com", "password": SENHA, "administrador": "false"}
    )
    assert r.status_code == 400, f"esperado 400, veio {r.status_code}"
    assert r.json()["email"] == "email deve ser um email válido"


@pytest.mark.caso("SR-CONT-006", "contrato")
def test_preco_negativo_e_recusado(api, admin):
    """Preço negativo é recusado

    Preço negativo: a loja pagaria pro cliente levar o produto. Tem que dar 400.
    """
    r = api.post(
        "/produtos",
        token=admin["token"],
        json={"nome": nome_produto_novo(), "preco": -1, "descricao": "pytest", "quantidade": 1},
    )
    assert r.status_code == 400, f"esperado 400, veio {r.status_code}"
    assert r.json()["preco"] == "preco deve ser um número positivo"


@pytest.mark.caso("SR-CONT-007", "contrato")
def test_campo_obrigatorio_vazio_e_recusado(api, admin):
    """Campo obrigatório vazio é recusado

    Produto sem nome não entra no catálogo. Nome vazio, 400.
    """
    dados = {"nome": "", "preco": 10, "descricao": "pytest", "quantidade": 1}
    r = api.post("/produtos", token=admin["token"], json=dados)
    assert r.status_code == 400, f"esperado 400, veio {r.status_code}"
    assert r.json()["nome"] == "nome não pode ficar em branco"

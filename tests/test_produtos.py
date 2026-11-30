import pytest

from suporte.massa import nome_produto_novo

ADMIN_APENAS = "Rota exclusiva para administradores"


def novo(nome=None, preco=50, quantidade=5):
    return {"nome": nome or nome_produto_novo(), "preco": preco, "descricao": "pytest", "quantidade": quantidade}


@pytest.mark.caso("SR-PROD-001", "produtos")
def test_admin_cadastra_produto(api, massa, admin):
    """Admin cadastra produto

    Admin cadastra produto e eu confiro campo por campo se gravou igual ao que foi enviado.
    """
    dados = novo()
    r = api.post("/produtos", token=admin["token"], json=dados)
    assert r.status_code == 201, f"esperado 201, veio {r.status_code}"
    massa.registrar_produto(r.json()["_id"])
    salvo = api.get(f"/produtos/{r.json()['_id']}").json()
    assert {k: salvo[k] for k in dados} == dados, "o produto gravado difere do enviado"


@pytest.mark.caso("SR-PROD-002", "permissao")
def test_usuario_comum_nao_cadastra_produto(api, cliente):
    """Usuário comum recebe 403 ao cadastrar produto

    Usuário comum tentando cadastrar produto. 403 com carinho: rota exclusiva para administradores.
    """
    r = api.post("/produtos", token=cliente["token"], json=novo())
    assert r.status_code == 403, f"esperado 403, veio {r.status_code}"
    assert r.json()["message"] == ADMIN_APENAS


@pytest.mark.caso("SR-PROD-003", "produtos")
def test_nome_duplicado_devolve_400(api, admin, produto):
    """Nome de produto duplicado devolve 400

    Dois produtos com o mesmo nome? Nada disso. Esperado: 400.
    """
    r = api.post("/produtos", token=admin["token"], json=novo(nome=produto["nome"]))
    assert r.status_code == 400, f"esperado 400, veio {r.status_code}"
    assert r.json()["message"] == "Já existe produto com esse nome"


@pytest.mark.caso("SR-PROD-004", "produtos")
def test_admin_edita_produto(api, admin, produto):
    """Admin edita produto

    Admin muda o preço e eu confiro se o preço mudou mesmo, não só se a mensagem disse que mudou.
    """
    alterado = novo(nome=produto["nome"], preco=produto["preco"] + 10, quantidade=produto["quantidade"])
    r = api.put(f"/produtos/{produto['_id']}", token=admin["token"], json=alterado)
    assert r.status_code == 200, f"esperado 200, veio {r.status_code}"
    assert r.json()["message"] == "Registro alterado com sucesso"
    assert api.get(f"/produtos/{produto['_id']}").json()["preco"] == alterado["preco"], "o preço não mudou"


@pytest.mark.caso("SR-PROD-005", "produtos")
def test_nao_exclui_produto_em_carrinho(api, admin, cliente, produto):
    """Não exclui produto que está em carrinho

    Produto que está num carrinho não pode sumir do catálogo. Tento apagar e a API tem que segurar.
    """
    carrinho = api.post(
        "/carrinhos", token=cliente["token"], json={"produtos": [{"idProduto": produto["_id"], "quantidade": 1}]}
    )
    assert carrinho.status_code == 201, "pré-condição: carrinho não foi criado"
    r = api.delete(f"/produtos/{produto['_id']}", token=admin["token"])
    assert r.status_code == 400, f"esperado 400, veio {r.status_code}"
    assert r.json()["message"] == "Não é permitido excluir produto que faz parte de carrinho"


@pytest.mark.caso("SR-PROD-006", "permissao")
def test_usuario_comum_nao_exclui_produto(api, cliente, produto):
    """Usuário comum recebe 403 ao excluir produto

    Usuário comum tentando apagar produto. Além do 403, confiro se o produto continua lá.
    """
    r = api.delete(f"/produtos/{produto['_id']}", token=cliente["token"])
    assert r.status_code == 403, f"esperado 403, veio {r.status_code}"
    assert api.get(f"/produtos/{produto['_id']}").status_code == 200, "o produto foi apagado mesmo com 403"

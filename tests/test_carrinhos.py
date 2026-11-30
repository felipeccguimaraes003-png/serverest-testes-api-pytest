"""O saldo fecha? Estoque conferido antes e depois de cada operação do carrinho."""
import pytest

from suporte.registro import anota


def estoque(api, produto_id, momento=None):
    saldo = api.get(f"/produtos/{produto_id}").json()["quantidade"]
    if momento:
        anota(f"estoque {momento}: {saldo}")
    return saldo


def criar_carrinho(api, token, *itens):
    return api.post(
        "/carrinhos", token=token, json={"produtos": [{"idProduto": i, "quantidade": q} for i, q in itens]}
    )


@pytest.mark.caso("SR-CART-001", "estoque")
def test_criar_carrinho_baixa_estoque(api, cliente, produto):
    """Criar carrinho baixa o estoque

    O coração do projeto: coloco 3 unidades no carrinho e o estoque tem que cair 3. E o total tem que fechar com preço × quantidade.
    """
    antes = estoque(api, produto["_id"], "antes")
    r = criar_carrinho(api, cliente["token"], (produto["_id"], 3))
    assert r.status_code == 201, f"esperado 201, veio {r.status_code}"
    assert estoque(api, produto["_id"], "depois") == antes - 3, "o estoque não baixou a quantidade do carrinho"

    carrinho = api.get(f"/carrinhos/{r.json()['_id']}").json()
    assert carrinho["precoTotal"] == 3 * produto["preco"], "o total do carrinho não fecha com preço x quantidade"


@pytest.mark.caso("SR-CART-002", "estoque")
def test_cancelar_compra_devolve_estoque(api, cliente, produto):
    """Cancelar compra devolve o estoque

    Cancelo a compra e o estoque tem que voltar exatamente ao saldo de antes. Nem um a mais, nem um a menos.
    """
    antes = estoque(api, produto["_id"], "antes")
    assert criar_carrinho(api, cliente["token"], (produto["_id"], 4)).status_code == 201, "pré-condição"
    r = api.delete("/carrinhos/cancelar-compra", token=cliente["token"])
    assert r.status_code == 200, f"esperado 200, veio {r.status_code}"
    assert "Estoque dos produtos reabastecido" in r.json()["message"]
    assert estoque(api, produto["_id"], "depois") == antes, "o estoque não voltou ao saldo inicial"


@pytest.mark.caso("SR-CART-003", "estoque")
def test_concluir_compra_mantem_baixa(api, cliente, produto):
    """Concluir compra mantém a baixa

    Concluo a compra e a baixa tem que ficar. Se o estoque voltar, a loja está dando produto de graça.
    """
    antes = estoque(api, produto["_id"], "antes")
    assert criar_carrinho(api, cliente["token"], (produto["_id"], 2)).status_code == 201, "pré-condição"
    r = api.delete("/carrinhos/concluir-compra", token=cliente["token"])
    assert r.status_code == 200, f"esperado 200, veio {r.status_code}"
    assert r.json()["message"] == "Registro excluído com sucesso"
    assert estoque(api, produto["_id"], "depois") == antes - 2, "concluir a compra devolveu ou baixou estoque a mais"


@pytest.mark.caso("SR-CART-004", "estoque")
def test_quantidade_maior_que_estoque(api, cliente, produto):
    """Quantidade maior que o estoque devolve 400

    Peço mais do que tem na prateleira. A API recusa e, detalhe importante, não mexe no saldo.
    """
    antes = estoque(api, produto["_id"], "antes")
    r = criar_carrinho(api, cliente["token"], (produto["_id"], antes + 1))
    assert r.status_code == 400, f"esperado 400, veio {r.status_code}"
    assert r.json()["message"] == "Produto não possui quantidade suficiente"
    assert estoque(api, produto["_id"], "depois") == antes, "carrinho recusado não pode mexer no estoque"


@pytest.mark.caso("SR-CART-005", "estoque")
def test_segundo_carrinho_do_mesmo_usuario(api, cliente, produto):
    """Segundo carrinho do mesmo usuário devolve 400

    Segundo carrinho pro mesmo usuário. A regra diz: um por vez, sem carrinho paralelo.
    """
    assert criar_carrinho(api, cliente["token"], (produto["_id"], 1)).status_code == 201, "pré-condição"
    r = criar_carrinho(api, cliente["token"], (produto["_id"], 1))
    assert r.status_code == 400, f"esperado 400, veio {r.status_code}"
    assert r.json()["message"] == "Não é permitido ter mais de 1 carrinho"


@pytest.mark.caso("SR-CART-006", "estoque")
def test_produto_repetido_no_carrinho(api, cliente, produto):
    """Produto repetido no carrinho devolve 400

    Mesmo produto duas vezes no mesmo carrinho. A API manda somar na quantidade, não repetir a linha.
    """
    r = criar_carrinho(api, cliente["token"], (produto["_id"], 1), (produto["_id"], 1))
    assert r.status_code == 400, f"esperado 400, veio {r.status_code}"
    assert r.json()["message"] == "Não é permitido possuir produto duplicado"


@pytest.mark.caso("SR-CART-007", "estoque")
def test_produto_inexistente_no_carrinho(api, cliente):
    """Carrinho com produto inexistente devolve 400

    Carrinho com um produto que não existe. Spoiler: não existe mesmo.
    """
    r = criar_carrinho(api, cliente["token"], ("IdQueNaoExiste01", 1))
    assert r.status_code == 400, f"esperado 400, veio {r.status_code}"
    assert r.json()["message"] == "Produto não encontrado"

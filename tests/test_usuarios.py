import pytest

from suporte.massa import SENHA, email_novo, fake


@pytest.mark.caso("SR-USER-001", "usuarios")
def test_cadastro_valido_devolve_201(api, massa):
    """Cadastro de usuário válido devolve 201

    Crio um usuário e depois busco pelo ID pra ver se gravou o que eu mandei. Confiar, mas conferir.
    """
    dados = {"nome": fake.name(), "email": email_novo(), "password": SENHA, "administrador": "false"}
    r = api.post("/usuarios", json=dados)
    assert r.status_code == 201, f"esperado 201, veio {r.status_code}"
    assert r.json()["message"] == "Cadastro realizado com sucesso"
    _id = r.json()["_id"]
    massa.registrar_usuario(_id, dados["email"], SENHA)

    salvo = api.get(f"/usuarios/{_id}").json()
    assert (salvo["nome"], salvo["email"]) == (dados["nome"], dados["email"]), "o que foi gravado difere do enviado"


@pytest.mark.caso("SR-USER-002", "usuarios")
def test_email_duplicado_devolve_400(api, cliente):
    """E-mail duplicado devolve 400

    Mesmo e-mail duas vezes, tipo clone das sombras. A API tem que recusar o clone.
    """
    r = api.post(
        "/usuarios",
        json={"nome": "Outra Pessoa", "email": cliente["email"], "password": SENHA, "administrador": "false"},
    )
    assert r.status_code == 400, f"esperado 400, veio {r.status_code}"
    assert r.json()["message"] == "Este email já está sendo usado"


@pytest.mark.caso("SR-USER-003", "usuarios")
def test_put_com_id_inexistente_cria_cadastro(api, massa):
    """PUT com ID inexistente cria novo cadastro

    Regra curiosa do Swagger: PUT num ID que não existe cria um usuário novo. Está documentado, então está testado.
    """
    dados = {"nome": fake.name(), "email": email_novo(), "password": SENHA, "administrador": "false"}
    r = api.put("/usuarios/IdQueNaoExiste01", json=dados)
    assert r.status_code == 201, f"o Swagger diz que o PUT cria quando o ID não existe; veio {r.status_code}"
    massa.registrar_usuario(r.json()["_id"], dados["email"], SENHA)
    assert r.json()["message"] == "Cadastro realizado com sucesso"


@pytest.mark.caso("SR-USER-004", "usuarios")
def test_nao_exclui_usuario_com_carrinho(api, cliente, produto):
    """Não exclui usuário com carrinho

    Usuário com carrinho aberto não pode ser apagado. Senão o carrinho vira órfão e o estoque some junto.
    """
    carrinho = api.post(
        "/carrinhos", token=cliente["token"], json={"produtos": [{"idProduto": produto["_id"], "quantidade": 1}]}
    )
    assert carrinho.status_code == 201, "pré-condição: carrinho não foi criado"

    r = api.delete(f"/usuarios/{cliente['_id']}")
    assert r.status_code == 400, f"esperado 400, veio {r.status_code}"
    assert r.json()["message"] == "Não é permitido excluir usuário com carrinho cadastrado"
    assert api.get(f"/usuarios/{cliente['_id']}").status_code == 200, "o usuário sumiu mesmo com a recusa"


@pytest.mark.caso("SR-USER-005", "usuarios")
def test_busca_por_id_invalido_devolve_400(api):
    """Busca por ID inválido devolve 400

    ID com 3 caracteres quando a regra pede 16. A API tem que reclamar do tamanho antes de sair procurando.
    """
    r = api.get("/usuarios/123")
    assert r.status_code == 400, f"esperado 400, veio {r.status_code}"
    assert r.json()["id"] == "id deve ter exatamente 16 caracteres alfanuméricos"

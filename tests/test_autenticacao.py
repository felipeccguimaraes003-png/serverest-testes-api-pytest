import pytest

from suporte.massa import SENHA, email_novo

TOKEN_INVALIDO = "Token de acesso ausente, inválido, expirado ou usuário do token não existe mais"
PRODUTO = {"nome": "Não deve existir", "preco": 10, "descricao": "teste", "quantidade": 1}


@pytest.mark.caso("SR-AUTH-001", "autenticacao")
def test_login_valido_devolve_token(api, cliente):
    """Login válido devolve token

    Credencial certa, token na mão. Confiro se vem no formato Bearer, porque token mal formatado é só uma string com autoestima.
    """
    r = api.login(cliente["email"], SENHA)
    assert r.status_code == 200, f"esperado 200, veio {r.status_code}"
    corpo = r.json()
    assert corpo["message"] == "Login realizado com sucesso"
    assert corpo["authorization"].startswith("Bearer "), "o token deve vir no formato Bearer"


@pytest.mark.caso("SR-AUTH-002", "autenticacao")
def test_senha_incorreta_devolve_401(api, cliente):
    """Senha incorreta devolve 401

    Errei a senha de propósito. A API tem que dizer 401 e, principalmente, não me dar um token de brinde.
    """
    r = api.login(cliente["email"], "senha-errada")
    assert r.status_code == 401, f"esperado 401, veio {r.status_code}"
    assert r.json()["message"] == "Email e/ou senha inválidos"
    assert "authorization" not in r.json(), "login recusado não pode devolver token"


@pytest.mark.caso("SR-AUTH-003", "autenticacao")
def test_email_nao_cadastrado_devolve_401(api):
    """E-mail não cadastrado devolve 401

    Login com um e-mail que nunca existiu. Se entrar, temos um problema filosófico e de segurança.
    """
    r = api.login(email_novo(), SENHA)
    assert r.status_code == 401, f"esperado 401, veio {r.status_code}"
    assert r.json()["message"] == "Email e/ou senha inválidos"


@pytest.mark.caso("SR-AUTH-004", "autenticacao")
def test_rota_protegida_sem_token_devolve_401(api):
    """Rota protegida sem token devolve 401

    Tento cadastrar produto sem token nenhum. Esperado: porta fechada, 401.
    """
    r = api.post("/produtos", json=PRODUTO)
    assert r.status_code == 401, f"esperado 401, veio {r.status_code}"
    assert r.json()["message"] == TOKEN_INVALIDO


@pytest.mark.caso("SR-AUTH-005", "autenticacao")
def test_token_invalido_devolve_401(api):
    """Token inválido devolve 401

    Agora com um token inventado por mim. A API não pode cair no meu teatro.
    """
    r = api.post("/produtos", token="Bearer token.que.nao.existe", json=PRODUTO)
    assert r.status_code == 401, f"esperado 401, veio {r.status_code}"
    assert r.json()["message"] == TOKEN_INVALIDO

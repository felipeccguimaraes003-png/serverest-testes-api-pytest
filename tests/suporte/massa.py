"""Massa de teste: cria o que cada teste precisa e apaga tudo no final, na ordem certa.

A ordem importa porque a ServeRest não deixa excluir usuário com carrinho
nem produto que está em carrinho: primeiro cancela carrinhos, depois apaga
produtos, depois usuários.
"""
import uuid

from faker import Faker

fake = Faker("pt_BR")
SENHA = "senha-de-teste-123"


def email_novo():
    return f"qa.{uuid.uuid4().hex[:12]}@teste.com.br"


def nome_produto_novo():
    return f"{fake.word().capitalize()} QA {uuid.uuid4().hex[:8]}"


class Massa:
    def __init__(self, api):
        self.api = api
        self.usuarios = []  # dicts com _id, email, password, token
        self.produtos = []  # ids

    def novo_usuario(self, administrador=False, com_token=True):
        dados = {
            "nome": fake.name(),
            "email": email_novo(),
            "password": SENHA,
            "administrador": "true" if administrador else "false",
        }
        r = self.api.post("/usuarios", json=dados)
        assert r.status_code == 201, f"pré-condição: cadastro de usuário falhou ({r.status_code} {r.text})"
        usuario = {**dados, "_id": r.json()["_id"], "token": None}
        if com_token:
            login = self.api.login(dados["email"], SENHA)
            assert login.status_code == 200, f"pré-condição: login falhou ({login.status_code})"
            usuario["token"] = login.json()["authorization"]
        self.usuarios.append(usuario)
        return usuario

    def registrar_usuario(self, _id, email, senha):
        """Para usuários criados pelo próprio teste (ex.: PUT com ID novo)."""
        self.usuarios.append({"_id": _id, "email": email, "password": senha, "token": None})

    def novo_produto(self, token_admin, quantidade=10, preco=25):
        dados = {
            "nome": nome_produto_novo(),
            "preco": preco,
            "descricao": "Produto criado pela suíte pytest",
            "quantidade": quantidade,
        }
        r = self.api.post("/produtos", token=token_admin, json=dados)
        assert r.status_code == 201, f"pré-condição: cadastro de produto falhou ({r.status_code} {r.text})"
        produto = {**dados, "_id": r.json()["_id"]}
        self.produtos.append(produto["_id"])
        return produto

    def registrar_produto(self, _id):
        self.produtos.append(_id)

    def limpar(self, token_admin):
        for u in self.usuarios:
            token = u.get("token")
            if not token:
                r = self.api.login(u["email"], u["password"])
                token = r.json().get("authorization") if r.status_code == 200 else None
            if token:
                self.api.delete("/carrinhos/cancelar-compra", token=token)
        if token_admin:
            for pid in self.produtos:
                self.api.delete(f"/produtos/{pid}", token=token_admin)
        for u in self.usuarios:
            self.api.delete(f"/usuarios/{u['_id']}")

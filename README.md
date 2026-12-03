# O saldo fecha? · Testes de API da ServeRest com pytest

30 testes automatizados da API da loja [ServeRest](https://serverest.dev), em Python com pytest. O foco é a cadeia de compra: o estoque é conferido antes e depois de cada operação do carrinho.

**▶ Página do projeto: https://felipeccguimaraes003-png.github.io/serverest-testes-api-pytest/**

A página (pasta `site/`) reproduz a última execução real do CI num visual de video game: aperta PRESS START e cada teste aparece na tela com as requisições de verdade (método, rota, status e tempo), o placar sobe, as fases ganham estrela e, se algo quebrar, é GAME OVER com o ID do caso.

## O que é testado

| Grupo | IDs | O que confere |
|---|---|---|
| Autenticação | SR-AUTH-001 a 005 | Login válido, senha e e-mail errados, rota protegida sem token, token inválido |
| Usuários | SR-USER-001 a 005 | Cadastro, e-mail duplicado, PUT com ID novo, não exclui usuário com carrinho, ID inválido |
| Produtos | SR-PROD-001 a 006 | Só admin cadastra e exclui, nome repetido, edição, não exclui produto em carrinho |
| Carrinho e estoque | SR-CART-001 a 007 | Criar baixa o estoque, cancelar devolve, concluir mantém, sem estoque, duplicados, produto inexistente |
| Contrato | SR-CONT-001 a 007 | Schemas JSON de login, listas e carrinho; e-mail, preço e campo vazio inválidos |

Os comportamentos esperados foram conferidos no Swagger oficial da ServeRest (versão 3.4.1) e na API rodando.

## Rodar na sua máquina

Precisa de Python 3.12 ou mais novo, Docker Desktop aberto e Git.

```powershell
docker run -d --name serverest -p 3000:3000 paulogoncalvesbh/serverest:latest
```

```powershell
python -m venv .venv; .venv\Scripts\Activate.ps1; pip install -r requirements.txt
```

```powershell
pytest
```

A execução grava dois arquivos em `site/`:

- `resultado.json`: o resumo que a página lê (formato abaixo).
- `relatorio.html`: o relatório completo do pytest-html.

Para ver a página com o seu resultado:

```powershell
python -m http.server 8000 --directory site
```

Abra http://localhost:8000. Para ver os outros estados do placar (GAME OVER, API fora, carregando...), use `?demo=falhas-multiplas` e troque o estado na barra amarela.

Para apontar para outra ServeRest, use a variável `SERVEREST_URL`. Exemplo: `$env:SERVEREST_URL = "https://compassuol.serverest.dev"`.

## Estrutura

```
tests/
  conftest.py        fixtures: api, massa, admin, cliente, produto
  suporte/api.py     cliente HTTP mínimo (base URL, headers, timeout)
  suporte/massa.py   cria a massa de teste e apaga tudo no final, na ordem que a API permite
  suporte/placar.py  plugin que grava o resultado.json
  schemas/           contratos JSON usados nos testes SR-CONT
  test_*.py          os 30 casos, cada um com @pytest.mark.caso("SR-XXX-000", "categoria")
site/
  index.html, js/    a página do projeto
  kit/               identidade visual (a mesma nos três projetos de QA)
  assets/img/        sprites e cenários
tools/
  preparar_imagens.py  trata as imagens originais (remove fundo, gera WebP animado)
  gerar_sprites.py     desenha a moeda girando e o brilho do PRESS START
.github/workflows/testes.yml
```

## CI

A cada push na `main`, a cada 3 dias e quando disparado à mão, o GitHub Actions:

1. sobe a ServeRest como serviço Docker;
2. roda o pytest;
3. publica `site/` no GitHub Pages, com o `resultado.json` e o relatório daquela rodada.

O site é publicado mesmo quando algum teste falha: a página mostra o GAME OVER com o ID do caso e a mensagem do erro. Depois da publicação, a execução fica vermelha.

Para ligar o Pages no repositório: Settings → Pages → Source: **GitHub Actions**.

## Formato do resultado.json

```json
{
  "schema": 1,
  "projeto": "pytest",
  "executadoEm": "2026-11-30T14:54:00Z",
  "duracaoSegundos": 5.7,
  "commit": "a1b2c3d",
  "execucaoUrl": "https://github.com/.../actions/runs/123",
  "relatorioUrl": "relatorio.html",
  "ambiente": { "api": "ServeRest", "baseUrl": "http://localhost:3000", "ferramenta": "pytest 8.4.2 · Python 3.12" },
  "totais": { "aprovados": 30, "falhas": 0, "ignorados": 0 },
  "testes": [
    { "id": "SR-AUTH-001", "nome": "Login válido devolve token", "status": "aprovado", "categoria": "autenticacao" }
  ]
}
```

Os números vêm só da execução. Se a API não responder, todos os testes falham com a categoria `indisponibilidade`, e a página mostra "Sem energia na API".

## A página

- Animações ligadas por padrão: moeda girando, brilhos, personagens que reagem ao mouse e um corredor no chão. O botão **Parar animações** desliga tudo. O **Modo leitura** tira o tema.
- Menus navegáveis por setas, Home e End. As abas seguem o padrão ARIA.
- Som desligado por padrão.
- Código Konami liga a tela de tubo.

## Como este projeto foi feito

A ideia, o escopo e as decisões são meus: o problema a resolver, o que entra e o que fica de fora, o visual e os critérios de qualidade. O código, os testes e a documentação foram escritos com o Claude, uma IA da Anthropic, a partir das minhas instruções; por isso os commits trazem "Co-Authored-By: Claude". Revisei todo o código e os documentos antes de publicar, pedi correções e apontei defeitos.

## Projetos irmãos

- [Passa no caixa?](https://github.com/felipeccguimaraes003-png/serverest-postman-newman): a jornada de compra no Postman, rodada pelo Newman.
- [Pode liberar?](https://github.com/felipeccguimaraes003-png/serverest-documentacao-qa): plano de teste, casos, matriz de rastreabilidade e bug reports. Cada teste daqui está ligado a um caso de lá, e a [página](https://felipeccguimaraes003-png.github.io/serverest-documentacao-qa/) usa a última rodada deste projeto para dizer se pode liberar.

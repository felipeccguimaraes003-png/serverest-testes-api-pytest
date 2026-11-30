"""Prepara as imagens do portfólio: remove o fundo liso dos sprites e reduz os cenários.

Uso: python tools/preparar_imagens.py <pasta-com-as-imagens-originais>
Os originais ficam fora do repositório, na pasta originais-imagens ao lado dos projetos.
Requer Pillow. Grava em site/assets/img/.

- Sprites: o fundo liso que encosta na borda vira transparente (flood fill a partir das bordas).
- GIFs animados: viram WebP animado com transparência + um PNG parado (primeiro quadro),
  usado quando a pessoa pede menos movimento no sistema.
- Cenários: só reduzidos e convertidos para WebP.
"""
import sys
from collections import deque
from pathlib import Path

from PIL import Image, ImageSequence

ORIGEM = Path(sys.argv[1])
DESTINO = Path(__file__).resolve().parent.parent / "site" / "assets" / "img"
BRANCO = (255, 255, 255)

# arquivo original -> nome final e ajustes
# tol: tolerância para "parecido com o fundo" | margem: moldura a cortar antes | fundos: outras cores de fundo
SPRITES = {
    "2.png": {"nome": "press-start", "tol": 60},
    "9.png": {"nome": "heroi-bigode"},
    "10.png": {"nome": "coracoes"},
    "11.png": {"nome": "mais-1up"},
    "12.png": {"nome": "mais-999-aura"},
    "13.png": {"nome": "game-over", "margem": 12},
    "14.png": {"nome": "olho-piramide"},
    "15.png": {"nome": "fantasma-roxo"},
    "16.png": {"nome": "rato-eletrico"},
    "17.png": {"nome": "dino", "tol": 60},
    "18.png": {"nome": "aranha-pendurada"},
    "23.png": {"nome": "balao-thinking"},
    "24.png": {"nome": "balao-overthink"},
    "25.webp": {"nome": "adesivo-https", "tol": 30},
    "26.png": {"nome": "luva-pegando", "tol": 30},
    "27.png": {"nome": "luva-apontando", "tol": 30},
    "28.png": {"nome": "disquete"},
    "29.png": {"nome": "balao-xingamento"},
    "30.png": {"nome": "balao-explosao"},
    "31.webp": {"nome": "balao-arrgh", "tol": 30},
    "32.png": {"nome": "aranha-de-cabeca-para-baixo", "tol": 60, "fundos": [BRANCO]},
    "33.png": {"nome": "aranha-na-rede", "tol": 12},
    "34.png": {"nome": "balao-sentido-aranha", "tol": 30},
    "21.png": {"nome": "controle", "tol": 20},
    "22.png": {"nome": "hud-punho", "tol": 30, "corte": (0.05, 0.04, 0.515, 0.455)},
    "22.png:estrela": {"nome": "estrela", "tol": 30, "corte": (0.06, 0.762, 0.215, 0.885)},
}
ANIMADOS = {
    "35.gif": "corredor-azul",
    "36.gif": "corredor-laranja",
    "38.gif": {"nome": "corredor-vermelho", "tol": 6},
    # lote 2: personagens das fases, Homem-Aranha dos quadrinhos e extras
    "lote2/45.gif": "kakashi",
    "lote2/46.gif": "link",
    "lote2/48.gif": "marceline",
    "lote2/49.gif": "jake",
    "lote2/50.gif": "bmo",
    "lote2/52.gif": "aranha-teia",
    "lote2/53.gif": "aranha-chute",
    "lote2/54.gif": "aranha-pose",
    "lote2/42.gif": "gato-preto",
    "lote2/43.gif": "caldeirao",
    "lote2/44.gif": "livro",
    "lote2/41.gif": {"nome": "nyan", "tol": 30, "fundos": [BRANCO], "corte": (0, 72, 330, 200), "lado": 330},
    "lote2/40.gif": {"nome": "pacman", "tol": 30, "corte": (0, 128, 308, 224), "lado": 308},
}
# Cenários animados: mantêm o fundo, só reduzem e viram WebP animado.
CENARIOS_ANIMADOS = {
    "39.gif": "cenario-escalada",
    "lote2/38.gif": {"nome": "cenario-one-more-time", "corte": (0, 160, 1920, 1000), "largura": 960},
    "lote2/39.gif": "cenario-estrada",
}
SPRITES_EXTRA = {
    # Naruto parado: a imagem tem moldura preta, corta antes de tirar o fundo
    "lote2/47.webp": {"nome": "naruto", "margem": 10},
}
CENARIOS = {
    "1.webp": "cenario-noite-estrelada",
    "3.webp": "cenario-quarto-mtv",
    "4.webp": "cenario-quarto-console",
    "5.webp": "cenario-madrugada-3am",
    "6.webp": "cenario-quarto-aranha",
    "7.webp": "cenario-chuva-roxa",
    "8.webp": "cenario-casa-arvore",
    "19.webp": "cenario-campo-musica",
    "20.webp": "cenario-campo-aranha",
}
# 37.gif é igual ao 35.gif.


def perto(c1, c2, tol):
    return all(abs(a - b) <= tol for a, b in zip(c1[:3], c2[:3]))


def remover_fundo(img, tol=40, fundos=()):
    """Flood fill a partir das bordas: o que tem a cor de um fundo vira transparente."""
    img = img.convert("RGBA")
    w, h = img.size
    px = img.load()
    cores = [px[0, 0], *fundos]
    vistos = bytearray(w * h)
    fila = deque()
    for x in range(w):
        fila.extend(((x, 0), (x, h - 1)))
    for y in range(h):
        fila.extend(((0, y), (w - 1, y)))
    while fila:
        x, y = fila.popleft()
        i = y * w + x
        if vistos[i]:
            continue
        vistos[i] = 1
        cor = px[x, y]
        if cor[3] and not any(perto(cor, c, tol) for c in cores):
            continue
        px[x, y] = (0, 0, 0, 0)
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not vistos[ny * w + nx]:
                fila.append((nx, ny))
    return img


def limitar(img, lado=480, filtro=Image.NEAREST):
    if max(img.size) <= lado:
        return img
    f = lado / max(img.size)
    return img.resize((round(img.width * f), round(img.height * f)), filtro)


def sprites():
    for chave, cfg in {**SPRITES, **SPRITES_EXTRA}.items():
        img = Image.open(ORIGEM / chave.split(":")[0])  # "22.png:estrela" = outro recorte do mesmo arquivo
        m = cfg.get("margem", 0)
        if m:
            img = img.crop((m, m, img.width - m, img.height - m))
        if "corte" in cfg:  # fração (esq, topo, dir, base) da imagem original
            e, t, d, b = cfg["corte"]
            img = img.crop((round(e * img.width), round(t * img.height), round(d * img.width), round(b * img.height)))
        img = remover_fundo(img, cfg.get("tol", 40), cfg.get("fundos", ()))
        img = img.crop(img.getbbox())
        img = limitar(img)
        img.save(DESTINO / f"{cfg['nome']}.png", optimize=True)
        print(f"sprite   {cfg['nome']}.png  {img.size}")


def animados():
    for arquivo, cfg in ANIMADOS.items():
        cfg = {"nome": cfg} if isinstance(cfg, str) else cfg
        nome, tol, fundos = cfg["nome"], cfg.get("tol", 40), cfg.get("fundos", ())
        gif = Image.open(ORIGEM / arquivo)
        brutos = [q.convert("RGBA") for q in ImageSequence.Iterator(gif)]
        duracoes = [q.info.get("duration", 80) or 80 for q in ImageSequence.Iterator(gif)]
        if "corte" in cfg:
            brutos = [q.crop(cfg["corte"]) for q in brutos]
        quadros = [remover_fundo(q, tol, fundos) for q in brutos]
        # mesma caixa para todos os quadros, para o boneco não "pular"
        caixas = [q.getbbox() for q in quadros if q.getbbox()]
        caixa = (min(c[0] for c in caixas), min(c[1] for c in caixas), max(c[2] for c in caixas), max(c[3] for c in caixas))
        quadros = [limitar(q.crop(caixa), cfg.get("lado", 240)) for q in quadros]
        quadros[0].save(DESTINO / f"{nome}.webp", save_all=True, append_images=quadros[1:], duration=duracoes, loop=0, lossless=True)
        quadros[0].save(DESTINO / f"{nome}-parado.png", optimize=True)
        print(f"animado  {nome}.webp  {len(quadros)} quadros  {quadros[0].size}")


def press_start_texto():
    """Só as letras do PRESS START, sem a moeda de cima: a moeda animada é desenhada à parte."""
    img = Image.open(DESTINO / "press-start.png")
    alfa = img.getchannel("A")
    linhas = [any(alfa.getpixel((x, y)) for x in range(img.width)) for y in range(img.height)]
    # a moeda termina na primeira faixa vazia depois do topo
    y = 0
    while y < img.height and not linhas[y]:
        y += 1
    while y < img.height and linhas[y]:
        y += 1
    texto = img.crop((0, y, img.width, img.height))
    texto = texto.crop(texto.getbbox())
    texto.save(DESTINO / "press-start-texto.png", optimize=True)
    print(f"sprite   press-start-texto.png {texto.size}")


def cenarios_animados():
    for arquivo, cfg in CENARIOS_ANIMADOS.items():
        cfg = {"nome": cfg} if isinstance(cfg, str) else cfg
        nome = cfg["nome"]
        gif = Image.open(ORIGEM / arquivo)
        quadros = [q.convert("RGB") for q in ImageSequence.Iterator(gif)]
        if "corte" in cfg:
            quadros = [q.crop(cfg["corte"]) for q in quadros]
        if "largura" in cfg:
            f = cfg["largura"] / quadros[0].width
            quadros = [q.resize((cfg["largura"], round(q.height * f)), Image.NEAREST) for q in quadros]
        duracoes = [q.info.get("duration", 100) or 100 for q in ImageSequence.Iterator(gif)]
        quadros[0].save(DESTINO / f"{nome}.webp", save_all=True, append_images=quadros[1:], duration=duracoes, loop=0, quality=80)
        quadros[0].save(DESTINO / f"{nome}-parado.webp", quality=80)
        print(f"cenario  {nome}.webp  {len(quadros)} quadros  {quadros[0].size}")


def cenarios():
    for arquivo, nome in CENARIOS.items():
        img = Image.open(ORIGEM / arquivo).convert("RGB")
        if img.width > 900:
            f = 900 / img.width
            img = img.resize((900, round(img.height * f)), Image.LANCZOS)
        img.save(DESTINO / f"{nome}.webp", quality=80)
        print(f"cenario  {nome}.webp {img.size}")


if __name__ == "__main__":
    DESTINO.mkdir(parents=True, exist_ok=True)
    sprites()
    press_start_texto()
    animados()
    cenarios()
    cenarios_animados()

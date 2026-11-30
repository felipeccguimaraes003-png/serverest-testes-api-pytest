"""Desenha em pixel art os sprites animados do PRESS START: a moeda girando e o brilho.

Uso: python tools/gerar_sprites.py
Requer Pillow. Grava em site/assets/img/.

- moeda.png: folha com 8 quadros de 16x16 (ampliados 4x) de uma volta completa.
  O CSS troca o quadro com steps(8), como num sprite de video game.
- brilho.png: estrela de 4 pontas que pisca em volta do PRESS START.
"""
import math
from pathlib import Path

from PIL import Image

DESTINO = Path(__file__).resolve().parent.parent / "site" / "assets" / "img"
ESCALA = 4
LADO = 16
QUADROS = 8

CONTORNO = (90, 45, 0, 255)
OURO = (248, 184, 0, 255)
CLARO = (255, 236, 140, 255)
SOMBRA = (200, 120, 0, 255)
VERSO = (226, 150, 0, 255)


def quadro_moeda(angulo):
    img = Image.new("RGBA", (LADO, LADO), (0, 0, 0, 0))
    px = img.load()
    rx = max(2.2, 7.4 * abs(math.cos(angulo)))
    ry = 7.4
    frente = math.cos(angulo) >= 0
    cx = cy = LADO / 2

    def dentro(x, y):
        return ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1

    for y in range(LADO):
        for x in range(LADO):
            if not dentro(x, y):
                continue
            borda = any(not dentro(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            if borda:
                px[x, y] = CONTORNO
                continue
            rel = (x + 0.5 - cx) / rx  # -1 (esquerda) a 1 (direita)
            if rel < -0.45:
                cor = CLARO
            elif rel > 0.5:
                cor = SOMBRA
            else:
                cor = OURO if frente else VERSO
            px[x, y] = cor

    # o risco no meio da moeda, só quando ela está de frente o bastante
    if rx >= 4:
        for y in range(4, 12):
            px[int(cx) - 1, y] = SOMBRA
            px[int(cx), y] = CLARO if frente else OURO
    return img


def moeda():
    folha = Image.new("RGBA", (LADO * QUADROS, LADO), (0, 0, 0, 0))
    for i in range(QUADROS):
        folha.paste(quadro_moeda(i * 2 * math.pi / QUADROS), (i * LADO, 0))
    folha = folha.resize((folha.width * ESCALA, folha.height * ESCALA), Image.NEAREST)
    folha.save(DESTINO / "moeda.png", optimize=True)
    print(f"moeda.png {folha.size}")


def brilho():
    tam = 11
    img = Image.new("RGBA", (tam, tam), (0, 0, 0, 0))
    px = img.load()
    c = tam // 2
    branco, amarelo, ouro = (255, 255, 255, 255), (255, 246, 170, 255), (255, 210, 60, 255)
    for d in range(c + 1):
        cor = branco if d <= 1 else amarelo if d <= 3 else ouro
        for x, y in ((c + d, c), (c - d, c), (c, c + d), (c, c - d)):
            px[x, y] = cor
    for dx, dy in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
        px[c + dx, c + dy] = amarelo
    img = img.resize((tam * ESCALA, tam * ESCALA), Image.NEAREST)
    img.save(DESTINO / "brilho.png", optimize=True)
    print(f"brilho.png {img.size}")


if __name__ == "__main__":
    DESTINO.mkdir(parents=True, exist_ok=True)
    moeda()
    brilho()

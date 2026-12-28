#!/usr/bin/env python3
"""Gera as imagens da tela de configurações a partir das artes em assets/bip6.s/forms.

Uso: python3 tools/make_settings_assets.py   (precisa de Pillow e numpy)
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1] / "assets" / "bip6.s"
FORMS = ROOT / "forms"
DEST = ROOT / "settings"
NAMES = [
    "heatblast", "wildmutt", "diamondhead", "xlr8", "greymatter",
    "fourarms", "stinkfly", "ripjaws", "upgrade", "ghostfreak",
]
SYMBOL_BOX = (32, 0, 358, 450)  # área do losango e da ampulheta na arte 390 x 450
TILE = (118, 163)
TILE_TOUCH = (124, 86)
ROW = (366, 88)
PIP = (16, 22)
SCALE = 4
OFF_FACE = np.array([30, 30, 30], dtype=np.float32)
OFF_ALIEN = np.array([125, 121, 122], dtype=np.float32)


def polygon_mask(size, points):
    """Máscara suavizada; os pontos vão de 0 a 1."""
    big = Image.new("L", (size[0] * SCALE, size[1] * SCALE), 0)
    ImageDraw.Draw(big).polygon([(x * big.width, y * big.height) for x, y in points], fill=255)
    return big.resize(size, Image.LANCZOS)


def diamond(size, inset=0.0):
    return polygon_mask(size, [(0.5, inset), (1 - inset, 0.5), (0.5, 1 - inset), (inset, 0.5)])


def symbol(name):
    return Image.open(FORMS / f"{name}.png").convert("RGB").crop(SYMBOL_BOX)


def switched_off(image):
    """Losango apagado: face quase preta e alien em cinza."""
    green = np.asarray(image, dtype=np.float32)[:, :, 1:2]
    alien = np.clip(1 - green / 190, 0, 1)
    face = np.asarray(diamond(image.size, 0.08), dtype=np.float32)[:, :, None] / 255
    color = (OFF_FACE * (1 - alien) + OFF_ALIEN * alien) * face
    return Image.fromarray(color.astype(np.uint8))


def save(image, name, mask=None):
    image = image.convert("RGBA")
    if mask:
        image.putalpha(mask)
    image.save(DEST / f"{name}.png", optimize=True)


def main():
    DEST.mkdir(parents=True, exist_ok=True)
    for name in NAMES:
        art = symbol(name)
        save(art.resize(TILE, Image.LANCZOS), f"{name}_on", diamond(TILE))
        save(switched_off(art).resize(TILE, Image.LANCZOS), f"{name}_off", diamond(TILE))

    logo = (42, 58)
    hourglass = polygon_mask(logo, [(0, 0), (1, 0), (0.6, 0.5), (1, 1), (0, 1), (0.4, 0.5)])
    save(symbol("standby").resize(logo, Image.LANCZOS), "logo", hourglass)

    save(Image.new("RGB", PIP, (74, 238, 39)), "pip_on", diamond(PIP))
    save(Image.new("RGB", PIP, (72, 70, 71)), "pip_off", diamond(PIP))

    # Camadas de toque: ficam por cima do conteúdo e só aparecem ao pressionar.
    save(Image.new("RGBA", ROW), "row_touch")
    save(Image.new("RGBA", TILE_TOUCH), "tile_touch")
    big = Image.new("L", (ROW[0] * SCALE, ROW[1] * SCALE), 0)
    ImageDraw.Draw(big).rounded_rectangle((0, 0, big.width - 1, big.height - 1), 12 * SCALE, fill=48)
    save(Image.new("RGB", ROW, (74, 238, 39)), "row_press", big.resize(ROW, Image.LANCZOS))


if __name__ == "__main__":
    main()

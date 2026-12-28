#!/usr/bin/env python3
"""Baixa as artes dos aliens e gera as imagens do Omnitrix Recalibrado para o Bip 6.

Mostrador redondo preto e verde; na escolha, o alien é um holograma projetado por um disco de luz.

Uso:
    python3 tools/make_recalibrated_assets.py
    python3 tools/make_recalibrated_assets.py --source /pasta/com/as/artes
"""
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
import argparse
import urllib.request

import numpy as np
from PIL import Image, ImageFilter

from download_assets import BG, SYMBOL_HALF_H, SYMBOL_HALF_W, _lerp_stops, to_palette
from make_settings_assets import DEST as SETTINGS, TILE, save as save_setting

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "assets" / "bip6.s" / "recalibrated"
SOURCE = (
    "https://raw.githubusercontent.com/MrPowerUp82/omnitrix-tizen-wearable/"
    "0312f638f51b08ce09aab5f685aaaf4b4fb801dd/imgs/"
)
NAMES = [
    "swampfire", "echoecho", "humungousaur", "jetray", "bigchill",
    "chromastone", "brainstorm", "spidermonkey", "goop", "alienx",
]
SCREEN = (390, 450)
RADIUS = 194.0
SCALE = 3
MORPH_FRAMES = 7
TRANSITION_FRAMES = 16  # do Protótipo azul (0) ao Recalibrado azul (15)
ALIEN_BOX = (250, 262)
RIM = 12.0  # aro escuro em volta da face
NECK = 24.0  # meia largura da ampulheta no centro
SLOPE = 1.25  # quanto maior, maiores os triângulos pretos laterais

GREEN = ((58, 240, 92), (22, 196, 58))  # centro e borda da face
BLUE = ((96, 190, 255), (22, 96, 236))
RED = ((250, 62, 52), (196, 24, 24))
HOLOGRAM = ((0, 40, 16), (70, 205, 100))  # do preto ao branco da arte original
TILE_HOLOGRAM = ((0, 34, 12), (18, 146, 50))
FLOOR = 362.0  # altura do disco de luz em que o alien pisa
RISE = (0.62, 0.24)  # quanto do alien ainda está abaixo do disco em cada quadro da subida
OFF_FACE = (30, 30, 30)
OFF_ALIEN = ((62, 60, 61), (150, 146, 147))


def smooth(distance):
    return np.clip(distance + 0.5, 0.0, 1.0)[..., None]


def dial(size=SCREEN, radius=RADIUS, colors=GREEN, opening=0.0, badge=False):
    """Face redonda sobre preto. opening: 0 é a ampulheta, 1 é a face toda acesa."""
    width, height = size[0] * SCALE, size[1] * SCALE
    yy, xx = np.mgrid[0:height, 0:width].astype(np.float32)
    ax = np.abs(xx - (width - 1) / 2) / SCALE
    ay = np.abs(yy - (height - 1) / 2) / SCALE
    distance = np.hypot(ax, ay)
    unit = radius / RADIUS
    rim = RIM * unit
    face_radius = radius - rim

    center, edge = (np.array(c, dtype=np.float32) for c in colors)
    t = np.clip(distance / face_radius, 0, 1)[..., None] ** 1.6
    face = center * (1 - t) + edge * t
    # Sombra interna junto ao aro, para dar profundidade.
    face *= 1 - 0.55 * np.clip(1 - (face_radius - distance) / (16 * unit), 0, 1)[..., None] ** 2

    # Triângulos pretos à esquerda e à direita; ao abrir, recuam até sair da face.
    neck = NECK * unit + (face_radius - NECK * unit) * opening
    side = (neck + ay / SLOPE - ax) / np.hypot(1, 1 / SLOPE)
    lit = smooth(side * SCALE)
    image = face * lit

    # O aro acompanha a cor da face, bem escuro. No modo transformado ele acende,
    # como o símbolo no peito dos aliens.
    ring = np.array(colors[0] if badge else colors[1], dtype=np.float32) * (1.0 if badge else 0.26)
    in_face = smooth((face_radius - (6 * unit if badge else 0) - distance) * SCALE)
    in_ring = smooth((radius - distance) * SCALE)
    gap = smooth((face_radius - distance) * SCALE)
    image = image * in_face + ring * (in_ring * (1 - gap))
    result = Image.fromarray(np.clip(image, 0, 255).astype(np.uint8))
    return result.resize(size, Image.Resampling.LANCZOS)


def transition(t):
    """Quadro da recalibração: 0 é o Protótipo e 1 é o Recalibrado, os dois em azul."""
    width, height = SCREEN[0] * SCALE, SCREEN[1] * SCALE
    yy, xx = np.mgrid[0:height, 0:width].astype(np.float32)
    ax = np.abs(xx - (width - 1) / 2) / SCALE
    ay = np.abs(yy - (height - 1) / 2) / SCALE
    distance = np.hypot(ax, ay)
    face_radius = RADIUS - RIM

    # As laterais giram de uma ampulheta para a outra.
    proto_neck = 34.0
    neck = proto_neck * (1 - t) + NECK * t
    slope = (SYMBOL_HALF_W - proto_neck) / SYMBOL_HALF_H * (1 - t) + t / SLOPE
    side = (neck + slope * ay - ax) / np.hypot(1, slope)
    # Topo e base retos se curvam até seguir o círculo.
    cap = (SYMBOL_HALF_H - ay) * (1 - t) + (face_radius - distance) * t
    inside = np.minimum(side, cap)

    center, edge = (np.array(c, dtype=np.float32) for c in BLUE)
    shade = np.clip(ay / SYMBOL_HALF_H * (1 - t) + np.clip(distance / face_radius, 0, 1) ** 1.6 * t, 0, 1)
    face = center * (1 - shade[..., None]) + edge * shade[..., None]
    shadow = np.clip(1 - (face_radius - distance) / 16, 0, 1)[..., None] ** 2
    face *= 1 - 0.55 * t * shadow

    # O bisel do Protótipo afina até sumir.
    rim = 19.0 * (1 - t)
    if rim > 0.5:
        bevel = _lerp_stops(np.clip(inside / rim, 0, 1), [
            (0.00, (0, 1, 3)), (0.45, (1, 16, 38)), (0.92, (8, 40, 92)), (1.00, (1, 11, 27)),
        ])
        lit = smooth((inside - rim) * SCALE)
        face = face * lit + bevel * (1 - lit)

    # A carcaça cinza escurece enquanto o aro se fecha de fora para dentro.
    base = np.array(BG, dtype=np.float32) * (1 - t) * np.ones_like(face)
    ring_outer = RADIUS + (1 - t) * 116
    ring = smooth((ring_outer - distance) * SCALE) * smooth((distance - ring_outer + RIM) * SCALE)
    base = base * (1 - ring) + edge * (0.26 + 0.74 * np.sin(np.pi * t)) * ring

    symbol = smooth(inside * SCALE)
    image = face * symbol + base * (1 - symbol)
    result = Image.fromarray(np.clip(image, 0, 255).astype(np.uint8))
    return result.resize(SCREEN, Image.Resampling.LANCZOS)


def tint(art, colors):
    """Troca a escala de cinza da arte por uma rampa entre duas cores."""
    gray = np.asarray(art.convert("L"), dtype=np.float32)[..., None] / 255
    dark, light = (np.array(c, dtype=np.float32) for c in colors)
    result = Image.fromarray((dark * (1 - gray) + light * gray).astype(np.uint8)).convert("RGBA")
    result.putalpha(art.getchannel("A"))
    return result


def fit(art, box):
    factor = min(box[0] / art.width, box[1] / art.height)
    return art.resize((round(art.width * factor), round(art.height * factor)), Image.Resampling.LANCZOS)


def place(canvas, art):
    canvas = canvas.convert("RGBA")
    canvas.alpha_composite(art, ((canvas.width - art.width) // 2, (canvas.height - art.height) // 2))
    return canvas.convert("RGB")


def smoothstep(start, end, value):
    t = np.clip((value - start) / (end - start), 0, 1)
    return t * t * (3 - 2 * t)


def hologram(art=None, sunk=0.0, power=1.0, opening=1.0):
    """Face escura com um feixe que sai do disco de luz e, se houver, o alien projetado.

    sunk: parte do alien ainda abaixo do disco. power: força da luz.
    opening: abertura dos triângulos; com power menor que 1, a face clareia até a do standby.
    """
    width, height = SCREEN
    yy, xx = np.mgrid[0:height, 0:width].astype(np.float32)
    ax = np.abs(xx - (width - 1) / 2)
    inside = np.clip(RADIUS - RIM - np.hypot(ax, yy - (height - 1) / 2), 0, 1)[..., None]
    lit = np.asarray(dial(opening=opening), dtype=np.float32)
    # O que os triângulos ainda cobrem fica sem luz.
    neck = NECK + (RADIUS - RIM - NECK) * opening
    face = inside * smooth((neck + np.abs(yy - (height - 1) / 2) / SLOPE - ax) / np.hypot(1, 1 / SLOPE))
    glow = min(power, 1.0)

    dark = (0.42 + 0.20 * smoothstep(60, 420, yy))[..., None]
    image = lit * (1 - face) + lit * face * (1 - glow * (1 - dark))

    up = np.clip((FLOOR - yy) / 300, 0, 1)
    beam = (1 - smoothstep(0.55, 1.0, ax / (62 + up * 92))) * (yy < FLOOR) * (1 - up) ** 0.9
    ellipse = np.hypot(ax / 96, (yy - FLOOR) / 20)
    halo = np.exp(-(np.maximum(ellipse - 1, 0) / 1.1) ** 2)
    image += face * ((beam * 0.80 + halo * 0.55) * power)[..., None] * np.array([70, 190, 95], np.float32)
    ring = np.exp(-(((ellipse - 1) / 0.10) ** 2))
    core = np.clip((1 - smoothstep(0.72, 1.0, ellipse)) * 0.75 + ring * 0.9, 0, 1)[..., None]
    core = np.clip(core * 0.85 * power, 0, 1) * face
    image = image * (1 - core) + core * np.array([205, 255, 205], np.float32)

    if art:
        layer = Image.new("RGBA", SCREEN)
        alien = tint(fit(art, ALIEN_BOX), HOLOGRAM)
        visible = round(alien.height * (1 - sunk))
        top = round(FLOOR) + 4 - visible
        layer.alpha_composite(alien.crop((0, 0, alien.width, visible)), ((width - alien.width) // 2, top))
        pixels = np.asarray(layer, dtype=np.float32)
        alpha = pixels[..., 3:] / 255
        under = smoothstep(150, FLOOR, yy)[..., None]  # iluminado de baixo para cima
        body = pixels[..., :3] * (0.85 + 0.35 * under) + under * np.array([25, 75, 35], np.float32)
        body *= np.where(yy.astype(int) % 4 == 0, 0.87, 1.0)[..., None]  # linhas do holograma
        blur = layer.getchannel("A").filter(ImageFilter.GaussianBlur(5))
        outline = np.asarray(blur, dtype=np.float32)[..., None] / 255 * (1 - alpha)
        image += outline * face * np.array([60, 150, 75], np.float32)
        image = image * (1 - alpha * 0.93) + body * alpha * 0.93
    return Image.fromarray(np.clip(image, 0, 255).astype(np.uint8))


def alien_frames(art):
    """O alien inteiro e os quadros em que ele sobe do disco."""
    return [to_palette(hologram(art, sunk)) for sunk in (0.0, *RISE)]


def circle_mask(size, radius):
    yy, xx = np.mgrid[0:size[1], 0:size[0]]
    distance = np.hypot(xx - (size[0] - 1) / 2, yy - (size[1] - 1) / 2)
    return Image.fromarray((np.clip(radius - distance + 0.5, 0, 1) * 255).astype(np.uint8))


def load(name, source):
    if source:
        payload = (source / f"{name}.png").read_bytes()
    else:
        with urllib.request.urlopen(f"{SOURCE}{name}.png", timeout=5) as response:
            payload = response.read()
    art = Image.open(BytesIO(payload)).convert("RGBA")
    return art.crop(art.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, help="usa artes locais em vez de baixar")
    args = parser.parse_args()
    with ThreadPoolExecutor(len(NAMES)) as pool:
        arts = list(pool.map(lambda name: load(name, args.source), NAMES))
    DEST.mkdir(parents=True, exist_ok=True)
    SETTINGS.mkdir(parents=True, exist_ok=True)

    def write(image, name):
        (image if image.mode == "P" else to_palette(image)).save(DEST / f"{name}.png", optimize=True)

    write(dial(), "standby")
    write(dial(badge=True), "active")
    write(dial(colors=RED), "recharge")
    for n in range(1, MORPH_FRAMES + 1):
        t = n / (MORPH_FRAMES + 1)
        write(hologram(power=t * t, opening=t), f"morph_{n}")
    write(hologram(), "core")
    write(hologram(power=1.7), "core_flash")

    steps = [n / (TRANSITION_FRAMES - 1) for n in range(TRANSITION_FRAMES)]
    with ProcessPoolExecutor(4) as pool:
        for n, frame in enumerate(pool.map(transition, steps)):
            write(frame, f"transition_{n}")
        for name, frames in zip(NAMES, pool.map(alien_frames, arts)):
            for suffix, frame in zip(("", "_rise_1", "_rise_2"), frames):
                write(frame, f"{name}{suffix}")

    tile_radius = 51.0
    tile_face = dial(TILE, tile_radius, opening=1.0)
    tile_off = Image.composite(
        Image.new("RGB", TILE, OFF_FACE), Image.new("RGB", TILE), circle_mask(TILE, tile_radius - 4)
    )
    tile_mask = circle_mask(TILE, tile_radius)
    for name, art in zip(NAMES, arts):
        small = fit(art, (72, 76))
        save_setting(place(tile_face, tint(small, TILE_HOLOGRAM)), f"{name}_on", tile_mask)
        save_setting(place(tile_off, tint(small, OFF_ALIEN)), f"{name}_off", tile_mask)

    logo = (58, 58)
    save_setting(dial(logo, 29.0, badge=True), "logo_recalibrated", circle_mask(logo, 29.0))
    print(f"Imagens em {DEST} e {SETTINGS}")


if __name__ == "__main__":
    main()

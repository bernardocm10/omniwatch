"""Gera moldes placeholder da skin em assets/bip6.s/skin/.

Cada fundo (390x450) mostra, em linhas tracejadas, onde o app coloca a forma,
os textos e a área de toque, com as coordenadas. Use como guia para exportar suas artes.
As posições aqui devem bater com config/skin.js.

Uso: python3 tools/make_skin_placeholders.py [--force]
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIN = os.path.join(ROOT, 'assets', 'bip6.s', 'skin')
W, H = 390, 450
FORCE = '--force' in sys.argv
GUIDE = (90, 90, 90, 255)
LABEL = (130, 130, 130, 255)


def font(size):
    for path in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/TTF/DejaVuSans.ttf'):
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def save(img, name):
    path = os.path.join(SKIN, name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if os.path.exists(path) and not FORCE:
        print('mantido  ', os.path.relpath(path, ROOT))
        return
    img.save(path)
    print('criado   ', os.path.relpath(path, ROOT))


def dashed_rect(d, box, color=GUIDE, dash=8):
    x, y, w, h = box
    for i in range(x, x + w, dash * 2):
        d.line((i, y, min(i + dash, x + w), y), fill=color)
        d.line((i, y + h, min(i + dash, x + w), y + h), fill=color)
    for j in range(y, y + h, dash * 2):
        d.line((x, j, x, min(j + dash, y + h)), fill=color)
        d.line((x + w, j, x + w, min(j + dash, y + h)), fill=color)


def label(d, xy, text, size=13, color=LABEL):
    d.text(xy, text, font=font(size), fill=color)


def base(title):
    img = Image.new('RGBA', (W, H), (8, 8, 8, 255))
    d = ImageDraw.Draw(img)
    # cantos arredondados do Bip 6 (raio 86)
    d.rounded_rectangle((0, 0, W - 1, H - 1), radius=86, outline=(40, 40, 40, 255), width=2)
    label(d, (120, 445 - 18), f'{title} 390x450', 12, (70, 70, 70, 255))
    return img, d


def area(d, box, name):
    dashed_rect(d, box)
    label(d, (box[0] + 4, box[1] + 2), f'{name} {box[2]}x{box[3]} @{box[0]},{box[1]}', 11)


def ring(d, cx, cy, r, color, width=3):
    d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=color, width=width)


# tela inicial
for name, accent, title in (
    ('home_bg.png', (57, 255, 106, 255), 'home_bg'),
    ('home_recharge_bg.png', (255, 59, 59, 255), 'home_recharge_bg'),
):
    img, d = base(title)
    ring(d, 195, 225, 118, accent, 6)
    ring(d, 195, 225, 80, (60, 60, 60, 255), 2)
    area(d, (75, 105, 240, 240), 'toque')
    area(d, (0, 380, 390, 36), 'status')
    label(d, (120, 30), 'arraste p/ cima: Ajustes', 12)
    save(img, name)

# seletor
img, d = base('selector_bg')
ring(d, 195, 200, 128, (57, 255, 106, 255), 4)
area(d, (95, 100, 200, 200), 'forma')
label(d, (110, 30), '‹ arraste para os lados ›', 12)
area(d, (20, 340, 350, 40), 'nome')
area(d, (0, 380, 390, 28), 'contador')
area(d, (0, 412, 390, 28), 'dica')
save(img, 'selector_bg.png')

# transformado
img, d = base('active_bg')
ring(d, 195, 190, 140, (40, 40, 40, 255), 2)
label(d, (150, 40), 'anel de contagem r=132', 11)
area(d, (95, 90, 200, 200), 'forma')
area(d, (20, 334, 350, 38), 'nome')
area(d, (0, 380, 390, 36), 'contagem')
label(d, (100, 420), 'toque duplo: destransformar', 11)
save(img, 'active_bg.png')

# animação de transformação: anel que cresce e clarão
FRAMES = 8
for i in range(FRAMES):
    t = (i + 1) / FRAMES
    img = Image.new('RGBA', (W, H), (0, 0, 0, 255))
    d = ImageDraw.Draw(img)
    r = int(20 + t * 300)
    glow = int(40 + t * 215)
    d.ellipse((195 - r, 200 - r, 195 + r, 200 + r), fill=(0, glow // 3, 0, 255), outline=(57, 255, 106, 255), width=10)
    label(d, (130, 420), f'frame_{i:02d}.png', 14, (200, 200, 200, 255))
    save(img, f'transform/frame_{i:02d}.png')

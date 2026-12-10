"""Gera imagens placeholder (círculos numerados) e o ícone do app.

Uso: python3 tools/make_placeholders.py
Não sobrescreve imagens que já existem; use --force para regenerar.
"""
import colorsys
import os
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, 'assets', 'bip6.s')
FORMS_DIR = os.path.join(ASSETS, 'forms')
COUNT = 10
SIZE = 200
FORCE = '--force' in sys.argv


def font(size):
    for path in (
        '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
        '/usr/share/fonts/TTF/DejaVuSans-Bold.ttf',
    ):
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def save(img, path):
    if os.path.exists(path) and not FORCE:
        print('mantido  ', os.path.relpath(path, ROOT))
        return
    img.save(path)
    print('criado   ', os.path.relpath(path, ROOT))


def placeholder(n):
    r, g, b = colorsys.hsv_to_rgb((n - 1) / COUNT, 0.65, 0.95)
    color = (int(r * 255), int(g * 255), int(b * 255), 255)
    img = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse((4, 4, SIZE - 4, SIZE - 4), fill=(20, 20, 20, 255), outline=color, width=8)
    text = str(n)
    f = font(84)
    box = d.textbbox((0, 0), text, font=f)
    d.text(((SIZE - (box[2] - box[0])) / 2 - box[0], (SIZE - (box[3] - box[1])) / 2 - box[1] - 14),
           text, font=f, fill=color)
    small = font(20)
    label = 'FORMA'
    box = d.textbbox((0, 0), label, font=small)
    d.text(((SIZE - (box[2] - box[0])) / 2 - box[0], 138), label, font=small, fill=(200, 200, 200, 255))
    return img


def icon():
    s = 124
    img = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    green = (57, 255, 106, 255)
    d.ellipse((0, 0, s - 1, s - 1), fill=(15, 74, 31, 255))
    for i in range(6):
        start = i * 60 + 6
        d.arc((6, 6, s - 7, s - 7), start, start + 48, fill=green, width=7)
    d.ellipse((s * 0.22, s * 0.22, s * 0.78, s * 0.78), fill=(0, 0, 0, 255))
    d.ellipse((s * 0.36, s * 0.36, s * 0.64, s * 0.64), fill=green)
    return img


os.makedirs(FORMS_DIR, exist_ok=True)
for n in range(1, COUNT + 1):
    save(placeholder(n), os.path.join(FORMS_DIR, f'f{n:02d}.png'))
save(icon(), os.path.join(ASSETS, 'icon.png'))

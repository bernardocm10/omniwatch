#!/usr/bin/env python3
"""Baixa as silhuetas do Omnitrix e compõe o mostrador completo para o Bip 6.

Cada imagem é o losango verde com a silhueta do alien sobre um fundo cinza liso,
sem aro circular em volta.

Uso:
    python3 -m pip install Pillow numpy
    python3 tools/download_assets.py

Para testar uma arte local:
    python3 tools/download_assets.py --input /caminho/alien.png --output preview.png
"""
from __future__ import annotations

from collections import deque
from io import BytesIO
from pathlib import Path
import argparse
import sys
import time
import urllib.error
import urllib.request

from PIL import Image, ImageOps
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "assets" / "bip6.s" / "forms"
SCREEN_SIZE = (390, 450)
BG = (103, 100, 101)
FACE_TOP = 30
FACE_SIZE = 390
SYMBOL_HALF_W = 163.5
SYMBOL_HALF_H = SCREEN_SIZE[1] / 2.0  # encosta no topo e na base da tela
HEADERS = {
    "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 OmniWatch-Bip6/0.7"
}
ASSETS = [
    ("heatblast.png", "https://ben-10-watch.vercel.app/trans/Heatblast.png"),
    ("wildmutt.png", "https://ben-10-watch.vercel.app/trans/Wildmutt.png"),
    ("diamondhead.png", "https://ben-10-watch.vercel.app/trans/Diamondhead.png"),
    ("xlr8.png", "https://ben-10-watch.vercel.app/trans/XLR8.png"),
    ("greymatter.png", "https://ben-10-watch.vercel.app/trans/Greymatter.png"),
    ("fourarms.png", "https://ben-10-watch.vercel.app/trans/Fourarms.png"),
    ("stinkfly.png", "https://ben-10-watch.vercel.app/trans/Stingfly.png"),
    ("ripjaws.png", "https://ben-10-watch.vercel.app/trans/Ripjaws.png"),
    ("upgrade.png", "https://ben-10-watch.vercel.app/trans/Upgrade.png"),
    ("ghostfreak.png", "https://ben-10-watch.vercel.app/trans/Ghostfreak.png"),
]


def _central_square(image: Image.Image) -> Image.Image:
    image = ImageOps.exif_transpose(image).convert("RGBA")
    side = min(image.width, image.height)
    left = (image.width - side) // 2
    top = (image.height - side) // 2
    return image.crop((left, top, left + side, top + side))


def _components(mask: np.ndarray) -> list[tuple[int, list[int]]]:
    height, width = mask.shape
    seen = bytearray(width * height)
    components: list[tuple[int, list[int]]] = []
    ys, xs = np.where(mask)
    for sy, sx in zip(ys.tolist(), xs.tolist()):
        start = sy * width + sx
        if seen[start]:
            continue
        seen[start] = 1
        queue = deque([start])
        pixels: list[int] = []
        while queue:
            current = queue.popleft()
            pixels.append(current)
            x, y = current % width, current // width
            for ny in range(max(0, y - 1), min(height, y + 2)):
                row = ny * width
                for nx in range(max(0, x - 1), min(width, x + 2)):
                    nxt = row + nx
                    if not seen[nxt] and mask[ny, nx]:
                        seen[nxt] = 1
                        queue.append(nxt)
        components.append((len(pixels), pixels))
    return components


def _extract_alien(source: Image.Image) -> Image.Image:
    """Extrai apenas a silhueta escura dentro do losango da arte de origem."""
    rgba = _central_square(source)
    pixels = np.asarray(rgba, dtype=np.uint8)
    height, width, _ = pixels.shape
    if width < 120 or height < 120:
        raise ValueError(f"imagem de origem pequena demais: {width}x{height}")

    yy, xx = np.mgrid[0:height, 0:width]
    cx = (width - 1) / 2.0
    cy = (height - 1) / 2.0
    diamond_norm = (
        np.abs(xx - cx) / (width * 0.405)
        + np.abs(yy - cy) / (height * 0.465)
    )
    rgb = pixels[:, :, :3].astype(np.int16)
    max_channel = rgb.max(axis=2)
    green_chroma = rgb[:, :, 1] - np.maximum(rgb[:, :, 0], rgb[:, :, 2])
    source_alpha = pixels[:, :, 3]

    dark = (
        (max_channel < 132)
        & (green_chroma < 48)
        & (diamond_norm < 0.91)
        & (source_alpha > 20)
    )
    components = _components(dark)
    if not components:
        raise ValueError("não encontrei a silhueta escura do alien dentro do losango")

    largest = max(area for area, _ in components)
    selected = np.zeros((height, width), dtype=bool)
    for area, indices in components:
        if area < max(2, int(largest * 0.0015)):
            continue
        comp_y = np.fromiter((i // width for i in indices), dtype=np.int32)
        comp_x = np.fromiter((i % width for i in indices), dtype=np.int32)
        comp_cx = float(comp_x.mean())
        comp_cy = float(comp_y.mean())
        center_norm = (
            abs(comp_cx - cx) / (width * 0.405)
            + abs(comp_cy - cy) / (height * 0.465)
        )
        if center_norm <= 0.82:
            selected[comp_y, comp_x] = True

    if selected.sum() < 100:
        raise ValueError("a silhueta extraída ficou pequena demais; confira a arte de origem")

    # Dilatação mínima para manter bordas antialiasadas sem incluir o bevel.
    expanded = selected.copy()
    expanded[1:, :] |= selected[:-1, :]
    expanded[:-1, :] |= selected[1:, :]
    expanded[:, 1:] |= selected[:, :-1]
    expanded[:, :-1] |= selected[:, 1:]
    expanded[1:, 1:] |= selected[:-1, :-1]
    expanded[1:, :-1] |= selected[:-1, 1:]
    expanded[:-1, 1:] |= selected[1:, :-1]
    expanded[:-1, :-1] |= selected[1:, 1:]

    alpha = np.clip((152.0 - max_channel.astype(np.float32)) / 118.0, 0.0, 1.0) * 255.0
    alpha *= source_alpha.astype(np.float32) / 255.0
    alpha *= expanded.astype(np.float32)
    alpha = np.clip(alpha, 0, 255).astype(np.uint8)
    ys, xs = np.where(alpha > 8)
    if len(xs) == 0:
        raise ValueError("não foi possível gerar a máscara da silhueta")

    bbox = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
    cropped_alpha = Image.fromarray(alpha).crop(bbox)
    alien = Image.new("RGBA", cropped_alpha.size, (0, 0, 0, 255))
    alien.putalpha(cropped_alpha)
    return alien


def _render_background() -> Image.Image:
    """Fundo cinza liso, sem aro nem disco em volta do losango."""
    return Image.new("RGBA", SCREEN_SIZE, (*BG, 255))


def _lerp_stops(value: np.ndarray, stops: list[tuple[float, tuple[int, int, int]]]) -> np.ndarray:
    result = np.zeros((*value.shape, 3), dtype=np.float32)
    for i in range(len(stops) - 1):
        start_t, start_color = stops[i]
        end_t, end_color = stops[i + 1]
        local = np.clip((value - start_t) / (end_t - start_t), 0.0, 1.0)[..., None]
        blended = np.asarray(start_color, dtype=np.float32) * (1.0 - local)
        blended += np.asarray(end_color, dtype=np.float32) * local
        region = (value >= start_t) & (value <= end_t if i == len(stops) - 2 else value < end_t)
        result[region] = blended[region]
    result[value < stops[0][0]] = stops[0][1]
    result[value > stops[-1][0]] = stops[-1][1]
    return result


def _render_diamond_layer() -> Image.Image:
    """Losango vertical na proporção do mostrador de referência."""
    scale = 3
    width, height = SCREEN_SIZE[0] * scale, SCREEN_SIZE[1] * scale
    yy, xx = np.mgrid[0:height, 0:width].astype(np.float32)
    cx, cy = (width - 1) / 2.0, (height - 1) / 2.0
    half_w = SYMBOL_HALF_W * scale
    half_h = SYMBOL_HALF_H * scale
    nx = np.abs(xx - cx) / half_w
    ny = np.abs(yy - cy) / half_h
    normalized = nx + ny

    rgba = np.zeros((height, width, 4), dtype=np.uint8)
    inside = normalized <= 1.0
    rim_start = 0.855
    rim = inside & (normalized >= rim_start)
    face = inside & (normalized < rim_start)

    lx = (xx - cx) / half_w
    ly = (yy - cy) / half_h
    rim_t = np.clip((1.0 - normalized) / (1.0 - rim_start), 0.0, 1.0)
    rim_colors = _lerp_stops(rim_t, [
        (0.00, (0, 3, 0)),
        (0.18, (0, 17, 0)),
        (0.45, (1, 38, 2)),
        (0.72, (4, 67, 5)),
        (0.92, (8, 92, 8)),
        (1.00, (2, 27, 1)),
    ])
    bevel_light = np.clip((-lx * 0.42 - ly * 0.55 + 0.2), 0.0, 0.5)
    rim_colors[:, :, 1] += bevel_light * 24
    rim_colors[:, :, 0] += bevel_light * 2
    rgba[rim, :3] = np.clip(rim_colors[rim], 0, 255).astype(np.uint8)
    rgba[rim, 3] = 255

    face_t = np.clip(normalized / rim_start, 0.0, 1.0)
    center = np.array([74.0, 238.0, 39.0], dtype=np.float32)
    edge = np.array([39.0, 202.0, 26.0], dtype=np.float32)
    face_colors = center[None, None, :] * (1.0 - face_t[:, :, None])
    face_colors += edge[None, None, :] * face_t[:, :, None]
    illumination = np.clip((-lx * 0.10 - ly * 0.12 + 0.08), -0.08, 0.14)
    face_colors[:, :, 1] += illumination * 53
    face_colors[:, :, 0] += illumination * 14
    rgba[face, :3] = np.clip(face_colors[face], 0, 255).astype(np.uint8)
    rgba[face, 3] = 255

    layer = Image.fromarray(rgba, "RGBA")
    return layer.resize(SCREEN_SIZE, Image.Resampling.LANCZOS)


def prepare_watch_image(payload: bytes) -> Image.Image:
    """Compõe o mostrador: fundo cinza liso, losango e alien selecionável."""
    with Image.open(BytesIO(payload)) as opened:
        source = ImageOps.exif_transpose(opened).convert("RGBA")

    canvas = _render_background()
    diamond = _render_diamond_layer()
    canvas.alpha_composite(diamond)

    alien = _extract_alien(source)
    max_w = 182
    max_h = 172
    factor = min(max_w / alien.width, max_h / alien.height)
    new_size = (max(1, round(alien.width * factor)), max(1, round(alien.height * factor)))
    alien = alien.resize(new_size, Image.Resampling.LANCZOS)
    position = (
        (SCREEN_SIZE[0] - alien.width) // 2,
        FACE_TOP + (FACE_SIZE - alien.height) // 2,
    )
    canvas.alpha_composite(alien, position)
    return canvas.convert("RGB")


MORPH_FRAMES = 7


def prepare_symbol_image(progress: float = 0.0) -> Image.Image:
    """Símbolo verde sem alien: 0 é a ampulheta do standby, 1 é o losango."""
    scale = 3
    width, height = SCREEN_SIZE[0] * scale, SCREEN_SIZE[1] * scale
    yy, xx = np.mgrid[0:height, 0:width].astype(np.float32)
    half_w, half_h, neck, rim = (v * scale for v in (SYMBOL_HALF_W, SYMBOL_HALF_H, 34.0, 19.0))
    middle = neck + (half_w - neck) * progress  # meia largura no centro
    top = half_w * (1.0 - progress)  # meia largura no topo e na base
    ax, ay = np.abs(xx - (width - 1) / 2.0), np.abs(yy - (height - 1) / 2.0)
    slope = (top - middle) / half_h
    side = (middle + slope * ay - ax) / np.sqrt(1.0 + slope * slope)
    distance = np.minimum(side, half_h - ay)  # distância até a borda mais próxima

    colors = _lerp_stops(np.clip(distance / rim, 0.0, 1.0), [
        (0.00, (0, 3, 0)),
        (0.18, (0, 17, 0)),
        (0.45, (1, 38, 2)),
        (0.72, (4, 67, 5)),
        (0.92, (8, 92, 8)),
        (1.00, (2, 27, 1)),
    ])
    face = distance >= rim
    diamond_shade = (ax / half_w + ay / half_h) / 0.855
    radial = np.clip(ay / half_h * (1.0 - progress) + diamond_shade * progress, 0.0, 1.0)[..., None]
    green = np.array([74.0, 238.0, 39.0]) * (1.0 - radial) + np.array([39.0, 202.0, 26.0]) * radial
    colors[face] = green[face]
    alpha = np.where(distance >= 0, 255, 0)
    rgba = np.dstack([colors, alpha]).round().astype(np.uint8)
    layer = Image.fromarray(rgba).resize(SCREEN_SIZE, Image.Resampling.LANCZOS)
    canvas = _render_background()
    canvas.alpha_composite(layer)
    return canvas.convert("RGB")


def prepare_recharge_image() -> Image.Image:
    """Losango vermelho e vazio, mostrado durante a recarga."""
    red, green, blue, alpha = _render_diamond_layer().split()
    canvas = _render_background()
    canvas.alpha_composite(Image.merge("RGBA", (green, red, blue, alpha)))
    return canvas.convert("RGB")


def prepare_active_image() -> Image.Image:
    """Losango branco e vazio, com borda escura neutra, mostrado na transformação."""
    layer = np.asarray(_render_diamond_layer()).astype(np.float32)
    green = layer[:, :, 1]
    # O verde vai de ~0-100 na borda e passa de 200 no interior.
    white = np.clip((green - 100.0) / 90.0, 0.0, 1.0)
    gray = green * 0.45 * (1.0 - white) + 255.0 * white
    rgba = np.dstack([gray, gray, gray, layer[:, :, 3]]).round().astype(np.uint8)
    canvas = _render_background()
    canvas.alpha_composite(Image.fromarray(rgba))
    return canvas.convert("RGB")


def to_palette(image: Image.Image) -> Image.Image:
    """Reduz a 256 cores. O zeus gera 8 bits por pixel em vez de 16: metade do tamanho no
    relógio e degradês mais fiéis."""
    image = image.convert("RGB")
    palette = image.quantize(256)
    return image.quantize(palette=palette, dither=Image.Dither.FLOYDSTEINBERG)


def _save(image: Image.Image, output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    to_palette(image).save(output_path, format="PNG", optimize=True)
    print(f"OK   {output_path} ({image.width}x{image.height}, {output_path.stat().st_size:,} bytes)")


def _prepare_local(input_path: Path, output_path: Path) -> None:
    image = prepare_watch_image(input_path.read_bytes())
    _save(image, output_path)


def download(filename: str, url: str, skip_existing: bool) -> None:
    destination = DEST / filename
    if destination.exists() and skip_existing:
        print(f"SKIP {filename} (já existe; solicitado por --skip-existing)")
        return

    request = urllib.request.Request(url, headers=HEADERS)
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            payload = response.read()
    except (urllib.error.URLError, TimeoutError) as exc:
        raise RuntimeError(f"falha ao baixar {filename} de {url}: {exc}") from exc

    try:
        image = prepare_watch_image(payload)
        _save(image, destination)
    except Exception as exc:
        raise RuntimeError(f"não foi possível preparar {filename}: {exc}") from exc


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--force", action="store_true", help="compatibilidade; sobrescreve os arquivos (padrão)")
    parser.add_argument("--skip-existing", action="store_true", help="mantém arquivos que já foram preparados")
    parser.add_argument("--input", type=Path, help="processa uma imagem local em vez de baixar as dez artes")
    parser.add_argument("--output", type=Path, default=Path("preview_omnitrix_standby.png"), help="saída de --input")
    args = parser.parse_args()

    if args.input:
        try:
            _prepare_local(args.input, args.output)
            return 0
        except Exception as exc:
            print(f"ERRO {exc}", file=sys.stderr)
            return 1

    DEST.mkdir(parents=True, exist_ok=True)
    _save(prepare_symbol_image(), DEST / "standby.png")
    for n in range(1, MORPH_FRAMES + 1):
        _save(prepare_symbol_image(n / (MORPH_FRAMES + 1)), DEST / f"morph_{n}.png")
    _save(prepare_active_image(), DEST / "active.png")
    _save(prepare_recharge_image(), DEST / "recharge.png")
    failures: list[str] = []
    for filename, url in ASSETS:
        try:
            download(filename, url, args.skip_existing and not args.force)
            time.sleep(0.1)
        except RuntimeError as exc:
            failures.append(str(exc))
            print(f"ERRO {exc}", file=sys.stderr)

    if failures:
        print(f"\n{len(failures)} de {len(ASSETS)} imagens falharam.", file=sys.stderr)
        return 1

    print(f"\nConcluído: {len(ASSETS)} mostradores completos 390x450 em {DEST}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

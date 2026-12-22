#!/usr/bin/env python3
"""
Generator HD tekstur dla gry „WROTA NAWII: Pieśń Popiołu i Bursztynu”.
Tworzy:
- src/assets/gfx/tile_atlas.webp (544x960 px: 12 typów × 4 warianty × 136x80 px, 2x HD)
- src/assets/gfx/paper_grain.webp (256x256 px bezszwowa faktura pergaminu/płótna)
- oraz opcjonalny fallback malarski title_bg.webp jeśli brak tools/gfx/build/title_raw.png
"""

from __future__ import annotations

import math
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

ROOT = Path(__file__).resolve().parents[2]
BUILD_DIR = ROOT / "tools" / "gfx" / "build"
OUT_DIR = ROOT / "src" / "assets" / "gfx"

CELL_W = 136  # 2x (64 + 4)
CELL_H = 80   # 2x (32 + 8)
VARIANTS = 4

TILE_ORDER = [
    "grass",
    "dirt",
    "mud",
    "water_shallow",
    "water_deep",
    "stone_road",
    "moss",
    "village_floor",
    "bridge",
    "wheat",
    "ash",
    "sand",
]


def fbm(h: int, w: int, seed: int, octaves: List[Tuple[float, float]]) -> np.ndarray:
    rng = np.random.default_rng(seed)
    acc = np.zeros((h, w), dtype=np.float32)
    norm = 0.0
    for sigma, weight in octaves:
        n = rng.standard_normal((h, w)).astype(np.float32)
        n = gaussian_filter(n, sigma=sigma, mode="wrap")
        mn, mx = float(n.min()), float(n.max())
        if mx > mn:
            n = (n - mn) / (mx - mn)
        acc += n * weight
        norm += weight
    return acc / max(1e-6, norm)


def worley(h: int, w: int, count: int, seed: int) -> Tuple[np.ndarray, np.ndarray]:
    rng = np.random.default_rng(seed)
    pts_y = rng.uniform(0, h, count).astype(np.float32)
    pts_x = rng.uniform(0, w, count).astype(np.float32)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dy = yy[:, :, None] - pts_y[None, None, :]
    dx = xx[:, :, None] - pts_x[None, None, :]
    # toroidal wrap dla bardziej naturalnego bruku
    dy = np.minimum(np.abs(dy), h - np.abs(dy))
    dx = np.minimum(np.abs(dx), w - np.abs(dx))
    d2 = dx * dx + dy * dy * 2.4  # spłaszczenie izometryczne 2:1
    part = np.partition(d2, 1, axis=2)
    f1 = np.sqrt(part[:, :, 0])
    f2 = np.sqrt(part[:, :, 1])
    edge = np.clip((f2 - f1) / max(1e-3, float(np.percentile(f2 - f1, 80))), 0.0, 1.0)
    cell = f1 / max(1e-3, float(np.max(f1)))
    return cell, edge


def bump_shade(height_map: np.ndarray, strength: float = 1.8) -> np.ndarray:
    gy, gx = np.gradient(height_map)
    # Światło z góry-lewo (-0.65, -0.75)
    shade = -(gx * 0.65 + gy * 0.75) * strength
    return np.clip(1.0 + shade, 0.72, 1.28)


def diamond_mask(h: int, w: int) -> np.ndarray:
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    cx = (w - 1) / 2.0
    cy = (h - 1) / 2.0
    hw = 65.2
    hh = 33.0
    dist = np.abs(xx - cx) / hw + np.abs(yy - cy) / hh
    alpha = np.clip((1.0 - dist) * 26.0, 0.0, 1.0)
    return alpha


def rgb(hex_c: str) -> np.ndarray:
    hex_c = hex_c.lstrip("#")
    return np.array([int(hex_c[i : i + 2], 16) for i in (0, 2, 4)], dtype=np.float32)


def lerp_col(a: np.ndarray, b: np.ndarray, t: np.ndarray) -> np.ndarray:
    return a[None, None, :] * (1.0 - t[:, :, None]) + b[None, None, :] * t[:, :, None]


def render_tile(tile_type: str, variant: int) -> Image.Image:
    seed = (TILE_ORDER.index(tile_type) + 1) * 911 + variant * 137 + 42
    rng = np.random.default_rng(seed)
    n_lo = fbm(CELL_H, CELL_W, seed, [(9.0, 0.65), (4.0, 0.35)])
    n_hi = fbm(CELL_H, CELL_W, seed + 17, [(2.0, 0.5), (0.85, 0.5)])
    yy, xx = np.mgrid[0:CELL_H, 0:CELL_W].astype(np.float32)
    grad = np.clip((xx / CELL_W) * 0.45 + (yy / CELL_H) * 0.55, 0.0, 1.0)

    palettes: Dict[str, Tuple[str, str, str]] = {
        "grass": ("#6c8f43", "#49652f", "#2f471e"),
        "dirt": ("#997850", "#755a3b", "#543f28"),
        "mud": ("#5c4d3a", "#423628", "#2d241a"),
        "water_shallow": ("#4d96a6", "#317080", "#1f4e5c"),
        "water_deep": ("#285d73", "#194152", "#0f2836"),
        "stone_road": ("#9c9485", "#766f62", "#4f4a40"),
        "moss": ("#4d7040", "#334f2b", "#20361d"),
        "village_floor": ("#856a49", "#655036", "#483724"),
        "bridge": ("#946840", "#704b2c", "#472d18"),
        "wheat": ("#c9b14e", "#9e8633", "#6d5a1e"),
        "ash": ("#615c56", "#433f3b", "#2c2926"),
        "sand": ("#ebd49b", "#cfaF6f", "#a68548"),
    }

    c_hi, c_mid, c_lo = map(rgb, palettes[tile_type])
    t_base = np.clip(n_lo * 0.72 + (1.0 - grad) * 0.35 - 0.05, 0.0, 1.0)
    img = np.where(
        t_base[:, :, None] > 0.5,
        lerp_col(c_mid, c_hi, (t_base - 0.5) * 2.0),
        lerp_col(c_lo, c_mid, t_base * 2.0),
    )

    # Specyficzna algorytmiczna faktura dla każdego terenu
    if tile_type in ("grass", "moss"):
        shade = bump_shade(n_lo * 0.7 + n_hi * 0.3, 2.2)
        img *= shade[:, :, None]
        if tile_type == "moss":
            _, edge = worley(CELL_H, CELL_W, 28, seed + 5)
            img = lerp_col(img * 0.84, img * 1.12, edge)
    elif tile_type in ("dirt", "village_floor"):
        shade = bump_shade(n_lo * 0.5 + n_hi * 0.5, 3.0)
        img *= shade[:, :, None]
    elif tile_type == "mud":
        # Lśniące kałuże
        puddle = np.clip((n_lo - 0.54) * 5.2, 0.0, 1.0)
        puddle_col = rgb("#324a54")
        img = lerp_col(img * bump_shade(n_hi, 2.4)[:, :, None], puddle_col, puddle * 0.65)
        glint = np.clip((n_hi - 0.76) * 4.0, 0.0, 1.0) * puddle
        img += glint[:, :, None] * 60.0
    elif tile_type in ("water_shallow", "water_deep"):
        cell, edge = worley(CELL_H, CELL_W, 26 if tile_type == "water_shallow" else 18, seed + 29)
        caustic = np.clip(1.0 - edge * 2.4, 0.0, 1.0) ** 2.2
        c_col = rgb("#b8f0fa") if tile_type == "water_shallow" else rgb("#6ec4db")
        img = img * (0.88 + cell[:, :, None] * 0.22)
        img = lerp_col(img, c_col, caustic * (0.36 if tile_type == "water_shallow" else 0.24))
    elif tile_type == "stone_road":
        cell, edge = worley(CELL_H, CELL_W, 22, seed + 41)
        mortar = np.clip((0.18 - edge) / 0.18, 0.0, 1.0)
        stone_h = np.clip(edge * 1.35, 0.0, 1.0) * 0.75 + n_hi * 0.25
        shade = bump_shade(stone_h, 4.6)
        img = img * shade[:, :, None]
        # Lekki mech w fugach
        moss_mask = mortar * np.clip((n_lo - 0.48) * 3.0, 0.0, 1.0)
        img = lerp_col(img, rgb("#363128"), mortar * 0.78)
        img = lerp_col(img, rgb("#4e6935"), moss_mask * 0.65)
    elif tile_type == "bridge":
        # Deski dębowe z realistycznymi słojami drewna
        plank_pos = (xx / 18.0) % 1.0
        gap = np.clip((0.08 - np.minimum(plank_pos, 1.0 - plank_pos)) / 0.08, 0.0, 1.0)
        plank_id = np.floor(xx / 18.0)
        grain = 0.5 + 0.5 * np.sin((yy * 0.28 + n_lo * 10.0 + plank_id * 2.1))
        plank_var = 0.88 + 0.22 * ((np.sin(plank_id * 12.9898 + seed) * 43758.5453) % 1.0)
        img = img * plank_var[:, :, None] * (0.86 + grain[:, :, None] * 0.24)
        img = lerp_col(img, rgb("#29180c"), gap * 0.88)
    elif tile_type == "wheat":
        stalk = np.clip(np.sin(xx * 0.85 + n_lo * 5.0) * 0.5 + 0.5, 0.0, 1.0)
        img = img * (0.82 + stalk[:, :, None] * 0.34)
    elif tile_type == "ash":
        _, edge = worley(CELL_H, CELL_W, 16, seed + 61)
        crack = np.clip((0.12 - edge) / 0.12, 0.0, 1.0)
        img = img * bump_shade(n_hi, 3.0)[:, :, None]
        img = lerp_col(img, rgb("#1c1917"), crack * 0.82)
        if variant == 0:
            ember = crack * np.clip((n_lo - 0.66) * 5.0, 0.0, 1.0)
            img = lerp_col(img, rgb("#ff7a29"), ember * 0.85)
    elif tile_type == "sand":
        ripple = 0.5 + 0.5 * np.sin(yy * 0.38 + xx * 0.12 + n_lo * 4.5)
        img = img * (0.9 + ripple[:, :, None] * 0.16)
        sparkle = np.clip((n_hi - 0.86) * 6.0, 0.0, 1.0)
        img += sparkle[:, :, None] * 42.0

    # Delikatne przyciemnienie krawędzi rombu dla głębi
    mask = diamond_mask(CELL_H, CELL_W)
    border_ao = np.clip(0.84 + mask * 0.16, 0.84, 1.0)
    img *= border_ao[:, :, None]

    rgba = np.zeros((CELL_H, CELL_W, 4), dtype=np.uint8)
    rgba[:, :, :3] = np.clip(img, 0, 255).astype(np.uint8)
    rgba[:, :, 3] = np.clip(mask * 255.0, 0, 255).astype(np.uint8)
    pil = Image.fromarray(rgba, mode="RGBA")
    draw = ImageDraw.Draw(pil, "RGBA")

    # Ręczne mikro-detale w obrębie rombu
    cx, cy = CELL_W // 2, CELL_H // 2
    def inside(px: float, py: float) -> bool:
        return abs(px - cx) / 58.0 + abs(py - cy) / 28.0 < 1.0

    if tile_type in ("grass", "moss"):
        b_cols = [(134, 168, 78, 175), (96, 134, 54, 170), (54, 80, 32, 165)] if tile_type == "grass" else [(96, 146, 76, 170), (62, 102, 54, 165)]
        for _ in range(34):
            px = rng.uniform(14, CELL_W - 14)
            py = rng.uniform(14, CELL_H - 12)
            if not inside(px, py):
                continue
            col = b_cols[int(rng.integers(0, len(b_cols)))]
            dx = rng.uniform(-3.5, 3.5)
            dy = rng.uniform(-8.5, -4.0)
            draw.line((px, py, px + dx, py + dy), fill=col, width=1)
        if variant >= 2:
            f_col = (246, 224, 128, 220) if variant == 2 else (238, 240, 232, 210)
            for _ in range(4):
                px = rng.uniform(22, CELL_W - 22)
                py = rng.uniform(18, CELL_H - 18)
                if inside(px, py):
                    draw.ellipse((px - 2, py - 2, px + 2, py + 2), fill=f_col)
    elif tile_type == "village_floor":
        for _ in range(14):
            px = rng.uniform(18, CELL_W - 18)
            py = rng.uniform(16, CELL_H - 16)
            if inside(px, py):
                ang = rng.uniform(0, math.pi)
                ln = rng.uniform(6, 14)
                draw.line((px, py, px + math.cos(ang) * ln, py + math.sin(ang) * ln * 0.5), fill=(214, 184, 106, 115), width=2)
    elif tile_type == "dirt":
        for _ in range(14):
            px = rng.uniform(18, CELL_W - 18)
            py = rng.uniform(16, CELL_H - 16)
            if inside(px, py):
                r = rng.uniform(1.2, 2.8)
                c = (195, 168, 130, 120) if rng.random() > 0.45 else (62, 44, 28, 135)
                draw.ellipse((px - r, py - r * 0.65, px + r, py + r * 0.65), fill=c)
    elif tile_type == "bridge":
        # Kute gwoździe w deskach
        for x0 in range(18, CELL_W - 14, 18):
            for oy in (-10, 10):
                if inside(x0 + 4, cy + oy):
                    draw.ellipse((x0 + 2, cy + oy - 2, x0 + 6, cy + oy + 2), fill=(36, 28, 22, 230))
                    draw.point((x0 + 3, cy + oy - 1), fill=(130, 124, 116, 200))
    elif tile_type == "wheat":
        for _ in range(28):
            px = rng.uniform(16, CELL_W - 16)
            py = rng.uniform(18, CELL_H - 14)
            if inside(px, py):
                sw = rng.uniform(1, 5)
                draw.line((px, py + 4, px + sw, py - 10), fill=(212, 182, 74, 195), width=2)
                draw.ellipse((px + sw - 2, py - 13, px + sw + 3, py - 6), fill=(248, 222, 112, 220))
    elif tile_type == "sand":
        # Okruchy bursztynu bałtyckiego
        for _ in range(5):
            px = rng.uniform(20, CELL_W - 20)
            py = rng.uniform(18, CELL_H - 18)
            if inside(px, py):
                draw.ellipse((px - 2, py - 1.5, px + 2, py + 1.5), fill=(255, 174, 48, 215))

    # Lekko przytnij miękkim rombem na wypadek wychodzących detali
    arr = np.array(pil)
    arr[:, :, 3] = np.minimum(arr[:, :, 3], np.clip(mask * 255.0, 0, 255).astype(np.uint8))
    return Image.fromarray(arr, mode="RGBA")


def build_tile_atlas() -> Path:
    atlas = Image.new("RGBA", (CELL_W * VARIANTS, CELL_H * len(TILE_ORDER)), (0, 0, 0, 0))
    for r, t in enumerate(TILE_ORDER):
        for v in range(VARIANTS):
            tile = render_tile(t, v)
            atlas.paste(tile, (v * CELL_W, r * CELL_H))
    raw_png = BUILD_DIR / "tile_atlas.png"
    out_webp = OUT_DIR / "tile_atlas.webp"
    atlas.save(raw_png)
    if shutil.which("cwebp"):
        subprocess.run(["cwebp", "-quiet", "-q", "82", "-alpha_q", "92", str(raw_png), "-o", str(out_webp)], check=True)
    else:
        atlas.save(out_webp, "WEBP", quality=82)
    return out_webp


def build_paper_grain() -> Path:
    sz = 256
    n1 = fbm(sz, sz, 777, [(16.0, 0.45), (5.0, 0.35), (1.3, 0.20)])
    n2 = fbm(sz, sz, 888, [(3.5, 0.6), (0.9, 0.4)])
    # Delikatny splot płótna
    yy, xx = np.mgrid[0:sz, 0:sz].astype(np.float32)
    weave = (np.sin(xx * math.pi * 0.5) * np.sin(yy * math.pi * 0.5)) * 0.04
    base = np.clip(0.46 + (n1 - 0.5) * 0.26 + (n2 - 0.5) * 0.14 + weave, 0.0, 1.0)
    rgba = np.zeros((sz, sz, 4), dtype=np.uint8)
    rgba[:, :, 0] = np.clip(base * 228, 0, 255).astype(np.uint8)
    rgba[:, :, 1] = np.clip(base * 204, 0, 255).astype(np.uint8)
    rgba[:, :, 2] = np.clip(base * 162, 0, 255).astype(np.uint8)
    rgba[:, :, 3] = 52
    raw_png = BUILD_DIR / "paper_grain.png"
    out_webp = OUT_DIR / "paper_grain.webp"
    Image.fromarray(rgba, mode="RGBA").save(raw_png)
    if shutil.which("cwebp"):
        subprocess.run(["cwebp", "-quiet", "-q", "74", str(raw_png), "-o", str(out_webp)], check=True)
    else:
        Image.fromarray(rgba, mode="RGBA").save(out_webp, "WEBP", quality=74)
    return out_webp


def convert_title_backdrop() -> Path | None:
    raw = BUILD_DIR / "title_raw.png"
    out = OUT_DIR / "title_bg.webp"
    if not raw.exists():
        return None
    if shutil.which("cwebp"):
        subprocess.run(["cwebp", "-quiet", "-q", "80", "-resize", "1440", "0", str(raw), "-o", str(out)], check=True)
    else:
        im = Image.open(raw).convert("RGB")
        im.thumbnail((1440, 900))
        im.save(out, "WEBP", quality=80)
    return out


def main() -> None:
    BUILD_DIR.mkdir(parents=True, exist_ok=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    atlas = build_tile_atlas()
    grain = build_paper_grain()
    title = convert_title_backdrop()

    print(f"tile_atlas.webp:  {atlas.stat().st_size / 1024:.1f} KB")
    print(f"paper_grain.webp: {grain.stat().st_size / 1024:.1f} KB")
    if title:
        print(f"title_bg.webp:    {title.stat().st_size / 1024:.1f} KB")
    else:
        print("title_bg.webp:    pominięto (brak tools/gfx/build/title_raw.png)")


if __name__ == "__main__":
    main()

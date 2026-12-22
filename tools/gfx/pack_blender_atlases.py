#!/usr/bin/env python3
"""
Pakuje wyrenderowane w Blenderze sprite'y PNG z tools/gfx/blender_build/
do 3 kompaktowych atlasów WebP oraz generuje manifest TypeScript:
  - src/assets/gfx/blender_props.webp
  - src/assets/gfx/blender_chars.webp
  - src/assets/gfx/blender_enemies.webp
  - src/assets/gfx/blenderAssets.ts
"""

from __future__ import annotations

import json
import math
import subprocess
import sys
from pathlib import Path
from typing import Dict, List, Tuple

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
BUILD = ROOT / "tools" / "gfx" / "blender_build"
OUT_DIR = ROOT / "src" / "assets" / "gfx"
TS_OUT = OUT_DIR / "blenderAssets.ts"


def pack_images(
    items: List[Tuple[str, Path, dict]],
    webp_path: Path,
    quality: int = 80,
    alpha_q: int = 88,
    max_width: int = 1600,
    pad: int = 2,
) -> Dict[str, dict]:
    """Shelf-packing obrazów (sortowane malejąco po wysokości) do jednego WebP."""
    loaded = []
    for uid, p, m in items:
        if not p.exists():
            print(f"UWAGA: brak pliku {p}", file=sys.stderr)
            continue
        im = Image.open(p).convert("RGBA")
        loaded.append((uid, im, m))

    if not loaded:
        raise RuntimeError(f"Brak obrazów do spakowania dla {webp_path}")

    loaded.sort(key=lambda x: (-x[1].height, -x[1].width, x[0]))

    # Oblicz rozłożenie półkowe
    placements: List[Tuple[str, Image.Image, dict, int, int]] = []
    cx = pad
    cy = pad
    row_h = 0
    used_w = 0
    for uid, im, m in loaded:
        if cx + im.width + pad > max_width and cx > pad:
            cx = pad
            cy += row_h + pad
            row_h = 0
        placements.append((uid, im, m, cx, cy))
        cx += im.width + pad
        row_h = max(row_h, im.height)
        used_w = max(used_w, cx)
    total_h = cy + row_h + pad
    # Zaokrąglij do wielokrotności 4 px
    atlas_w = int(math.ceil(used_w / 4) * 4)
    atlas_h = int(math.ceil(total_h / 4) * 4)

    atlas = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    coords: Dict[str, dict] = {}
    for uid, im, m, x, y in placements:
        atlas.paste(im, (x, y))
        coords[uid] = {
            "x": x,
            "y": y,
            "w": im.width,
            "h": im.height,
            "anchorX": m["anchorX"],
            "anchorY": m["anchorY"],
            "displayW": m["displayW"],
            "displayH": m["displayH"],
        }

    tmp_png = BUILD / f"_{webp_path.stem}.png"
    atlas.save(tmp_png, "PNG")

    subprocess.run(
        ["cwebp", "-q", str(quality), "-alpha_q", str(alpha_q), "-m", "6", str(tmp_png), "-o", str(webp_path)],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    kb = webp_path.stat().st_size / 1024.0
    print(f"Spakowano {webp_path.name}: {atlas_w}x{atlas_h} px, {len(coords)} klatek, {kb:.1f} KB")
    return coords


def fmt_frame(f: dict) -> str:
    return (
        f"{{ x: {f['x']}, y: {f['y']}, w: {f['w']}, h: {f['h']}, "
        f"anchorX: {f['anchorX']}, anchorY: {f['anchorY']}, "
        f"displayW: {f['displayW']}, displayH: {f['displayH']} }}"
    )


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    props_meta = json.loads((BUILD / "props_meta.json").read_text(encoding="utf-8"))
    chars_meta = json.loads((BUILD / "chars_meta.json").read_text(encoding="utf-8"))
    enemies_meta = json.loads((BUILD / "enemies_meta.json").read_text(encoding="utf-8"))

    # 1. Props
    prop_items = [(k, BUILD / "props" / m["file"], m) for k, m in props_meta.items()]
    prop_coords = pack_images(prop_items, OUT_DIR / "blender_props.webp", quality=80, alpha_q=88, max_width=1600)

    # 2. Chars (spłaszcz do unikalnych UID)
    char_items = []
    for rig_key, anims in chars_meta.items():
        for state, frames in anims.items():
            for i, m in enumerate(frames):
                char_items.append((f"{rig_key}|{state}|{i}", BUILD / "chars" / m["file"], m))
    char_coords = pack_images(char_items, OUT_DIR / "blender_chars.webp", quality=78, alpha_q=86, max_width=1600)

    # 3. Enemies
    enemy_items = []
    for rig_key, anims in enemies_meta.items():
        for state, frames in anims.items():
            for i, m in enumerate(frames):
                enemy_items.append((f"{rig_key}|{state}|{i}", BUILD / "enemies" / m["file"], m))
    enemy_coords = pack_images(enemy_items, OUT_DIR / "blender_enemies.webp", quality=78, alpha_q=86, max_width=1600)

    # Buduj manifest TypeScript
    lines = [
        "// Plik generowany automatycznie przez tools/gfx/pack_blender_atlases.py",
        "// NIE edytuj ręcznie — uruchom pipeline Blender + pack_blender_atlases.py.",
        "import blenderPropsUrl from './blender_props.webp';",
        "import blenderCharsUrl from './blender_chars.webp';",
        "import blenderEnemiesUrl from './blender_enemies.webp';",
        "",
        "export interface BlenderFrame {",
        "  x: number;",
        "  y: number;",
        "  w: number;",
        "  h: number;",
        "  anchorX: number;",
        "  anchorY: number;",
        "  displayW: number;",
        "  displayH: number;",
        "}",
        "",
        "export type BlenderAnimState = 'idle' | 'walk' | 'attack' | 'idle_back' | 'walk_back';",
        "export type BlenderAnimSet = Partial<Record<BlenderAnimState, BlenderFrame[]>>;",
        "",
        "export const BLENDER_PROPS_SRC: string = blenderPropsUrl;",
        "export const BLENDER_CHARS_SRC: string = blenderCharsUrl;",
        "export const BLENDER_ENEMIES_SRC: string = blenderEnemiesUrl;",
        "",
        "export const BLENDER_PROP_FRAMES: Record<string, BlenderFrame> = {",
    ]
    for k in sorted(prop_coords.keys()):
        lines.append(f"  '{k}': {fmt_frame(prop_coords[k])},")
    lines.append("};")
    lines.append("")

    def emit_anims(var_name: str, meta_src: dict, coords_src: dict) -> None:
        lines.append(f"export const {var_name}: Record<string, BlenderAnimSet> = {{")
        for rig_key in sorted(meta_src.keys()):
            lines.append(f"  '{rig_key}': {{")
            for state in ("idle", "walk", "attack", "idle_back", "walk_back"):
                if state not in meta_src[rig_key]:
                    continue
                f_strs = []
                for i in range(len(meta_src[rig_key][state])):
                    uid = f"{rig_key}|{state}|{i}"
                    if uid in coords_src:
                        f_strs.append(fmt_frame(coords_src[uid]))
                lines.append(f"    {state}: [{', '.join(f_strs)}],")
            lines.append("  },")
        lines.append("};")
        lines.append("")

    emit_anims("BLENDER_CHAR_ANIMS", chars_meta, char_coords)
    emit_anims("BLENDER_ENEMY_ANIMS", enemies_meta, enemy_coords)

    TS_OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    total_kb = sum((OUT_DIR / f).stat().st_size for f in ("blender_props.webp", "blender_chars.webp", "blender_enemies.webp")) / 1024.0
    print(f"Wygenerowano {TS_OUT} — łączny rozmiar 3 atlasów WebP: {total_kb:.1f} KB ({total_kb/1024:.2f} MB)")


if __name__ == "__main__":
    main()

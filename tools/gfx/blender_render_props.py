#!/usr/bin/env python3
"""
Blender 3D (headless) — Generator 31 słowiańskich budynków i obiektów terenu
dla gry „WROTA NAWII: Pieśń Popiołu i Bursztynu”.

Użycie:
  /Applications/Blender.app/Contents/MacOS/Blender --background --python tools/gfx/blender_render_props.py
  # Opcjonalnie test jednego obiektu:
  /Applications/Blender.app/Contents/MacOS/Blender --background --python tools/gfx/blender_render_props.py -- hut
"""

from __future__ import annotations

import json
import math
import random
import sys
from pathlib import Path
from typing import Callable, Dict, List, Tuple

import bmesh
import bpy

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from blender_common import (  # noqa: E402
    add_box,
    add_cyl,
    add_gable_roof,
    add_sphere,
    add_terrain_skirt,
    add_torus,
    clear_model_objects,
    compute_ground_anchor,
    make_palette_materials,
    reset_scene,
    setup_iso_camera,
    setup_lights,
    setup_shadow_catcher,
)

ROOT = SCRIPT_DIR.parents[1]
OUT_DIR = ROOT / "tools" / "gfx" / "blender_build" / "props"
META_PATH = ROOT / "tools" / "gfx" / "blender_build" / "props_meta.json"


# =====================================================================
# Modele 3D budynków i obiektów terenu
# =====================================================================

def _build_log_walls(mats: dict, w: float, d: float, h: float, z0: float, rows: int = 5) -> None:
    log_r = (h / rows) * 0.54
    for r in range(rows):
        zc = z0 + log_r + r * (h / rows)
        # Ściany wzdłuż X (przód i tył)
        for sy in (-1.0, 1.0):
            add_cyl(
                f"LogX_{r}_{sy}",
                log_r, log_r, w + 0.34,
                (0.0, sy * (d * 0.5), zc),
                mats["wood_log"],
                rot=(0.0, math.pi * 0.5, 0.0),
                verts=10,
            )
        # Ściany wzdłuż Y (lewo i prawo)
        for sx in (-1.0, 1.0):
            add_cyl(
                f"LogY_{r}_{sx}",
                log_r, log_r, d + 0.34,
                (sx * (w * 0.5), 0.0, zc + log_r * 0.25),
                mats["wood_log"],
                rot=(math.pi * 0.5, 0.0, 0.0),
                verts=10,
            )
    # Ciemny rdzeń wewnątrz żeby nie było szpar między balami
    add_box("WallCore", (w - 0.04, d - 0.04, h), (0.0, 0.0, z0 + h * 0.5), mats["wood_dark"])


def build_hut(mats: dict) -> None:
    add_terrain_skirt(mats, rx=1.78, ry=1.52, height=0.14, mat_key="earth_base", stones=11, seed=11)
    # Kamienna podmurówka
    add_box("Foundation", (2.32, 1.92, 0.20), (0.0, 0.0, 0.16), mats["stone"], bevel=0.04)
    # Ściany z okrągłych bali
    _build_log_walls(mats, 2.15, 1.75, 1.02, 0.24, rows=6)
    # Szczyty trójkątne (wypełnienie pod dachem)
    for sx in (-1.0, 1.0):
        for i in range(4):
            frac = i / 4.0
            span = 1.68 * (1.0 - frac * 0.78)
            add_cyl(
                f"Gable_{sx}_{i}",
                0.10, 0.10, span,
                (sx * 1.07, 0.0, 1.32 + i * 0.22),
                mats["wood_log"],
                rot=(math.pi * 0.5, 0.0, 0.0),
                verts=8,
            )
    # Drzwi z obramowaniem od strony frontowej (+Y / -X widoczne w izometrii)
    add_box("DoorFrame", (0.58, 0.12, 0.78), (-0.30, -0.90, 0.62), mats["wood_dark"], bevel=0.02)
    add_box("DoorLeaf", (0.44, 0.08, 0.68), (-0.30, -0.93, 0.58), mats["door_dark"])
    # Okienko na bocznej ścianie
    add_box("WinFrame", (0.12, 0.42, 0.34), (1.10, 0.08, 0.80), mats["wood_dark"])
    add_box("WinPane", (0.09, 0.30, 0.24), (1.12, 0.08, 0.80), mats["amber"])
    # Gruby warstwowy dwuspadowy dach kryty strzechą (3 schodkowe warstwy snopków, równa szerokość kalenicy)
    add_gable_roof("ThatchRoof_0", 2.26, 1.94, 1.12, 1.16, mats["thatch"], overhang=0.38, thickness=0.10)
    add_gable_roof("ThatchRoof_1", 2.26, 1.44, 0.88, 1.44, mats["thatch"], overhang=0.38, thickness=0.09)
    add_gable_roof("ThatchRoof_2", 2.26, 0.94, 0.58, 1.78, mats["thatch"], overhang=0.38, thickness=0.08)
    # Kalenica z kłody i ozdobne śparogi (skrzyżowane rogi)
    add_cyl("RidgePole", 0.09, 0.09, 3.05, (0.0, 0.0, 2.50), mats["wood_dark"], rot=(0.0, math.pi * 0.5, 0.0), verts=8)
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            add_cyl(
                f"Sparog_{sx}_{sy}",
                0.045, 0.025, 0.62,
                (sx * 1.40, sy * 0.08, 2.54),
                mats["wood_dark"],
                rot=(sy * math.radians(38.0), 0.0, 0.0),
                verts=6,
            )
    # Kamienny komin / dymnik
    add_cyl("SmokeHole", 0.19, 0.15, 0.42, (-0.52, -0.10, 2.38), mats["stone_dark"], verts=8)
    # Beczka i drwa przy ścianie dla życia
    add_cyl("SideBarrel", 0.19, 0.19, 0.44, (0.72, -1.04, 0.32), mats["wood_light"], verts=10)
    add_torus("SideBarrelHoop", 0.195, 0.018, (0.72, -1.04, 0.40), mats["iron"], major_seg=12)


def build_dugout(mats: dict) -> None:
    add_terrain_skirt(mats, rx=1.72, ry=1.48, height=0.22, mat_key="grass_mound", stones=9, seed=21)
    # Ziemne nasypy po bokach półziemianki
    add_sphere("BankL", 0.95, (-0.62, 0.50, 0.32), mats["grass_mound"], scale=(1.2, 0.95, 0.62), jitter=0.10, seed=22)
    add_sphere("BankR", 0.92, (0.66, 0.45, 0.30), mats["earth_base"], scale=(1.1, 0.95, 0.58), jitter=0.10, seed=23)
    # Niskie ściany z bali
    _build_log_walls(mats, 1.88, 1.52, 0.56, 0.16, rows=3)
    # Wejście
    add_box("DoorFrame", (0.56, 0.14, 0.58), (-0.15, -0.78, 0.44), mats["wood_dark"])
    add_box("DoorHole", (0.42, 0.10, 0.48), (-0.15, -0.82, 0.42), mats["door_dark"])
    # Niski dach kryty strzechą i darnią
    add_gable_roof("DugoutRoof", 1.98, 1.62, 0.92, 0.66, mats["thatch"], overhang=0.30, thickness=0.14)
    add_cyl("RidgePole", 0.075, 0.075, 2.66, (0.0, 0.0, 1.70), mats["wood_dark"], rot=(0.0, math.pi * 0.5, 0.0), verts=8)


def build_watchtower(mats: dict) -> None:
    add_terrain_skirt(mats, rx=1.45, ry=1.45, height=0.16, mat_key="earth_base", stones=10, seed=31)
    # Cztery grube słupy narożne
    for sx in (-0.62, 0.62):
        for sy in (-0.62, 0.62):
            add_cyl(f"Post_{sx}_{sy}", 0.13, 0.10, 2.45, (sx, sy, 1.32), mats["wood_dark"], verts=8)
    # Krzyżulce i zastrzały
    for sy in (-0.62, 0.62):
        add_box(f"BraceH_{sy}", (1.35, 0.10, 0.12), (0.0, sy, 1.0), mats["wood_log"])
        add_box(f"BraceD_{sy}", (1.65, 0.08, 0.10), (0.0, sy, 1.15), mats["wood_dark"], rot=(0.0, math.radians(40.0), 0.0))
    # Pomost i drewniane blanki
    add_box("Deck", (1.68, 1.68, 0.14), (0.0, 0.0, 1.88), mats["wood_log"], bevel=0.02)
    for sx in (-0.78, 0.78):
        add_box(f"WallX_{sx}", (0.12, 1.66, 0.54), (sx, 0.0, 2.20), mats["wood_light"])
    for sy in (-0.78, 0.78):
        add_box(f"WallY_{sy}", (1.66, 0.12, 0.54), (0.0, sy, 2.20), mats["wood_light"])
    # Stożkowa strzecha
    add_cyl("TowerRoof", 1.36, 0.08, 1.18, (0.0, 0.0, 3.30), mats["thatch"], verts=12, smooth=False)
    add_cyl("Finial", 0.06, 0.02, 0.45, (0.0, 0.0, 3.98), mats["wood_dark"], verts=6)


def build_gate(mats: dict) -> None:
    add_terrain_skirt(mats, rx=1.78, ry=0.95, height=0.14, mat_key="earth_base", stones=8, seed=41)
    for sx in (-1.02, 1.02):
        add_cyl(f"GatePost_{sx}", 0.24, 0.21, 2.25, (sx, 0.0, 1.20), mats["wood_dark"], verts=10)
        # Krótkie boki ostrokołu
        for i in (-1, 1):
            add_cyl(f"Wing_{sx}_{i}", 0.12, 0.04, 1.55, (sx + i * 0.34, 0.0, 0.88), mats["wood_log"], verts=8)
    # Nadproże
    add_box("Lintel", (2.68, 0.38, 0.44), (0.0, 0.0, 2.15), mats["wood_log"], bevel=0.04)
    add_box("LintelTop", (2.92, 0.46, 0.16), (0.0, 0.0, 2.40), mats["thatch"])
    # Zaostrzone pale na szczycie bramy
    for i in range(-4, 5):
        add_cyl(f"Spike_{i}", 0.06, 0.015, 0.36, (i * 0.28, 0.0, 2.62), mats["wood_dark"], verts=6)
    # Słowiańska tarcza słoneczna nad bramą
    add_cyl("SunShield", 0.42, 0.42, 0.10, (0.0, -0.22, 2.02), mats["red_paint"], rot=(math.pi * 0.5, 0.0, 0.0), verts=18)
    add_torus("SunRim", 0.40, 0.038, (0.0, -0.26, 2.02), mats["gold"], rot=(math.pi * 0.5, 0.0, 0.0), major_seg=20)
    add_cyl("SunBoss", 0.11, 0.07, 0.12, (0.0, -0.27, 2.02), mats["gold"], rot=(math.pi * 0.5, 0.0, 0.0), verts=12)


def build_palisade(mats: dict) -> None:
    add_terrain_skirt(mats, rx=1.42, ry=0.68, height=0.14, mat_key="earth_base", stones=6, seed=51)
    rng = random.Random(52)
    for i in range(-2, 3):
        h = 1.62 + rng.uniform(-0.16, 0.22)
        px = i * 0.38
        add_cyl(f"Stake_{i}", 0.15, 0.14, h * 0.80, (px, rng.uniform(-0.04, 0.04), h * 0.40 + 0.08), mats["wood_log"], verts=9)
        add_cyl(f"Tip_{i}", 0.14, 0.02, h * 0.26, (px, rng.uniform(-0.04, 0.04), h * 0.80 + h * 0.13 + 0.08), mats["wood_light"], verts=9)
    # Poprzeczna belka wiążąca
    add_box("CrossBeam", (2.02, 0.16, 0.16), (0.0, -0.14, 0.92), mats["wood_dark"], bevel=0.02)
    add_box("CrossBeam2", (2.02, 0.16, 0.14), (0.0, 0.14, 0.62), mats["wood_dark"], bevel=0.02)


def _build_tent_common(mats: dict, cloth_key: str, roman: bool) -> None:
    add_terrain_skirt(mats, rx=1.68, ry=1.35, height=0.10, mat_key="earth_base", stones=6, seed=61 if not roman else 66)
    # Drewniane słupki
    for sx in (-1.02, 1.02):
        add_cyl(f"Pole_{sx}", 0.06, 0.05, 1.85, (sx, 0.0, 0.96), mats["wood_dark"], verts=8)
    # Namiot stożkowo-dwuspadowy
    mesh = bpy.data.meshes.new("TentCanvas_m")
    obj = bpy.data.objects.new("TentCanvas", mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    v = [
        bm.verts.new((-1.25, -0.98, 0.24)),
        bm.verts.new((1.25, -0.98, 0.24)),
        bm.verts.new((1.25, 0.98, 0.24)),
        bm.verts.new((-1.25, 0.98, 0.24)),
        bm.verts.new((-0.88, 0.0, 1.88)),
        bm.verts.new((0.88, 0.0, 1.88)),
    ]
    bm.faces.new((v[0], v[1], v[5], v[4]))
    bm.faces.new((v[2], v[3], v[4], v[5]))
    bm.faces.new((v[1], v[2], v[5]))
    bm.faces.new((v[3], v[0], v[4]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj.data.materials.append(mats[cloth_key])
    # Złoty szew / ozdobna krajka
    add_cyl("RidgeTrim", 0.05, 0.05, 1.85, (0.0, 0.0, 1.90), mats["gold"], rot=(0.0, math.pi * 0.5, 0.0), verts=8)
    # Lada kupiecka z przodu
    add_box("Counter", (1.65, 0.52, 0.56), (0.0, -0.78, 0.36), mats["wood_light"], bevel=0.02)
    add_box("CounterTop", (1.76, 0.62, 0.08), (0.0, -0.78, 0.66), mats["wood_dark"])
    if roman:
        # Amfory i kasetka z denarami
        for ax in (-0.52, 0.56):
            add_cyl(f"Amp_{ax}", 0.14, 0.10, 0.38, (ax, -0.76, 0.88), mats["amphora"], verts=12)
            add_cyl(f"AmpNeck_{ax}", 0.06, 0.09, 0.16, (ax, -0.76, 1.12), mats["amphora"], verts=10)
        add_box("RomanBox", (0.42, 0.30, 0.22), (0.0, -0.76, 0.80), mats["gold"], bevel=0.02)
    else:
        # Słowiańskie bryły bursztynu i sakwy
        for i, (bx, by, r) in enumerate([(-0.42, -0.76, 0.12), (-0.12, -0.78, 0.10), (0.24, -0.74, 0.13)]):
            add_sphere(f"Amber_{i}", r, (bx, by, 0.78), mats["amber"], jitter=0.22, seed=70 + i, segs=8, rings=6, smooth=False)
        add_cyl("Sack", 0.20, 0.14, 0.36, (0.58, -0.78, 0.86), mats["tent_slav"], verts=10)


def build_merchant_tent(mats: dict) -> None:
    _build_tent_common(mats, "tent_slav", roman=False)


def build_merchant_tent_roman(mats: dict) -> None:
    _build_tent_common(mats, "tent_roman", roman=True)


def build_kurhan(mats: dict) -> None:
    add_terrain_skirt(mats, rx=2.05, ry=1.78, height=0.14, mat_key="grass_mound", stones=14, seed=71)
    # Wielki trawiasty kopiec
    add_sphere("Mound", 1.58, (0.0, 0.12, 0.18), mats["grass_mound"], scale=(1.22, 1.05, 0.88), jitter=0.07, seed=72, segs=22, rings=14)
    # Mroczny portal kamienny z przodu
    add_box("PortalL", (0.34, 0.54, 0.88), (-0.42, -1.24, 0.44), mats["stone_dark"], bevel=0.04)
    add_box("PortalR", (0.34, 0.54, 0.88), (0.42, -1.24, 0.44), mats["stone_dark"], bevel=0.04)
    add_box("PortalTop", (1.28, 0.62, 0.28), (0.0, -1.24, 0.94), mats["stone"], bevel=0.05)
    add_box("PortalVoid", (0.58, 0.34, 0.74), (0.0, -1.16, 0.40), mats["door_dark"])


def build_shipwreck(mats: dict) -> None:
    add_terrain_skirt(mats, rx=2.15, ry=1.22, height=0.12, mat_key="sand_base", stones=7, seed=81)
    # Przechylony kadłub rzymskiej galery
    hull = add_sphere(
        "Hull", 1.32, (0.0, 0.0, 0.34), mats["wood_dark"],
        scale=(1.55, 0.68, 0.52),
        rot=(math.radians(16.0), math.radians(-8.0), math.radians(10.0)),
        segs=18, rings=12, jitter=0.05, seed=82,
    )
    _ = hull
    # Żebra burt wystające z wraku
    for i in range(-4, 5):
        add_box(
            f"Rib_{i}", (0.10, 0.10, 0.76),
            (i * 0.34, -0.46 + abs(i) * 0.05, 0.52),
            mats["wood_log"],
            rot=(math.radians(24.0), 0.0, 0.0),
        )
    # Złamany maszt
    add_cyl("Mast", 0.09, 0.06, 2.30, (-0.18, 0.04, 1.32), mats["wood_log"], rot=(math.radians(-6.0), math.radians(14.0), 0.0), verts=8)
    # Reja i poszarpany karmazynowy żagiel
    add_cyl("Yard", 0.045, 0.04, 1.55, (0.12, 0.0, 1.88), mats["wood_dark"], rot=(0.0, math.pi * 0.5 + 0.25, 0.2), verts=6)
    add_box("Sail", (1.28, 0.05, 0.92), (0.18, -0.06, 1.44), mats["tent_roman"], rot=(0.18, 0.22, 0.15))


def build_znicz(mats: dict) -> None:
    add_terrain_skirt(mats, rx=1.42, ry=1.42, height=0.14, mat_key="stone", stones=12, seed=91)
    # Monumentalny kamienny ołtarz
    add_cyl("BaseTier", 1.12, 1.00, 0.32, (0.0, 0.0, 0.22), mats["stone"], verts=14, smooth=False)
    add_cyl("AltarRing", 0.86, 0.78, 0.28, (0.0, 0.0, 0.48), mats["stone_dark"], verts=14, smooth=False)
    add_torus("AltarRim", 0.68, 0.13, (0.0, 0.0, 0.64), mats["stone"], major_seg=16)
    # Żarzące się polana (żywy ogień renderowany dynamicznie nad sprite'em w Canvasie!)
    add_cyl("EmberBed", 0.56, 0.48, 0.14, (0.0, 0.0, 0.60), mats["ember"], verts=12)
    for i in range(4):
        a = i * math.pi * 0.5 + 0.3
        add_cyl(
            f"FireLog_{i}", 0.075, 0.065, 0.74,
            (math.cos(a) * 0.18, math.sin(a) * 0.18, 0.70),
            mats["charcoal"],
            rot=(math.radians(78.0), 0.0, a + 0.6),
            verts=8,
        )


def build_dymarka(mats: dict) -> None:
    add_terrain_skirt(mats, rx=1.22, ry=1.18, height=0.14, mat_key="earth_base", stones=8, seed=101)
    # Gliniany szyb hutniczy (dymarka świętokrzyska)
    add_cyl("Shaft", 0.78, 0.42, 1.82, (0.0, 0.0, 1.02), mats["clay"], verts=14, smooth=True)
    # Gardziel z żarem
    add_cyl("TopGlow", 0.34, 0.30, 0.12, (0.0, 0.0, 1.92), mats["ember"], verts=12)
    add_torus("TopRim", 0.38, 0.08, (0.0, 0.0, 1.92), mats["clay"], major_seg=14)
    # Otwór dyszy z przodu
    add_cyl("NozzleHole", 0.20, 0.18, 0.28, (0.0, -0.66, 0.34), mats["ember"], rot=(math.pi * 0.5, 0.0, 0.0), verts=10)
    # Kawałki żużla wokół
    for i in range(5):
        a = i * 1.25
        add_sphere(f"Slag_{i}", 0.13, (math.cos(a) * 0.92, math.sin(a) * 0.85, 0.14), mats["charcoal"], jitter=0.28, seed=102 + i, segs=7, rings=5, smooth=False)


def build_mielerz(mats: dict) -> None:
    add_terrain_skirt(mats, rx=1.35, ry=1.35, height=0.10, mat_key="earth_base", stones=6, seed=111)
    add_sphere("Mound", 1.08, (0.0, 0.0, 0.18), mats["charcoal"], scale=(1.05, 1.05, 0.82), jitter=0.10, seed=112, segs=16, rings=10)
    for i in range(6):
        a = i * math.pi / 3.0
        add_cyl(
            f"Log_{i}", 0.08, 0.07, 0.65,
            (math.cos(a) * 0.82, math.sin(a) * 0.82, 0.28),
            mats["wood_dark"],
            rot=(math.radians(52.0), 0.0, a + math.pi * 0.5),
            verts=7,
        )


def build_well(mats: dict) -> None:
    add_terrain_skirt(mats, rx=1.28, ry=1.28, height=0.12, mat_key="earth_base", stones=9, seed=121)
    add_cyl("WellWall", 0.68, 0.65, 0.72, (0.0, 0.0, 0.44), mats["stone"], verts=14, smooth=False)
    add_cyl("WellWater", 0.52, 0.52, 0.10, (0.0, 0.0, 0.76), mats["water"], verts=14)
    # Słupki pod daszek
    for sx in (-0.64, 0.64):
        add_cyl(f"WellPost_{sx}", 0.07, 0.06, 1.48, (sx, 0.0, 1.18), mats["wood_dark"], verts=8)
    # Kołowrót i wiadro
    add_cyl("Crank", 0.06, 0.06, 1.24, (0.0, 0.0, 1.38), mats["wood_light"], rot=(0.0, math.pi * 0.5, 0.0), verts=8)
    add_cyl("Rope", 0.015, 0.015, 0.46, (0.0, 0.0, 1.12), mats["thatch"], verts=6)
    add_cyl("Bucket", 0.14, 0.11, 0.22, (0.0, 0.0, 0.90), mats["wood_log"], verts=10)
    # Dwuspadowy daszek
    add_gable_roof("WellRoof", 1.44, 1.04, 0.64, 1.84, mats["thatch"], overhang=0.22, thickness=0.10)


def build_oak(mats: dict) -> None:
    add_terrain_skirt(mats, rx=1.18, ry=1.12, height=0.12, mat_key="grass_mound", stones=5, seed=131)
    # Gruby sękaty pień z korzeniami
    add_cyl("Trunk", 0.34, 0.22, 1.65, (0.0, 0.0, 0.88), mats["bark_oak"], verts=12)
    for i in range(4):
        a = i * math.pi * 0.5 + 0.4
        add_cyl(f"Root_{i}", 0.14, 0.06, 0.68, (math.cos(a) * 0.36, math.sin(a) * 0.36, 0.18), mats["bark_oak"], rot=(math.radians(65.0), 0.0, a + math.pi * 0.5), verts=8)
    # Bogata wielowarstwowa korona dębu
    blobs = [
        (0.0, 0.0, 2.28, 1.05, 132),
        (-0.68, 0.18, 2.02, 0.78, 133),
        (0.68, -0.14, 2.06, 0.80, 134),
        (-0.18, -0.62, 2.08, 0.72, 135),
        (0.24, 0.58, 2.15, 0.74, 136),
        (0.0, 0.0, 2.86, 0.68, 137),
    ]
    for i, (bx, by, bz, br, sd) in enumerate(blobs):
        add_sphere(f"Crown_{i}", br, (bx, by, bz), mats["leaf_oak"], scale=(1.08, 1.05, 0.84), jitter=0.16, seed=sd, segs=12, rings=9)


def build_birch(mats: dict) -> None:
    add_terrain_skirt(mats, rx=0.88, ry=0.88, height=0.10, mat_key="grass_mound", stones=3, seed=141)
    add_cyl("Trunk", 0.14, 0.09, 2.15, (0.0, 0.0, 1.12), mats["bark_birch"], rot=(0.04, -0.05, 0.0), verts=10)
    blobs = [
        (0.0, 0.0, 2.48, 0.72, 142),
        (-0.42, 0.12, 2.18, 0.54, 143),
        (0.40, -0.10, 2.24, 0.56, 144),
        (0.08, 0.25, 2.95, 0.48, 145),
    ]
    for i, (bx, by, bz, br, sd) in enumerate(blobs):
        add_sphere(f"BirchCrown_{i}", br, (bx, by, bz), mats["leaf_birch"], scale=(0.95, 0.95, 1.05), jitter=0.18, seed=sd, segs=11, rings=8)


def build_pine(mats: dict) -> None:
    add_terrain_skirt(mats, rx=0.95, ry=0.95, height=0.10, mat_key="earth_base", stones=4, seed=151)
    add_cyl("Trunk", 0.18, 0.10, 1.80, (0.0, 0.0, 0.92), mats["bark_oak"], verts=10)
    tiers = [
        (1.05, 0.22, 1.10, 1.35),
        (0.86, 0.16, 1.05, 1.98),
        (0.64, 0.10, 0.95, 2.58),
        (0.42, 0.03, 0.85, 3.12),
    ]
    for i, (r1, r2, h, zc) in enumerate(tiers):
        add_cyl(f"PineTier_{i}", r1, r2, h, (0.0, 0.0, zc), mats["leaf_pine"], verts=9, smooth=False)


def build_willow(mats: dict) -> None:
    add_terrain_skirt(mats, rx=1.18, ry=1.12, height=0.10, mat_key="grass_mound", stones=4, seed=161)
    add_cyl("Trunk", 0.24, 0.16, 1.78, (0.0, 0.0, 0.90), mats["bark_oak"], rot=(0.08, -0.06, 0.0), verts=10)
    add_sphere("CrownTop", 0.95, (0.0, 0.0, 2.15), mats["leaf_willow"], scale=(1.15, 1.05, 0.72), jitter=0.14, seed=162)
    for i in range(10):
        a = (i / 10.0) * math.pi * 2.0
        px = math.cos(a) * 0.78
        py = math.sin(a) * 0.72
        add_cyl(f"Frond_{i}", 0.09, 0.03, 1.48, (px, py, 1.28), mats["leaf_willow"], verts=6)


def build_dead_tree(mats: dict) -> None:
    add_terrain_skirt(mats, rx=0.92, ry=0.92, height=0.10, mat_key="earth_base", stones=4, seed=171)
    add_cyl("Trunk", 0.20, 0.08, 2.10, (0.0, 0.0, 1.06), mats["wood_dark"], rot=(0.08, 0.06, 0.0), verts=8)
    add_cyl("BranchL", 0.09, 0.025, 1.15, (-0.42, 0.05, 1.98), mats["wood_dark"], rot=(0.2, math.radians(-52.0), 0.1), verts=7)
    add_cyl("BranchR", 0.08, 0.02, 1.02, (0.38, -0.06, 1.72), mats["wood_dark"], rot=(-0.15, math.radians(48.0), -0.1), verts=7)
    add_cyl("BranchS", 0.05, 0.015, 0.65, (-0.18, 0.28, 2.36), mats["wood_dark"], rot=(math.radians(-42.0), 0.0, 0.3), verts=6)


def _build_totem(mats: dict, rune_key: str, seed: int) -> None:
    add_terrain_skirt(mats, rx=0.95, ry=0.95, height=0.14, mat_key="stone", stones=7, seed=seed)
    add_cyl("Base", 0.44, 0.38, 0.28, (0.0, 0.0, 0.22), mats["stone"], verts=10, smooth=False)
    # Rzeźbiony dębowy słup
    add_box("Pillar", (0.52, 0.52, 2.05), (0.0, 0.0, 1.35), mats["wood_log"], bevel=0.06)
    # Rzeźbiona twarz bóstwa
    add_box("Brow", (0.58, 0.16, 0.12), (0.0, -0.26, 2.05), mats["wood_dark"])
    add_box("Nose", (0.10, 0.14, 0.26), (0.0, -0.28, 1.88), mats["wood_light"])
    # Świecąca runa bóstwa
    add_box("RuneV", (0.08, 0.06, 0.68), (0.0, -0.27, 1.18), mats[rune_key])
    add_box("RuneH", (0.30, 0.06, 0.08), (0.0, -0.27, 1.32), mats[rune_key])
    # Czapa bóstwa (Światowid)
    add_cyl("Hat", 0.46, 0.10, 0.52, (0.0, 0.0, 2.62), mats["wood_dark"], verts=4, rot=(0.0, 0.0, math.pi * 0.25), smooth=False)


def build_totem_perun(mats: dict) -> None:
    _build_totem(mats, "rune_perun", 181)


def build_totem_weles(mats: dict) -> None:
    _build_totem(mats, "rune_weles", 182)


def build_totem_mokosz(mats: dict) -> None:
    _build_totem(mats, "rune_mokosz", 183)


def build_menhir(mats: dict) -> None:
    add_terrain_skirt(mats, rx=0.88, ry=0.82, height=0.14, mat_key="grass_mound", stones=6, seed=191)
    add_box("Stone1", (0.72, 0.42, 2.15), (0.0, 0.0, 1.12), mats["stone"], rot=(0.04, -0.05, 0.12), bevel=0.11, smooth=False)
    add_box("RuneV", (0.07, 0.06, 0.78), (0.0, -0.21, 1.18), mats["rune_weles"])
    add_box("RuneH", (0.28, 0.06, 0.07), (0.0, -0.21, 1.34), mats["rune_weles"])


def build_boat(mats: dict) -> None:
    add_terrain_skirt(mats, rx=1.18, ry=0.62, height=0.06, mat_key="sand_base", stones=2, seed=201)
    add_sphere("Hull", 0.74, (0.0, 0.0, 0.26), mats["wood_log"], scale=(1.55, 0.56, 0.34), segs=16, rings=10)
    add_sphere("Inside", 0.58, (0.0, 0.0, 0.36), mats["wood_dark"], scale=(1.42, 0.46, 0.24), segs=14, rings=8)
    # Ławeczki i wiosło
    for bx in (-0.36, 0.36):
        add_box(f"Bench_{bx}", (0.14, 0.56, 0.05), (bx, 0.0, 0.38), mats["wood_light"])
    add_cyl("Oar", 0.03, 0.03, 1.35, (0.15, -0.10, 0.44), mats["wood_light"], rot=(0.0, math.pi * 0.5, 0.16), verts=6)


def build_anvil(mats: dict) -> None:
    add_terrain_skirt(mats, rx=0.82, ry=0.78, height=0.08, mat_key="earth_base", stones=4, seed=211)
    add_cyl("Stump", 0.38, 0.34, 0.48, (0.0, 0.0, 0.28), mats["wood_dark"], verts=10)
    add_box("AnvilBase", (0.48, 0.28, 0.16), (0.0, 0.0, 0.60), mats["iron"], bevel=0.02)
    add_box("AnvilWaist", (0.30, 0.18, 0.18), (0.0, 0.0, 0.76), mats["iron"])
    add_box("AnvilTop", (0.72, 0.28, 0.18), (0.0, 0.0, 0.92), mats["iron"], bevel=0.03)
    add_cyl("Horn", 0.12, 0.02, 0.30, (-0.48, 0.0, 0.92), mats["iron"], rot=(0.0, -math.pi * 0.5, 0.0), verts=8)


def _build_chest(mats: dict, opened: bool) -> None:
    add_terrain_skirt(mats, rx=0.78, ry=0.62, height=0.06, mat_key="earth_base", stones=3, seed=221)
    add_box("Body", (0.92, 0.58, 0.44), (0.0, 0.0, 0.26), mats["wood_log"], bevel=0.03)
    for sx in (-0.34, 0.34):
        add_box(f"Band_{sx}", (0.08, 0.62, 0.46), (sx, 0.0, 0.26), mats["iron"])
    if opened:
        add_box("Inside", (0.78, 0.44, 0.12), (0.0, 0.0, 0.46), mats["door_dark"])
        add_cyl("Lid", 0.29, 0.29, 0.92, (0.0, 0.36, 0.74), mats["wood_dark"], rot=(math.radians(58.0), math.pi * 0.5, 0.0), verts=10)
    else:
        add_cyl("Lid", 0.29, 0.29, 0.92, (0.0, 0.0, 0.48), mats["wood_log"], rot=(0.0, math.pi * 0.5, 0.0), verts=10)
        add_box("Lock", (0.14, 0.10, 0.16), (0.0, -0.31, 0.40), mats["gold"], bevel=0.02)


def build_chest(mats: dict) -> None:
    _build_chest(mats, opened=False)


def build_chest_open(mats: dict) -> None:
    _build_chest(mats, opened=True)


def build_barrel(mats: dict) -> None:
    add_terrain_skirt(mats, rx=0.58, ry=0.58, height=0.06, mat_key="earth_base", stones=2, seed=231)
    add_sphere("Body", 0.42, (0.0, 0.0, 0.44), mats["wood_log"], scale=(0.86, 0.86, 1.08), segs=14, rings=10)
    add_cyl("TopLid", 0.30, 0.30, 0.06, (0.0, 0.0, 0.88), mats["wood_dark"], verts=14)
    for hz in (0.28, 0.62):
        add_torus(f"Hoop_{hz}", 0.34, 0.022, (0.0, 0.0, hz), mats["iron"], major_seg=16)


def build_amphora(mats: dict) -> None:
    add_terrain_skirt(mats, rx=0.48, ry=0.48, height=0.05, mat_key="earth_base", stones=2, seed=241)
    add_sphere("Belly", 0.30, (0.0, 0.0, 0.42), mats["amphora"], scale=(0.85, 0.85, 1.32), segs=14, rings=10)
    add_cyl("Neck", 0.11, 0.14, 0.30, (0.0, 0.0, 0.88), mats["amphora"], verts=12)
    add_torus("Lip", 0.15, 0.032, (0.0, 0.0, 1.02), mats["amphora"], major_seg=14)
    for sx in (-1.0, 1.0):
        add_torus(f"Handle_{sx}", 0.13, 0.026, (sx * 0.22, 0.0, 0.78), mats["amphora"], rot=(math.pi * 0.5, 0.0, 0.0), major_seg=12)


def build_rock(mats: dict) -> None:
    add_terrain_skirt(mats, rx=0.92, ry=0.82, height=0.08, mat_key="grass_mound", stones=3, seed=251)
    add_sphere("RockMain", 0.54, (-0.10, 0.0, 0.28), mats["stone"], scale=(1.18, 0.92, 0.72), jitter=0.22, seed=252, segs=10, rings=7, smooth=False)
    add_sphere("RockSide", 0.34, (0.42, -0.18, 0.20), mats["stone_dark"], scale=(1.05, 0.90, 0.68), jitter=0.24, seed=253, segs=9, rings=6, smooth=False)


def build_log_pile(mats: dict) -> None:
    add_terrain_skirt(mats, rx=0.98, ry=0.72, height=0.07, mat_key="earth_base", stones=3, seed=261)
    positions = [(-0.26, 0.18), (0.0, 0.18), (0.26, 0.18), (-0.13, 0.40), (0.13, 0.40), (0.0, 0.62)]
    for i, (py, pz) in enumerate(positions):
        add_cyl(f"PileLog_{i}", 0.13, 0.13, 1.28, (0.0, py, pz), mats["wood_log"], rot=(0.0, math.pi * 0.5, 0.0), verts=9)


def build_signpost(mats: dict) -> None:
    add_terrain_skirt(mats, rx=0.58, ry=0.58, height=0.08, mat_key="grass_mound", stones=4, seed=271)
    add_cyl("Post", 0.07, 0.06, 1.56, (0.0, 0.0, 0.80), mats["wood_dark"], verts=8)
    add_box("Board", (0.96, 0.09, 0.24), (0.18, -0.05, 1.26), mats["wood_light"], rot=(0.0, 0.0, 0.16), bevel=0.02)
    add_box("Board2", (0.82, 0.09, 0.22), (-0.12, -0.04, 0.96), mats["wood_log"], rot=(0.0, 0.0, -0.35), bevel=0.02)


def build_campfire(mats: dict) -> None:
    add_terrain_skirt(mats, rx=0.78, ry=0.78, height=0.07, mat_key="earth_base", stones=9, seed=281)
    add_cyl("AshBed", 0.42, 0.36, 0.10, (0.0, 0.0, 0.08), mats["charcoal"], verts=12)
    add_cyl("Embers", 0.28, 0.22, 0.08, (0.0, 0.0, 0.12), mats["ember"], verts=10)
    for i in range(4):
        a = i * math.pi * 0.5 + 0.35
        add_cyl(
            f"Log_{i}", 0.065, 0.06, 0.62,
            (math.cos(a) * 0.18, math.sin(a) * 0.18, 0.16),
            mats["wood_dark"],
            rot=(math.radians(74.0), 0.0, a + 0.5),
            verts=7,
        )


def build_bush(mats: dict) -> None:
    add_terrain_skirt(mats, rx=0.82, ry=0.74, height=0.06, mat_key="grass_mound", stones=3, seed=291)
    blobs = [
        (0.0, 0.0, 0.38, 0.46, 292),
        (-0.34, 0.10, 0.30, 0.34, 293),
        (0.32, -0.08, 0.32, 0.35, 294),
        (0.06, 0.26, 0.44, 0.30, 295),
    ]
    for i, (bx, by, bz, br, sd) in enumerate(blobs):
        add_sphere(f"Bush_{i}", br, (bx, by, bz), mats["leaf_oak"], scale=(1.08, 1.04, 0.78), jitter=0.19, seed=sd, segs=10, rings=7)
    for i, (fx, fy, fz) in enumerate([(-0.18, -0.32, 0.46), (0.16, -0.30, 0.42), (0.02, -0.22, 0.64)]):
        add_sphere(f"Berry_{i}", 0.05, (fx, fy, fz), mats["red_paint"], segs=7, rings=5)


def build_barricade(mats: dict) -> None:
    add_terrain_skirt(mats, rx=1.18, ry=0.68, height=0.08, mat_key="earth_base", stones=5, seed=301)
    for sx in (-0.52, 0.0, 0.52):
        add_cyl(f"StakeA_{sx}", 0.085, 0.02, 1.28, (sx, -0.08, 0.48), mats["wood_dark"], rot=(math.radians(34.0), 0.0, 0.0), verts=7)
        add_cyl(f"StakeB_{sx}", 0.085, 0.02, 1.20, (sx + 0.14, 0.10, 0.44), mats["wood_log"], rot=(math.radians(-32.0), 0.0, 0.0), verts=7)
    add_cyl("CrossLog", 0.095, 0.09, 1.62, (0.04, 0.0, 0.42), mats["wood_light"], rot=(0.0, math.pi * 0.5, 0.0), verts=8)


def build_torch(mats: dict) -> None:
    add_terrain_skirt(mats, rx=0.52, ry=0.52, height=0.07, mat_key="earth_base", stones=4, seed=311)
    add_cyl("Pole", 0.07, 0.055, 1.62, (0.0, 0.0, 0.84), mats["wood_dark"], verts=8)
    add_cyl("Basket", 0.16, 0.11, 0.24, (0.0, 0.0, 1.68), mats["iron"], verts=10)
    add_torus("BasketRim", 0.16, 0.024, (0.0, 0.0, 1.80), mats["iron"], major_seg=12)
    add_sphere("Ember", 0.12, (0.0, 0.0, 1.78), mats["ember"], scale=(1.0, 1.0, 0.72), segs=9, rings=6)


def build_banner(mats: dict) -> None:
    add_terrain_skirt(mats, rx=0.55, ry=0.55, height=0.08, mat_key="earth_base", stones=4, seed=321)
    add_cyl("Pole", 0.06, 0.045, 2.55, (-0.18, 0.0, 1.30), mats["wood_dark"], verts=8)
    add_cyl("CrossBar", 0.04, 0.035, 0.92, (0.24, 0.0, 2.34), mats["wood_log"], rot=(0.0, math.pi * 0.5, 0.0), verts=7)
    add_box("Cloth", (0.76, 0.05, 1.24), (0.24, 0.0, 1.68), mats["red_paint"], bevel=0.01)
    add_torus("SunRing", 0.18, 0.028, (0.24, -0.04, 1.76), mats["gold"], rot=(math.pi * 0.5, 0.0, 0.0), major_seg=14)
    add_cyl("SunCore", 0.065, 0.065, 0.06, (0.24, -0.04, 1.76), mats["gold"], rot=(math.pi * 0.5, 0.0, 0.0), verts=10)


def build_skull_pile(mats: dict) -> None:
    add_terrain_skirt(mats, rx=0.72, ry=0.66, height=0.07, mat_key="stone_dark", stones=4, seed=331)
    bone = mats["wood_light"]
    coords = [(-0.20, -0.10, 0.16), (0.18, -0.08, 0.16), (0.0, 0.18, 0.16), (-0.06, 0.0, 0.36)]
    for i, (bx, by, bz) in enumerate(coords):
        add_sphere(f"Skull_{i}", 0.15, (bx, by, bz), bone, scale=(0.94, 1.05, 0.96), segs=10, rings=8)
        add_cyl(f"Jaw_{i}", 0.09, 0.07, 0.09, (bx, by - 0.06, bz - 0.10), bone, verts=8)
    for i in range(3):
        add_cyl(f"Femur_{i}", 0.032, 0.032, 0.56, (0.05 * i - 0.05, -0.22, 0.10), bone, rot=(0.1, math.pi * 0.5, 0.6 * i - 0.4), verts=6)


# =====================================================================
# Rejestr: (klucz, builder, rozmiar_px, ortho_scale, target_z, displayW, displayH)
# =====================================================================

PROPS: List[Tuple[str, Callable[[dict], None], int, float, float, int, int]] = [
    # Budynki (224×224)
    ("hut", build_hut, 224, 5.4, 1.22, 124, 124),
    ("dugout", build_dugout, 224, 4.4, 0.90, 108, 108),
    ("watchtower", build_watchtower, 224, 5.1, 1.85, 114, 114),
    ("gate", build_gate, 224, 4.6, 1.20, 112, 112),
    ("palisade", build_palisade, 176, 3.0, 0.82, 74, 74),
    ("merchant_tent", build_merchant_tent, 224, 4.2, 0.95, 102, 102),
    ("merchant_tent_roman", build_merchant_tent_roman, 224, 4.2, 0.95, 102, 102),
    ("kurhan", build_kurhan, 224, 5.0, 0.90, 130, 130),
    ("shipwreck", build_shipwreck, 224, 5.0, 0.88, 128, 128),
    ("znicz", build_znicz, 176, 3.2, 0.55, 78, 78),
    ("dymarka", build_dymarka, 176, 3.4, 0.95, 76, 76),
    ("mielerz", build_mielerz, 176, 3.2, 0.52, 72, 72),
    ("well", build_well, 176, 3.5, 1.05, 78, 78),
    # Drzewa i świątynie (176×176)
    ("oak", build_oak, 176, 4.4, 1.60, 104, 104),
    ("birch", build_birch, 176, 4.1, 1.60, 94, 94),
    ("pine", build_pine, 176, 4.4, 1.68, 98, 98),
    ("willow", build_willow, 176, 4.1, 1.38, 96, 96),
    ("dead_tree", build_dead_tree, 176, 3.8, 1.25, 86, 86),
    ("totem_perun", build_totem_perun, 176, 3.8, 1.32, 86, 86),
    ("totem_weles", build_totem_weles, 176, 3.8, 1.32, 86, 86),
    ("totem_mokosz", build_totem_mokosz, 176, 3.8, 1.32, 86, 86),
    ("menhir", build_menhir, 176, 3.4, 1.08, 76, 76),
    # Mniejsze obiekty (128×128)
    ("boat", build_boat, 128, 2.8, 0.30, 66, 66),
    ("anvil", build_anvil, 128, 2.2, 0.48, 48, 48),
    ("chest", build_chest, 128, 2.1, 0.38, 46, 46),
    ("chest_open", build_chest_open, 128, 2.1, 0.38, 46, 46),
    ("barrel", build_barrel, 128, 2.0, 0.44, 42, 42),
    ("amphora", build_amphora, 128, 2.0, 0.48, 42, 42),
    ("rock", build_rock, 128, 2.4, 0.34, 52, 52),
    ("log_pile", build_log_pile, 128, 2.5, 0.36, 54, 54),
    ("signpost", build_signpost, 128, 2.6, 0.78, 56, 56),
    ("campfire", build_campfire, 128, 2.1, 0.22, 46, 46),
    ("bush", build_bush, 128, 2.3, 0.38, 48, 48),
    ("barricade", build_barricade, 128, 2.8, 0.44, 62, 62),
    ("torch", build_torch, 128, 2.8, 0.92, 54, 54),
    ("banner", build_banner, 128, 3.3, 1.24, 68, 68),
    ("skull_pile", build_skull_pile, 128, 2.1, 0.28, 44, 44),
]


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    META_PATH.parent.mkdir(parents=True, exist_ok=True)

    # Filtrowanie argumentów po "--"
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    only = set(argv)

    scene = reset_scene()
    setup_lights()
    setup_shadow_catcher(size=18.0)
    cam = setup_iso_camera(scene)
    mats = make_palette_materials()

    meta: Dict[str, dict] = {}
    if META_PATH.exists():
        try:
            meta = json.loads(META_PATH.read_text(encoding="utf-8"))
        except Exception:
            meta = {}

    for idx, (key, builder, res, ortho, tgt_z, disp_w, disp_h) in enumerate(PROPS):
        if only and key not in only:
            continue
        clear_model_objects()
        builder(mats)

        # Ustaw kamerę dla konkretnego obiektu
        cam.data.ortho_scale = ortho
        from mathutils import Euler, Vector
        rot = cam.rotation_euler
        direction = rot.to_matrix() @ Vector((0.0, 0.0, 1.0))
        cam.location = Vector((0.0, 0.0, tgt_z)) + direction * 18.0
        scene.render.resolution_x = res
        scene.render.resolution_y = res

        ax, ay = compute_ground_anchor(scene, cam, (0.0, 0.0, 0.0))
        out_path = OUT_DIR / f"{key}.png"
        scene.render.filepath = str(out_path)
        print(f"[Props {idx+1:2d}/{len(PROPS)}] Renderuję {key} ({res}x{res}, anchor={ax},{ay})...")
        bpy.ops.render.render(write_still=True)

        meta[key] = {
            "file": str(out_path.name),
            "w": res,
            "h": res,
            "anchorX": ax,
            "anchorY": ay,
            "displayW": disp_w,
            "displayH": disp_h,
        }

    META_PATH.write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"GOTOWE! Zapisano {len(meta)} metadanych w {META_PATH}")


if __name__ == "__main__":
    main()

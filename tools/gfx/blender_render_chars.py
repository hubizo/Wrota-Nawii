#!/usr/bin/env python3
"""
Blender 3D (headless) — Generator animowanych postaci 3D (drużyna, NPC, 14 typów wrogów/bossów)
dla gry „WROTA NAWII: Pieśń Popiołu i Bursztynu”.

Każda postać ma hierarchię części ciała (Empty pivoty: miednica, tułów, głowa, lewa/prawa noga,
lewa/prawa ręka z bronią/tarczą, peleryna, dodatki ról NPC) i jest renderowana w klatkach animacji:
- idle: 2 klatki (oddech)
- walk: 4 klatki (płynny wykrok, machanie rękami i peleryną)
- attack: 2 klatki (zamach -> cięcie)

Użycie:
  /Applications/Blender.app/Contents/MacOS/Blender --background --python tools/gfx/blender_render_chars.py
  # Opcjonalnie filtr:
  /Applications/Blender.app/Contents/MacOS/Blender --background --python tools/gfx/blender_render_chars.py -- hero_druzynnik wolf
"""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import bpy
from mathutils import Euler, Vector

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from blender_common import (  # noqa: E402
    add_box,
    add_cyl,
    add_empty,
    add_sphere,
    add_torus,
    clear_model_objects,
    compute_ground_anchor,
    make_material,
    reset_scene,
    setup_iso_camera,
    setup_lights,
    setup_shadow_catcher,
)

ROOT = SCRIPT_DIR.parents[1]
CHARS_DIR = ROOT / "tools" / "gfx" / "blender_build" / "chars"
ENEMIES_DIR = ROOT / "tools" / "gfx" / "blender_build" / "enemies"
CHARS_META = ROOT / "tools" / "gfx" / "blender_build" / "chars_meta.json"
ENEMIES_META = ROOT / "tools" / "gfx" / "blender_build" / "enemies_meta.json"


# =====================================================================
# Rig humanoidalny 3D (złożona sylwetka słowiańska + animacje)
# =====================================================================

class HumanoidRig:
    def __init__(self, spec: dict):
        self.spec = spec
        s = spec.get("scale", 1.0)
        self.scale = s
        self.root = add_empty("Root", (0.0, 0.0, 0.0))
        self.root.scale = (s, s, s)
        # Lekki obrót w prawo-przód dla klasycznej czytelnej sylwetki izometrycznej 3/4
        self.base_yaw = math.radians(-20.0)
        self.root.rotation_euler = (0.0, 0.0, self.base_yaw)

        # Materiały postaci
        body = make_material(f"m_{spec['key']}_body", spec["body"], roughness=0.78, noise_scale=9.0, bump_strength=0.14)
        accent = make_material(f"m_{spec['key']}_acc", spec["accent"], roughness=0.68, noise_scale=8.0, bump_strength=0.10,
                               emission_color=spec["accent"] if spec.get("glow_accent") else None,
                               emission_strength=1.8 if spec.get("glow_accent") else 0.0)
        skin = make_material(f"m_{spec['key']}_skin", spec.get("skin", "#deb38e"), roughness=0.64, noise_scale=10.0, bump_strength=0.05,
                             alpha=0.82 if spec.get("spirit") else 1.0,
                             emission_color=spec.get("skin") if spec.get("spirit") else None,
                             emission_strength=0.75 if spec.get("spirit") else 0.0)
        cloth_dark = make_material(f"m_{spec['key']}_dark", spec.get("cloak", "#3a281d"), roughness=0.88, noise_scale=8.0, bump_strength=0.16)
        boots = make_material("m_shared_boots", "#3a2617", roughness=0.85, noise_scale=10.0, bump_strength=0.12)
        iron = make_material("m_shared_iron", "#8e8c86", roughness=0.35, metallic=0.88, noise_scale=12.0, bump_strength=0.08)
        wood = make_material("m_shared_wood", "#78512c", roughness=0.80, noise_scale=9.0, bump_strength=0.14)
        gold = make_material("m_shared_gold", "#e8bd54", roughness=0.32, metallic=0.92, noise_scale=8.0, bump_strength=0.04)
        fur = make_material(f"m_{spec['key']}_fur", spec.get("fur_color", "#6e5c4b"), roughness=0.96, noise_scale=18.0, bump_strength=0.28)
        hair = make_material(f"m_{spec['key']}_hair", spec.get("hair_color", "#4a3320"), roughness=0.86, noise_scale=14.0, bump_strength=0.15)

        self.hips = add_empty("Hips", (0.0, 0.0, 0.72), parent=self.root)
        self.torso = add_empty("Torso", (0.0, 0.0, 0.02), parent=self.hips)

        # Nogi
        self.leg_l = add_empty("LegL", (-0.15, 0.0, 0.0), parent=self.hips)
        self.leg_r = add_empty("LegR", (0.15, 0.0, 0.0), parent=self.hips)
        for piv, tag in ((self.leg_l, "L"), (self.leg_r, "R")):
            add_cyl(f"Thigh_{tag}", 0.11, 0.095, 0.36, (0.0, 0.0, -0.18), cloth_dark, verts=10, parent=piv)
            add_cyl(f"Shin_{tag}", 0.09, 0.075, 0.30, (0.0, 0.0, -0.46), boots, verts=10, parent=piv)
            add_box(f"Foot_{tag}", (0.15, 0.25, 0.10), (0.0, -0.05, -0.66), boots, bevel=0.02, parent=piv)

        # Tułów / tunika (masywniejszy dla bossów/kowala/Boruty)
        broad = spec.get("broad", 1.0)
        add_cyl("Skirt", 0.30 * broad, 0.24 * broad, 0.36, (0.0, 0.0, 0.04), body, verts=12, parent=self.torso)
        add_cyl("Chest", 0.23 * broad, 0.28 * broad, 0.50, (0.0, 0.0, 0.38), body, verts=12, parent=self.torso)
        # Pas i ozdobna krajka
        add_torus("Belt", 0.255 * broad, 0.042, (0.0, 0.0, 0.18), accent, major_seg=14, parent=self.torso)
        add_box("Buckle", (0.10, 0.06, 0.09), (0.0, -0.25 * broad, 0.18), gold, parent=self.torso)

        # Futrzany kołnierz
        if spec.get("fur_collar"):
            add_torus("FurCollar", 0.24 * broad, 0.085, (0.0, 0.0, 0.62), fur, major_seg=14, parent=self.torso)

        # Falująca peleryna
        self.cloak = add_empty("CloakPiv", (0.0, 0.20 * broad, 0.60), parent=self.torso)
        add_box("CloakMesh", (0.50 * broad, 0.07, 0.86), (0.0, 0.07, -0.42), cloth_dark, rot=(math.radians(8.0), 0.0, 0.0), bevel=0.02, parent=self.cloak)

        # Tobołek kupiecki / kosz zielarki
        if spec.get("has_pack"):
            add_box("MerchantPack", (0.48, 0.34, 0.58), (0.0, 0.34, 0.42), wood, bevel=0.04, parent=self.torso)
            add_cyl("PackRoll", 0.11, 0.11, 0.56, (0.0, 0.36, 0.74), accent, rot=(0.0, math.pi * 0.5, 0.0), verts=10, parent=self.torso)
            add_sphere("AmberPouch", 0.11, (0.28, 0.28, 0.26), make_material("m_pack_amber", "#ffae2b", roughness=0.2, emission_color="#ff991a", emission_strength=0.6), parent=self.torso)
        if spec.get("has_basket"):
            add_cyl("HerbBasket", 0.16, 0.12, 0.24, (-0.34, -0.06, 0.14), wood, verts=10, parent=self.torso)
            add_sphere("Herbs", 0.14, (-0.34, -0.06, 0.27), make_material("m_herbs", "#4fa85f", roughness=0.8), scale=(1.0, 1.0, 0.6), parent=self.torso)

        # Głowa
        self.head = add_empty("HeadPiv", (0.0, 0.0, 0.68), parent=self.torso)
        add_sphere("Head", 0.19, (0.0, 0.0, 0.17), skin, scale=(0.94, 0.96, 1.08), segs=14, rings=10, parent=self.head)

        # Oczy (dla bossów/zjaw świecące)
        eye_col = spec.get("eye_color", "#1f1812")
        eye_mat = make_material(f"m_{spec['key']}_eye", eye_col, roughness=0.3,
                                emission_color=eye_col if spec.get("glow_eyes") else None,
                                emission_strength=3.0 if spec.get("glow_eyes") else 0.0)
        for sx in (-0.065, 0.065):
            add_sphere(f"Eye_{sx}", 0.025, (sx, -0.17, 0.19), eye_mat, segs=8, rings=6, parent=self.head)

        # Broda / warkocze / włosy
        if spec.get("beard"):
            add_sphere("Beard", 0.14, (0.0, -0.11, 0.05), hair, scale=(0.95, 0.72, 1.15), segs=10, rings=8, parent=self.head)
        if spec.get("braids"):
            for sx in (-0.16, 0.16):
                add_cyl(f"Braid_{sx}", 0.045, 0.032, 0.42, (sx, 0.02, -0.02), hair, verts=7, parent=self.head)

        # Nakrycia głowy
        if spec.get("helmet"):
            add_sphere("Helmet", 0.21, (0.0, 0.0, 0.22), iron, scale=(1.0, 1.02, 0.88), segs=12, rings=8, parent=self.head)
            add_cyl("HelmetSpike", 0.055, 0.015, 0.18, (0.0, 0.0, 0.42), gold, verts=8, parent=self.head)
        elif spec.get("hood"):
            add_sphere("Hood", 0.22, (0.0, 0.03, 0.21), body, scale=(1.04, 1.12, 1.05), segs=12, rings=9, parent=self.head)
        elif spec.get("wreath"):
            add_torus("Wreath", 0.19, 0.035, (0.0, 0.0, 0.28), make_material(f"m_{spec['key']}_wreath", spec.get("wreath_color", "#7abf4c"), roughness=0.8), major_seg=14, parent=self.head)
        elif spec.get("crown"):
            add_torus("CrownBase", 0.18, 0.035, (0.0, 0.0, 0.30), gold, major_seg=14, parent=self.head)
            for i in range(5):
                a = (i / 5.0) * math.pi * 2.0
                add_cyl(f"CrownPt_{i}", 0.032, 0.008, 0.16, (math.cos(a) * 0.17, math.sin(a) * 0.17, 0.39), gold, verts=5, parent=self.head)
        elif spec.get("antlers"):
            ant_mat = make_material("m_antlers", "#5c4128", roughness=0.88)
            for sx in (-1.0, 1.0):
                add_cyl(f"AntMain_{sx}", 0.042, 0.018, 0.62, (sx * 0.26, 0.0, 0.48), ant_mat, rot=(0.0, sx * math.radians(42.0), 0.0), verts=6, parent=self.head)
                add_cyl(f"AntSub_{sx}", 0.025, 0.010, 0.30, (sx * 0.34, -0.02, 0.66), ant_mat, rot=(0.0, sx * math.radians(12.0), 0.0), verts=5, parent=self.head)
        elif spec.get("horns"):
            horn_mat = make_material("m_horns", "#241b17", roughness=0.65)
            for sx in (-1.0, 1.0):
                add_cyl(f"Horn_{sx}", 0.055, 0.012, 0.42, (sx * 0.20, -0.02, 0.39), horn_mat, rot=(math.radians(-18.0), sx * math.radians(34.0), 0.0), verts=7, parent=self.head)

        # Skrzydła (Strzyga)
        if spec.get("wings"):
            wing_mat = make_material(f"m_{spec['key']}_wing", "#2b0d14", roughness=0.82)
            for sx in (-1.0, 1.0):
                add_box(f"Wing_{sx}", (0.72, 0.06, 0.42), (sx * 0.48, 0.22, 0.48), wing_mat, rot=(0.0, sx * math.radians(-24.0), sx * math.radians(-18.0)), parent=self.torso)

        # Ręce
        self.arm_l = add_empty("ArmL", (-0.30 * broad, 0.0, 0.54), parent=self.torso)
        self.arm_r = add_empty("ArmR", (0.30 * broad, 0.0, 0.54), parent=self.torso)
        for piv, tag in ((self.arm_l, "L"), (self.arm_r, "R")):
            add_cyl(f"UpperArm_{tag}", 0.088, 0.075, 0.42, (0.0, 0.0, -0.20), body, verts=9, parent=piv)
            add_sphere(f"Hand_{tag}", 0.075, (0.0, 0.0, -0.44), skin, segs=8, rings=6, parent=piv)

        # Tarcza na lewej ręce
        if spec.get("shield"):
            sh_mat = make_material(f"m_{spec['key']}_sh", spec.get("shield_color", "#7c4c24"), roughness=0.76)
            sh = add_cyl("Shield", 0.32, 0.32, 0.055, (-0.12, -0.10, -0.26), sh_mat, rot=(math.pi * 0.5, 0.0, math.radians(-25.0)), verts=16, parent=self.arm_l)
            add_torus("ShieldRim", 0.31, 0.024, (0.0, 0.0, 0.0), gold, major_seg=16, parent=sh)
            add_cyl("ShieldBoss", 0.075, 0.04, 0.08, (0.0, 0.0, 0.04), iron, verts=10, parent=sh)

        # Broń w prawej ręce
        wp = spec.get("weapon")
        if wp == "sword":
            add_cyl("SwordHilt", 0.032, 0.032, 0.22, (0.0, -0.05, -0.46), wood, rot=(math.pi * 0.5, 0.0, 0.0), verts=6, parent=self.arm_r)
            add_box("SwordGuard", (0.20, 0.04, 0.05), (0.0, -0.16, -0.46), gold, parent=self.arm_r)
            add_box("SwordBlade", (0.075, 0.78, 0.025), (0.0, -0.56, -0.46), iron, parent=self.arm_r)
        elif wp == "axe" or wp == "hammer":
            add_cyl("Shaft", 0.032, 0.032, 0.92, (0.0, -0.26, -0.34), wood, rot=(math.radians(65.0), 0.0, 0.0), verts=7, parent=self.arm_r)
            if wp == "axe":
                add_box("AxeHead", (0.055, 0.28, 0.24), (0.0, -0.56, -0.16), iron, bevel=0.015, parent=self.arm_r)
            else:
                add_box("HammerHead", (0.26, 0.16, 0.16), (0.0, -0.58, -0.16), iron, bevel=0.02, parent=self.arm_r)
        elif wp == "spear":
            add_cyl("SpearShaft", 0.028, 0.028, 1.72, (0.0, -0.12, -0.10), wood, rot=(math.radians(18.0), 0.0, 0.0), verts=7, parent=self.arm_r)
            add_cyl("SpearTip", 0.065, 0.01, 0.30, (0.0, -0.38, 0.72), iron, rot=(math.radians(18.0), 0.0, 0.0), verts=6, parent=self.arm_r)
        elif wp == "staff":
            add_cyl("StaffShaft", 0.034, 0.030, 1.56, (0.0, -0.10, -0.14), wood, rot=(math.radians(12.0), 0.0, 0.0), verts=8, parent=self.arm_r)
            add_sphere("StaffOrb", 0.10, (0.0, -0.26, 0.62), accent, segs=10, rings=8, parent=self.arm_r)
        elif wp == "bow":
            add_torus("BowArc", 0.44, 0.026, (0.0, -0.26, -0.30), wood, rot=(0.0, math.pi * 0.5, 0.0), major_seg=16, parent=self.arm_r)
        elif wp == "dagger":
            add_box("Dagger", (0.05, 0.38, 0.02), (0.0, -0.32, -0.44), iron, parent=self.arm_r)

    def set_pose(self, state: str, frame_idx: int) -> None:
        # Reset
        self.hips.location = (0.0, 0.0, 0.72)
        self.torso.rotation_euler = (0.0, 0.0, 0.0)
        self.head.rotation_euler = (0.0, 0.0, 0.0)
        self.leg_l.rotation_euler = (0.0, 0.0, 0.0)
        self.leg_r.rotation_euler = (0.0, 0.0, 0.0)
        self.arm_l.rotation_euler = (0.0, 0.0, 0.0)
        self.arm_r.rotation_euler = (math.radians(-12.0), 0.0, 0.0)
        self.cloak.rotation_euler = (math.radians(6.0), 0.0, 0.0)

        if state == "idle":
            if frame_idx == 1:
                self.hips.location = (0.0, 0.0, 0.75)
                self.torso.rotation_euler = (math.radians(-3.0), 0.0, 0.0)
                self.cloak.rotation_euler = (math.radians(14.0), 0.0, 0.0)
                self.arm_r.rotation_euler = (math.radians(-18.0), 0.0, 0.0)
        elif state == "walk":
            ang = [0.52, 0.08, -0.52, -0.08][frame_idx % 4]
            bob = [0.02, 0.07, 0.02, 0.07][frame_idx % 4]
            self.hips.location = (0.0, 0.0, 0.72 + bob)
            self.leg_l.rotation_euler = (ang, 0.0, 0.0)
            self.leg_r.rotation_euler = (-ang, 0.0, 0.0)
            self.arm_l.rotation_euler = (-ang * 0.65, 0.0, 0.0)
            self.arm_r.rotation_euler = (ang * 0.65 - 0.18, 0.0, 0.0)
            self.torso.rotation_euler = (math.radians(5.0), 0.0, ang * 0.16)
            self.cloak.rotation_euler = (math.radians(20.0 + abs(ang) * 14.0), 0.0, 0.0)
        elif state == "attack":
            if frame_idx == 0:
                # Wind-up (zamach do góry/tyłu)
                self.hips.location = (0.0, 0.0, 0.74)
                self.torso.rotation_euler = (math.radians(-8.0), 0.0, math.radians(-18.0))
                self.arm_r.rotation_euler = (math.radians(-125.0), 0.0, math.radians(-15.0))
                self.arm_l.rotation_euler = (math.radians(-20.0), 0.0, math.radians(15.0))
                self.leg_r.rotation_euler = (math.radians(18.0), 0.0, 0.0)
                self.cloak.rotation_euler = (math.radians(18.0), 0.0, 0.0)
            else:
                # Strike (cięcie w przód)
                self.hips.location = (0.0, -0.10, 0.69)
                self.torso.rotation_euler = (math.radians(18.0), 0.0, math.radians(20.0))
                self.arm_r.rotation_euler = (math.radians(-25.0), 0.0, math.radians(20.0))
                self.arm_l.rotation_euler = (math.radians(28.0), 0.0, 0.0)
                self.leg_l.rotation_euler = (math.radians(-22.0), 0.0, 0.0)
                self.leg_r.rotation_euler = (math.radians(28.0), 0.0, 0.0)
                self.cloak.rotation_euler = (math.radians(32.0), 0.0, 0.0)


# =====================================================================
# Rig czworonożny (wilk, dzik)
# =====================================================================

class QuadrupedRig:
    def __init__(self, spec: dict):
        self.spec = spec
        is_boar = spec["key"] == "boar"
        self.root = add_empty("Root", (0.0, 0.0, 0.0))
        self.root.rotation_euler = (0.0, 0.0, math.radians(-30.0))

        fur = make_material(f"m_{spec['key']}_fur", spec["body"], roughness=0.92, noise_scale=14.0, bump_strength=0.28)
        dark = make_material(f"m_{spec['key']}_dark", spec["accent"], roughness=0.88, noise_scale=12.0, bump_strength=0.18)
        eye = make_material(f"m_{spec['key']}_eye", spec["eye_color"], roughness=0.2, emission_color=spec["eye_color"], emission_strength=3.0)
        tusk = make_material("m_tusk", "#e8dec2", roughness=0.45)

        self.body = add_empty("BodyPiv", (0.0, 0.0, 0.50), parent=self.root)
        add_sphere("Torso", 0.34, (0.0, 0.0, 0.0), fur, scale=(0.82 if not is_boar else 0.98, 1.55, 0.78 if not is_boar else 0.96), segs=12, rings=9, parent=self.body)
        if is_boar:
            # Szczecina na grzbiecie
            add_box("Mane", (0.12, 0.78, 0.16), (0.0, -0.05, 0.32), dark, parent=self.body)

        self.head = add_empty("HeadPiv", (0.0, -0.46, 0.10), parent=self.body)
        add_sphere("Head", 0.22, (0.0, -0.14, 0.04), fur, scale=(0.88, 1.15, 0.85), segs=10, rings=8, parent=self.head)
        add_cyl("Snout", 0.11, 0.06, 0.26, (0.0, -0.36, 0.0), dark, rot=(math.pi * 0.5, 0.0, 0.0), verts=8, parent=self.head)
        for sx in (-0.11, 0.11):
            add_sphere(f"Eye_{sx}", 0.025, (sx, -0.26, 0.09), eye, segs=6, rings=5, parent=self.head)
        if is_boar:
            for sx in (-1.0, 1.0):
                add_cyl(f"Tusk_{sx}", 0.032, 0.008, 0.20, (sx * 0.11, -0.36, -0.02), tusk, rot=(math.radians(-42.0), sx * math.radians(24.0), 0.0), verts=6, parent=self.head)
        else:
            for sx in (-1.0, 1.0):
                add_cyl(f"Ear_{sx}", 0.065, 0.012, 0.18, (sx * 0.12, -0.10, 0.24), dark, rot=(0.0, sx * math.radians(15.0), 0.0), verts=5, parent=self.head)

        self.legs = []
        leg_coords = [(-0.18, -0.34), (0.18, -0.34), (-0.18, 0.34), (0.18, 0.34)]
        for i, (lx, ly) in enumerate(leg_coords):
            piv = add_empty(f"Leg_{i}", (lx, ly, -0.04), parent=self.body)
            add_cyl(f"LegMesh_{i}", 0.072, 0.052, 0.48, (0.0, 0.0, -0.24), dark, verts=8, parent=piv)
            self.legs.append(piv)

        self.tail = add_empty("TailPiv", (0.0, 0.48, 0.06), parent=self.body)
        if is_boar:
            add_cyl("Tail", 0.03, 0.015, 0.22, (0.0, 0.10, 0.0), dark, rot=(math.radians(60.0), 0.0, 0.0), verts=6, parent=self.tail)
        else:
            add_cyl("Tail", 0.065, 0.035, 0.48, (0.0, 0.20, -0.06), fur, rot=(math.radians(68.0), 0.0, 0.0), verts=7, parent=self.tail)

    def set_pose(self, state: str, frame_idx: int) -> None:
        self.body.location = (0.0, 0.0, 0.50)
        self.body.rotation_euler = (0.0, 0.0, 0.0)
        self.head.rotation_euler = (0.0, 0.0, 0.0)
        for piv in self.legs:
            piv.rotation_euler = (0.0, 0.0, 0.0)
        self.tail.rotation_euler = (0.0, 0.0, 0.0)

        if state == "idle":
            if frame_idx == 1:
                self.body.location = (0.0, 0.0, 0.53)
                self.head.rotation_euler = (math.radians(-6.0), 0.0, 0.0)
                self.tail.rotation_euler = (0.0, 0.0, math.radians(14.0))
        elif state == "walk":
            a = [0.46, 0.06, -0.46, -0.06][frame_idx % 4]
            self.body.location = (0.0, 0.0, 0.50 + abs(a) * 0.08)
            self.legs[0].rotation_euler = (a, 0.0, 0.0)
            self.legs[1].rotation_euler = (-a, 0.0, 0.0)
            self.legs[2].rotation_euler = (-a, 0.0, 0.0)
            self.legs[3].rotation_euler = (a, 0.0, 0.0)
            self.tail.rotation_euler = (0.0, 0.0, a * 0.5)
        elif state == "attack":
            if frame_idx == 0:
                self.body.location = (0.0, 0.08, 0.44)
                self.body.rotation_euler = (math.radians(-14.0), 0.0, 0.0)
                self.head.rotation_euler = (math.radians(12.0), 0.0, 0.0)
            else:
                self.body.location = (0.0, -0.14, 0.62)
                self.body.rotation_euler = (math.radians(16.0), 0.0, 0.0)
                self.legs[0].rotation_euler = (math.radians(-58.0), 0.0, 0.0)
                self.legs[1].rotation_euler = (math.radians(-58.0), 0.0, 0.0)
                self.legs[2].rotation_euler = (math.radians(42.0), 0.0, 0.0)
                self.legs[3].rotation_euler = (math.radians(42.0), 0.0, 0.0)


# =====================================================================
# Specyfikacje postaci, NPC i 14 wrogów
# =====================================================================

CHAR_SPECS: List[dict] = [
    # Drużyna i towarzysze (z widokiem od pleców: idle_back×2, walk_back×2 dla kompaktowego atlasu)
    {"key": "hero_druzynnik", "body": "#7c3b29", "accent": "#f5cb6e", "cloak": "#4a1f16", "helmet": True, "fur_collar": True, "beard": True, "shield": True, "weapon": "sword", "anims": [("idle", 2), ("walk", 4), ("attack", 2), ("idle_back", 2), ("walk_back", 2)], "res": 112, "ortho": 2.45, "tgt_z": 0.90, "disp": 54},
    {"key": "hero_zerca", "body": "#2b5668", "accent": "#76e8dd", "cloak": "#1c3845", "hood": True, "beard": True, "weapon": "staff", "glow_accent": True, "anims": [("idle", 2), ("walk", 4), ("attack", 2), ("idle_back", 2), ("walk_back", 2)], "res": 112, "ortho": 2.50, "tgt_z": 0.92, "disp": 54},
    {"key": "hero_tropiciel", "body": "#36592b", "accent": "#d9b066", "cloak": "#223b1c", "hood": True, "weapon": "bow", "anims": [("idle", 2), ("walk", 4), ("attack", 2), ("idle_back", 2), ("walk_back", 2)], "res": 112, "ortho": 2.45, "tgt_z": 0.90, "disp": 54},
    {"key": "hero_wiedzma", "body": "#5b3259", "accent": "#e09cff", "cloak": "#391d38", "wreath": True, "braids": True, "weapon": "staff", "glow_accent": True, "anims": [("idle", 2), ("walk", 4), ("attack", 2), ("idle_back", 2), ("walk_back", 2)], "res": 112, "ortho": 2.50, "tgt_z": 0.92, "disp": 54},
    {"key": "comp_boruta", "body": "#6e3824", "accent": "#e8a048", "cloak": "#3d261a", "fur_collar": True, "beard": True, "hair_color": "#a84a22", "broad": 1.16, "shield": True, "weapon": "axe", "anims": [("idle", 2), ("walk", 4), ("attack", 2), ("idle_back", 2), ("walk_back", 2)], "res": 112, "ortho": 2.52, "tgt_z": 0.92, "disp": 56},
    {"key": "comp_dobroslawa", "body": "#8f3428", "accent": "#f5cb6e", "cloak": "#571f18", "wreath": True, "braids": True, "shield": True, "weapon": "spear", "anims": [("idle", 2), ("walk", 4), ("attack", 2), ("idle_back", 2), ("walk_back", 2)], "res": 112, "ortho": 2.52, "tgt_z": 0.94, "disp": 54},
    {"key": "comp_radosz", "body": "#425932", "accent": "#f0c259", "cloak": "#2b3b20", "hood": True, "weapon": "bow", "anims": [("idle", 2), ("walk", 4), ("attack", 2), ("idle_back", 2), ("walk_back", 2)], "res": 112, "ortho": 2.45, "tgt_z": 0.90, "disp": 54},
    # Archetypy NPC (4 klatki: idle×2, walk×2)
    {"key": "npc_merchant", "body": "#8c5c2e", "accent": "#f5b938", "cloak": "#5c3b1c", "fur_collar": True, "beard": True, "has_pack": True, "anims": [("idle", 2), ("walk", 2)], "res": 112, "ortho": 2.52, "tgt_z": 0.90, "disp": 54},
    {"key": "npc_guard", "body": "#524a42", "accent": "#d9b066", "cloak": "#382c24", "helmet": True, "shield": True, "weapon": "spear", "anims": [("idle", 2), ("walk", 2)], "res": 112, "ortho": 2.52, "tgt_z": 0.94, "disp": 54},
    {"key": "npc_priest", "body": "#d9d0bd", "accent": "#e8b94d", "cloak": "#8c7f68", "hood": True, "beard": True, "hair_color": "#d6d2c9", "weapon": "staff", "anims": [("idle", 2), ("walk", 2)], "res": 112, "ortho": 2.50, "tgt_z": 0.92, "disp": 54},
    {"key": "npc_smith", "body": "#5c3a26", "accent": "#d96d38", "cloak": "#2e2018", "beard": True, "broad": 1.15, "weapon": "hammer", "anims": [("idle", 2), ("walk", 2)], "res": 112, "ortho": 2.45, "tgt_z": 0.90, "disp": 54},
    {"key": "npc_healer", "body": "#3d6b47", "accent": "#b3f09c", "cloak": "#28472e", "wreath": True, "braids": True, "has_basket": True, "anims": [("idle", 2), ("walk", 2)], "res": 112, "ortho": 2.45, "tgt_z": 0.90, "disp": 54},
    {"key": "npc_elder", "body": "#543b2a", "accent": "#f0c975", "cloak": "#382419", "fur_collar": True, "beard": True, "hair_color": "#dedbd3", "weapon": "staff", "anims": [("idle", 2), ("walk", 2)], "res": 112, "ortho": 2.50, "tgt_z": 0.92, "disp": 54},
    {"key": "npc_villager_m", "body": "#7a6345", "accent": "#c7a268", "cloak": "#4a3c29", "anims": [("idle", 2), ("walk", 2)], "res": 112, "ortho": 2.40, "tgt_z": 0.88, "disp": 52},
    {"key": "npc_villager_f", "body": "#8f4e42", "accent": "#f0d49c", "cloak": "#5c322b", "braids": True, "wreath": True, "wreath_color": "#e86e56", "anims": [("idle", 2), ("walk", 2)], "res": 112, "ortho": 2.40, "tgt_z": 0.88, "disp": 52},
    {"key": "npc_spirit", "body": "#4da6b0", "accent": "#b3fff8", "cloak": "#2d6f78", "skin": "#bff5f0", "spirit": True, "glow_accent": True, "hood": True, "anims": [("idle", 2), ("walk", 2)], "res": 112, "ortho": 2.45, "tgt_z": 0.90, "disp": 54},
]

ENEMY_SPECS: List[dict] = [
    # Standard (112×112, 6 klatek: idle×2, walk×2, attack×2)
    {"key": "wolf", "quad": True, "body": "#66625c", "accent": "#383532", "eye_color": "#ffbe47", "res": 112, "ortho": 2.35, "tgt_z": 0.55, "disp": 54},
    {"key": "boar", "quad": True, "body": "#523a2c", "accent": "#291d16", "eye_color": "#ff6b4a", "res": 112, "ortho": 2.35, "tgt_z": 0.56, "disp": 54},
    {"key": "bandit", "body": "#5e2f24", "accent": "#d95b43", "cloak": "#331c17", "fur_collar": True, "beard": True, "weapon": "axe", "res": 112, "ortho": 2.45, "tgt_z": 0.90, "disp": 54},
    {"key": "bandit_archer", "body": "#4d3528", "accent": "#e07b52", "cloak": "#2e2018", "hood": True, "weapon": "bow", "res": 112, "ortho": 2.45, "tgt_z": 0.90, "disp": 54},
    {"key": "utopiec", "body": "#2b594b", "accent": "#85e0c2", "skin": "#568a7a", "cloak": "#1c3830", "glow_eyes": True, "eye_color": "#9effdb", "res": 112, "ortho": 2.40, "tgt_z": 0.88, "disp": 52},
    {"key": "rusalka", "body": "#44a8ba", "accent": "#b8faff", "skin": "#c2eff5", "spirit": True, "braids": True, "wreath": True, "wreath_color": "#7ce8db", "res": 112, "ortho": 2.42, "tgt_z": 0.90, "disp": 54},
    {"key": "poludnica", "body": "#e6dcc0", "accent": "#ffd966", "skin": "#f5ebd2", "spirit": True, "braids": True, "wreath": True, "wreath_color": "#ffd24d", "weapon": "dagger", "glow_accent": True, "res": 112, "ortho": 2.45, "tgt_z": 0.90, "disp": 54},
    {"key": "strzyga", "body": "#5e1a24", "accent": "#ff634f", "skin": "#d6bfb8", "spirit": True, "braids": True, "wings": True, "glow_eyes": True, "eye_color": "#ff4a3d", "res": 112, "ortho": 2.65, "tgt_z": 0.92, "disp": 58},
    {"key": "draugr", "body": "#364242", "accent": "#7de8e0", "skin": "#9cb0ad", "helmet": True, "shield": True, "shield_color": "#3d4745", "weapon": "sword", "glow_eyes": True, "eye_color": "#66fff0", "res": 112, "ortho": 2.48, "tgt_z": 0.90, "disp": 54},
    {"key": "shaman", "body": "#3f2745", "accent": "#cc66ff", "cloak": "#241529", "hood": True, "antlers": True, "weapon": "staff", "glow_accent": True, "res": 112, "ortho": 2.65, "tgt_z": 0.98, "disp": 58},
    # Bossowie (144×144, większa sylwetka)
    {"key": "leszy", "body": "#2b4d26", "accent": "#9be0a8", "skin": "#6e8f66", "cloak": "#1c3318", "fur_collar": True, "beard": True, "broad": 1.18, "antlers": True, "weapon": "staff", "glow_accent": True, "glow_eyes": True, "eye_color": "#baffb8", "scale": 1.12, "res": 144, "ortho": 3.15, "tgt_z": 1.16, "disp": 78},
    {"key": "bies", "body": "#42161c", "accent": "#ff7a33", "skin": "#6e2c2a", "cloak": "#260c10", "fur_collar": True, "broad": 1.24, "horns": True, "weapon": "axe", "glow_accent": True, "glow_eyes": True, "eye_color": "#ff9e33", "scale": 1.14, "res": 144, "ortho": 3.15, "tgt_z": 1.12, "disp": 78},
    {"key": "morski_duch", "body": "#1b546e", "accent": "#ffbe47", "skin": "#75b3c4", "cloak": "#0f3142", "fur_collar": True, "beard": True, "crown": True, "weapon": "spear", "glow_accent": True, "glow_eyes": True, "eye_color": "#9cf2ff", "scale": 1.12, "res": 144, "ortho": 3.18, "tgt_z": 1.16, "disp": 78},
    {"key": "zlowieslaw", "body": "#261630", "accent": "#66ffe0", "skin": "#b0c4c2", "cloak": "#140b1a", "hood": True, "crown": True, "broad": 1.15, "weapon": "staff", "glow_accent": True, "glow_eyes": True, "eye_color": "#66ffe0", "scale": 1.12, "res": 144, "ortho": 3.18, "tgt_z": 1.16, "disp": 78},
]


def render_batch(specs: List[dict], out_dir: Path, meta_path: Path, only: set, scene, cam) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    meta_path.parent.mkdir(parents=True, exist_ok=True)
    meta: Dict[str, dict] = {}
    if meta_path.exists():
        try:
            meta = json.loads(meta_path.read_text(encoding="utf-8"))
        except Exception:
            meta = {}

    for idx, spec in enumerate(specs):
        key = spec["key"]
        if only and key not in only:
            continue
        clear_model_objects()
        rig = QuadrupedRig(spec) if spec.get("quad") else HumanoidRig(spec)

        res = spec["res"]
        cam.data.ortho_scale = spec["ortho"]
        direction = cam.rotation_euler.to_matrix() @ Vector((0.0, 0.0, 1.0))
        cam.location = Vector((0.0, 0.0, spec["tgt_z"])) + direction * 18.0
        scene.render.resolution_x = res
        scene.render.resolution_y = res
        ax, ay = compute_ground_anchor(scene, cam, (0.0, 0.0, 0.0))

        anims = spec.get("anims", [("idle", 2), ("walk", 4 if spec in CHAR_SPECS else 2), ("attack", 2)])
        anim_meta: Dict[str, List[dict]] = {}
        print(f"[{idx+1:2d}/{len(specs)}] Postać {key} ({res}x{res}, anchor={ax},{ay})...")
        for state, count in anims:
            frames = []
            is_back = state.endswith("_back")
            base_state = state.replace("_back", "")
            for f in range(count):
                if hasattr(rig, "base_yaw"):
                    rig.root.rotation_euler = (0.0, 0.0, rig.base_yaw + (math.pi if is_back else 0.0))
                pose_f = f * 2 if (is_back and base_state == "walk" and count == 2) else f
                rig.set_pose(base_state, pose_f)
                fname = f"{key}_{state}_{f}.png"
                scene.render.filepath = str(out_dir / fname)
                bpy.ops.render.render(write_still=True)
                frames.append({
                    "file": fname,
                    "w": res,
                    "h": res,
                    "anchorX": ax,
                    "anchorY": ay,
                    "displayW": spec["disp"],
                    "displayH": spec["disp"],
                })
            anim_meta[state] = frames
        meta[key] = anim_meta

    meta_path.write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf-8")


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    only = set(argv)

    scene = reset_scene()
    scene.cycles.samples = 18  # szybszy, bardzo czysty render postaci z denoiserem
    setup_lights()
    setup_shadow_catcher(size=10.0)
    cam = setup_iso_camera(scene)

    render_batch(CHAR_SPECS, CHARS_DIR, CHARS_META, only, scene, cam)
    render_batch(ENEMY_SPECS, ENEMIES_DIR, ENEMIES_META, only, scene, cam)
    print("GOTOWE! Wyrenderowano animowane postacie i wrogów 3D.")


if __name__ == "__main__":
    main()

"""
Wspólne narzędzia Blender Python (bpy) dla gry „WROTA NAWII: Pieśń Popiołu i Bursztynu”.
Kompatybilne z Blender 4.2 / 5.x w trybie headless (--background).

Zapewnia:
- Konfigurację Cycles CPU z miękkim Shadow Catcherem i przezroczystym tłem
- Kamerę ortograficzną 2:1 dopasowaną do siatki izometrycznej TILE_W=64, TILE_H=32
- Obliczanie dokładnego punktu zakotwiczenia na gruncie (anchorX, anchorY)
- Słowiańskie proceduralne materiały PBR (drewno, strzecha, kamień z mchem, kora, płótno, metal, ziemia/trawa)
- Bezpieczne helpery modelowania (skrzynki, cylindry, stożki, kule, dachy, wygładzanie siatek)
"""

from __future__ import annotations

import math
from typing import Optional, Tuple

import bmesh
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Euler, Matrix, Vector


# =====================================================================
# Reset i konfiguracja sceny Cycles (izometria 2:1)
# =====================================================================

def reset_scene() -> bpy.types.Scene:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene

    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.03
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.cycles.transmission_bounces = 2
    scene.cycles.transparent_max_bounces = 6

    # Denoiser (jeśli dostępny w kompilacji Blendera)
    try:
        scene.cycles.use_denoising = True
        scene.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        scene.cycles.use_denoising = False

    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 15

    # Standard color management zachowuje żywe, spójne barwy z TileAtlas
    try:
        scene.view_settings.view_transform = "Standard"
        scene.view_settings.look = "None"
        scene.view_settings.exposure = 0.15
    except Exception:
        pass

    # Delikatne chłodne światło nieba (kontrast do ciepłego słońca)
    world = bpy.data.worlds.new("SlavicWorld")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.28, 0.34, 0.40, 1.0)
        bg.inputs["Strength"].default_value = 0.62

    return scene


def setup_lights() -> None:
    # Główne ciepłe słońce z lewego-górnego przodu (dopasowane do SpriteRenderer.ts)
    sun_data = bpy.data.lights.new(name="SlavicSun", type="SUN")
    sun_data.energy = 3.4
    sun_data.color = (1.0, 0.90, 0.74)
    sun_data.angle = math.radians(11.0)
    sun = bpy.data.objects.new(name="SlavicSun", object_data=sun_data)
    bpy.context.collection.objects.link(sun)
    sun.rotation_euler = Euler((math.radians(46.0), math.radians(8.0), math.radians(18.0)), "XYZ")

    # Chłodna kontra z prawego tyłu dla czytelnej sylwetki 3D
    rim_data = bpy.data.lights.new(name="SkyRim", type="SUN")
    rim_data.energy = 0.72
    rim_data.color = (0.72, 0.85, 1.0)
    rim_data.angle = math.radians(28.0)
    rim = bpy.data.objects.new(name="SkyRim", object_data=rim_data)
    bpy.context.collection.objects.link(rim)
    rim.rotation_euler = Euler((math.radians(58.0), math.radians(0.0), math.radians(-145.0)), "XYZ")

    # Ciepłe odbicie od ziemi z przodu-dołu (zmiękcza cienie pod okapami)
    fill_data = bpy.data.lights.new(name="BounceFill", type="SUN")
    fill_data.energy = 0.38
    fill_data.color = (0.92, 0.82, 0.64)
    fill_data.angle = math.radians(45.0)
    fill = bpy.data.objects.new(name="BounceFill", object_data=fill_data)
    bpy.context.collection.objects.link(fill)
    fill.rotation_euler = Euler((math.radians(78.0), 0.0, math.radians(55.0)), "XYZ")


def setup_shadow_catcher(size: float = 16.0) -> bpy.types.Object:
    mesh = bpy.data.meshes.new("ShadowCatcherMesh")
    obj = bpy.data.objects.new("ShadowCatcher", mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    h = size * 0.5
    v0 = bm.verts.new((-h, -h, 0.0))
    v1 = bm.verts.new((h, -h, 0.0))
    v2 = bm.verts.new((h, h, 0.0))
    v3 = bm.verts.new((-h, h, 0.0))
    bm.faces.new((v0, v1, v2, v3))
    bm.to_mesh(mesh)
    bm.free()

    obj.is_shadow_catcher = True
    mat = bpy.data.materials.new("ShadowCatcherMat")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        set_bsdf_input(bsdf, "Base Color", (0.20, 0.19, 0.16, 1.0))
        set_bsdf_input(bsdf, "Roughness", 0.95)
    obj.data.materials.append(mat)
    return obj


def setup_iso_camera(
    scene: bpy.types.Scene,
    target: Tuple[float, float, float] = (0.0, 0.0, 1.0),
    ortho_scale: float = 4.5,
    res_x: int = 224,
    res_y: int = 224,
    dist: float = 18.0,
) -> bpy.types.Object:
    cam_data = bpy.data.cameras.new("IsoCam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = ortho_scale
    cam_data.clip_start = 0.1
    cam_data.clip_end = 100.0
    cam = bpy.data.objects.new("IsoCam", cam_data)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam

    # Prawdziwy kąt izometryczny dopasowany do 2:1 (TILE_W=64, TILE_H=32)
    rot = Euler((math.radians(60.0), 0.0, math.radians(45.0)), "XYZ")
    direction = rot.to_matrix() @ Vector((0.0, 0.0, 1.0))
    tgt = Vector(target)
    cam.location = tgt + direction * dist
    cam.rotation_euler = rot

    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    bpy.context.view_layer.update()
    return cam


def compute_ground_anchor(scene: bpy.types.Scene, cam: bpy.types.Object, point: Tuple[float, float, float] = (0.0, 0.0, 0.0)) -> Tuple[float, float]:
    """Zwraca (anchorX, anchorY) w układzie obrazu [0..1] (y=0 u góry, y=1 u dołu)."""
    bpy.context.view_layer.update()
    co_2d = world_to_camera_view(scene, cam, Vector(point))
    ax = max(0.05, min(0.95, float(co_2d.x)))
    ay = max(0.05, min(0.95, float(1.0 - co_2d.y)))
    return round(ax, 4), round(ay, 4)


def clear_model_objects(keep_names: Tuple[str, ...] = ("IsoCam", "SlavicSun", "SkyRim", "BounceFill", "ShadowCatcher")) -> None:
    keep = set(keep_names)
    for obj in list(bpy.data.objects):
        if obj.name not in keep:
            bpy.data.objects.remove(obj, do_unlink=True)
    for mesh in list(bpy.data.meshes):
        if mesh.users == 0:
            bpy.data.meshes.remove(mesh)


# =====================================================================
# Defensywne API shaderów (Blender 4.2 / 5.x)
# =====================================================================

def set_bsdf_input(bsdf: bpy.types.Node, name: str, value) -> None:
    if name in bsdf.inputs:
        bsdf.inputs[name].default_value = value


def hex_to_rgba(h: str, alpha: float = 1.0) -> Tuple[float, float, float, float]:
    h = h.lstrip("#")
    r = int(h[0:2], 16) / 255.0
    g = int(h[2:4], 16) / 255.0
    b = int(h[4:6], 16) / 255.0
    # sRGB -> linear
    def s2l(c: float) -> float:
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (s2l(r), s2l(g), s2l(b), alpha)


def make_material(
    name: str,
    color_a: str,
    color_b: Optional[str] = None,
    roughness: float = 0.72,
    metallic: float = 0.0,
    noise_scale: float = 6.0,
    bump_strength: float = 0.14,
    emission_color: Optional[str] = None,
    emission_strength: float = 0.0,
    alpha: float = 1.0,
    moss_top: bool = False,
    moss_color: str = "#4b6633",
    scale_vec: Tuple[float, float, float] = (1.0, 1.0, 1.0),
) -> bpy.types.Material:
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nodes = nt.nodes
    links = nt.links
    nodes.clear()

    out = nodes.new("ShaderNodeOutputMaterial")
    out.location = (600, 0)
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (280, 0)
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    set_bsdf_input(bsdf, "Roughness", roughness)
    set_bsdf_input(bsdf, "Metallic", metallic)
    set_bsdf_input(bsdf, "Specular IOR Level", 0.35 if metallic < 0.2 else 0.7)
    if alpha < 0.999:
        set_bsdf_input(bsdf, "Alpha", alpha)
        try:
            mat.blend_method = "BLEND"
        except Exception:
            pass

    if emission_color and emission_strength > 0:
        set_bsdf_input(bsdf, "Emission Color", hex_to_rgba(emission_color))
        set_bsdf_input(bsdf, "Emission Strength", emission_strength)

    ca = hex_to_rgba(color_a)
    cb = hex_to_rgba(color_b) if color_b else (ca[0] * 0.72, ca[1] * 0.72, ca[2] * 0.72, 1.0)

    tex_coord = nodes.new("ShaderNodeTexCoord")
    tex_coord.location = (-780, 0)
    mapping = nodes.new("ShaderNodeMapping")
    mapping.location = (-580, 0)
    mapping.inputs["Scale"].default_value = scale_vec
    links.new(tex_coord.outputs["Object"], mapping.inputs["Vector"])

    noise = nodes.new("ShaderNodeTexNoise")
    noise.location = (-360, 80)
    noise.inputs["Scale"].default_value = noise_scale
    noise.inputs["Detail"].default_value = 5.0
    noise.inputs["Roughness"].default_value = 0.62
    links.new(mapping.outputs["Vector"], noise.inputs["Vector"])

    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.location = (-130, 120)
    ramp.color_ramp.elements[0].position = 0.28
    ramp.color_ramp.elements[0].color = cb
    ramp.color_ramp.elements[1].position = 0.74
    ramp.color_ramp.elements[1].color = ca
    links.new(noise.outputs["Fac"], ramp.inputs["Fac"])

    base_out = ramp.outputs["Color"]

    if moss_top:
        geom = nodes.new("ShaderNodeNewGeometry")
        geom.location = (-360, 320)
        sep = nodes.new("ShaderNodeSeparateXYZ")
        sep.location = (-160, 320)
        links.new(geom.outputs["Normal"], sep.inputs["Vector"])

        moss_ramp = nodes.new("ShaderNodeValToRGB")
        moss_ramp.location = (10, 320)
        moss_ramp.color_ramp.elements[0].position = 0.56
        moss_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
        moss_ramp.color_ramp.elements[1].position = 0.85
        moss_ramp.color_ramp.elements[1].color = (0.85, 0.85, 0.85, 1.0)
        links.new(sep.outputs["Z"], moss_ramp.inputs["Fac"])

        mix = nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.location = (120, 160)
        mix.inputs[7].default_value = hex_to_rgba(moss_color)
        links.new(moss_ramp.outputs["Color"], mix.inputs[0])
        links.new(base_out, mix.inputs[6])
        base_out = mix.outputs[2]

    links.new(base_out, bsdf.inputs["Base Color"])

    if bump_strength > 0.005:
        bump = nodes.new("ShaderNodeBump")
        bump.location = (40, -140)
        bump.inputs["Strength"].default_value = bump_strength
        bump.inputs["Distance"].default_value = 0.06
        links.new(noise.outputs["Fac"], bump.inputs["Height"])
        links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def make_palette_materials() -> dict:
    """Wspólna słowiańska paleta PBR dopasowana kolorystycznie do TileAtlas."""
    return {
        "wood_log": make_material("wood_log", "#7a5634", "#54381e", roughness=0.82, noise_scale=7.0, bump_strength=0.22, scale_vec=(1.0, 4.0, 1.0)),
        "wood_dark": make_material("wood_dark", "#4f341c", "#322010", roughness=0.86, noise_scale=8.0, bump_strength=0.20, scale_vec=(1.0, 4.0, 1.0)),
        "wood_light": make_material("wood_light", "#a88150", "#7c5b34", roughness=0.78, noise_scale=6.5, bump_strength=0.16),
        "thatch": make_material("thatch", "#c4a35d", "#755a28", roughness=0.95, noise_scale=22.0, bump_strength=0.65, scale_vec=(6.0, 1.2, 2.5), moss_top=True, moss_color="#4f6630"),
        "stone": make_material("stone", "#78736a", "#524e47", roughness=0.88, noise_scale=7.5, bump_strength=0.28, moss_top=True, moss_color="#4c6434"),
        "stone_dark": make_material("stone_dark", "#4c4944", "#2f2c28", roughness=0.90, noise_scale=8.0, bump_strength=0.26, moss_top=True, moss_color="#3f542d"),
        "earth_base": make_material("earth_base", "#6a5438", "#483825", roughness=0.96, noise_scale=9.0, bump_strength=0.24, moss_top=True, moss_color="#4b6332"),
        "grass_mound": make_material("grass_mound", "#526c34", "#3b4f24", roughness=0.94, noise_scale=10.0, bump_strength=0.20),
        "sand_base": make_material("sand_base", "#bfa572", "#8f794f", roughness=0.92, noise_scale=11.0, bump_strength=0.18),
        "clay": make_material("clay", "#916244", "#66422c", roughness=0.88, noise_scale=8.0, bump_strength=0.22),
        "amphora": make_material("amphora", "#bd6d42", "#8d4928", roughness=0.62, noise_scale=10.0, bump_strength=0.10),
        "iron": make_material("iron", "#575552", "#33312e", roughness=0.45, metallic=0.82, noise_scale=12.0, bump_strength=0.12),
        "gold": make_material("gold", "#e6b84c", "#b88628", roughness=0.34, metallic=0.90, noise_scale=8.0, bump_strength=0.06),
        "amber": make_material("amber", "#ffae2b", "#d97614", roughness=0.18, metallic=0.05, emission_color="#ff991a", emission_strength=0.45),
        "ember": make_material("ember", "#ff6a1a", "#9c2808", roughness=0.70, emission_color="#ff6a1a", emission_strength=3.8),
        "tent_slav": make_material("tent_slav", "#8c5c30", "#623d1d", roughness=0.88, noise_scale=12.0, bump_strength=0.14),
        "tent_roman": make_material("tent_roman", "#a32e24", "#6b1b14", roughness=0.82, noise_scale=12.0, bump_strength=0.12),
        "bark_oak": make_material("bark_oak", "#4c3622", "#302114", roughness=0.92, noise_scale=9.0, bump_strength=0.32, scale_vec=(3.0, 3.0, 1.0)),
        "bark_birch": make_material("bark_birch", "#e6e1d5", "#2d2926", roughness=0.78, noise_scale=6.5, bump_strength=0.18, scale_vec=(2.0, 2.0, 6.0)),
        "leaf_oak": make_material("leaf_oak", "#548736", "#2c5020", roughness=0.80, noise_scale=9.0, bump_strength=0.25),
        "leaf_birch": make_material("leaf_birch", "#8fc24e", "#4e7a2b", roughness=0.76, noise_scale=10.0, bump_strength=0.22),
        "leaf_pine": make_material("leaf_pine", "#285a38", "#183622", roughness=0.82, noise_scale=11.0, bump_strength=0.26),
        "leaf_willow": make_material("leaf_willow", "#6ea362", "#3d663e", roughness=0.80, noise_scale=10.0, bump_strength=0.22),
        "water": make_material("water", "#2f6b82", "#1c4354", roughness=0.16, metallic=0.0, noise_scale=8.0, bump_strength=0.08),
        "door_dark": make_material("door_dark", "#24170c", "#140c06", roughness=0.92, noise_scale=8.0, bump_strength=0.16),
        "rune_perun": make_material("rune_perun", "#ffd154", "#d99e1a", roughness=0.4, emission_color="#ffd154", emission_strength=2.2),
        "rune_weles": make_material("rune_weles", "#5ee8db", "#2ba89c", roughness=0.4, emission_color="#5ee8db", emission_strength=2.2),
        "rune_mokosz": make_material("rune_mokosz", "#76c9f0", "#3a8cb8", roughness=0.4, emission_color="#76c9f0", emission_strength=2.2),
        "charcoal": make_material("charcoal", "#362f2a", "#1c1816", roughness=0.96, noise_scale=10.0, bump_strength=0.30),
        "red_paint": make_material("red_paint", "#962d24", "#6e1d16", roughness=0.76, noise_scale=8.0, bump_strength=0.10),
    }


# =====================================================================
# Pomocniki tworzenia geometrii 3D
# =====================================================================

def _finalize(obj: bpy.types.Object, mat: Optional[bpy.types.Material], smooth: bool = False, parent: Optional[bpy.types.Object] = None) -> bpy.types.Object:
    mesh = obj.data
    if smooth:
        for poly in mesh.polygons:
            poly.use_smooth = True
    if mat is not None:
        if len(mesh.materials) == 0:
            mesh.materials.append(mat)
        else:
            mesh.materials[0] = mat
    if parent is not None:
        obj.parent = parent
    return obj


def add_box(
    name: str,
    size: Tuple[float, float, float],
    loc: Tuple[float, float, float],
    mat: Optional[bpy.types.Material] = None,
    rot: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    bevel: float = 0.0,
    smooth: bool = False,
    parent: Optional[bpy.types.Object] = None,
) -> bpy.types.Object:
    mesh = bpy.data.meshes.new(name + "_m")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2, affect="EDGES", clamp_overlap=True)
    bm.to_mesh(mesh)
    bm.free()
    obj.location = loc
    obj.rotation_euler = rot
    return _finalize(obj, mat, smooth=smooth, parent=parent)


def add_cyl(
    name: str,
    radius1: float,
    radius2: float,
    depth: float,
    loc: Tuple[float, float, float],
    mat: Optional[bpy.types.Material] = None,
    rot: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    verts: int = 16,
    smooth: bool = True,
    parent: Optional[bpy.types.Object] = None,
) -> bpy.types.Object:
    mesh = bpy.data.meshes.new(name + "_m")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=verts,
        radius1=radius1,
        radius2=radius2,
        depth=depth,
    )
    bm.to_mesh(mesh)
    bm.free()
    obj.location = loc
    obj.rotation_euler = rot
    return _finalize(obj, mat, smooth=smooth, parent=parent)


def add_sphere(
    name: str,
    radius: float,
    loc: Tuple[float, float, float],
    mat: Optional[bpy.types.Material] = None,
    scale: Tuple[float, float, float] = (1.0, 1.0, 1.0),
    rot: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    segs: int = 16,
    rings: int = 12,
    jitter: float = 0.0,
    seed: int = 1,
    smooth: bool = True,
    parent: Optional[bpy.types.Object] = None,
) -> bpy.types.Object:
    import random
    mesh = bpy.data.meshes.new(name + "_m")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=radius)
    if jitter > 0:
        rng = random.Random(seed)
        for v in bm.verts:
            f = 1.0 + rng.uniform(-jitter, jitter)
            v.co *= f
    bmesh.ops.scale(bm, vec=scale, verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()
    obj.location = loc
    obj.rotation_euler = rot
    return _finalize(obj, mat, smooth=smooth, parent=parent)


def add_torus(
    name: str,
    major_r: float,
    minor_r: float,
    loc: Tuple[float, float, float],
    mat: Optional[bpy.types.Material] = None,
    rot: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    major_seg: int = 20,
    minor_seg: int = 8,
    parent: Optional[bpy.types.Object] = None,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major_r,
        minor_radius=minor_r,
        major_segments=major_seg,
        minor_segments=minor_seg,
        location=loc,
        rotation=rot,
    )
    obj = bpy.context.active_object
    obj.name = name
    return _finalize(obj, mat, smooth=True, parent=parent)


def add_empty(name: str, loc: Tuple[float, float, float] = (0.0, 0.0, 0.0), parent: Optional[bpy.types.Object] = None) -> bpy.types.Object:
    empty = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(empty)
    empty.location = loc
    if parent is not None:
        empty.parent = parent
    return empty


def add_gable_roof(
    name: str,
    width: float,
    depth: float,
    height: float,
    z_base: float,
    mat: bpy.types.Material,
    overhang: float = 0.25,
    thickness: float = 0.14,
) -> bpy.types.Object:
    """Tworzy gruby dwuspadowy dach słowiański ze strzechy."""
    mesh = bpy.data.meshes.new(name + "_m")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()

    hw = width * 0.5 + overhang
    hd = depth * 0.5 + overhang
    # Górna i dolna warstwa dwuspadowej płaszczyzny
    pts_top = [
        (-hw, -hd, z_base + thickness),
        (hw, -hd, z_base + thickness),
        (hw, 0.0, z_base + height + thickness),
        (-hw, 0.0, z_base + height + thickness),
        (-hw, hd, z_base + thickness),
        (hw, hd, z_base + thickness),
    ]
    pts_bot = [(x, y, z - thickness) for (x, y, z) in pts_top]
    vt = [bm.verts.new(p) for p in pts_top]
    vb = [bm.verts.new(p) for p in pts_bot]

    bm.faces.new((vt[0], vt[1], vt[2], vt[3]))
    bm.faces.new((vt[3], vt[2], vt[5], vt[4]))
    bm.faces.new((vb[3], vb[2], vb[1], vb[0]))
    bm.faces.new((vb[4], vb[5], vb[2], vb[3]))
    # Boki
    bm.faces.new((vb[0], vb[1], vt[1], vt[0]))
    bm.faces.new((vb[5], vb[4], vt[4], vt[5]))
    bm.faces.new((vb[4], vb[3], vt[3], vt[4]))
    bm.faces.new((vb[3], vb[0], vt[0], vt[3]))
    bm.faces.new((vb[1], vb[2], vt[2], vt[1]))
    bm.faces.new((vb[2], vb[5], vt[5], vt[2]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    return _finalize(obj, mat, smooth=False)


def add_terrain_skirt(
    mats: dict,
    rx: float = 1.6,
    ry: float = 1.3,
    height: float = 0.14,
    mat_key: str = "earth_base",
    stones: int = 8,
    seed: int = 7,
) -> None:
    """
    Organiczna, spłaszczona podstawa ziemno-kamienno-mszysta, dzięki której domy i obiekty
    płynnie wrastają w kafelki TileAtlas (bez efektu „wklejki” czy podwyższonego talerza).
    """
    import random
    rng = random.Random(seed)
    h = min(height, 0.085)
    add_cyl(
        "TerrainSkirt",
        radius1=1.02,
        radius2=0.78,
        depth=h,
        loc=(0.0, 0.0, h * 0.45 - 0.01),
        mat=mats[mat_key],
        verts=20,
        smooth=True,
    ).scale = (rx, ry, 1.0)
    # Delikatne kępki mchu/trawy u podstawy dla naturalnego przejścia
    for i in range(max(4, stones // 2)):
        a = (i / max(4, stones // 2)) * math.pi * 2.0 + rng.uniform(-0.35, 0.35)
        px = math.cos(a) * rx * rng.uniform(0.72, 0.90)
        py = math.sin(a) * ry * rng.uniform(0.72, 0.90)
        add_sphere(
            f"SkirtTuft_{i}",
            radius=rng.uniform(0.14, 0.22),
            loc=(px, py, 0.03),
            mat=mats["grass_mound"],
            scale=(rng.uniform(1.1, 1.5), rng.uniform(0.9, 1.3), 0.38),
            segs=8,
            rings=5,
            jitter=0.18,
            seed=seed + 100 + i * 13,
            smooth=True,
        )
    for i in range(stones):
        a = (i / max(1, stones)) * math.pi * 2.0 + rng.uniform(-0.22, 0.22)
        sr = rng.uniform(0.09, 0.17)
        px = math.cos(a) * rx * rng.uniform(0.74, 0.90)
        py = math.sin(a) * ry * rng.uniform(0.74, 0.90)
        add_sphere(
            f"SkirtStone_{i}",
            radius=sr,
            loc=(px, py, sr * 0.28),
            mat=mats["stone"],
            scale=(rng.uniform(0.9, 1.4), rng.uniform(0.8, 1.2), rng.uniform(0.50, 0.72)),
            segs=8,
            rings=6,
            jitter=0.20,
            seed=seed + i * 17,
            smooth=False,
        )

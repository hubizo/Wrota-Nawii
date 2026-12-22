// Plik generowany automatycznie przez tools/gfx/pack_blender_atlases.py
// NIE edytuj ręcznie — uruchom pipeline Blender + pack_blender_atlases.py.
import blenderPropsUrl from './blender_props.webp';
import blenderCharsUrl from './blender_chars.webp';
import blenderEnemiesUrl from './blender_enemies.webp';

export interface BlenderFrame {
  x: number;
  y: number;
  w: number;
  h: number;
  anchorX: number;
  anchorY: number;
  displayW: number;
  displayH: number;
}

export type BlenderAnimState = 'idle' | 'walk' | 'attack' | 'idle_back' | 'walk_back';
export type BlenderAnimSet = Partial<Record<BlenderAnimState, BlenderFrame[]>>;

export const BLENDER_PROPS_SRC: string = blenderPropsUrl;
export const BLENDER_CHARS_SRC: string = blenderCharsUrl;
export const BLENDER_ENEMIES_SRC: string = blenderEnemiesUrl;

export const BLENDER_PROP_FRAMES: Record<string, BlenderFrame> = {
  'amphora': { x: 1248, y: 454, w: 128, h: 128, anchorX: 0.5, anchorY: 0.7078, displayW: 42, displayH: 42 },
  'anvil': { x: 1378, y: 454, w: 128, h: 128, anchorX: 0.5, anchorY: 0.689, displayW: 48, displayH: 48 },
  'banner': { x: 2, y: 632, w: 128, h: 128, anchorX: 0.5, anchorY: 0.8254, displayW: 68, displayH: 68 },
  'barrel': { x: 132, y: 632, w: 128, h: 128, anchorX: 0.5, anchorY: 0.6905, displayW: 42, displayH: 42 },
  'barricade': { x: 262, y: 632, w: 128, h: 128, anchorX: 0.5, anchorY: 0.6361, displayW: 62, displayH: 62 },
  'birch': { x: 228, y: 228, w: 176, h: 176, anchorX: 0.5, anchorY: 0.838, displayW: 94, displayH: 94 },
  'boat': { x: 392, y: 632, w: 128, h: 128, anchorX: 0.5, anchorY: 0.5928, displayW: 66, displayH: 66 },
  'bush': { x: 522, y: 632, w: 128, h: 128, anchorX: 0.5, anchorY: 0.6431, displayW: 48, displayH: 48 },
  'campfire': { x: 652, y: 632, w: 128, h: 128, anchorX: 0.5, anchorY: 0.5907, displayW: 46, displayH: 46 },
  'chest': { x: 782, y: 632, w: 128, h: 128, anchorX: 0.5, anchorY: 0.6567, displayW: 46, displayH: 46 },
  'chest_open': { x: 912, y: 632, w: 128, h: 128, anchorX: 0.5, anchorY: 0.6567, displayW: 46, displayH: 46 },
  'dead_tree': { x: 406, y: 228, w: 176, h: 176, anchorX: 0.5, anchorY: 0.7849, displayW: 86, displayH: 86 },
  'dugout': { x: 2, y: 2, w: 224, h: 224, anchorX: 0.5, anchorY: 0.6771, displayW: 108, displayH: 108 },
  'dymarka': { x: 584, y: 228, w: 176, h: 176, anchorX: 0.5, anchorY: 0.742, displayW: 76, displayH: 76 },
  'gate': { x: 228, y: 2, w: 224, h: 224, anchorX: 0.5, anchorY: 0.7259, displayW: 112, displayH: 112 },
  'hut': { x: 454, y: 2, w: 224, h: 224, anchorX: 0.5, anchorY: 0.6957, displayW: 124, displayH: 124 },
  'kurhan': { x: 680, y: 2, w: 224, h: 224, anchorX: 0.5, anchorY: 0.6559, displayW: 130, displayH: 130 },
  'log_pile': { x: 1042, y: 632, w: 128, h: 128, anchorX: 0.5, anchorY: 0.6247, displayW: 54, displayH: 54 },
  'menhir': { x: 762, y: 228, w: 176, h: 176, anchorX: 0.5, anchorY: 0.7751, displayW: 76, displayH: 76 },
  'merchant_tent': { x: 906, y: 2, w: 224, h: 224, anchorX: 0.5, anchorY: 0.6959, displayW: 102, displayH: 102 },
  'merchant_tent_roman': { x: 1132, y: 2, w: 224, h: 224, anchorX: 0.5, anchorY: 0.6959, displayW: 102, displayH: 102 },
  'mielerz': { x: 940, y: 228, w: 176, h: 176, anchorX: 0.5, anchorY: 0.6407, displayW: 72, displayH: 72 },
  'oak': { x: 1118, y: 228, w: 176, h: 176, anchorX: 0.5, anchorY: 0.8149, displayW: 104, displayH: 104 },
  'palisade': { x: 1296, y: 228, w: 176, h: 176, anchorX: 0.5, anchorY: 0.7367, displayW: 74, displayH: 74 },
  'pine': { x: 2, y: 454, w: 176, h: 176, anchorX: 0.5, anchorY: 0.8307, displayW: 98, displayH: 98 },
  'rock': { x: 1172, y: 632, w: 128, h: 128, anchorX: 0.5, anchorY: 0.6227, displayW: 52, displayH: 52 },
  'shipwreck': { x: 1358, y: 2, w: 224, h: 224, anchorX: 0.5, anchorY: 0.6524, displayW: 128, displayH: 128 },
  'signpost': { x: 1302, y: 632, w: 128, h: 128, anchorX: 0.5, anchorY: 0.7598, displayW: 56, displayH: 56 },
  'skull_pile': { x: 1432, y: 632, w: 128, h: 128, anchorX: 0.5, anchorY: 0.6155, displayW: 44, displayH: 44 },
  'torch': { x: 2, y: 762, w: 128, h: 128, anchorX: 0.5, anchorY: 0.7846, displayW: 54, displayH: 54 },
  'totem_mokosz': { x: 180, y: 454, w: 176, h: 176, anchorX: 0.5, anchorY: 0.8008, displayW: 86, displayH: 86 },
  'totem_perun': { x: 358, y: 454, w: 176, h: 176, anchorX: 0.5, anchorY: 0.8008, displayW: 86, displayH: 86 },
  'totem_weles': { x: 536, y: 454, w: 176, h: 176, anchorX: 0.5, anchorY: 0.8008, displayW: 86, displayH: 86 },
  'watchtower': { x: 2, y: 228, w: 224, h: 224, anchorX: 0.5, anchorY: 0.8141, displayW: 114, displayH: 114 },
  'well': { x: 714, y: 454, w: 176, h: 176, anchorX: 0.5, anchorY: 0.7598, displayW: 78, displayH: 78 },
  'willow': { x: 892, y: 454, w: 176, h: 176, anchorX: 0.5, anchorY: 0.7915, displayW: 96, displayH: 96 },
  'znicz': { x: 1070, y: 454, w: 176, h: 176, anchorX: 0.5, anchorY: 0.6488, displayW: 78, displayH: 78 },
};

export const BLENDER_CHAR_ANIMS: Record<string, BlenderAnimSet> = {
  'comp_boruta': {
    idle: [{ x: 458, y: 2, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8162, displayW: 56, displayH: 56 }, { x: 572, y: 2, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8162, displayW: 56, displayH: 56 }],
    walk: [{ x: 914, y: 2, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8162, displayW: 56, displayH: 56 }, { x: 1028, y: 2, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8162, displayW: 56, displayH: 56 }, { x: 1142, y: 2, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8162, displayW: 56, displayH: 56 }, { x: 1256, y: 2, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8162, displayW: 56, displayH: 56 }],
    attack: [{ x: 2, y: 2, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8162, displayW: 56, displayH: 56 }, { x: 116, y: 2, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8162, displayW: 56, displayH: 56 }],
    idle_back: [{ x: 230, y: 2, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8162, displayW: 56, displayH: 56 }, { x: 344, y: 2, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8162, displayW: 56, displayH: 56 }],
    walk_back: [{ x: 686, y: 2, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8162, displayW: 56, displayH: 56 }, { x: 800, y: 2, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8162, displayW: 56, displayH: 56 }],
  },
  'comp_dobroslawa': {
    idle: [{ x: 230, y: 116, w: 112, h: 112, anchorX: 0.5, anchorY: 0.823, displayW: 54, displayH: 54 }, { x: 344, y: 116, w: 112, h: 112, anchorX: 0.5, anchorY: 0.823, displayW: 54, displayH: 54 }],
    walk: [{ x: 686, y: 116, w: 112, h: 112, anchorX: 0.5, anchorY: 0.823, displayW: 54, displayH: 54 }, { x: 800, y: 116, w: 112, h: 112, anchorX: 0.5, anchorY: 0.823, displayW: 54, displayH: 54 }, { x: 914, y: 116, w: 112, h: 112, anchorX: 0.5, anchorY: 0.823, displayW: 54, displayH: 54 }, { x: 1028, y: 116, w: 112, h: 112, anchorX: 0.5, anchorY: 0.823, displayW: 54, displayH: 54 }],
    attack: [{ x: 1370, y: 2, w: 112, h: 112, anchorX: 0.5, anchorY: 0.823, displayW: 54, displayH: 54 }, { x: 1484, y: 2, w: 112, h: 112, anchorX: 0.5, anchorY: 0.823, displayW: 54, displayH: 54 }],
    idle_back: [{ x: 2, y: 116, w: 112, h: 112, anchorX: 0.5, anchorY: 0.823, displayW: 54, displayH: 54 }, { x: 116, y: 116, w: 112, h: 112, anchorX: 0.5, anchorY: 0.823, displayW: 54, displayH: 54 }],
    walk_back: [{ x: 458, y: 116, w: 112, h: 112, anchorX: 0.5, anchorY: 0.823, displayW: 54, displayH: 54 }, { x: 572, y: 116, w: 112, h: 112, anchorX: 0.5, anchorY: 0.823, displayW: 54, displayH: 54 }],
  },
  'comp_radosz': {
    idle: [{ x: 2, y: 230, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 116, y: 230, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
    walk: [{ x: 458, y: 230, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 572, y: 230, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 686, y: 230, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 800, y: 230, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
    attack: [{ x: 1142, y: 116, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 1256, y: 116, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
    idle_back: [{ x: 1370, y: 116, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 1484, y: 116, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
    walk_back: [{ x: 230, y: 230, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 344, y: 230, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
  },
  'hero_druzynnik': {
    idle: [{ x: 1370, y: 230, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 1484, y: 230, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
    walk: [{ x: 230, y: 344, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 344, y: 344, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 458, y: 344, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 572, y: 344, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
    attack: [{ x: 914, y: 230, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 1028, y: 230, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
    idle_back: [{ x: 1142, y: 230, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 1256, y: 230, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
    walk_back: [{ x: 2, y: 344, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 116, y: 344, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
  },
  'hero_tropiciel': {
    idle: [{ x: 1142, y: 344, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 1256, y: 344, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
    walk: [{ x: 2, y: 458, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 116, y: 458, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 230, y: 458, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 344, y: 458, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
    attack: [{ x: 686, y: 344, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 800, y: 344, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
    idle_back: [{ x: 914, y: 344, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 1028, y: 344, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
    walk_back: [{ x: 1370, y: 344, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 1484, y: 344, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
  },
  'hero_wiedzma': {
    idle: [{ x: 914, y: 458, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }, { x: 1028, y: 458, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }],
    walk: [{ x: 1370, y: 458, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }, { x: 1484, y: 458, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }, { x: 2, y: 572, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }, { x: 116, y: 572, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }],
    attack: [{ x: 458, y: 458, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }, { x: 572, y: 458, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }],
    idle_back: [{ x: 686, y: 458, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }, { x: 800, y: 458, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }],
    walk_back: [{ x: 1142, y: 458, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }, { x: 1256, y: 458, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }],
  },
  'hero_zerca': {
    idle: [{ x: 686, y: 572, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }, { x: 800, y: 572, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }],
    walk: [{ x: 1142, y: 572, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }, { x: 1256, y: 572, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }, { x: 1370, y: 572, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }, { x: 1484, y: 572, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }],
    attack: [{ x: 230, y: 572, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }, { x: 344, y: 572, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }],
    idle_back: [{ x: 458, y: 572, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }, { x: 572, y: 572, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }],
    walk_back: [{ x: 914, y: 572, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }, { x: 1028, y: 572, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }],
  },
  'npc_elder': {
    idle: [{ x: 2, y: 686, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }, { x: 116, y: 686, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }],
    walk: [{ x: 230, y: 686, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }, { x: 344, y: 686, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }],
  },
  'npc_guard': {
    idle: [{ x: 458, y: 686, w: 112, h: 112, anchorX: 0.5, anchorY: 0.823, displayW: 54, displayH: 54 }, { x: 572, y: 686, w: 112, h: 112, anchorX: 0.5, anchorY: 0.823, displayW: 54, displayH: 54 }],
    walk: [{ x: 686, y: 686, w: 112, h: 112, anchorX: 0.5, anchorY: 0.823, displayW: 54, displayH: 54 }, { x: 800, y: 686, w: 112, h: 112, anchorX: 0.5, anchorY: 0.823, displayW: 54, displayH: 54 }],
  },
  'npc_healer': {
    idle: [{ x: 914, y: 686, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 1028, y: 686, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
    walk: [{ x: 1142, y: 686, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 1256, y: 686, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
  },
  'npc_merchant': {
    idle: [{ x: 1370, y: 686, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8093, displayW: 54, displayH: 54 }, { x: 1484, y: 686, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8093, displayW: 54, displayH: 54 }],
    walk: [{ x: 2, y: 800, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8093, displayW: 54, displayH: 54 }, { x: 116, y: 800, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8093, displayW: 54, displayH: 54 }],
  },
  'npc_priest': {
    idle: [{ x: 230, y: 800, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }, { x: 344, y: 800, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }],
    walk: [{ x: 458, y: 800, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }, { x: 572, y: 800, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8187, displayW: 54, displayH: 54 }],
  },
  'npc_smith': {
    idle: [{ x: 686, y: 800, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 800, y: 800, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
    walk: [{ x: 914, y: 800, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 1028, y: 800, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
  },
  'npc_spirit': {
    idle: [{ x: 1142, y: 800, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 1256, y: 800, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
    walk: [{ x: 1370, y: 800, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 1484, y: 800, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
  },
  'npc_villager_f': {
    idle: [{ x: 2, y: 914, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8175, displayW: 52, displayH: 52 }, { x: 116, y: 914, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8175, displayW: 52, displayH: 52 }],
    walk: [{ x: 230, y: 914, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8175, displayW: 52, displayH: 52 }, { x: 344, y: 914, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8175, displayW: 52, displayH: 52 }],
  },
  'npc_villager_m': {
    idle: [{ x: 458, y: 914, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8175, displayW: 52, displayH: 52 }, { x: 572, y: 914, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8175, displayW: 52, displayH: 52 }],
    walk: [{ x: 686, y: 914, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8175, displayW: 52, displayH: 52 }, { x: 800, y: 914, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8175, displayW: 52, displayH: 52 }],
  },
};

export const BLENDER_ENEMY_ANIMS: Record<string, BlenderAnimSet> = {
  'bandit': {
    idle: [{ x: 2, y: 440, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 116, y: 440, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
    walk: [{ x: 230, y: 440, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 344, y: 440, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
    attack: [{ x: 1270, y: 294, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 1384, y: 294, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
  },
  'bandit_archer': {
    idle: [{ x: 814, y: 294, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 928, y: 294, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
    walk: [{ x: 1042, y: 294, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 1156, y: 294, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
    attack: [{ x: 586, y: 294, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 700, y: 294, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
  },
  'bies': {
    idle: [{ x: 294, y: 2, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8079, displayW: 78, displayH: 78 }, { x: 440, y: 2, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8079, displayW: 78, displayH: 78 }],
    walk: [{ x: 586, y: 2, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8079, displayW: 78, displayH: 78 }, { x: 732, y: 2, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8079, displayW: 78, displayH: 78 }],
    attack: [{ x: 2, y: 2, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8079, displayW: 78, displayH: 78 }, { x: 148, y: 2, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8079, displayW: 78, displayH: 78 }],
  },
  'boar': {
    idle: [{ x: 686, y: 440, w: 112, h: 112, anchorX: 0.5, anchorY: 0.7064, displayW: 54, displayH: 54 }, { x: 800, y: 440, w: 112, h: 112, anchorX: 0.5, anchorY: 0.7064, displayW: 54, displayH: 54 }],
    walk: [{ x: 914, y: 440, w: 112, h: 112, anchorX: 0.5, anchorY: 0.7064, displayW: 54, displayH: 54 }, { x: 1028, y: 440, w: 112, h: 112, anchorX: 0.5, anchorY: 0.7064, displayW: 54, displayH: 54 }],
    attack: [{ x: 458, y: 440, w: 112, h: 112, anchorX: 0.5, anchorY: 0.7064, displayW: 54, displayH: 54 }, { x: 572, y: 440, w: 112, h: 112, anchorX: 0.5, anchorY: 0.7064, displayW: 54, displayH: 54 }],
  },
  'draugr': {
    idle: [{ x: 1370, y: 440, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8143, displayW: 54, displayH: 54 }, { x: 1484, y: 440, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8143, displayW: 54, displayH: 54 }],
    walk: [{ x: 2, y: 554, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8143, displayW: 54, displayH: 54 }, { x: 116, y: 554, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8143, displayW: 54, displayH: 54 }],
    attack: [{ x: 1142, y: 440, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8143, displayW: 54, displayH: 54 }, { x: 1256, y: 440, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8143, displayW: 54, displayH: 54 }],
  },
  'leszy': {
    idle: [{ x: 1170, y: 2, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8189, displayW: 78, displayH: 78 }, { x: 1316, y: 2, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8189, displayW: 78, displayH: 78 }],
    walk: [{ x: 2, y: 148, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8189, displayW: 78, displayH: 78 }, { x: 148, y: 148, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8189, displayW: 78, displayH: 78 }],
    attack: [{ x: 878, y: 2, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8189, displayW: 78, displayH: 78 }, { x: 1024, y: 2, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8189, displayW: 78, displayH: 78 }],
  },
  'morski_duch': {
    idle: [{ x: 586, y: 148, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8159, displayW: 78, displayH: 78 }, { x: 732, y: 148, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8159, displayW: 78, displayH: 78 }],
    walk: [{ x: 878, y: 148, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8159, displayW: 78, displayH: 78 }, { x: 1024, y: 148, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8159, displayW: 78, displayH: 78 }],
    attack: [{ x: 294, y: 148, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8159, displayW: 78, displayH: 78 }, { x: 440, y: 148, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8159, displayW: 78, displayH: 78 }],
  },
  'poludnica': {
    idle: [{ x: 458, y: 554, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 572, y: 554, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
    walk: [{ x: 686, y: 554, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 800, y: 554, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
    attack: [{ x: 230, y: 554, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }, { x: 344, y: 554, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8181, displayW: 54, displayH: 54 }],
  },
  'rusalka': {
    idle: [{ x: 1142, y: 554, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8221, displayW: 54, displayH: 54 }, { x: 1256, y: 554, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8221, displayW: 54, displayH: 54 }],
    walk: [{ x: 1370, y: 554, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8221, displayW: 54, displayH: 54 }, { x: 1484, y: 554, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8221, displayW: 54, displayH: 54 }],
    attack: [{ x: 914, y: 554, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8221, displayW: 54, displayH: 54 }, { x: 1028, y: 554, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8221, displayW: 54, displayH: 54 }],
  },
  'shaman': {
    idle: [{ x: 230, y: 668, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8203, displayW: 58, displayH: 58 }, { x: 344, y: 668, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8203, displayW: 58, displayH: 58 }],
    walk: [{ x: 458, y: 668, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8203, displayW: 58, displayH: 58 }, { x: 572, y: 668, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8203, displayW: 58, displayH: 58 }],
    attack: [{ x: 2, y: 668, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8203, displayW: 58, displayH: 58 }, { x: 116, y: 668, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8203, displayW: 58, displayH: 58 }],
  },
  'strzyga': {
    idle: [{ x: 914, y: 668, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8007, displayW: 58, displayH: 58 }, { x: 1028, y: 668, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8007, displayW: 58, displayH: 58 }],
    walk: [{ x: 1142, y: 668, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8007, displayW: 58, displayH: 58 }, { x: 1256, y: 668, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8007, displayW: 58, displayH: 58 }],
    attack: [{ x: 686, y: 668, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8007, displayW: 58, displayH: 58 }, { x: 800, y: 668, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8007, displayW: 58, displayH: 58 }],
  },
  'utopiec': {
    idle: [{ x: 2, y: 782, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8175, displayW: 52, displayH: 52 }, { x: 116, y: 782, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8175, displayW: 52, displayH: 52 }],
    walk: [{ x: 230, y: 782, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8175, displayW: 52, displayH: 52 }, { x: 344, y: 782, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8175, displayW: 52, displayH: 52 }],
    attack: [{ x: 1370, y: 668, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8175, displayW: 52, displayH: 52 }, { x: 1484, y: 668, w: 112, h: 112, anchorX: 0.5, anchorY: 0.8175, displayW: 52, displayH: 52 }],
  },
  'wolf': {
    idle: [{ x: 686, y: 782, w: 112, h: 112, anchorX: 0.5, anchorY: 0.7027, displayW: 54, displayH: 54 }, { x: 800, y: 782, w: 112, h: 112, anchorX: 0.5, anchorY: 0.7027, displayW: 54, displayH: 54 }],
    walk: [{ x: 914, y: 782, w: 112, h: 112, anchorX: 0.5, anchorY: 0.7027, displayW: 54, displayH: 54 }, { x: 1028, y: 782, w: 112, h: 112, anchorX: 0.5, anchorY: 0.7027, displayW: 54, displayH: 54 }],
    attack: [{ x: 458, y: 782, w: 112, h: 112, anchorX: 0.5, anchorY: 0.7027, displayW: 54, displayH: 54 }, { x: 572, y: 782, w: 112, h: 112, anchorX: 0.5, anchorY: 0.7027, displayW: 54, displayH: 54 }],
  },
  'zlowieslaw': {
    idle: [{ x: 2, y: 294, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8159, displayW: 78, displayH: 78 }, { x: 148, y: 294, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8159, displayW: 78, displayH: 78 }],
    walk: [{ x: 294, y: 294, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8159, displayW: 78, displayH: 78 }, { x: 440, y: 294, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8159, displayW: 78, displayH: 78 }],
    attack: [{ x: 1170, y: 148, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8159, displayW: 78, displayH: 78 }, { x: 1316, y: 148, w: 144, h: 144, anchorX: 0.5, anchorY: 0.8159, displayW: 78, displayH: 78 }],
  },
};


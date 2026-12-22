import type { EnemyKind, Item, MusicTheme, NpcRole, TileType, ZoneId } from '../types/game';

import musicBaltyk from '../assets/audio/music_baltyk.mp3';
import musicBrod from '../assets/audio/music_brod.mp3';
import musicCombat from '../assets/audio/music_combat.mp3';
import musicCombatBoss from '../assets/audio/music_combat_boss.mp3';
import musicDymarki from '../assets/audio/music_dymarki.mp3';
import musicGaj from '../assets/audio/music_gaj.mp3';
import musicKarczma from '../assets/audio/music_karczma.mp3';
import musicKurhany from '../assets/audio/music_kurhany.mp3';
import musicOsada from '../assets/audio/music_osada.mp3';
import musicPodziemia from '../assets/audio/music_podziemia.mp3';
import musicSzlak from '../assets/audio/music_szlak.mp3';
import musicTitle from '../assets/audio/music_title.mp3';

export type StepSurface = 'grass' | 'dirt' | 'stone' | 'wood' | 'water' | 'mud' | 'sand' | 'ash';

export type AmbientDetailKind =
  | 'bird'
  | 'cuckoo'
  | 'woodpecker'
  | 'rooster'
  | 'dog_bark'
  | 'crickets'
  | 'owl'
  | 'wolf_howl'
  | 'frog'
  | 'splash'
  | 'cart_creak'
  | 'horse_snort'
  | 'raven'
  | 'bellows'
  | 'anvil'
  | 'quench'
  | 'whisper'
  | 'bronze_bell'
  | 'bones'
  | 'fireplace'
  | 'tavern_murmur'
  | 'mug_clink'
  | 'bench_creak'
  | 'lyre_pluck'
  | 'water_drip'
  | 'claws'
  | 'distant_growl'
  | 'stone_grind'
  | 'rune_chime'
  | 'seagull'
  | 'boat_creak'
  | 'reeds'
  | 'twig_snap';

export type ItemSoundKind =
  | 'blade'
  | 'axe'
  | 'wood_weapon'
  | 'bow'
  | 'shield'
  | 'armor'
  | 'jewelry'
  | 'drink'
  | 'eat'
  | 'oil'
  | 'incense'
  | 'herb'
  | 'ore'
  | 'amber'
  | 'relic'
  | 'scroll';

export type EnemyAudioFamily =
  | 'beast'
  | 'boar'
  | 'human'
  | 'water_spirit'
  | 'forest_spirit'
  | 'shriek'
  | 'undead'
  | 'boss_dark';

export interface MusicMeta {
  label: string;
  mood: 'relax' | 'eerie' | 'combat';
  moodLabel: string;
  description: string;
}

export const MUSIC_TRACK_ASSETS: Record<MusicTheme, string> = {
  title: musicTitle,
  osada: musicOsada,
  gaj: musicGaj,
  brod: musicBrod,
  szlak: musicSzlak,
  dymarki: musicDymarki,
  kurhany: musicKurhany,
  karczma: musicKarczma,
  podziemia: musicPodziemia,
  baltyk: musicBaltyk,
  combat: musicCombat,
  combat_boss: musicCombatBoss,
};

export const MUSIC_META: Record<MusicTheme, MusicMeta> = {
  title: {
    label: 'Pieśń Popiołu i Bursztynu',
    mood: 'relax',
    moodLabel: 'Relaksująca',
    description: 'Harfa, flet i cichy chór o świcie nad Wisłą',
  },
  osada: {
    label: 'Gród Wiszno',
    mood: 'relax',
    moodLabel: 'Relaksująca',
    description: 'Ciepłe gęśle, cymbały i flet prosty w spokojnej osadzie',
  },
  gaj: {
    label: 'Święty Gaj Peruna',
    mood: 'relax',
    moodLabel: 'Relaksująca',
    description: 'Kojąca fujara, harfa i dzwonki rosy w cieniu dębów',
  },
  brod: {
    label: 'Bród na Wiśle',
    mood: 'relax',
    moodLabel: 'Relaksująca',
    description: 'Kołysząca pieśń rzeki w 6/8 z wiolonczelą i fletem',
  },
  szlak: {
    label: 'Szlak Bursztynowy',
    mood: 'relax',
    moodLabel: 'Relaksująca',
    description: 'Pogodna ballada wędrowna na gitary, cymbały i flet',
  },
  karczma: {
    label: 'Chata Biesiadna',
    mood: 'relax',
    moodLabel: 'Relaksująca',
    description: 'Przytulna biesiada skrzypek, lutni i miodu przy kominku',
  },
  baltyk: {
    label: 'Słone Morze (Bałtyk)',
    mood: 'relax',
    moodLabel: 'Relaksująca',
    description: 'Szeroka, kontemplacyjna przestrzeń fal, harfy i rogu',
  },
  dymarki: {
    label: 'Polana Dymarek',
    mood: 'eerie',
    moodLabel: 'Niepokojąca',
    description: 'Duszny frygijski burdon, kotły, obój i metaliczny dzwon',
  },
  kurhany: {
    label: 'Kurhany Przodków',
    mood: 'eerie',
    moodLabel: 'Niepokojąca',
    description: 'Dark ambient Nawii: chór, tremolo smyczków i głuche taiko',
  },
  podziemia: {
    label: 'Głębia Kurhanu',
    mood: 'eerie',
    moodLabel: 'Niepokojąca',
    description: 'Klaustrofobiczny horror-ambient krypty i echo trytonów',
  },
  combat: {
    label: '⚔ Bój Drużyny',
    mood: 'combat',
    moodLabel: 'Bojowa',
    description: 'Dynamiczne bębny wojenne, ostre smyczki i róg bojowy',
  },
  combat_boss: {
    label: '☠ Starcie o Przeznaczenie',
    mood: 'combat',
    moodLabel: 'Epicka walka',
    description: 'Monumentalny chór, taiko, rogi grozy i dzwony',
  },
};

export interface ZoneAcousticProfile {
  bedKind: 'wind' | 'forest' | 'river' | 'forge' | 'barrows' | 'tavern' | 'cave' | 'sea' | 'estuary';
  baseFilterHz: number;
  baseGain: number;
  reverbWet: number;
  waveLfoHz?: number;
  dayDetails: { kind: AmbientDetailKind; weight: number }[];
  nightDetails: { kind: AmbientDetailKind; weight: number }[];
  detailIntervalMs: [number, number];
}

export const ZONE_ACOUSTICS: Record<ZoneId, ZoneAcousticProfile> = {
  osada: {
    bedKind: 'wind',
    baseFilterHz: 460,
    baseGain: 0.24,
    reverbWet: 0.22,
    dayDetails: [
      { kind: 'bird', weight: 4 },
      { kind: 'rooster', weight: 1 },
      { kind: 'dog_bark', weight: 1 },
      { kind: 'anvil', weight: 2 },
      { kind: 'fireplace', weight: 2 },
      { kind: 'lyre_pluck', weight: 1 },
    ],
    nightDetails: [
      { kind: 'crickets', weight: 5 },
      { kind: 'owl', weight: 2 },
      { kind: 'fireplace', weight: 3 },
      { kind: 'dog_bark', weight: 1 },
    ],
    detailIntervalMs: [2800, 5200],
  },
  gaj: {
    bedKind: 'forest',
    baseFilterHz: 740,
    baseGain: 0.30,
    reverbWet: 0.44,
    dayDetails: [
      { kind: 'bird', weight: 5 },
      { kind: 'cuckoo', weight: 2 },
      { kind: 'woodpecker', weight: 2 },
      { kind: 'twig_snap', weight: 1 },
      { kind: 'reeds', weight: 1 },
    ],
    nightDetails: [
      { kind: 'owl', weight: 4 },
      { kind: 'wolf_howl', weight: 2 },
      { kind: 'crickets', weight: 3 },
      { kind: 'twig_snap', weight: 2 },
    ],
    detailIntervalMs: [2600, 4800],
  },
  brod: {
    bedKind: 'river',
    baseFilterHz: 1120,
    baseGain: 0.36,
    reverbWet: 0.36,
    waveLfoHz: 0.22,
    dayDetails: [
      { kind: 'splash', weight: 4 },
      { kind: 'frog', weight: 3 },
      { kind: 'bird', weight: 3 },
      { kind: 'reeds', weight: 3 },
      { kind: 'boat_creak', weight: 1 },
    ],
    nightDetails: [
      { kind: 'frog', weight: 5 },
      { kind: 'splash', weight: 3 },
      { kind: 'crickets', weight: 3 },
      { kind: 'owl', weight: 1 },
    ],
    detailIntervalMs: [2400, 4600],
  },
  szlak: {
    bedKind: 'wind',
    baseFilterHz: 560,
    baseGain: 0.28,
    reverbWet: 0.24,
    dayDetails: [
      { kind: 'bird', weight: 3 },
      { kind: 'cart_creak', weight: 3 },
      { kind: 'horse_snort', weight: 2 },
      { kind: 'raven', weight: 2 },
      { kind: 'reeds', weight: 2 },
    ],
    nightDetails: [
      { kind: 'crickets', weight: 3 },
      { kind: 'owl', weight: 2 },
      { kind: 'wolf_howl', weight: 2 },
      { kind: 'raven', weight: 2 },
      { kind: 'twig_snap', weight: 1 },
    ],
    detailIntervalMs: [2800, 5200],
  },
  dymarki: {
    bedKind: 'forge',
    baseFilterHz: 320,
    baseGain: 0.34,
    reverbWet: 0.32,
    waveLfoHz: 0.16,
    dayDetails: [
      { kind: 'bellows', weight: 4 },
      { kind: 'anvil', weight: 4 },
      { kind: 'quench', weight: 2 },
      { kind: 'fireplace', weight: 3 },
      { kind: 'raven', weight: 1 },
    ],
    nightDetails: [
      { kind: 'bellows', weight: 3 },
      { kind: 'fireplace', weight: 4 },
      { kind: 'anvil', weight: 2 },
      { kind: 'whisper', weight: 2 },
      { kind: 'bronze_bell', weight: 1 },
    ],
    detailIntervalMs: [2400, 4500],
  },
  kurhany: {
    bedKind: 'barrows',
    baseFilterHz: 240,
    baseGain: 0.38,
    reverbWet: 0.56,
    waveLfoHz: 0.11,
    dayDetails: [
      { kind: 'whisper', weight: 4 },
      { kind: 'bronze_bell', weight: 3 },
      { kind: 'raven', weight: 3 },
      { kind: 'bones', weight: 2 },
      { kind: 'twig_snap', weight: 1 },
    ],
    nightDetails: [
      { kind: 'whisper', weight: 5 },
      { kind: 'bronze_bell', weight: 3 },
      { kind: 'wolf_howl', weight: 2 },
      { kind: 'bones', weight: 3 },
      { kind: 'owl', weight: 2 },
    ],
    detailIntervalMs: [2500, 4900],
  },
  karczma: {
    bedKind: 'tavern',
    baseFilterHz: 360,
    baseGain: 0.22,
    reverbWet: 0.24,
    dayDetails: [
      { kind: 'fireplace', weight: 5 },
      { kind: 'tavern_murmur', weight: 4 },
      { kind: 'mug_clink', weight: 3 },
      { kind: 'bench_creak', weight: 2 },
      { kind: 'lyre_pluck', weight: 2 },
    ],
    nightDetails: [
      { kind: 'fireplace', weight: 5 },
      { kind: 'tavern_murmur', weight: 4 },
      { kind: 'mug_clink', weight: 3 },
      { kind: 'bench_creak', weight: 2 },
      { kind: 'lyre_pluck', weight: 3 },
    ],
    detailIntervalMs: [2200, 4200],
  },
  karczma_szlak: {
    bedKind: 'tavern',
    baseFilterHz: 340,
    baseGain: 0.24,
    reverbWet: 0.26,
    dayDetails: [
      { kind: 'fireplace', weight: 5 },
      { kind: 'tavern_murmur', weight: 4 },
      { kind: 'mug_clink', weight: 4 },
      { kind: 'bench_creak', weight: 2 },
    ],
    nightDetails: [
      { kind: 'fireplace', weight: 5 },
      { kind: 'tavern_murmur', weight: 4 },
      { kind: 'mug_clink', weight: 3 },
      { kind: 'lyre_pluck', weight: 2 },
    ],
    detailIntervalMs: [2200, 4200],
  },
  karczma_ujscie: {
    bedKind: 'tavern',
    baseFilterHz: 350,
    baseGain: 0.24,
    reverbWet: 0.28,
    dayDetails: [
      { kind: 'fireplace', weight: 5 },
      { kind: 'tavern_murmur', weight: 4 },
      { kind: 'mug_clink', weight: 3 },
      { kind: 'bench_creak', weight: 2 },
    ],
    nightDetails: [
      { kind: 'fireplace', weight: 5 },
      { kind: 'tavern_murmur', weight: 3 },
      { kind: 'mug_clink', weight: 3 },
      { kind: 'lyre_pluck', weight: 3 },
    ],
    detailIntervalMs: [2300, 4400],
  },
  chata_ziemowita: {
    bedKind: 'tavern',
    baseFilterHz: 310,
    baseGain: 0.16,
    reverbWet: 0.22,
    dayDetails: [
      { kind: 'fireplace', weight: 5 },
      { kind: 'bench_creak', weight: 3 },
    ],
    nightDetails: [
      { kind: 'fireplace', weight: 5 },
      { kind: 'bench_creak', weight: 2 },
    ],
    detailIntervalMs: [2800, 5200],
  },
  kuznia_wnetrze: {
    bedKind: 'forge',
    baseFilterHz: 290,
    baseGain: 0.24,
    reverbWet: 0.30,
    dayDetails: [
      { kind: 'anvil', weight: 5 },
      { kind: 'bellows', weight: 4 },
      { kind: 'quench', weight: 3 },
    ],
    nightDetails: [
      { kind: 'fireplace', weight: 4 },
      { kind: 'bellows', weight: 3 },
    ],
    detailIntervalMs: [2300, 4400],
  },
  chata_jagny: {
    bedKind: 'tavern',
    baseFilterHz: 320,
    baseGain: 0.15,
    reverbWet: 0.20,
    dayDetails: [
      { kind: 'fireplace', weight: 5 },
      { kind: 'bench_creak', weight: 2 },
    ],
    nightDetails: [
      { kind: 'fireplace', weight: 5 },
      { kind: 'owl', weight: 1 },
    ],
    detailIntervalMs: [2900, 5400],
  },
  piwnica_karczmy: {
    bedKind: 'cave',
    baseFilterHz: 215,
    baseGain: 0.28,
    reverbWet: 0.56,
    dayDetails: [
      { kind: 'water_drip', weight: 5 },
      { kind: 'bench_creak', weight: 3 },
      { kind: 'distant_growl', weight: 2 },
    ],
    nightDetails: [
      { kind: 'water_drip', weight: 5 },
      { kind: 'claws', weight: 3 },
      { kind: 'distant_growl', weight: 3 },
    ],
    detailIntervalMs: [2400, 4700],
  },
  piwnica_kuzni: {
    bedKind: 'cave',
    baseFilterHz: 205,
    baseGain: 0.32,
    reverbWet: 0.62,
    dayDetails: [
      { kind: 'water_drip', weight: 4 },
      { kind: 'stone_grind', weight: 3 },
      { kind: 'bones', weight: 3 },
    ],
    nightDetails: [
      { kind: 'water_drip', weight: 4 },
      { kind: 'stone_grind', weight: 3 },
      { kind: 'whisper', weight: 2 },
    ],
    detailIntervalMs: [2400, 4600],
  },
  piwnica_szlaku: {
    bedKind: 'cave',
    baseFilterHz: 225,
    baseGain: 0.29,
    reverbWet: 0.54,
    dayDetails: [
      { kind: 'water_drip', weight: 4 },
      { kind: 'bench_creak', weight: 3 },
      { kind: 'bones', weight: 2 },
    ],
    nightDetails: [
      { kind: 'water_drip', weight: 4 },
      { kind: 'claws', weight: 2 },
      { kind: 'whisper', weight: 2 },
    ],
    detailIntervalMs: [2400, 4600],
  },
  leze: {
    bedKind: 'cave',
    baseFilterHz: 220,
    baseGain: 0.32,
    reverbWet: 0.62,
    dayDetails: [
      { kind: 'water_drip', weight: 5 },
      { kind: 'claws', weight: 3 },
      { kind: 'distant_growl', weight: 3 },
      { kind: 'bones', weight: 2 },
    ],
    nightDetails: [
      { kind: 'water_drip', weight: 5 },
      { kind: 'claws', weight: 3 },
      { kind: 'distant_growl', weight: 4 },
      { kind: 'whisper', weight: 2 },
    ],
    detailIntervalMs: [2500, 4800],
  },
  podziemia: {
    bedKind: 'cave',
    baseFilterHz: 195,
    baseGain: 0.36,
    reverbWet: 0.68,
    waveLfoHz: 0.09,
    dayDetails: [
      { kind: 'water_drip', weight: 5 },
      { kind: 'stone_grind', weight: 3 },
      { kind: 'rune_chime', weight: 2 },
      { kind: 'whisper', weight: 3 },
      { kind: 'bones', weight: 2 },
    ],
    nightDetails: [
      { kind: 'water_drip', weight: 5 },
      { kind: 'stone_grind', weight: 3 },
      { kind: 'rune_chime', weight: 3 },
      { kind: 'whisper', weight: 4 },
      { kind: 'bronze_bell', weight: 2 },
    ],
    detailIntervalMs: [2600, 5000],
  },
  ujscie: {
    bedKind: 'estuary',
    baseFilterHz: 1180,
    baseGain: 0.36,
    reverbWet: 0.44,
    waveLfoHz: 0.16,
    dayDetails: [
      { kind: 'seagull', weight: 5 },
      { kind: 'boat_creak', weight: 3 },
      { kind: 'splash', weight: 3 },
      { kind: 'reeds', weight: 3 },
    ],
    nightDetails: [
      { kind: 'splash', weight: 4 },
      { kind: 'boat_creak', weight: 3 },
      { kind: 'owl', weight: 1 },
      { kind: 'reeds', weight: 3 },
    ],
    detailIntervalMs: [2400, 4600],
  },
  baltyk: {
    bedKind: 'sea',
    baseFilterHz: 1350,
    baseGain: 0.42,
    reverbWet: 0.52,
    waveLfoHz: 0.13,
    dayDetails: [
      { kind: 'seagull', weight: 5 },
      { kind: 'boat_creak', weight: 3 },
      { kind: 'splash', weight: 4 },
      { kind: 'whisper', weight: 1 },
    ],
    nightDetails: [
      { kind: 'splash', weight: 5 },
      { kind: 'boat_creak', weight: 4 },
      { kind: 'whisper', weight: 2 },
      { kind: 'bronze_bell', weight: 1 },
    ],
    detailIntervalMs: [2400, 4600],
  },
};

export const TILE_STEP_MAP: Record<TileType, StepSurface> = {
  grass: 'grass',
  dirt: 'dirt',
  mud: 'mud',
  water_shallow: 'water',
  water_deep: 'water',
  stone_road: 'stone',
  moss: 'grass',
  village_floor: 'dirt',
  bridge: 'wood',
  wheat: 'grass',
  ash: 'ash',
  sand: 'sand',
};

export const NPC_AUDIO_PROFILE: Record<NpcRole, { sfx: string; pitch: number; rate: number }> = {
  leader: { sfx: 'horn', pitch: 0.84, rate: 0.94 },
  priest: { sfx: 'chime', pitch: 0.88, rate: 0.92 },
  smith: { sfx: 'anvil', pitch: 0.82, rate: 0.96 },
  merchant: { sfx: 'coin', pitch: 1.0, rate: 1.04 },
  healer: { sfx: 'herb', pitch: 1.15, rate: 0.96 },
  bard: { sfx: 'lyre', pitch: 0.98, rate: 1.0 },
  guard: { sfx: 'shield', pitch: 0.88, rate: 0.98 },
  villager: { sfx: 'cloth', pitch: 1.0, rate: 1.0 },
  fisher: { sfx: 'splash', pitch: 0.94, rate: 0.98 },
  smelter: { sfx: 'bellows', pitch: 0.84, rate: 0.96 },
  woodcutter: { sfx: 'wood', pitch: 0.9, rate: 0.96 },
  spirit: { sfx: 'spirit', pitch: 0.78, rate: 0.86 },
  companion: { sfx: 'cloth', pitch: 1.0, rate: 1.0 },
  traveler: { sfx: 'cloth', pitch: 0.98, rate: 1.02 },
};

export const ENEMY_AUDIO_PROFILE: Record<EnemyKind, { family: EnemyAudioFamily; pitch: number }> = {
  wolf: { family: 'beast', pitch: 1.08 },
  boar: { family: 'boar', pitch: 0.86 },
  bandit: { family: 'human', pitch: 0.96 },
  bandit_archer: { family: 'human', pitch: 1.06 },
  shaman: { family: 'human', pitch: 0.84 },
  utopiec: { family: 'water_spirit', pitch: 0.92 },
  morski_duch: { family: 'water_spirit', pitch: 0.76 },
  rusalka: { family: 'water_spirit', pitch: 1.24 },
  leszy: { family: 'forest_spirit', pitch: 0.74 },
  poludnica: { family: 'shriek', pitch: 1.28 },
  strzyga: { family: 'shriek', pitch: 1.05 },
  draugr: { family: 'undead', pitch: 0.82 },
  bies: { family: 'boss_dark', pitch: 0.72 },
  zlowieslaw: { family: 'boss_dark', pitch: 0.66 },
};

export function getItemAudioKind(item: Item): ItemSoundKind {
  const id = item.id.toLowerCase();
  const icon = (item.icon || '').toLowerCase();

  if (item.category === 'weapon') {
    if (item.weaponKind === 'bow') return 'bow';
    if (item.weaponKind === 'staff') return 'wood_weapon';
    if (item.weaponKind === 'axe') return 'axe';
    if (item.weaponKind === 'spear') return 'wood_weapon';
    return 'blade';
  }
  if (item.category === 'offhand' || item.slot === 'offhand') return 'shield';
  if (item.category === 'armor' || item.slot === 'armor') return 'armor';
  if (item.category === 'amulet' || item.category === 'ring' || item.slot === 'amulet' || item.slot === 'ring') {
    if (id.includes('bursztyn') || id.includes('jantar')) return 'amber';
    return 'jewelry';
  }
  if (item.category === 'consumable') {
    if (id.includes('chleb') || id.includes('podplomyk') || id.includes('mieso') || id.includes('ryba') || id.includes('jablk')) return 'eat';
    if (id.includes('jad') || id.includes('masc') || id.includes('olej') || id.includes('zywica')) return 'oil';
    if (id.includes('kadzidl') || id.includes('dymi') || id.includes('swieca')) return 'incense';
    if (id.includes('zwoj') || id.includes('run')) return 'scroll';
    return 'drink';
  }
  if (item.category === 'material') {
    if (id.includes('ruda') || id.includes('zelaz') || id.includes('sztab') || id.includes('braz') || id.includes('grot')) return 'ore';
    if (id.includes('bursztyn') || id.includes('jantar')) return 'amber';
    if (id.includes('zwoj') || id.includes('skora') || id.includes('plotn') || id.includes('kora')) return 'scroll';
    return 'herb';
  }
  // quest / relikwie
  if (id.includes('bursztyn') || id.includes('jantar') || icon === 'amber') return 'amber';
  if (id.includes('list') || id.includes('zwoj') || id.includes('mapa') || id.includes('ksiega') || icon === 'scroll') return 'scroll';
  if (id.includes('ziol') || id.includes('kwiat') || id.includes('bylica') || id.includes('krwawnik')) return 'herb';
  if (id.includes('ruda') || id.includes('kamien') || id.includes('miecz') || id.includes('trojzab')) return 'ore';
  return 'relic';
}

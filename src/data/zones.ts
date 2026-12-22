import type { EnemyData, EnemyKind, PropData, TileType, ZoneData, ZoneId } from '../types/game';

// Pomocnicze funkcje do budowania przejrzystych, ręcznie komponowanych map 2D
function createGrid(w: number, h: number, fill: TileType): TileType[][] {
  return Array.from({ length: h }, () => Array.from({ length: w }, () => fill));
}

function paintRect(grid: TileType[][], x1: number, y1: number, x2: number, y2: number, tile: TileType) {
  for (let y = Math.max(0, y1); y <= Math.min(grid.length - 1, y2); y++) {
    for (let x = Math.max(0, x1); x <= Math.min(grid[0].length - 1, x2); x++) {
      grid[y][x] = tile;
    }
  }
}

function paintCircle(grid: TileType[][], cx: number, cy: number, r: number, tile: TileType) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      if (y >= 0 && y < grid.length && x >= 0 && x < grid[0].length) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) {
          grid[y][x] = tile;
        }
      }
    }
  }
}

function paintLine(grid: TileType[][], x1: number, y1: number, x2: number, y2: number, tile: TileType, width = 1) {
  const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) * 2;
  for (let i = 0; i <= steps; i++) {
    const t = steps === 0 ? 0 : i / steps;
    const cx = Math.round(x1 + (x2 - x1) * t);
    const cy = Math.round(y1 + (y2 - y1) * t);
    paintCircle(grid, cx, cy, Math.max(0.6, width / 2), tile);
  }
}

function makeEnemy(
  id: string,
  kind: EnemyKind,
  name: string,
  x: number,
  y: number,
  opts: Partial<EnemyData> = {},
): EnemyData {
  const presets: Record<EnemyKind, Partial<EnemyData>> = {
    wolf: {
      level: 1,
      maxHp: 26,
      armor: 11,
      hitBonus: 2,
      damageMin: 4,
      damageMax: 8,
      range: 1.4,
      attackSpeed: 1.45,
      moveSpeed: 3.1,
      aggroRange: 5.5,
      xpReward: 40,
      amberDrop: [1, 4],
      denarDrop: [0, 0],
      loot: [{ itemId: 'skora_wilka', chance: 0.7 }],
    },
    boar: {
      level: 1,
      maxHp: 34,
      armor: 12,
      hitBonus: 2,
      damageMin: 5,
      damageMax: 9,
      range: 1.45,
      attackSpeed: 1.6,
      moveSpeed: 2.7,
      aggroRange: 4.5,
      xpReward: 45,
      amberDrop: [2, 5],
      denarDrop: [0, 0],
      loot: [{ itemId: 'chleb_zytni', chance: 0.3 }],
    },
    bandit: {
      level: 2,
      maxHp: 42,
      armor: 13,
      hitBonus: 3,
      damageMin: 6,
      damageMax: 11,
      range: 1.55,
      attackSpeed: 1.5,
      moveSpeed: 2.6,
      aggroRange: 6,
      xpReward: 65,
      amberDrop: [4, 10],
      denarDrop: [1, 4],
      loot: [
        { itemId: 'odwar_krwawnik', chance: 0.45 },
        { itemId: 'sica_krzywa', chance: 0.16 },
      ],
    },
    bandit_archer: {
      level: 2,
      maxHp: 32,
      armor: 11,
      hitBonus: 3,
      damageMin: 5,
      damageMax: 10,
      range: 6.5,
      attackSpeed: 1.9,
      moveSpeed: 2.4,
      aggroRange: 7.5,
      xpReward: 70,
      amberDrop: [4, 9],
      denarDrop: [1, 4],
      loot: [{ itemId: 'odwar_krwawnik', chance: 0.4 }],
    },
    utopiec: {
      level: 2,
      maxHp: 44,
      armor: 12,
      hitBonus: 3,
      damageMin: 6,
      damageMax: 12,
      range: 1.5,
      attackSpeed: 1.55,
      moveSpeed: 2.5,
      aggroRange: 5.5,
      xpReward: 75,
      amberDrop: [3, 8],
      denarDrop: [0, 2],
      loot: [{ itemId: 'ruda_darniowa', chance: 0.45 }],
      codexId: 'beast_utopiec',
    },
    rusalka: {
      level: 3,
      maxHp: 85,
      armor: 14,
      hitBonus: 4,
      damageMin: 8,
      damageMax: 14,
      range: 5.5,
      attackSpeed: 1.75,
      moveSpeed: 2.8,
      aggroRange: 6,
      xpReward: 160,
      amberDrop: [14, 24],
      denarDrop: [0, 0],
      loot: [{ itemId: 'naszyjnik_rusalki', chance: 1 }],
      isBoss: true,
      codexId: 'beast_rusalka',
    },
    leszy: {
      level: 4,
      maxHp: 115,
      armor: 15,
      hitBonus: 5,
      damageMin: 10,
      damageMax: 17,
      range: 1.9,
      attackSpeed: 1.65,
      moveSpeed: 2.5,
      aggroRange: 5.5,
      xpReward: 210,
      amberDrop: [18, 28],
      denarDrop: [0, 0],
      loot: [{ itemId: 'znak_leszego', chance: 1 }, { itemId: 'kostur_gromu', chance: 0.6 }],
      isBoss: true,
      codexId: 'beast_leszy',
    },
    poludnica: {
      level: 3,
      maxHp: 78,
      armor: 14,
      hitBonus: 4,
      damageMin: 8,
      damageMax: 15,
      range: 4.5,
      attackSpeed: 1.7,
      moveSpeed: 2.8,
      aggroRange: 6,
      xpReward: 150,
      amberDrop: [10, 18],
      denarDrop: [0, 0],
      loot: [{ itemId: 'kadzidlo_jalowiec', chance: 0.8 }],
      codexId: 'beast_poludnica',
    },
    strzyga: {
      level: 4,
      maxHp: 98,
      armor: 14,
      hitBonus: 5,
      damageMin: 10,
      damageMax: 17,
      range: 1.6,
      attackSpeed: 1.25,
      moveSpeed: 3.2,
      aggroRange: 6.5,
      xpReward: 195,
      amberDrop: [14, 24],
      denarDrop: [2, 6],
      loot: [{ itemId: 'kwiat_nocy', chance: 0.5 }, { itemId: 'odwar_zywokost', chance: 0.7 }],
      isBoss: true,
      codexId: 'beast_strzyga',
    },
    draugr: {
      level: 4,
      maxHp: 68,
      armor: 15,
      hitBonus: 4,
      damageMin: 8,
      damageMax: 14,
      range: 1.6,
      attackSpeed: 1.55,
      moveSpeed: 2.3,
      aggroRange: 6.5,
      xpReward: 120,
      amberDrop: [8, 16],
      denarDrop: [2, 6],
      loot: [{ itemId: 'kosc_upiora', chance: 0.7 }],
      codexId: 'beast_draugr',
    },
    shaman: {
      level: 3,
      maxHp: 56,
      armor: 12,
      hitBonus: 4,
      damageMin: 7,
      damageMax: 13,
      range: 6.0,
      attackSpeed: 1.85,
      moveSpeed: 2.2,
      aggroRange: 6.8,
      xpReward: 115,
      amberDrop: [10, 18],
      denarDrop: [2, 5],
      loot: [{ itemId: 'kadzidlo_jalowiec', chance: 0.6 }],
    },
    bies: {
      level: 5,
      maxHp: 135,
      armor: 16,
      hitBonus: 6,
      damageMin: 12,
      damageMax: 20,
      range: 1.9,
      attackSpeed: 1.6,
      moveSpeed: 2.5,
      aggroRange: 6.5,
      xpReward: 260,
      amberDrop: [20, 35],
      denarDrop: [5, 10],
      loot: [{ itemId: 'kosc_upiora', chance: 1 }],
      isBoss: true,
      codexId: 'beast_bies',
    },
    zlowieslaw: {
      level: 6,
      maxHp: 210,
      armor: 16,
      hitBonus: 6,
      damageMin: 13,
      damageMax: 22,
      range: 6.2,
      attackSpeed: 1.65,
      moveSpeed: 2.4,
      aggroRange: 7.0,
      xpReward: 480,
      amberDrop: [40, 60],
      denarDrop: [15, 25],
      loot: [
        { itemId: 'krysztal_bursztynu', chance: 1 },
        { itemId: 'spatha_rzymska', chance: 1 },
      ],
      isBoss: true,
    },
    morski_duch: {
      level: 5,
      maxHp: 145,
      armor: 15,
      hitBonus: 5,
      damageMin: 11,
      damageMax: 18,
      range: 5.5,
      attackSpeed: 1.7,
      moveSpeed: 2.5,
      aggroRange: 6.5,
      xpReward: 290,
      amberDrop: [24, 38],
      denarDrop: [10, 18],
      loot: [{ itemId: 'trojzab_baltyku', chance: 1 }],
      isBoss: true,
      codexId: 'beast_morski_duch',
    },
  };

  const p = presets[kind];
  const maxHp = opts.maxHp ?? p.maxHp ?? 30;
  return {
    id,
    templateId: kind,
    name,
    kind,
    level: p.level ?? 1,
    hp: maxHp,
    maxHp,
    armor: p.armor ?? 11,
    hitBonus: p.hitBonus ?? 2,
    damageMin: p.damageMin ?? 4,
    damageMax: p.damageMax ?? 8,
    range: p.range ?? 1.5,
    attackSpeed: p.attackSpeed ?? 1.5,
    moveSpeed: p.moveSpeed ?? 2.6,
    aggroRange: p.aggroRange ?? 5.5,
    xpReward: p.xpReward ?? 50,
    amberDrop: p.amberDrop ?? [2, 6],
    denarDrop: p.denarDrop ?? [0, 2],
    loot: p.loot ?? [],
    x,
    y,
    homeX: x,
    homeY: y,
    facing: Math.PI / 2,
    alive: true,
    isBoss: p.isBoss,
    attackTimer: 0.4,
    statuses: [],
    animTime: Math.random() * 10,
    attackAnim: 0,
    hurtFlash: 0,
    isMoving: false,
    codexId: p.codexId,
    ...opts,
  };
}

// ==========================================================
// 1. GRÓD WISZNO (bezpieczna osada główna)
// ==========================================================
function buildOsada(): ZoneData {
  const w = 36;
  const h = 36;
  const tiles = createGrid(w, h, 'grass');

  // Plac grodowy i ubite ścieżki
  paintRect(tiles, 6, 6, 29, 29, 'village_floor');
  paintRect(tiles, 8, 8, 27, 27, 'grass');
  paintCircle(tiles, 18, 17, 6.2, 'village_floor'); // plac ze Zniczem
  paintLine(tiles, 18, 35, 18, 17, 'dirt', 2.4); // droga z południa (brama)
  paintLine(tiles, 18, 17, 18, 0, 'dirt', 2.4); // droga na północ (Kurhany / Dymarki)
  paintLine(tiles, 0, 18, 35, 18, 'dirt', 2.2); // droga zachód-wschód
  paintRect(tiles, 9, 21, 14, 24, 'dirt'); // targowisko
  paintRect(tiles, 21, 11, 26, 15, 'dirt'); // kuźnia
  paintRect(tiles, 10, 9, 14, 13, 'wheat'); // ogródek/pole za chatą
  paintRect(tiles, 22, 22, 26, 26, 'wheat');

  // Strumyk i przystań w południowo-wschodnim rogu
  paintLine(tiles, 30, 35, 35, 22, 'water_shallow', 2.8);
  paintLine(tiles, 32, 35, 35, 25, 'water_deep', 1.8);

  const props: PropData[] = [];
  let pid = 1;
  const addP = (type: PropData['type'], x: number, y: number, extra: Partial<PropData> = {}) => {
    props.push({ id: `os_p${pid++}`, type, x, y, ...extra });
  };

  // Palisada wokół grodu z 4 bramami
  for (let i = 5; i <= 30; i++) {
    if (i < 16 || i > 20) {
      addP('palisade', i, 5, { blocks: true });
      addP('palisade', i, 30, { blocks: true });
    }
    if (i < 16 || i > 20) {
      addP('palisade', 5, i, { blocks: true });
      addP('palisade', 30, i, { blocks: true });
    }
  }
  // Bramy i wieże
  addP('gate', 18, 30, { label: 'Brama Południowa' });
  addP('gate', 18, 5, { label: 'Brama Północna' });
  addP('watchtower', 15, 30, { blocks: true });
  addP('watchtower', 21, 30, { blocks: true });
  addP('watchtower', 5, 5, { blocks: true });
  addP('watchtower', 30, 5, { blocks: true });
  addP('torch', 16, 29, { glow: '#ff9d3b' });
  addP('torch', 20, 29, { glow: '#ff9d3b' });
  addP('torch', 16, 6, { glow: '#ff9d3b' });
  addP('torch', 20, 6, { glow: '#ff9d3b' });

  // Święty krąg pośrodku
  addP('znicz', 18, 17, { blocks: true, label: 'Święty Znicz', glow: '#ffaa33' });
  addP('totem_perun', 15, 14, { blocks: true, label: 'Posąg Peruna' });
  addP('totem_weles', 21, 14, { blocks: true, label: 'Posąg Welesa' });
  addP('totem_mokosz', 15, 20, { blocks: true, label: 'Posąg Mokoszy' });
  addP('banner', 16, 17);
  addP('banner', 20, 17);

  // Chaty zrębowe i półziemianki
  addP('hut', 9, 15, { blocks: true, label: 'Chata Starszego Ziemowita' });
  addP('hut', 12, 26, { blocks: true, label: 'Chata Zielarki Jagny' });
  addP('dugout', 25, 21, { blocks: true });
  addP('hut', 24, 10, { blocks: true, label: 'Kuźnia Bogumiła' });
  addP('anvil', 22, 13, { blocks: true });
  addP('campfire', 23, 14, { glow: '#ff8822' });
  addP('dugout', 9, 27, { blocks: true });
  addP('merchant_tent', 11, 22, { blocks: true, label: 'Kram Bursztynowy' });
  addP('well', 22, 23, { blocks: true, label: 'Studnia Grodowa' });
  addP('signpost', 19, 28, { label: 'Drogowskaz' });
  addP('log_pile', 26, 13, { blocks: true });
  addP('barrel', 13, 22, { blocks: true });
  addP('barrel', 12, 23, { blocks: true });
  addP('boat', 31, 29);

  // Drzewa na zewnątrz grodu
  const outerTrees: [PropData['type'], number, number][] = [
    ['oak', 2, 3], ['oak', 3, 11], ['birch', 2, 22], ['pine', 3, 32],
    ['oak', 33, 4], ['birch', 33, 12], ['pine', 32, 19], ['oak', 10, 2],
    ['pine', 24, 2], ['birch', 28, 33], ['oak', 8, 33], ['oak', 2, 16],
    ['flowers', 14, 19], ['flowers', 19, 22], ['bush', 7, 10], ['bush', 27, 27],
    ['reeds', 30, 31], ['reeds', 32, 27], ['reeds', 34, 23],
  ];
  for (const [t, tx, ty] of outerTrees) {
    addP(t, tx, ty, { blocks: t === 'oak' || t === 'birch' || t === 'pine' });
  }

  return {
    id: 'osada',
    name: 'Gród Wiszno',
    subtitle: 'Serce dorzecza Wisły',
    description:
      'Warowny gród kultury przeworskiej otoczony dębową palisadą. Pośrodku płonie święty Znicz, jednak jego żar dziwnie przygasa wraz z nadejściem jesiennych mgieł.',
    width: w,
    height: h,
    music: 'osada',
    ambient: 'village',
    safeCamp: true,
    worldMapPos: { x: 46, y: 52 },
    spawnX: 18,
    spawnY: 26,
    defaultTile: 'grass',
    tiles,
    props,
    containers: [
      {
        id: 'os_chest_1',
        name: 'Skrzynia zapasów grodowych',
        x: 10,
        y: 16,
        propType: 'chest',
        items: [
          { itemId: 'odwar_krwawnik', qty: 2 },
          { itemId: 'chleb_zytni', qty: 3 },
        ],
        amber: 15,
        opened: false,
      },
      {
        id: 'os_herbs_1',
        name: 'Grządka bylicy',
        x: 11,
        y: 11,
        propType: 'herb_patch',
        items: [{ itemId: 'zioła_bylica', qty: 2 }],
        opened: false,
      },
      {
        id: 'os_barrel_1',
        name: 'Beczka z miodem',
        x: 13,
        y: 23,
        propType: 'barrel',
        items: [{ itemId: 'miod_sycony', qty: 1 }],
        denars: 4,
        opened: false,
      },
    ],
    portals: [
      { id: 'os_to_gaj', label: 'Święty Gaj Peruna (zachód)', x: 2, y: 18, targetZone: 'gaj', targetX: 31, targetY: 18 },
      { id: 'os_to_brod', label: 'Bród na Wiśle (wschód)', x: 33, y: 18, targetZone: 'brod', targetX: 3, targetY: 18 },
      { id: 'os_to_szlak', label: 'Szlak Bursztynowy (południe)', x: 18, y: 33, targetZone: 'szlak', targetX: 18, targetY: 4 },
      { id: 'os_to_dymarki', label: 'Polana Dymarek (północ)', x: 18, y: 2, targetZone: 'dymarki', targetX: 18, targetY: 31 },
      { id: 'os_to_karczma', label: 'Chata Biesiadna „Pod Dębem” (wnętrze)', x: 10, y: 17, targetZone: 'karczma', targetX: 11, targetY: 18 },
      { id: 'os_to_ziemowit', label: 'Chata Starszego Ziemowita (wejście)', x: 9, y: 16, targetZone: 'chata_ziemowita', targetX: 10, targetY: 17 },
      { id: 'os_to_kuznia', label: 'Kuźnia Bogumiła (wejście)', x: 24, y: 11, targetZone: 'kuznia_wnetrze', targetX: 10, targetY: 17 },
      { id: 'os_to_jagna', label: 'Chata Zielarki Jagny (wejście)', x: 12, y: 27, targetZone: 'chata_jagny', targetX: 10, targetY: 17 },
    ],
    npcs: [
      {
        id: 'wszebor',
        name: 'Wszebor',
        title: 'Stary Żerca Znicza',
        role: 'priest',
        portraitId: 'npc_wszebor',
        dialogueId: 'wszebor',
        x: 18,
        y: 19,
        homeX: 18,
        homeY: 19,
        facing: 1.5,
        spriteColor: '#2d4d59',
        accentColor: '#f0c975',
        questMarkerFor: ['main_znicz'],
        barkGroup: 'wszebor',
      },
      {
        id: 'ziemowit',
        name: 'Ziemowit',
        title: 'Starszy Grodu Wiszno',
        role: 'leader',
        portraitId: 'npc_ziemowit',
        dialogueId: 'ziemowit',
        x: 11,
        y: 16,
        homeX: 11,
        homeY: 16,
        facing: 0.4,
        spriteColor: '#693424',
        accentColor: '#e0a943',
        questMarkerFor: ['main_znicz', 'kupiec_z_poludnia', 'dlug_krwi'],
        barkGroup: 'ziemowit',
      },
      {
        id: 'bogumil',
        name: 'Bogumił',
        title: 'Kowal Grodowy',
        role: 'smith',
        portraitId: 'npc_bogumil',
        dialogueId: 'bogumil',
        x: 21,
        y: 13,
        homeX: 21,
        homeY: 13,
        facing: 2.3,
        spriteColor: '#543525',
        accentColor: '#d97636',
        merchantItems: ['wlocznia_jesion', 'topor_ciesli', 'miecz_przeworski', 'tarcza_lipowa', 'tarcza_okuta', 'kożuch_skorznia', 'fibula_przeworska'],
        questMarkerFor: ['syn_kowala'],
        barkGroup: 'bogumil',
      },
      {
        id: 'jagna',
        name: 'Jagna',
        title: 'Zielarka i Znachorka',
        role: 'healer',
        portraitId: 'npc_jagna',
        dialogueId: 'jagna',
        x: 14,
        y: 25,
        homeX: 14,
        homeY: 25,
        facing: -1.0,
        spriteColor: '#35543a',
        accentColor: '#98d6b8',
        merchantItems: ['odwar_krwawnik', 'odwar_zywokost', 'kadzidlo_jalowiec', 'miod_sycony', 'zioła_bylica', 'korale_bursztyn'],
        questMarkerFor: ['kwiat_nocy'],
        barkGroup: 'jagna',
      },
      {
        id: 'milorad',
        name: 'Milorad',
        title: 'Ślepy Gęślarz',
        role: 'bard',
        portraitId: 'npc_milorad',
        dialogueId: 'milorad',
        x: 16,
        y: 19,
        homeX: 16,
        homeY: 19,
        facing: 0.7,
        spriteColor: '#4f3d28',
        accentColor: '#d6bc7e',
        questMarkerFor: ['piesn_geslarza'],
        barkGroup: 'milorad',
      },
      {
        id: 'radomila',
        name: 'Radomiła',
        title: 'Gospodyni przy Studni',
        role: 'villager',
        portraitId: 'npc_radomila',
        dialogueId: 'radomila',
        x: 21,
        y: 23,
        homeX: 21,
        homeY: 23,
        facing: 3.1,
        spriteColor: '#6b4238',
        accentColor: '#e3cca4',
        questMarkerFor: ['ofiara_mokoszy'],
        barkGroup: 'villager',
        isPasserby: true,
      },
      {
        id: 'comp_boruta_npc',
        name: 'Boruta',
        title: 'Woj z Popieliska',
        role: 'companion',
        portraitId: 'comp_boruta',
        dialogueId: 'recruit_boruta',
        x: 19,
        y: 24,
        homeX: 19,
        homeY: 24,
        facing: 1.5,
        spriteColor: '#6b2c24',
        accentColor: '#d9a441',
        hiddenIfFlag: 'recruited_boruta',
      },
      {
        id: 'comp_dobroslawa_npc',
        name: 'Dobrosława',
        title: 'Uczennica Żercy',
        role: 'companion',
        portraitId: 'comp_dobroslawa',
        dialogueId: 'recruit_dobroslawa',
        x: 20,
        y: 18,
        homeX: 20,
        homeY: 18,
        facing: 2.2,
        spriteColor: '#29545c',
        accentColor: '#8cd4c9',
        hiddenIfFlag: 'recruited_dobroslawa',
      },
      // === Przechodnie i strażnicy (rozmawiają między sobą i reagują na postęp) ===
      {
        id: 'straznik_lech',
        name: 'Lech',
        title: 'Strażnik Bramy',
        role: 'guard',
        portraitId: 'npc_guard',
        dialogueId: 'passerby_guard',
        x: 16,
        y: 28,
        homeX: 16,
        homeY: 28,
        patrol: [{ x: 16, y: 28 }, { x: 20, y: 28 }, { x: 19, y: 26 }],
        spriteColor: '#4c3424',
        accentColor: '#c99c4d',
        isPasserby: true,
        barkGroup: 'guard',
      },
      {
        id: 'straznik_witek',
        name: 'Witek',
        title: 'Strażnik Północny',
        role: 'guard',
        portraitId: 'npc_guard',
        dialogueId: 'passerby_guard',
        x: 17,
        y: 8,
        homeX: 17,
        homeY: 8,
        patrol: [{ x: 17, y: 8 }, { x: 19, y: 8 }, { x: 18, y: 12 }],
        spriteColor: '#4a3222',
        accentColor: '#b88e44',
        isPasserby: true,
        barkGroup: 'guard',
      },
      {
        id: 'przechodzien_gniewka',
        name: 'Sława',
        title: 'Tkaczka z Wiszna',
        role: 'villager',
        portraitId: 'npc_woman',
        dialogueId: 'passerby_villager',
        x: 13,
        y: 21,
        homeX: 13,
        homeY: 21,
        patrol: [{ x: 13, y: 21 }, { x: 16, y: 21 }, { x: 16, y: 16 }, { x: 13, y: 18 }],
        spriteColor: '#75533e',
        accentColor: '#e8d5b0',
        isPasserby: true,
        barkGroup: 'villager',
      },
      {
        id: 'przechodzien_przemko',
        name: 'Przemko',
        title: 'Bursztynnik',
        role: 'merchant',
        portraitId: 'npc_merchant',
        dialogueId: 'passerby_merchant',
        x: 12,
        y: 20,
        homeX: 12,
        homeY: 20,
        patrol: [{ x: 12, y: 20 }, { x: 15, y: 22 }, { x: 18, y: 22 }],
        merchantItems: ['bursztyn_amulecik', 'chleb_zytni', 'miod_sycony', 'luk_cisowy', 'kubrak_skorzany', 'noz_mysliwski'],
        spriteColor: '#5c4128',
        accentColor: '#e89b2d',
        isPasserby: true,
        barkGroup: 'merchant',
      },
      {
        id: 'przechodzien_bolek',
        name: 'Bolek',
        title: 'Woźnica ze Szlaku',
        role: 'traveler',
        portraitId: 'npc_traveler',
        dialogueId: 'passerby_traveler',
        x: 20,
        y: 20,
        homeX: 20,
        homeY: 20,
        patrol: [{ x: 20, y: 20 }, { x: 18, y: 24 }, { x: 14, y: 23 }, { x: 22, y: 18 }],
        spriteColor: '#4a4332',
        accentColor: '#c9a96a',
        isPasserby: true,
        barkGroup: 'traveler',
      },
      {
        id: 'przechodzien_zoja',
        name: 'Zoja',
        title: 'Młoda Garncarka',
        role: 'villager',
        portraitId: 'npc_woman2',
        dialogueId: 'passerby_villager',
        x: 23,
        y: 17,
        homeX: 23,
        homeY: 17,
        patrol: [{ x: 23, y: 17 }, { x: 20, y: 16 }, { x: 22, y: 21 }],
        spriteColor: '#694635',
        accentColor: '#c48f65',
        isPasserby: true,
        barkGroup: 'villager',
      },
      {
        id: 'msciwoj_kowal',
        name: 'Mściwój',
        title: 'Płatnerz Braci od Żużla',
        role: 'smith',
        portraitId: 'npc_bogumil',
        dialogueId: 'msciwoj_kowal',
        x: 24,
        y: 13,
        homeX: 24,
        homeY: 13,
        facing: 2.3,
        spriteColor: '#5c3a26',
        accentColor: '#d96d38',
        questMarkerFor: ['q_krzywa_waga'],
      },
      {
        id: 'kupiec_bogdan',
        name: 'Bogumił ze Szlaku',
        title: 'Kupiec Węgla i Kruszonu',
        role: 'merchant',
        portraitId: 'npc_merchant',
        dialogueId: 'kupiec_bogdan',
        x: 10,
        y: 23,
        homeX: 10,
        homeY: 23,
        facing: 0.5,
        merchantItems: ['bursztyn_amulecik', 'ruda_darniowa', 'miod_sycony', 'chleb_zytni', 'noz_mysliwski'],
        spriteColor: '#8c5c2e',
        accentColor: '#f5b938',
        barkGroup: 'merchant',
      },
      {
        id: 'chlopak_witek',
        name: 'Witek',
        title: 'Chłopak na posyłki',
        role: 'villager',
        portraitId: 'npc_villager',
        dialogueId: 'chlopak_witek',
        x: 28,
        y: 27,
        homeX: 28,
        homeY: 27,
        facing: 2.6,
        spriteColor: '#7a6345',
        accentColor: '#c7a268',
        isPasserby: true,
      },
      {
        id: 'straznik_radomir',
        name: 'Radomir',
        title: 'Strażnik Bramy Południowej',
        role: 'guard',
        portraitId: 'npc_guard',
        dialogueId: 'straznik_radomir',
        x: 20,
        y: 27,
        homeX: 20,
        homeY: 27,
        facing: 2.2,
        spriteColor: '#524a42',
        accentColor: '#d9b066',
        questMarkerFor: ['q_myto_w_blocie'],
        barkGroup: 'guard',
      },
      {
        id: 'zerca_dobromir',
        name: 'Dobromir',
        title: 'Młody Żerca Znicza',
        role: 'priest',
        portraitId: 'npc_wszebor',
        dialogueId: 'zerca_dobromir',
        x: 14,
        y: 15,
        homeX: 14,
        homeY: 15,
        facing: 1.4,
        spriteColor: '#d9d0bd',
        accentColor: '#e8b94d',
      },
    ],
    enemies: [],
    ambientTint: 'rgba(255, 210, 145, 0.04)',
    fogBase: 0.05,
    particleType: 'embers',
    discoveryCodexId: 'lore_wiszno',
    unlockedByDefault: true,
  };
}

// ==========================================================
// 2. ŚWIĘTY GAJ PERUNA
// ==========================================================
function buildGaj(): ZoneData {
  const w = 34;
  const h = 34;
  const tiles = createGrid(w, h, 'moss');
  paintRect(tiles, 20, 12, 33, 24, 'grass');
  paintLine(tiles, 33, 18, 12, 16, 'dirt', 2.2);
  paintCircle(tiles, 10, 14, 5.2, 'grass'); // Polana Leszego
  paintCircle(tiles, 25, 21, 3.5, 'dirt'); // obóz drwali
  paintLine(tiles, 10, 14, 15, 27, 'dirt', 1.4);
  paintCircle(tiles, 16, 28, 3.2, 'mud');

  const props: PropData[] = [];
  let pid = 1;
  const addP = (type: PropData['type'], x: number, y: number, extra: Partial<PropData> = {}) => {
    props.push({ id: `gj_p${pid++}`, type, x, y, ...extra });
  };

  addP('totem_perun', 10, 13, { blocks: true, label: 'Prastary Bałwan Peruna', glow: '#f2c14e' });
  addP('menhir', 8, 11, { blocks: true });
  addP('menhir', 12, 11, { blocks: true });
  addP('campfire', 25, 21, { glow: '#ff9638' });
  addP('log_pile', 27, 20, { blocks: true });
  addP('log_pile', 24, 23, { blocks: true });
  addP('hut', 27, 15, { blocks: true, label: 'Szałas Drwali' });
  addP('signpost', 29, 18, { label: 'Ścieżka do Wiszna' });

  const treeSpots: [PropData['type'], number, number][] = [
    ['oak', 5, 6], ['oak', 9, 6], ['oak', 15, 5], ['pine', 22, 5], ['birch', 28, 6],
    ['oak', 4, 13], ['oak', 3, 21], ['pine', 6, 27], ['oak', 12, 22], ['birch', 17, 9],
    ['pine', 22, 10], ['oak', 18, 22], ['pine', 28, 27], ['oak', 22, 29], ['birch', 11, 30],
    ['oak', 15, 13], ['pine', 6, 18], ['oak', 29, 11], ['oak', 14, 18], ['birch', 19, 14],
    ['oak', 7, 9], ['pine', 13, 8], ['oak', 4, 28], ['flowers', 11, 16], ['flowers', 22, 18],
    ['bush', 19, 25], ['bush', 8, 24], ['rock', 14, 26], ['rock', 18, 11],
  ];
  for (const [t, tx, ty] of treeSpots) {
    addP(t, tx, ty, { blocks: t === 'oak' || t === 'pine' || t === 'birch' || t === 'rock' });
  }

  return {
    id: 'gaj',
    name: 'Święty Gaj Peruna',
    subtitle: 'Dąbrowa starych przysiąg',
    description:
      'Gęsta puszcza dębów starszych niż najstarsze pieśni. W głębi stoi kamienny krąg Gromowładnego, strzeżony przez wilki i leśnego ducha Leszego.',
    width: w,
    height: h,
    music: 'gaj',
    ambient: 'forest',
    safeCamp: false,
    worldMapPos: { x: 24, y: 46 },
    spawnX: 30,
    spawnY: 18,
    defaultTile: 'moss',
    tiles,
    props,
    containers: [
      {
        id: 'gj_herbs_1',
        name: 'Zioła z siedmiu łąk',
        x: 13,
        y: 25,
        propType: 'herb_patch',
        items: [
          { itemId: 'woreczek_wiedzy', qty: 1 },
          { itemId: 'zioła_bylica', qty: 2 },
        ],
        opened: false,
      },
      {
        id: 'gj_chest_1',
        name: 'Stara dziupla ofiarna',
        x: 8,
        y: 13,
        propType: 'chest',
        items: [
          { itemId: 'miod_sycony', qty: 2 },
          { itemId: 'kiel_wilczy', qty: 1 },
        ],
        amber: 24,
        opened: false,
      },
    ],
    portals: [
      { id: 'gj_to_osada', label: 'Gród Wiszno (wschód)', x: 32, y: 18, targetZone: 'osada', targetX: 4, targetY: 18 },
      { id: 'gj_to_kurhany', label: 'Kurhany Przodków (północ)', x: 14, y: 2, targetZone: 'kurhany', targetX: 18, targetY: 32, reqFlag: 'barrows_unlocked', lockedMessage: 'Bramę nawiańskiej puszczy zamyka gęsta mgła. Najpierw porozmawiaj z Mścisławem na Polanie Dymarek o Kamieniu Zniczowym.' },
    ],
    npcs: [
      {
        id: 'jarogniew',
        name: 'Jarogniew',
        title: 'Starszy Drwal',
        role: 'woodcutter',
        portraitId: 'npc_woodcutter',
        dialogueId: 'jarogniew',
        x: 24,
        y: 20,
        homeX: 24,
        homeY: 20,
        facing: 2.8,
        spriteColor: '#5c4128',
        accentColor: '#b38b59',
        questMarkerFor: ['glos_debu'],
        isPasserby: true,
        barkGroup: 'woodcutter',
      },
      {
        id: 'drwal_maciej',
        name: 'Maciej',
        title: 'Cieśla z Gaju',
        role: 'woodcutter',
        portraitId: 'npc_traveler',
        dialogueId: 'passerby_woodcutter',
        x: 26,
        y: 22,
        homeX: 26,
        homeY: 22,
        patrol: [{ x: 26, y: 22 }, { x: 22, y: 19 }, { x: 26, y: 17 }],
        spriteColor: '#4e3c29',
        accentColor: '#9c7e4e',
        isPasserby: true,
        barkGroup: 'woodcutter',
      },
      {
        id: 'leszy_spirit',
        name: 'Leszy',
        title: 'Pan Puszczy i Zwierzyny',
        role: 'spirit',
        portraitId: 'npc_leszy',
        dialogueId: 'leszy',
        x: 10,
        y: 15,
        homeX: 10,
        homeY: 15,
        facing: 0.9,
        spriteColor: '#2d4728',
        accentColor: '#9be0a8',
        hiddenIfFlag: 'leszy_dead',
      },
    ],
    enemies: [
      makeEnemy('gj_wolf_1', 'wolf', 'Szary wilk borowy', 21, 14),
      makeEnemy('gj_wolf_2', 'wolf', 'Głodny wilk', 19, 12),
      makeEnemy('gj_boar_1', 'boar', 'Odynec puszczański', 17, 26),
      makeEnemy('gj_wolf_3', 'wolf', 'Wilk strażniczy', 12, 20),
      makeEnemy('gj_leszy_enemy', 'leszy', 'Leszy — Duch Świętego Dębu', 10, 15, {
        neutralIfFlag: 'leszy_peace',
        hiddenIfFlag: 'leszy_peace',
        onKillFlag: 'leszy_dead',
        aggroRange: 0, // zaczyna wrogo dopiero po wyborze w dialogu
      }),
    ],
    ambientTint: 'rgba(65, 115, 70, 0.12)',
    fogBase: 0.14,
    particleType: 'leaves',
    traps: [
      { id: 'gj_t1', name: 'Wilcze sidła', kind: 'snare', x: 16, y: 17, damage: 8, status: 'bleed', detectDc: 9, detected: false, disarmed: false, triggered: false },
    ],
    unlockedByDefault: true,
  };
}

// ==========================================================
// 3. BRÓD NA WIŚLE
// ==========================================================
function buildBrod(): ZoneData {
  const w = 36;
  const h = 36;
  const tiles = createGrid(w, h, 'grass');

  // Szeroka rzeka Wisła płynąca z północy na południe
  for (let y = 0; y < h; y++) {
    const cx = Math.round(18 + Math.sin(y * 0.22) * 2.5);
    paintCircle(tiles, cx, y, 4.2, 'water_deep');
    paintCircle(tiles, cx - 2.2, y, 2.2, 'water_shallow');
    paintCircle(tiles, cx + 2.2, y, 2.2, 'water_shallow');
  }
  // Płytki bród i drewniana kładka
  paintRect(tiles, 12, 16, 25, 19, 'water_shallow');
  paintRect(tiles, 13, 17, 24, 18, 'bridge');
  paintLine(tiles, 0, 18, 13, 18, 'dirt', 2.2);
  paintLine(tiles, 24, 18, 35, 18, 'dirt', 2.2);

  // Mokradła na wschodnim brzegu
  paintCircle(tiles, 28, 27, 4.5, 'mud');
  paintCircle(tiles, 28, 8, 3.8, 'mud');
  paintLine(tiles, 24, 18, 28, 26, 'dirt', 1.6);

  const props: PropData[] = [];
  let pid = 1;
  const addP = (type: PropData['type'], x: number, y: number, extra: Partial<PropData> = {}) => {
    props.push({ id: `br_p${pid++}`, type, x, y, ...extra });
  };

  addP('hut', 9, 13, { blocks: true, label: 'Chata Rybaka Sławka' });
  addP('dugout', 6, 22, { blocks: true });
  addP('boat', 14, 14);
  addP('boat', 23, 22);
  addP('campfire', 10, 16, { glow: '#ff9633' });
  addP('totem_mokosz', 12, 23, { blocks: true, label: 'Kapliczka Mokoszy nad Wodą' });
  addP('willow', 26, 12, { blocks: true });
  addP('willow', 25, 9, { blocks: true });
  addP('willow', 11, 27, { blocks: true });
  addP('signpost', 5, 19, { label: 'Do Grodu Wiszno' });

  const reedsSpots = [
    [15, 6], [14, 9], [13, 12], [22, 7], [23, 11], [23, 15],
    [14, 21], [15, 25], [22, 24], [24, 28], [27, 25], [29, 29],
    [29, 7], [27, 10],
  ];
  for (const [rx, ry] of reedsSpots) {
    addP('reeds', rx, ry);
  }
  const treeSpots: [PropData['type'], number, number][] = [
    ['birch', 4, 8], ['oak', 8, 6], ['birch', 5, 28], ['oak', 9, 31],
    ['pine', 31, 5], ['birch', 32, 14], ['oak', 31, 22], ['willow', 32, 29],
  ];
  for (const [t, tx, ty] of treeSpots) {
    addP(t, tx, ty, { blocks: true });
  }

  return {
    id: 'brod',
    name: 'Bród na Wiśle',
    subtitle: 'Wody Mokoszy i wierzb płaczących',
    description:
      'Stare przejście przez szeroką Wisłę. Na zachodnim brzegu suszą sieci rybacy, lecz wschodni brzeg od zmierzchu należy do Utopców i Rusałki Marzanny.',
    width: w,
    height: h,
    music: 'brod',
    ambient: 'river',
    safeCamp: false,
    worldMapPos: { x: 68, y: 50 },
    spawnX: 4,
    spawnY: 18,
    defaultTile: 'grass',
    tiles,
    props,
    containers: [
      {
        id: 'br_chest_rusalka',
        name: 'Skrytka przemytnika przy łodzi',
        x: 24,
        y: 23,
        propType: 'chest',
        items: [{ itemId: 'naszyjnik_rusalki', qty: 1 }, { itemId: 'ruda_darniowa', qty: 2 }],
        amber: 18,
        denars: 6,
        opened: false,
      },
      {
        id: 'br_jug_mokosz',
        name: 'Źródło Mokoszy',
        x: 12,
        y: 25,
        propType: 'amphora',
        items: [{ itemId: 'dzban_swiety', qty: 1 }],
        opened: false,
      },
      {
        id: 'br_ore_1',
        name: 'Ruda darniowa na bagnie',
        x: 29,
        y: 26,
        propType: 'herb_patch',
        items: [{ itemId: 'ruda_darniowa', qty: 3 }],
        opened: false,
      },
    ],
    portals: [
      { id: 'br_to_osada', label: 'Gród Wiszno (zachód)', x: 1, y: 18, targetZone: 'osada', targetX: 31, targetY: 18 },
      { id: 'br_to_szlak', label: 'Szlak Bursztynowy (południe)', x: 10, y: 34, targetZone: 'szlak', targetX: 29, targetY: 10 },
      { id: 'br_to_ujscie', label: 'Ujście Wisły — Słone Morze (północ)', x: 10, y: 2, targetZone: 'ujscie', targetX: 16, targetY: 28 },
    ],
    npcs: [
      {
        id: 'slawek',
        name: 'Sławek',
        title: 'Starszy Rybak',
        role: 'fisher',
        portraitId: 'npc_fisher',
        dialogueId: 'slawek',
        x: 11,
        y: 16,
        homeX: 11,
        homeY: 16,
        facing: 0.2,
        spriteColor: '#3d4f54',
        accentColor: '#9cbec4',
        questMarkerFor: ['lzy_rusalki'],
        isPasserby: true,
        barkGroup: 'fisher',
      },
      {
        id: 'rybak_tomko',
        name: 'Tomko',
        title: 'Przewoźnik',
        role: 'fisher',
        portraitId: 'npc_traveler',
        dialogueId: 'passerby_fisher',
        x: 10,
        y: 20,
        homeX: 10,
        homeY: 20,
        patrol: [{ x: 10, y: 20 }, { x: 13, y: 19 }, { x: 8, y: 18 }],
        spriteColor: '#39464d',
        accentColor: '#8ba4ad',
        isPasserby: true,
        barkGroup: 'fisher',
      },
      {
        id: 'weleslaw_lug',
        name: 'Welesław',
        title: 'Ranny Zwiadowca Lugiów',
        role: 'traveler',
        portraitId: 'npc_lug',
        dialogueId: 'weleslaw_lug',
        x: 7,
        y: 24,
        homeX: 7,
        homeY: 24,
        facing: -0.6,
        spriteColor: '#693c2a',
        accentColor: '#d99848',
        questMarkerFor: ['dlug_krwi'],
        hiddenIfFlag: 'lug_gone',
      },
      {
        id: 'tadek',
        name: 'Tadek',
        title: 'Syn Kowala Bogumiła',
        role: 'villager',
        portraitId: 'npc_tadek',
        dialogueId: 'tadek',
        x: 30,
        y: 28,
        homeX: 30,
        homeY: 28,
        facing: 3.1,
        spriteColor: '#5c4b3a',
        accentColor: '#d4c3a3',
        hiddenIfFlag: 'tadek_rescued',
      },
      {
        id: 'rusalka_npc',
        name: 'Marzanna',
        title: 'Rusałka znad Wierzb',
        role: 'spirit',
        portraitId: 'npc_rusalka',
        dialogueId: 'rusalka',
        x: 26,
        y: 10,
        homeX: 26,
        homeY: 10,
        facing: 1.8,
        spriteColor: '#4c8e99',
        accentColor: '#b8f2f5',
        hiddenIfFlag: 'rusalka_gone',
      },
    ],
    enemies: [
      makeEnemy('br_utopiec_1', 'utopiec', 'Utopiec mułowy', 27, 25),
      makeEnemy('br_utopiec_2', 'utopiec', 'Utopiec trzcinowy', 29, 27),
      makeEnemy('br_utopiec_3', 'utopiec', 'Topielec wiślany', 27, 14),
      makeEnemy('br_rusalka_enemy', 'rusalka', 'Marzanna — Gniewna Rusałka', 26, 10, {
        neutralIfFlag: 'rusalka_peace',
        hiddenIfFlag: 'rusalka_peace',
        onKillFlag: 'rusalka_gone',
        aggroRange: 0,
      }),
    ],
    ambientTint: 'rgba(85, 130, 145, 0.1)',
    fogBase: 0.18,
    particleType: 'mist',
    unlockedByDefault: true,
  };
}

// ==========================================================
// 4. SZLAK BURSZTYNOWY
// ==========================================================
function buildSzlak(): ZoneData {
  const w = 36;
  const h = 36;
  const tiles = createGrid(w, h, 'grass');

  // Kamienisty trakt handlowy
  paintLine(tiles, 18, 0, 18, 35, 'stone_road', 3.2);
  paintLine(tiles, 18, 12, 35, 9, 'dirt', 2.0);
  paintCircle(tiles, 11, 14, 4.5, 'dirt'); // obóz rzymskiego kupca Lucjusza
  paintCircle(tiles, 25, 25, 5.0, 'dirt'); // obóz rozbójników Gniewka

  const props: PropData[] = [];
  let pid = 1;
  const addP = (type: PropData['type'], x: number, y: number, extra: Partial<PropData> = {}) => {
    props.push({ id: `sz_p${pid++}`, type, x, y, ...extra });
  };

  addP('merchant_tent', 10, 12, { blocks: true, label: 'Namiot Lucjusza Waleriusza' });
  addP('amphora', 13, 12, { blocks: true });
  addP('amphora', 13, 13, { blocks: true });
  addP('campfire', 11, 15, { glow: '#ff9933' });
  addP('barricade', 17, 21, { blocks: true });
  addP('barricade', 19, 21, { blocks: true });
  addP('campfire', 25, 25, { glow: '#ff7722' });
  addP('hut', 28, 26, { blocks: true, label: 'Kryjówka Bandy Gniewka' });
  addP('hut', 24, 10, { blocks: true, label: 'Gospoda „Pod Złamanym Kołem”' });
  addP('totem_weles', 15, 7, { blocks: true, label: 'Kapliczka Welesa na Rozstaju' });
  addP('signpost', 20, 6, { label: 'Wiszno / Bród / Dunaj' });

  const treeSpots: [PropData['type'], number, number][] = [
    ['oak', 4, 5], ['pine', 6, 9], ['birch', 4, 18], ['oak', 5, 26], ['pine', 8, 31],
    ['oak', 27, 5], ['birch', 24, 15], ['pine', 31, 18], ['oak', 32, 27], ['pine', 21, 31],
    ['bush', 14, 22], ['rock', 22, 20], ['flowers', 14, 10], ['flowers', 22, 11],
  ];
  for (const [t, tx, ty] of treeSpots) {
    addP(t, tx, ty, { blocks: t === 'oak' || t === 'pine' || t === 'birch' || t === 'rock' });
  }

  return {
    id: 'szlak',
    name: 'Szlak Bursztynowy',
    subtitle: 'Droga od Bałtyku ku Dunajowi',
    description:
      'Stary trakt kupiecki łączący północne ziemie z rzymskimi prowincjami. W cieniu kapliczki Welesa rozbił obóz kupiec Lucjusz, a nieco dalej drogę blokuje zbrojna banda.',
    width: w,
    height: h,
    music: 'szlak',
    ambient: 'road',
    safeCamp: false,
    worldMapPos: { x: 48, y: 76 },
    spawnX: 18,
    spawnY: 5,
    defaultTile: 'grass',
    tiles,
    props,
    containers: [
      {
        id: 'sz_amphora_evidence',
        name: 'Podejrzana amfora w obozie Lucjusza',
        x: 13,
        y: 14,
        propType: 'amphora',
        items: [
          { itemId: 'list_lucjusza', qty: 1 },
          { itemId: 'wino_rzymskie', qty: 1 },
        ],
        opened: false,
      },
      {
        id: 'sz_chest_bandits',
        name: 'Skrzynia łupów Gniewka',
        x: 27,
        y: 24,
        propType: 'chest',
        items: [
          { itemId: 'figurka_peruna', qty: 1 },
          { itemId: 'gesle_milorada', qty: 1 },
          { itemId: 'medal_boruty', qty: 1 },
        ],
        amber: 36,
        denars: 18,
        opened: false,
      },
    ],
    portals: [
      { id: 'sz_to_osada', label: 'Gród Wiszno (północ)', x: 18, y: 2, targetZone: 'osada', targetX: 18, targetY: 31 },
      { id: 'sz_to_brod', label: 'Bród na Wiśle (wschód)', x: 33, y: 9, targetZone: 'brod', targetX: 10, targetY: 31 },
      { id: 'sz_to_karczma', label: 'Gospoda „Pod Złamanym Kołem” (wejście)', x: 24, y: 11, targetZone: 'karczma_szlak', targetX: 11, targetY: 17 },
    ],
    npcs: [
      {
        id: 'lucjusz',
        name: 'Lucjusz Waleriusz',
        title: 'Rzymski Kupiec z Noricum',
        role: 'merchant',
        portraitId: 'npc_roman',
        dialogueId: 'lucjusz',
        x: 11,
        y: 14,
        homeX: 11,
        homeY: 14,
        facing: 0.4,
        merchantItems: ['spatha_rzymska', 'wino_rzymskie', 'fibula_rzymska', 'kolczuga_graniczna', 'odwar_zywokost'],
        spriteColor: '#7a2520',
        accentColor: '#e6c278',
        questMarkerFor: ['kupiec_z_poludnia'],
        barkGroup: 'roman',
      },
      {
        id: 'gniewko',
        name: 'Gniewko',
        title: 'Herszt znad Szlaku',
        role: 'traveler',
        portraitId: 'npc_bandit',
        dialogueId: 'gniewko',
        x: 19,
        y: 23,
        homeX: 19,
        homeY: 23,
        facing: -1.4,
        spriteColor: '#42362a',
        accentColor: '#b8493c',
        hiddenIfFlag: 'bandits_dead',
      },
      {
        id: 'comp_radosz_npc',
        name: 'Radosz',
        title: 'Włóczęga znad Szlaku',
        role: 'companion',
        portraitId: 'comp_radosz',
        dialogueId: 'recruit_radosz',
        x: 16,
        y: 9,
        homeX: 16,
        homeY: 9,
        facing: 0.3,
        spriteColor: '#364d2b',
        accentColor: '#c7d46c',
        hiddenIfFlag: 'recruited_radosz',
      },
      {
        id: 'kupiec_drogowy',
        name: 'Miro',
        title: 'Wędrowny Handlarz',
        role: 'traveler',
        portraitId: 'npc_traveler',
        dialogueId: 'passerby_traveler',
        x: 16,
        y: 14,
        homeX: 16,
        homeY: 14,
        patrol: [{ x: 16, y: 14 }, { x: 19, y: 10 }, { x: 14, y: 16 }],
        spriteColor: '#574a34',
        accentColor: '#d1b069',
        isPasserby: true,
        barkGroup: 'traveler',
      },
    ],
    enemies: [
      makeEnemy('sz_bandit_1', 'bandit', 'Bandyta Gniewka', 22, 23, { neutralIfFlag: 'bandits_peace', onKillFlag: 'bandits_dead' }),
      makeEnemy('sz_bandit_2', 'bandit', 'Rębajło drogowy', 24, 26, { neutralIfFlag: 'bandits_peace' }),
      makeEnemy('sz_archer_1', 'bandit_archer', 'Łucznik z zasadzki', 26, 22, { neutralIfFlag: 'bandits_peace' }),
      makeEnemy('sz_bandit_3', 'bandit', 'Gniewko (Herszt)', 19, 23, {
        maxHp: 68,
        xpReward: 130,
        neutralIfFlag: 'bandits_peace',
        hiddenIfFlag: 'bandits_peace',
        onKillFlag: 'bandits_dead',
        aggroRange: 0,
      }),
    ],
    ambientTint: 'rgba(240, 195, 115, 0.08)',
    fogBase: 0.08,
    particleType: 'fireflies',
    traps: [
      { id: 'sz_t1', name: 'Rozbójnicze kolce', kind: 'spikes', x: 21, y: 21, damage: 10, status: 'slow', detectDc: 10, detected: false, disarmed: false, triggered: false },
    ],
    discoveryCodexId: 'lore_szlak',
    unlockedByDefault: true,
  };
}

// ==========================================================
// 5. POLANA DYMAREK
// ==========================================================
function buildDymarki(): ZoneData {
  const w = 36;
  const h = 36;
  const tiles = createGrid(w, h, 'ash');
  paintRect(tiles, 0, 26, 35, 35, 'grass');
  paintRect(tiles, 0, 0, 11, 16, 'moss'); // wzgórze Strzygi
  paintCircle(tiles, 18, 19, 8.5, 'dirt');
  paintLine(tiles, 18, 35, 18, 19, 'dirt', 2.4);
  paintLine(tiles, 18, 19, 18, 0, 'dirt', 2.0);
  paintLine(tiles, 18, 19, 7, 10, 'dirt', 1.6);

  const props: PropData[] = [];
  let pid = 1;
  const addP = (type: PropData['type'], x: number, y: number, extra: Partial<PropData> = {}) => {
    props.push({ id: `dy_p${pid++}`, type, x, y, ...extra });
  };

  // Piece hutnicze dymarki i mielerze węglarzy
  addP('dymarka', 14, 18, { blocks: true, label: 'Dymarka Główna', glow: '#ff6622' });
  addP('dymarka', 17, 15, { blocks: true, glow: '#ff6622' });
  addP('dymarka', 21, 16, { blocks: true, glow: '#ff6622' });
  addP('mielerz', 24, 21, { blocks: true, label: 'Mielerz Węglarza' });
  addP('mielerz', 26, 18, { blocks: true });
  addP('anvil', 16, 21, { blocks: true });
  addP('hut', 12, 22, { blocks: true, label: 'Szopa Mścisława' });
  addP('hut', 23, 25, { blocks: true });
  addP('campfire', 18, 22, { glow: '#ff8822' });
  addP('signpost', 20, 31, { label: 'Wiszno / Kurhany' });

  // Nawiedzone wzgórze Strzygi
  addP('dead_tree', 6, 7, { blocks: true });
  addP('dead_tree', 10, 9, { blocks: true });
  addP('menhir', 7, 11, { blocks: true, label: 'Stary Kamień Graniczny' });
  addP('skull_pile', 5, 12);

  const outer: [PropData['type'], number, number][] = [
    ['pine', 29, 7], ['pine', 31, 14], ['oak', 30, 26], ['pine', 6, 29],
    ['dead_tree', 14, 6], ['dead_tree', 24, 6], ['rock', 27, 12], ['log_pile', 12, 19],
  ];
  for (const [t, tx, ty] of outer) {
    addP(t, tx, ty, { blocks: true });
  }

  return {
    id: 'dymarki',
    name: 'Polana Dymarek',
    subtitle: 'Dym, żar i ruda darniowa',
    description:
      'Dolina rzemieślników wytopujących żelazo w dziesiątkach glinianych pieców. W powietrzu unosi się zapach węgla drzewnego, a nad pobliskim wzgórzem krąży zła sława.',
    width: w,
    height: h,
    music: 'dymarki',
    ambient: 'forge',
    safeCamp: false,
    worldMapPos: { x: 46, y: 30 },
    spawnX: 18,
    spawnY: 31,
    defaultTile: 'ash',
    tiles,
    props,
    containers: [
      {
        id: 'dy_barrel_sabotage',
        name: 'Podejrzana beczka przy mielerzu',
        x: 25,
        y: 20,
        propType: 'barrel',
        items: [{ itemId: 'dowod_sabotazu', qty: 1 }],
        opened: false,
      },
      {
        id: 'dy_flower_night',
        name: 'Świecący Kwiat Nocy',
        x: 6,
        y: 10,
        propType: 'herb_patch',
        items: [{ itemId: 'kwiat_nocy', qty: 1 }],
        opened: false,
      },
      {
        id: 'dy_chest_iron',
        name: 'Skrzynia mistrza hutniczego',
        x: 13,
        y: 21,
        propType: 'chest',
        items: [{ itemId: 'ruda_darniowa', qty: 2 }, { itemId: 'odwar_zywokost', qty: 1 }],
        amber: 20,
        opened: false,
      },
    ],
    portals: [
      { id: 'dy_to_osada', label: 'Gród Wiszno (południe)', x: 18, y: 34, targetZone: 'osada', targetX: 18, targetY: 4 },
      { id: 'dy_to_kurhany', label: 'Kurhany Przodków (północ)', x: 18, y: 2, targetZone: 'kurhany', targetX: 18, targetY: 32, reqFlag: 'barrows_unlocked', lockedMessage: 'Droga w stronę Kurhanów jest przeklęta. Porozmawiaj z hutnikiem Mścisławem, by uzyskać Kamień Zniczowy.' },
      { id: 'dy_to_leze', label: 'Pieczara Strzygi (wejście do jaskini)', x: 8, y: 10, targetZone: 'leze', targetX: 12, targetY: 20 },
    ],
    npcs: [
      {
        id: 'mscislaw',
        name: 'Mścisław',
        title: 'Mistrz Dymarek',
        role: 'smelter',
        portraitId: 'npc_mscislaw',
        dialogueId: 'mscislaw',
        x: 16,
        y: 20,
        homeX: 16,
        homeY: 20,
        facing: 1.0,
        merchantItems: ['topor_ciesli', 'miecz_przeworski', 'tarcza_okuta', 'pierscien_ognia', 'ruda_darniowa'],
        spriteColor: '#4f2c1f',
        accentColor: '#e87a35',
        questMarkerFor: ['kwasne_zelazo', 'cien_pieczary', 'main_znicz'],
        barkGroup: 'smelter',
      },
      {
        id: 'weglarz_kuba',
        name: 'Kuba',
        title: 'Węglarz przy Mielerzu',
        role: 'smelter',
        portraitId: 'npc_woodcutter',
        dialogueId: 'kuba_weglarz',
        x: 24,
        y: 22,
        homeX: 24,
        homeY: 22,
        patrol: [{ x: 24, y: 22 }, { x: 22, y: 19 }, { x: 25, y: 24 }],
        spriteColor: '#362e29',
        accentColor: '#a67b5b',
        isPasserby: true,
        barkGroup: 'smelter',
      },
      {
        id: 'hutnik_stach',
        name: 'Stach',
        title: 'Młodszy Hutnik',
        role: 'smelter',
        portraitId: 'npc_guard',
        dialogueId: 'passerby_smelter',
        x: 19,
        y: 18,
        homeX: 19,
        homeY: 18,
        patrol: [{ x: 19, y: 18 }, { x: 15, y: 19 }, { x: 21, y: 18 }],
        spriteColor: '#452f24',
        accentColor: '#d98a4c',
        isPasserby: true,
        barkGroup: 'smelter',
      },
    ],
    enemies: [
      makeEnemy('dy_poludnica_1', 'poludnica', 'Południca ze Żniw', 29, 10),
      makeEnemy('dy_strzyga_1', 'strzyga', 'Strzyga Kurhanowa', 7, 9, { onKillFlag: 'strzyga_dead' }),
      makeEnemy('dy_wolf_1', 'wolf', 'Czarny wilk popielny', 26, 29),
    ],
    ambientTint: 'rgba(200, 105, 50, 0.09)',
    fogBase: 0.14,
    particleType: 'embers',
    discoveryCodexId: 'craft_dymarki',
    unlockedByDefault: true,
  };
}

// ==========================================================
// 6. KURHANY PRZODKÓW I BRAMA NAWII (FINAŁ)
// ==========================================================
function buildKurhany(): ZoneData {
  const w = 36;
  const h = 36;
  const tiles = createGrid(w, h, 'moss');
  paintCircle(tiles, 18, 13, 9.5, 'ash');
  paintCircle(tiles, 18, 13, 4.5, 'village_floor'); // krąg finałowy
  paintLine(tiles, 18, 35, 18, 13, 'stone_road', 2.6);
  paintCircle(tiles, 8, 22, 4.2, 'mud');
  paintCircle(tiles, 28, 22, 4.2, 'mud');

  const props: PropData[] = [];
  let pid = 1;
  const addP = (type: PropData['type'], x: number, y: number, extra: Partial<PropData> = {}) => {
    props.push({ id: `kr_p${pid++}`, type, x, y, ...extra });
  };

  addP('kurhan', 18, 7, { blocks: true, label: 'Wielki Kurhan Przodków', glow: '#5cb8b2' });
  addP('kurhan', 9, 15, { blocks: true });
  addP('kurhan', 27, 15, { blocks: true });
  addP('kurhan', 9, 27, { blocks: true });
  addP('kurhan', 27, 27, { blocks: true });

  // Kamienny krąg
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const mx = Math.round(18 + Math.cos(a) * 6.5);
    const my = Math.round(13 + Math.sin(a) * 6.5);
    if (Math.abs(mx - 18) > 1 || my < 13) {
      addP('menhir', mx, my, { blocks: true, glow: '#4fd1c5' });
    }
  }
  addP('znicz', 18, 13, { blocks: true, label: 'Ołtarz Bramy Nawii', glow: '#66ffe0' });
  addP('dead_tree', 6, 8, { blocks: true });
  addP('dead_tree', 30, 8, { blocks: true });
  addP('dead_tree', 12, 29, { blocks: true });
  addP('dead_tree', 24, 29, { blocks: true });
  addP('skull_pile', 15, 22);
  addP('skull_pile', 21, 22);

  return {
    id: 'kurhany',
    name: 'Kurhany Przodków',
    subtitle: 'Próg między Jawią a Nawią',
    description:
      'Mglista nekropolia dawnych rodów. Pośród kamiennego kręgu i ziemnych kopców stoi Złowiesław — upadły żerca, który próbuje złamać pieczęć Znicza.',
    width: w,
    height: h,
    music: 'kurhany',
    ambient: 'barrows',
    safeCamp: false,
    worldMapPos: { x: 46, y: 12 },
    spawnX: 18,
    spawnY: 31,
    defaultTile: 'moss',
    tiles,
    props,
    containers: [
      {
        id: 'kr_chest_relic',
        name: 'Popielnica dawnego księcia',
        x: 11,
        y: 16,
        propType: 'chest',
        items: [
          { itemId: 'tarcza_przodkow', qty: 1 },
          { itemId: 'odwar_zywokost', qty: 2 },
        ],
        amber: 40,
        opened: false,
      },
      {
        id: 'kr_chest_east',
        name: 'Dar grobowy',
        x: 25,
        y: 16,
        propType: 'skull_pile',
        items: [
          { itemId: 'kadzidlo_jalowiec', qty: 2 },
          { itemId: 'kosc_upiora', qty: 2 },
        ],
        opened: false,
      },
    ],
    portals: [
      { id: 'kr_to_dymarki', label: 'Polana Dymarek (południe)', x: 18, y: 34, targetZone: 'dymarki', targetX: 18, targetY: 4 },
      { id: 'kr_to_podziemia', label: 'Podziemia Wielkiego Kurhanu (zejście)', x: 18, y: 9, targetZone: 'podziemia', targetX: 13, targetY: 24 },
    ],
    npcs: [
      {
        id: 'zlowieslaw_npc',
        name: 'Złowiesław',
        title: 'Upadły Żerca Popiołu',
        role: 'priest',
        portraitId: 'npc_zlowieslaw',
        dialogueId: 'zlowieslaw',
        x: 18,
        y: 15,
        homeX: 18,
        homeY: 15,
        facing: 1.5,
        spriteColor: '#281f2d',
        accentColor: '#66e0d4',
        hiddenIfFlag: 'zlowieslaw_defeated',
      },
    ],
    enemies: [
      makeEnemy('kr_draugr_1', 'draugr', 'Upiór Kurhanowy', 15, 25),
      makeEnemy('kr_draugr_2', 'draugr', 'Upiór Tarczownik', 21, 25),
      makeEnemy('kr_shaman_1', 'shaman', 'Szeptuch Popiołu', 12, 20),
      makeEnemy('kr_bies_1', 'bies', 'Bies Bramy Nawii', 25, 20),
      makeEnemy('kr_zlowieslaw_boss', 'zlowieslaw', 'Złowiesław — Pan Popiołu', 18, 15, {
        neutralIfFlag: 'zlowieslaw_peace',
        hiddenIfFlag: 'zlowieslaw_peace',
        onKillFlag: 'zlowieslaw_defeated',
        aggroRange: 0,
      }),
    ],
    ambientTint: 'rgba(65, 115, 120, 0.22)',
    fogBase: 0.28,
    particleType: 'wisps',
    traps: [
      { id: 'kr_t1', name: 'Przeklęta pieczęć', kind: 'nawia_rune', x: 18, y: 23, damage: 14, status: 'fear', detectDc: 11, detected: false, disarmed: false, triggered: false },
    ],
    discoveryCodexId: 'lore_kurhany',
    unlockedByDefault: false,
    unlockFlag: 'barrows_unlocked',
  };
}

// ==========================================================
// 7. WNĘTRZE: CHATA BIESIADNA „POD DĘBEM”
// ==========================================================
function buildKarczma(): ZoneData {
  const w = 22;
  const h = 22;
  const tiles = createGrid(w, h, 'village_floor');
  paintRect(tiles, 0, 0, w - 1, 2, 'ash');
  paintRect(tiles, 0, h - 2, w - 1, h - 1, 'ash');
  paintRect(tiles, 0, 0, 2, h - 1, 'ash');
  paintRect(tiles, w - 3, 0, w - 1, h - 1, 'ash');
  paintCircle(tiles, 11, 10, 3.2, 'dirt');

  const props: PropData[] = [];
  let pid = 1;
  const addP = (type: PropData['type'], x: number, y: number, extra: Partial<PropData> = {}) => {
    props.push({ id: `ka_p${pid++}`, type, x, y, ...extra });
  };
  for (let i = 3; i <= 18; i++) {
    addP('palisade', i, 2, { blocks: true });
    if (i < 10 || i > 12) addP('palisade', i, 19, { blocks: true });
  }
  for (let i = 3; i <= 18; i++) {
    addP('palisade', 2, i, { blocks: true });
    addP('palisade', 19, i, { blocks: true });
  }
  addP('campfire', 11, 10, { glow: '#ff9d3b', label: 'Palenisko Biesiadne' });
  addP('torch', 6, 4, { glow: '#ffaa33' });
  addP('torch', 16, 4, { glow: '#ffaa33' });
  addP('torch', 6, 16, { glow: '#ffaa33' });
  addP('torch', 16, 16, { glow: '#ffaa33' });
  addP('barrel', 5, 6, { blocks: true });
  addP('barrel', 6, 6, { blocks: true });
  addP('barrel', 16, 6, { blocks: true });
  addP('banner', 9, 4);
  addP('banner', 13, 4);
  addP('amphora', 15, 7, { blocks: true });

  return {
    id: 'karczma',
    name: 'Chata Biesiadna „Pod Dębem”',
    subtitle: 'Ciepłe palenisko, miód i pieśni',
    description:
      'Gwarna dębowa chata w sercu Wiszna. Pachnie pieczonym podpłomykiem, dymem jałowcowym i syconym miodem — idealne miejsce na odpoczynek i plotki.',
    width: w,
    height: h,
    music: 'karczma',
    ambient: 'village',
    safeCamp: true,
    isInterior: true,
    worldMapPos: { x: 43, y: 49 },
    spawnX: 11,
    spawnY: 17,
    defaultTile: 'village_floor',
    tiles,
    props,
    containers: [
      {
        id: 'ka_chest_1',
        name: 'Kufer podróżnego miodu',
        x: 5,
        y: 8,
        propType: 'barrel',
        items: [{ itemId: 'miod_sycony', qty: 1 }, { itemId: 'chleb_zytni', qty: 2 }],
        opened: false,
      },
    ],
    portals: [
      { id: 'ka_to_osada', label: 'Wyjście na plac Grodu Wiszno', x: 11, y: 19, targetZone: 'osada', targetX: 11, targetY: 18 },
      { id: 'ka_to_piwnica', label: 'Klapa do piwnicy „Pod Dębem” (zejście)', x: 16, y: 14, targetZone: 'piwnica_karczmy', targetX: 11, targetY: 17 },
    ],
    npcs: [
      {
        id: 'boleslawa',
        name: 'Bolesława',
        title: 'Gospodyni „Pod Dębem”',
        role: 'merchant',
        portraitId: 'npc_woman',
        dialogueId: 'boleslawa',
        x: 8,
        y: 6,
        homeX: 8,
        homeY: 6,
        merchantItems: ['miod_sycony', 'chleb_zytni', 'wino_rzymskie', 'odwar_krwawnik', 'odwar_zywokost', 'kadzidlo_jalowiec'],
        spriteColor: '#6e3a28',
        accentColor: '#f5b938',
        questMarkerFor: ['miod_dziadow', 'q_sol_bez_smaku'],
        barkGroup: 'merchant',
      },
      {
        id: 'szymon_gawedziarz',
        name: 'Szymon',
        title: 'Gawędziarz z Kurhanów',
        role: 'bard',
        portraitId: 'npc_milorad',
        dialogueId: 'szymon_gawedziarz',
        x: 14,
        y: 11,
        homeX: 14,
        homeY: 11,
        spriteColor: '#3f354a',
        accentColor: '#d9c27e',
        questMarkerFor: ['skarbiec_wenedow'],
      },
      {
        id: 'biesiadnik_marek',
        name: 'Marek',
        title: 'Wędrowny Cieśla',
        role: 'traveler',
        portraitId: 'npc_traveler',
        dialogueId: 'passerby_traveler',
        x: 8,
        y: 12,
        homeX: 8,
        homeY: 12,
        patrol: [{ x: 8, y: 12 }, { x: 10, y: 14 }, { x: 7, y: 10 }],
        spriteColor: '#4c3e2c',
        accentColor: '#d1b069',
        isPasserby: true,
        barkGroup: 'traveler',
      },
    ],
    enemies: [],
    ambientTint: 'rgba(255, 175, 85, 0.1)',
    fogBase: 0.04,
    particleType: 'embers',
    unlockedByDefault: false,
  };
}

// ==========================================================
// 8. WNĘTRZE: PIECZARA STRZYGI
// ==========================================================
function buildLeze(): ZoneData {
  const w = 24;
  const h = 24;
  const tiles = createGrid(w, h, 'ash');
  paintCircle(tiles, 12, 12, 8.2, 'mud');
  paintCircle(tiles, 12, 10, 4.5, 'stone_road');

  const props: PropData[] = [];
  let pid = 1;
  const addP = (type: PropData['type'], x: number, y: number, extra: Partial<PropData> = {}) => {
    props.push({ id: `lz_p${pid++}`, type, x, y, ...extra });
  };
  addP('skull_pile', 9, 8);
  addP('skull_pile', 15, 8);
  addP('rock', 5, 10, { blocks: true });
  addP('rock', 18, 10, { blocks: true });
  addP('rock', 6, 16, { blocks: true });
  addP('rock', 17, 16, { blocks: true });
  addP('menhir', 12, 6, { blocks: true, glow: '#ff6b5c', label: 'Zbroczony Kamień' });
  addP('torch', 9, 17, { glow: '#ff8822' });
  addP('torch', 15, 17, { glow: '#ff8822' });

  return {
    id: 'leze',
    name: 'Pieczara Strzygi',
    subtitle: 'Wilgotne leże pod wzgórzem',
    description:
      'Mroczna jama ukryta pod korzeniami martwych sosen na wzgórzu Dymarek. Ściany lśnią wilgocią, a podłogę usłano kośćmi i pułapkami.',
    width: w,
    height: h,
    music: 'podziemia',
    ambient: 'barrows',
    safeCamp: false,
    isInterior: true,
    worldMapPos: { x: 41, y: 27 },
    spawnX: 12,
    spawnY: 19,
    defaultTile: 'ash',
    tiles,
    props,
    containers: [
      {
        id: 'lz_chest_1',
        name: 'Ukryta skrzynia łowcy',
        x: 12,
        y: 8,
        propType: 'chest',
        items: [
          { itemId: 'ruda_darniowa', qty: 3 },
          { itemId: 'odwar_zywokost', qty: 2 },
          { itemId: 'jad_zmiji', qty: 1 },
        ],
        amber: 48,
        denars: 14,
        opened: false,
      },
    ],
    portals: [
      { id: 'lz_to_dymarki', label: 'Wyjście na Polanę Dymarek', x: 12, y: 21, targetZone: 'dymarki', targetX: 9, targetY: 12 },
    ],
    npcs: [],
    enemies: [
      makeEnemy('lz_wolf_1', 'wolf', 'Cienisty wilk jaskiniowy', 9, 13),
      makeEnemy('lz_wolf_2', 'wolf', 'Głodny basior', 15, 13),
      makeEnemy('lz_strzyga', 'strzyga', 'Matka Strzyg (Podziemna)', 12, 10, { maxHp: 118, xpReward: 240, isBoss: true, onKillFlag: 'leze_strzyga_dead' }),
    ],
    traps: [
      { id: 'lz_t1', name: 'Sidła kłusownicze', kind: 'snare', x: 10, y: 15, damage: 9, status: 'bleed', detectDc: 9, detected: false, disarmed: false, triggered: false },
      { id: 'lz_t2', name: 'Zatrute kolce z kości', kind: 'spikes', x: 14, y: 12, damage: 13, status: 'poison', detectDc: 11, detected: false, disarmed: false, triggered: false },
    ],
    ambientTint: 'rgba(55, 22, 28, 0.25)',
    fogBase: 0.22,
    particleType: 'wisps',
    unlockedByDefault: false,
  };
}

// ==========================================================
// 9. PODZIEMIA WIELKIEGO KURHANU (Zagadka 3 Run + Skarbiec)
// ==========================================================
function buildPodziemia(): ZoneData {
  const w = 26;
  const h = 26;
  const tiles = createGrid(w, h, 'ash');
  paintRect(tiles, 4, 4, 21, 23, 'stone_road');
  paintCircle(tiles, 13, 13, 5.5, 'village_floor');
  paintRect(tiles, 9, 3, 17, 7, 'ash'); // Skarbiec

  const props: PropData[] = [];
  let pid = 1;
  const addP = (type: PropData['type'], x: number, y: number, extra: Partial<PropData> = {}) => {
    props.push({ id: `pd_p${pid++}`, type, x, y, ...extra });
  };

  addP('menhir', 8, 13, { blocks: true, glow: '#ffd15c', label: 'Kamień Słońca (I)', interactable: true, interactionKind: 'rune_puzzle' });
  addP('menhir', 13, 10, { blocks: true, glow: '#66d9ff', label: 'Kamień Gromu (II)', interactable: true, interactionKind: 'rune_puzzle' });
  addP('menhir', 18, 13, { blocks: true, glow: '#78ffe0', label: 'Kamień Nawii (III)', interactable: true, interactionKind: 'rune_puzzle' });
  addP('znicz', 13, 13, { blocks: true, glow: '#66ffe0', label: 'Ołtarz Pamięci Przodków' });
  addP('torch', 9, 20, { glow: '#66e0d4' });
  addP('torch', 17, 20, { glow: '#66e0d4' });
  addP('skull_pile', 7, 17);
  addP('skull_pile', 19, 17);

  return {
    id: 'podziemia',
    name: 'Podziemia Wielkiego Kurhanu',
    subtitle: 'Grobowiec Księcia Wenedów',
    description:
      'Chłodne, kamienne komory pod Wielkim Kurhanem. Trzy kamienie runiczne strzegą prastarego skarbca — pamiętaj kolejność: Słońce → Grom → Nawia.',
    width: w,
    height: h,
    music: 'podziemia',
    ambient: 'barrows',
    safeCamp: false,
    isInterior: true,
    worldMapPos: { x: 51, y: 10 },
    spawnX: 13,
    spawnY: 22,
    defaultTile: 'ash',
    tiles,
    props,
    containers: [
      {
        id: 'pd_vault_chest',
        name: 'Królewska skrzynia Wenedów (wymaga 3 run)',
        x: 13,
        y: 5,
        propType: 'chest',
        items: [
          { itemId: 'miecz_ksiecia', qty: 1 },
          { itemId: 'kosc_upiora', qty: 2 },
          { itemId: 'wywar_burzy', qty: 2 },
        ],
        amber: 75,
        denars: 30,
        reqFlag: 'vault_unlocked',
        opened: false,
      },
    ],
    portals: [
      { id: 'pd_to_kurhany', label: 'Wyjście do Kurhanów Przodków', x: 13, y: 24, targetZone: 'kurhany', targetX: 18, targetY: 11 },
    ],
    npcs: [],
    enemies: [
      makeEnemy('pd_draugr_1', 'draugr', 'Strażnik Skarbca', 10, 17),
      makeEnemy('pd_draugr_2', 'draugr', 'Upiór Książęcy', 16, 17),
      makeEnemy('pd_shaman', 'shaman', 'Cień Kapłana', 13, 8, { maxHp: 82 }),
    ],
    traps: [
      { id: 'pd_t1', name: 'Pieczęć Nawii', kind: 'nawia_rune', x: 13, y: 18, damage: 15, status: 'fear', detectDc: 11, detected: false, disarmed: false, triggered: false },
      { id: 'pd_t2', name: 'Kolce grobowe', kind: 'spikes', x: 11, y: 11, damage: 14, status: 'bleed', detectDc: 12, detected: false, disarmed: false, triggered: false },
      { id: 'pd_t3', name: 'Runa Popiołu', kind: 'nawia_rune', x: 15, y: 11, damage: 16, status: 'poison', detectDc: 12, detected: false, disarmed: false, triggered: false },
    ],
    ambientTint: 'rgba(42, 95, 108, 0.24)',
    fogBase: 0.26,
    particleType: 'wisps',
    unlockedByDefault: false,
  };
}

// ==========================================================
// 10. UJŚCIE WISŁY (OSADA BURSZTYNNIKÓW)
// ==========================================================
function buildUjscie(): ZoneData {
  const w = 32;
  const h = 32;
  const tiles = createGrid(w, h, 'sand');
  paintRect(tiles, 0, 0, w - 1, 7, 'water_deep');
  paintRect(tiles, 0, 7, w - 1, 10, 'water_shallow');
  paintLine(tiles, 16, 31, 16, 10, 'dirt', 2.4);
  paintCircle(tiles, 16, 20, 6.5, 'grass');
  paintCircle(tiles, 16, 19, 3.8, 'village_floor');

  const props: PropData[] = [];
  let pid = 1;
  const addP = (type: PropData['type'], x: number, y: number, extra: Partial<PropData> = {}) => {
    props.push({ id: `uj_p${pid++}`, type, x, y, ...extra });
  };
  addP('hut', 12, 18, { blocks: true, label: 'Chata Bursztynników' });
  addP('merchant_tent', 19, 17, { blocks: true, label: 'Kram Jantarowy Sambora' });
  addP('campfire', 16, 20, { glow: '#ff9d3b' });
  addP('boat', 11, 11);
  addP('boat', 22, 11);
  addP('totem_mokosz', 20, 22, { blocks: true, label: 'Ołtarzyk Bałtycki' });
  addP('barrel', 18, 19, { blocks: true });
  addP('pine', 6, 22, { blocks: true });
  addP('pine', 26, 22, { blocks: true });
  addP('birch', 8, 27, { blocks: true });
  addP('reeds', 14, 10);
  addP('reeds', 19, 10);
  addP('signpost', 18, 27, { label: 'Bród na Wiśle / Brzeg Jantaru' });

  return {
    id: 'ujscie',
    name: 'Ujście Wisły',
    subtitle: 'Osada Bursztynników nad Bałtykiem',
    description:
      'Piaszczyste łachy, gdzie Wisła spotyka Słone Morze. Poławiacze suszą sieci i sortują złocisty jantar przed wyprawą karawan na południe.',
    width: w,
    height: h,
    music: 'baltyk',
    ambient: 'sea',
    safeCamp: true,
    worldMapPos: { x: 64, y: 22 },
    spawnX: 16,
    spawnY: 26,
    defaultTile: 'sand',
    tiles,
    props,
    containers: [
      {
        id: 'uj_chest_1',
        name: 'Kosz świeżego bursztynu',
        x: 14,
        y: 19,
        propType: 'barrel',
        items: [{ itemId: 'odwar_krwawnik', qty: 1 }, { itemId: 'miod_sycony', qty: 1 }],
        amber: 22,
        opened: false,
      },
    ],
    portals: [
      { id: 'uj_to_brod', label: 'Bród na Wiśle (południe)', x: 16, y: 30, targetZone: 'brod', targetX: 10, targetY: 5 },
      { id: 'uj_to_baltyk', label: 'Brzeg Jantaru — wrak galery (wschód)', x: 29, y: 15, targetZone: 'baltyk', targetX: 4, targetY: 16 },
      { id: 'uj_to_karczma', label: 'Gospoda „Pod Słoną Falą” (wejście)', x: 12, y: 19, targetZone: 'karczma_ujscie', targetX: 11, targetY: 17 },
    ],
    npcs: [
      {
        id: 'sambor',
        name: 'Sambor',
        title: 'Mistrz Bursztynników',
        role: 'merchant',
        portraitId: 'npc_merchant',
        dialogueId: 'sambor',
        x: 19,
        y: 19,
        homeX: 19,
        homeY: 19,
        merchantItems: ['plaszcz_zeglarza', 'korale_bursztyn', 'amulet_burzy', 'fibula_przeworska', 'wino_rzymskie', 'odwar_zywokost'],
        spriteColor: '#2c5363',
        accentColor: '#ffbe47',
        questMarkerFor: ['serce_jantaru'],
        barkGroup: 'merchant',
      },
      {
        id: 'algird',
        name: 'Algird',
        title: 'Żeglarz Estów',
        role: 'traveler',
        portraitId: 'npc_fisher',
        dialogueId: 'algird',
        x: 12,
        y: 14,
        homeX: 12,
        homeY: 14,
        patrol: [{ x: 12, y: 14 }, { x: 16, y: 13 }, { x: 18, y: 15 }],
        spriteColor: '#3a4a52',
        accentColor: '#8ad4e0',
        questMarkerFor: ['przymierze_estow'],
        barkGroup: 'fisher',
      },
      {
        id: 'polawiaczka_mila',
        name: 'Miła',
        title: 'Poławiaczka Jantaru',
        role: 'villager',
        portraitId: 'npc_woman2',
        dialogueId: 'passerby_villager',
        x: 21,
        y: 14,
        homeX: 21,
        homeY: 14,
        patrol: [{ x: 21, y: 14 }, { x: 17, y: 16 }, { x: 23, y: 18 }],
        spriteColor: '#5c4b3a',
        accentColor: '#ffd275',
        isPasserby: true,
        barkGroup: 'villager',
      },
    ],
    enemies: [],
    ambientTint: 'rgba(110, 180, 210, 0.08)',
    fogBase: 0.08,
    particleType: 'mist',
    discoveryCodexId: 'lore_baltyk',
    unlockedByDefault: true,
  };
}

// ==========================================================
// 11. BRZEG JANTARU (WRAK RZYMSKIEJ GALERY & MORSKI CAR)
// ==========================================================
function buildBaltyk(): ZoneData {
  const w = 34;
  const h = 32;
  const tiles = createGrid(w, h, 'sand');
  paintRect(tiles, 0, 0, w - 1, 9, 'water_deep');
  paintRect(tiles, 0, 9, w - 1, 13, 'water_shallow');
  paintRect(tiles, 0, 24, w - 1, h - 1, 'grass');
  paintLine(tiles, 2, 16, 26, 15, 'dirt', 2.0);

  const props: PropData[] = [];
  let pid = 1;
  const addP = (type: PropData['type'], x: number, y: number, extra: Partial<PropData> = {}) => {
    props.push({ id: `bt_p${pid++}`, type, x, y, ...extra });
  };
  addP('shipwreck', 21, 12, { blocks: true, label: 'Wrak Rzymskiej Galery', interactable: true, interactionKind: 'shipwreck' });
  addP('amphora', 19, 14, { blocks: true });
  addP('amphora', 23, 14, { blocks: true });
  addP('menhir', 27, 16, { blocks: true, glow: '#66e0ff', label: 'Kamień Przypływów' });
  addP('rock', 9, 14, { blocks: true });
  addP('rock', 15, 22, { blocks: true });
  addP('pine', 6, 27, { blocks: true });
  addP('pine', 24, 28, { blocks: true });
  addP('reeds', 7, 13);
  addP('reeds', 26, 13);

  return {
    id: 'baltyk',
    name: 'Brzeg Jantaru',
    subtitle: 'Dzika plaża Słonego Morza',
    description:
      'Złote wydmy smagane wiatrem północy. Na płyciźnie tkwi rozbita rzymska galera, a wśród fal unosi się korona Morskiego Cara.',
    width: w,
    height: h,
    music: 'baltyk',
    ambient: 'sea',
    safeCamp: false,
    worldMapPos: { x: 80, y: 15 },
    spawnX: 4,
    spawnY: 16,
    defaultTile: 'sand',
    tiles,
    props,
    containers: [
      {
        id: 'bt_wreck_chest',
        name: 'Kufer kapitana galery',
        x: 22,
        y: 14,
        propType: 'chest',
        items: [
          { itemId: 'jantar_krolewski', qty: 1 },
          { itemId: 'wino_rzymskie', qty: 2 },
          { itemId: 'fibula_rzymska', qty: 1 },
        ],
        amber: 42,
        denars: 28,
        opened: false,
      },
    ],
    portals: [
      { id: 'bt_to_ujscie', label: 'Ujście Wisły (zachód)', x: 2, y: 16, targetZone: 'ujscie', targetX: 27, targetY: 15 },
    ],
    npcs: [
      {
        id: 'morski_car_npc',
        name: 'Morski Car',
        title: 'Władca Sztormu i Bursztynu',
        role: 'spirit',
        portraitId: 'npc_leszy',
        dialogueId: 'morski_car',
        x: 25,
        y: 14,
        homeX: 25,
        homeY: 14,
        spriteColor: '#1f5369',
        accentColor: '#ffbe47',
        hiddenIfFlag: 'morski_car_dead',
      },
    ],
    enemies: [
      makeEnemy('bt_utopiec_1', 'utopiec', 'Morski topielec', 13, 15),
      makeEnemy('bt_utopiec_2', 'utopiec', 'Duch rozbitka', 18, 17),
      makeEnemy('bt_morski_car', 'morski_duch', 'Morski Car — Topielec Królewski', 25, 14, {
        maxHp: 145,
        armor: 15,
        hitBonus: 5,
        damageMin: 11,
        damageMax: 18,
        range: 5.5,
        xpReward: 290,
        isBoss: true,
        neutralIfFlag: 'morski_car_peace',
        hiddenIfFlag: 'morski_car_peace',
        onKillFlag: 'morski_car_dead',
        codexId: 'beast_morski_duch',
        loot: [{ itemId: 'trojzab_baltyku', chance: 1 }],
        aggroRange: 0,
      }),
    ],
    traps: [
      { id: 'bt_t1', name: 'Ukryte sidła sztormowe', kind: 'snare', x: 16, y: 15, damage: 10, status: 'slow', detectDc: 10, detected: false, disarmed: false, triggered: false },
    ],
    ambientTint: 'rgba(95, 175, 215, 0.1)',
    fogBase: 0.12,
    particleType: 'mist',
    discoveryCodexId: 'lore_baltyk',
    unlockedByDefault: true,
  };
}

function inferInteraction(type: PropData['type']): PropData['interactionKind'] | undefined {
  switch (type) {
    case 'znicz':
      return 'znicz';
    case 'totem_perun':
      return 'shrine_perun';
    case 'totem_weles':
      return 'shrine_weles';
    case 'totem_mokosz':
      return 'shrine_mokosz';
    case 'well':
      return 'well';
    case 'campfire':
      return 'campfire';
    case 'anvil':
      return 'anvil';
    case 'dymarka':
      return 'dymarka';
    case 'signpost':
      return 'signpost';
    case 'menhir':
      return 'menhir';
    case 'kurhan':
      return 'kurhan';
    case 'boat':
      return 'boat';
    case 'shipwreck':
      return 'shipwreck';
    default:
      return undefined;
  }
}

function hydrateZoneProps(zone: ZoneData): ZoneData {
  for (const p of zone.props) {
    if (p.interactable === undefined) {
      const kind = inferInteraction(p.type);
      if (kind) {
        p.interactable = true;
        p.interactionKind = kind;
      }
    }
  }
  return zone;
}

// ==========================================================
// POMOCNIK DLA WNĘTRZ CHAT, KARCZM I PIWNIC
// ==========================================================
function makeRoomShell(
  w: number,
  h: number,
  floor: TileType,
  wallTile: TileType,
  prefix: string,
  doorX: number,
  doorY: number,
): { tiles: TileType[][]; props: PropData[] } {
  const tiles = createGrid(w, h, floor);
  paintRect(tiles, 0, 0, w - 1, 2, wallTile);
  paintRect(tiles, 0, h - 2, w - 1, h - 1, wallTile);
  paintRect(tiles, 0, 0, 2, h - 1, wallTile);
  paintRect(tiles, w - 3, 0, w - 1, h - 1, wallTile);
  const props: PropData[] = [];
  let pid = 1;
  for (let i = 3; i <= w - 4; i++) {
    props.push({ id: `${prefix}_w${pid++}`, type: 'palisade', x: i, y: 2, blocks: true });
    if (i < doorX - 1 || i > doorX + 1) {
      props.push({ id: `${prefix}_w${pid++}`, type: 'palisade', x: i, y: doorY, blocks: true });
    }
  }
  for (let i = 3; i <= doorY - 1; i++) {
    props.push({ id: `${prefix}_w${pid++}`, type: 'palisade', x: 2, y: i, blocks: true });
    props.push({ id: `${prefix}_w${pid++}`, type: 'palisade', x: w - 3, y: i, blocks: true });
  }
  return { tiles, props };
}

function buildPiwnicaKarczmy(): ZoneData {
  const w = 22;
  const h = 21;
  const { tiles, props } = makeRoomShell(w, h, 'mud', 'ash', 'pk', 11, 18);
  paintCircle(tiles, 11, 10, 4.0, 'dirt');
  props.push(
    { id: 'pk_p1', type: 'barrel', x: 6, y: 6, blocks: true },
    { id: 'pk_p2', type: 'barrel', x: 7, y: 6, blocks: true },
    { id: 'pk_p3', type: 'barrel', x: 15, y: 6, blocks: true },
    { id: 'pk_p4', type: 'amphora', x: 16, y: 7, blocks: true },
    { id: 'pk_p5', type: 'torch', x: 7, y: 15, glow: '#ff9d3b' },
    { id: 'pk_p6', type: 'torch', x: 15, y: 15, glow: '#ff9d3b' },
    { id: 'pk_p7', type: 'torch', x: 11, y: 4, glow: '#ffaa33' },
    { id: 'pk_p8', type: 'skull_pile', x: 14, y: 8 },
  );
  return {
    id: 'piwnica_karczmy',
    name: 'Piwnica Chaty „Pod Dębem”',
    subtitle: 'Wilgotny dół, beczki miodu i intruzi',
    description: 'Chłodna piwnica pod podłogą chaty Bolesławy. Czuć słodki zapach rozlanego miodu, mokrą sierść i rdzę.',
    width: w,
    height: h,
    music: 'podziemia',
    ambient: 'barrows',
    safeCamp: false,
    isInterior: true,
    worldMapPos: { x: 43, y: 49 },
    spawnX: 11,
    spawnY: 16,
    defaultTile: 'mud',
    tiles,
    props,
    containers: [
      {
        id: 'pk_chest_honey',
        name: 'Ukryta skrytka za beczkami',
        x: 6,
        y: 8,
        propType: 'chest',
        items: [
          { itemId: 'beczulka_przedniego_miodu', qty: 1 },
          { itemId: 'odwar_krwawnik', qty: 2 },
        ],
        amber: 24,
        opened: false,
      },
      {
        id: 'pk_barrel_loot',
        name: 'Stara beczka syconego miodu',
        x: 16,
        y: 9,
        propType: 'barrel',
        items: [{ itemId: 'miod_sycony', qty: 2 }],
        amber: 10,
        opened: false,
      },
    ],
    portals: [
      { id: 'pk_to_karczma', label: 'Drabina do chaty „Pod Dębem”', x: 11, y: 18, targetZone: 'karczma', targetX: 15, targetY: 14 },
    ],
    npcs: [],
    enemies: [
      makeEnemy('pk_wolf_1', 'wolf', 'Zdziczały Wilk Piwniczny', 9, 11),
      makeEnemy('pk_wolf_2', 'wolf', 'Wygłodniały Wilk', 13, 11),
      makeEnemy('pk_bandit_1', 'bandit', 'Złodziej Miodu', 11, 7),
      makeEnemy('pk_draugr_1', 'draugr', 'Upiór Starej Piwnicy', 16, 11),
    ],
    traps: [
      { id: 'pk_t1', name: 'Sidła na szczury i intruzów', kind: 'snare', x: 10, y: 12, damage: 9, status: 'bleed', detectDc: 10, detected: false, disarmed: false, triggered: false },
    ],
    ambientTint: 'rgba(28, 22, 18, 0.25)',
    fogBase: 0.14,
    particleType: 'mist',
    unlockedByDefault: false,
  };
}

function buildChataZiemowita(): ZoneData {
  const w = 20;
  const h = 20;
  const { tiles, props } = makeRoomShell(w, h, 'village_floor', 'ash', 'cz', 10, 18);
  paintCircle(tiles, 10, 9, 3.0, 'dirt');
  props.push(
    { id: 'cz_p1', type: 'campfire', x: 10, y: 9, glow: '#ff9d3b', label: 'Palenisko Rodu' },
    { id: 'cz_p2', type: 'banner', x: 7, y: 4 },
    { id: 'cz_p3', type: 'banner', x: 13, y: 4 },
    { id: 'cz_p4', type: 'torch', x: 5, y: 14, glow: '#ffaa33' },
    { id: 'cz_p5', type: 'torch', x: 15, y: 14, glow: '#ffaa33' },
    { id: 'cz_p6', type: 'barrel', x: 5, y: 6, blocks: true },
    { id: 'cz_p7', type: 'amphora', x: 15, y: 6, blocks: true },
  );
  return {
    id: 'chata_ziemowita',
    name: 'Chata Starszego Ziemowita',
    subtitle: 'Dwór starszyzny i rachunki grodu',
    description: 'Obszerna chata zrębowa żupana. Nad paleniskiem wiszą chorągwie rodu, a przy stole spoczywają woskowe tabliczki spichlerza.',
    width: w,
    height: h,
    music: 'osada',
    ambient: 'village',
    safeCamp: true,
    isInterior: true,
    worldMapPos: { x: 45, y: 50 },
    spawnX: 10,
    spawnY: 16,
    defaultTile: 'village_floor',
    tiles,
    props,
    containers: [
      {
        id: 'cz_chest_1',
        name: 'Kufer starszyzny',
        x: 6,
        y: 8,
        propType: 'chest',
        items: [{ itemId: 'chleb_zytni', qty: 2 }, { itemId: 'fibula_przeworska', qty: 1 }],
        amber: 18,
        opened: false,
      },
    ],
    portals: [
      { id: 'cz_to_osada', label: 'Wyjście na plac Grodu Wiszno', x: 10, y: 18, targetZone: 'osada', targetX: 10, targetY: 16 },
    ],
    npcs: [
      {
        id: 'bozydar_skarbnik',
        name: 'Bożydar',
        title: 'Skarbnik Rodu Wiszna',
        role: 'leader',
        portraitId: 'npc_ziemowit',
        dialogueId: 'bozydar_skarbnik',
        x: 13,
        y: 7,
        homeX: 13,
        homeY: 7,
        spriteColor: '#543b2a',
        accentColor: '#f0c975',
        questMarkerFor: ['q_ksiega_dlugow'],
      },
    ],
    enemies: [],
    ambientTint: 'rgba(255, 190, 105, 0.08)',
    fogBase: 0.04,
    particleType: 'embers',
    unlockedByDefault: false,
  };
}

function buildKuzniaWnetrze(): ZoneData {
  const w = 20;
  const h = 20;
  const { tiles, props } = makeRoomShell(w, h, 'dirt', 'ash', 'kw', 10, 18);
  paintCircle(tiles, 10, 9, 3.2, 'ash');
  props.push(
    { id: 'kw_p1', type: 'anvil', x: 9, y: 9, blocks: true, label: 'Kowadło Mistrzowskie' },
    { id: 'kw_p2', type: 'campfire', x: 12, y: 8, glow: '#ff6a22', label: 'Palenisko Kuźni' },
    { id: 'kw_p3', type: 'log_pile', x: 5, y: 6, blocks: true },
    { id: 'kw_p4', type: 'barrel', x: 14, y: 12, blocks: true },
    { id: 'kw_p5', type: 'torch', x: 5, y: 14, glow: '#ff8822' },
    { id: 'kw_p6', type: 'torch', x: 15, y: 14, glow: '#ff8822' },
  );
  return {
    id: 'kuznia_wnetrze',
    name: 'Kuźnia Bogumiła',
    subtitle: 'Żar, młoty i klapa do podziemi',
    description: 'Ciężkie powietrze pachnie węglem i gorącym żelazem. W rogu izby widnieje kuta klapa do starej komory hutniczej.',
    width: w,
    height: h,
    music: 'dymarki',
    ambient: 'forge',
    safeCamp: true,
    isInterior: true,
    worldMapPos: { x: 48, y: 49 },
    spawnX: 10,
    spawnY: 16,
    defaultTile: 'dirt',
    tiles,
    props,
    containers: [
      {
        id: 'kw_chest_ore',
        name: 'Skrzynia rudy darniowej',
        x: 6,
        y: 10,
        propType: 'chest',
        items: [{ itemId: 'ruda_darniowa', qty: 3 }, { itemId: 'odwar_krwawnik', qty: 1 }],
        opened: false,
      },
    ],
    portals: [
      { id: 'kw_to_osada', label: 'Wyjście na plac Grodu Wiszno', x: 10, y: 18, targetZone: 'osada', targetX: 23, targetY: 11 },
      { id: 'kw_to_piwnica', label: 'Klapa do piwnicy pod kuźnią (zejście)', x: 15, y: 6, targetZone: 'piwnica_kuzni', targetX: 11, targetY: 17 },
    ],
    npcs: [
      {
        id: 'grzymislaw_czeladnik',
        name: 'Grzymisław',
        title: 'Czeladnik Kowalski',
        role: 'merchant',
        portraitId: 'npc_bogumil',
        dialogueId: 'grzymislaw_czeladnik',
        x: 7,
        y: 8,
        homeX: 7,
        homeY: 8,
        merchantItems: ['ruda_darniowa', 'noz_mysliwski', 'miecz_przeworski', 'topor_ciesli', 'wlocznia_jesion', 'tarcza_okuta'],
        spriteColor: '#5c3a26',
        accentColor: '#d96d38',
        barkGroup: 'merchant',
      },
    ],
    enemies: [],
    ambientTint: 'rgba(255, 118, 42, 0.14)',
    fogBase: 0.08,
    particleType: 'embers',
    unlockedByDefault: false,
  };
}

function buildPiwnicaKuzni(): ZoneData {
  const w = 22;
  const h = 21;
  const { tiles, props } = makeRoomShell(w, h, 'ash', 'ash', 'pz', 11, 18);
  paintCircle(tiles, 11, 9, 4.2, 'stone_road');
  props.push(
    { id: 'pz_p1', type: 'rock', x: 6, y: 7, blocks: true },
    { id: 'pz_p2', type: 'rock', x: 16, y: 7, blocks: true },
    { id: 'pz_p3', type: 'skull_pile', x: 9, y: 6 },
    { id: 'pz_p4', type: 'skull_pile', x: 13, y: 6 },
    { id: 'pz_p5', type: 'torch', x: 7, y: 14, glow: '#ff6b22' },
    { id: 'pz_p6', type: 'torch', x: 15, y: 14, glow: '#ff6b22' },
    { id: 'pz_p7', type: 'dymarka', x: 11, y: 5, blocks: true, glow: '#ff6a1f', label: 'Zasypany Piec Przodków' },
  );
  return {
    id: 'piwnica_kuzni',
    name: 'Piwnica Pod Kuźnią',
    subtitle: 'Dawna komora hutnicza i strażnicy popiołu',
    description: 'Mroczne podziemie pod klepiskiem kuźni Bogumiła. Resztki żużla, potłuczone formy i zardzewiałe kufry kryją zarówno skradzioną tabliczkę, jak i cenny oręż.',
    width: w,
    height: h,
    music: 'podziemia',
    ambient: 'barrows',
    safeCamp: false,
    isInterior: true,
    worldMapPos: { x: 48, y: 49 },
    spawnX: 11,
    spawnY: 16,
    defaultTile: 'ash',
    tiles,
    props,
    containers: [
      {
        id: 'pz_chest_relic',
        name: 'Żelazna skrzynia dawnych hutników',
        x: 6,
        y: 10,
        propType: 'chest',
        items: [
          { itemId: 'mlot_kuzni_wiszna', qty: 1 },
          { itemId: 'tabliczka_danin', qty: 1 },
          { itemId: 'ruda_darniowa', qty: 3 },
        ],
        amber: 36,
        denars: 14,
        opened: false,
      },
    ],
    portals: [
      { id: 'pz_to_kuznia', label: 'Drabina do kuźni Bogumiła', x: 11, y: 18, targetZone: 'kuznia_wnetrze', targetX: 14, targetY: 7 },
    ],
    npcs: [],
    enemies: [
      makeEnemy('pz_draugr_1', 'draugr', 'Upiór Żelaza', 8, 12),
      makeEnemy('pz_draugr_2', 'draugr', 'Upiór Miechów', 14, 12),
      makeEnemy('pz_bies_1', 'bies', 'Bies Popiołu', 11, 8, { isBoss: false }),
    ],
    traps: [
      { id: 'pz_t1', name: 'Płytka żaru', kind: 'nawia_rune', x: 11, y: 13, damage: 12, status: 'swarozyc_fire', detectDc: 11, detected: false, disarmed: false, triggered: false },
    ],
    ambientTint: 'rgba(120, 48, 22, 0.24)',
    fogBase: 0.2,
    particleType: 'embers',
    unlockedByDefault: false,
  };
}

function buildChataJagny(): ZoneData {
  const w = 20;
  const h = 20;
  const { tiles, props } = makeRoomShell(w, h, 'village_floor', 'ash', 'cj', 10, 18);
  paintCircle(tiles, 10, 9, 2.8, 'moss');
  props.push(
    { id: 'cj_p1', type: 'campfire', x: 10, y: 10, glow: '#ffaa33', label: 'Kociołek Ziołowy' },
    { id: 'cj_p2', type: 'torch', x: 6, y: 5, glow: '#ffbb55' },
    { id: 'cj_p3', type: 'torch', x: 14, y: 5, glow: '#ffbb55' },
    { id: 'cj_p4', type: 'barrel', x: 6, y: 13, blocks: true },
    { id: 'cj_p5', type: 'amphora', x: 14, y: 13, blocks: true },
  );
  return {
    id: 'chata_jagny',
    name: 'Chata Zielarki Jagny',
    subtitle: 'Zioła, maści i kojący dym jałowca',
    description: 'Ciepła izba zawieszona pękami krwawnika i bylicy. Tu leczy się rany po wyprawach w głąb boru.',
    width: w,
    height: h,
    music: 'gaj',
    ambient: 'village',
    safeCamp: true,
    isInterior: true,
    worldMapPos: { x: 44, y: 54 },
    spawnX: 10,
    spawnY: 16,
    defaultTile: 'village_floor',
    tiles,
    props,
    containers: [
      {
        id: 'cj_herbs_1',
        name: 'Kosz suszonej bylicy',
        x: 6,
        y: 8,
        propType: 'herb_patch',
        items: [{ itemId: 'zioła_bylica', qty: 3 }, { itemId: 'odwar_krwawnik', qty: 1 }],
        opened: false,
      },
    ],
    portals: [
      { id: 'cj_to_osada', label: 'Wyjście na plac Grodu Wiszno', x: 10, y: 18, targetZone: 'osada', targetX: 13, targetY: 27 },
    ],
    npcs: [
      {
        id: 'milka_zielarka',
        name: 'Miłka',
        title: 'Uczennica Zielarki',
        role: 'merchant',
        portraitId: 'npc_jagna',
        dialogueId: 'milka_zielarka',
        x: 13,
        y: 7,
        homeX: 13,
        homeY: 7,
        merchantItems: ['odwar_krwawnik', 'odwar_zywokost', 'kadzidlo_jalowiec', 'ziolowa_solanka', 'zioła_bylica'],
        spriteColor: '#3d6b47',
        accentColor: '#b3f09c',
        barkGroup: 'merchant',
      },
    ],
    enemies: [],
    ambientTint: 'rgba(120, 210, 145, 0.1)',
    fogBase: 0.04,
    particleType: 'fireflies',
    unlockedByDefault: false,
  };
}

function buildKarczmaSzlak(): ZoneData {
  const w = 22;
  const h = 21;
  const { tiles, props } = makeRoomShell(w, h, 'village_floor', 'ash', 'ks', 11, 18);
  paintCircle(tiles, 11, 10, 3.4, 'dirt');
  props.push(
    { id: 'ks_p1', type: 'campfire', x: 11, y: 10, glow: '#ff9d3b', label: 'Palenisko Gospody' },
    { id: 'ks_p2', type: 'barrel', x: 5, y: 6, blocks: true },
    { id: 'ks_p3', type: 'amphora', x: 6, y: 6, blocks: true },
    { id: 'ks_p4', type: 'amphora', x: 16, y: 6, blocks: true },
    { id: 'ks_p5', type: 'torch', x: 6, y: 15, glow: '#ffaa33' },
    { id: 'ks_p6', type: 'torch', x: 16, y: 15, glow: '#ffaa33' },
    { id: 'ks_p7', type: 'banner', x: 9, y: 4 },
    { id: 'ks_p8', type: 'banner', x: 13, y: 4 },
  );
  return {
    id: 'karczma_szlak',
    name: 'Gospoda „Pod Złamanym Kołem”',
    subtitle: 'Przydrożny szynk kupców ze Szlaku',
    description: 'Hałaśliwa gospoda na rozstaju ku Dunajowi. Pachnie pieczonym mięsem i rzymskim winem — a w kącie błyszczy żelazna klapa do piwnicy.',
    width: w,
    height: h,
    music: 'karczma',
    ambient: 'village',
    safeCamp: true,
    isInterior: true,
    worldMapPos: { x: 50, y: 74 },
    spawnX: 11,
    spawnY: 16,
    defaultTile: 'village_floor',
    tiles,
    props,
    containers: [
      {
        id: 'ks_chest_1',
        name: 'Kufer wędrownych kupców',
        x: 5,
        y: 10,
        propType: 'barrel',
        items: [{ itemId: 'wino_rzymskie', qty: 1 }, { itemId: 'chleb_zytni', qty: 2 }],
        amber: 14,
        opened: false,
      },
    ],
    portals: [
      { id: 'ks_to_szlak', label: 'Wyjście na Szlak Bursztynowy', x: 11, y: 18, targetZone: 'szlak', targetX: 23, targetY: 11 },
      { id: 'ks_to_piwnica', label: 'Klapa do piwnicy przemytników (zejście)', x: 16, y: 8, targetZone: 'piwnica_szlaku', targetX: 11, targetY: 17 },
    ],
    npcs: [
      {
        id: 'sedziwoj_karczmarz',
        name: 'Sędziwój',
        title: 'Karczmarz „Pod Złamanym Kołem”',
        role: 'merchant',
        portraitId: 'npc_merchant',
        dialogueId: 'sedziwoj_karczmarz',
        x: 8,
        y: 7,
        homeX: 8,
        homeY: 7,
        merchantItems: ['wino_rzymskie', 'miod_sycony', 'chleb_zytni', 'odwar_krwawnik', 'bursztyn_amulecik'],
        spriteColor: '#6e3a28',
        accentColor: '#f5b938',
        barkGroup: 'merchant',
      },
      {
        id: 'wilkomir_najemnik',
        name: 'Wilkomir',
        title: 'Najemnik ze Szlaku',
        role: 'guard',
        portraitId: 'npc_guard',
        dialogueId: 'wilkomir_najemnik',
        x: 14,
        y: 12,
        homeX: 14,
        homeY: 12,
        spriteColor: '#4a3222',
        accentColor: '#d9a441',
        questMarkerFor: ['q_sklad_przemytnikow'],
        barkGroup: 'guard',
      },
    ],
    enemies: [],
    ambientTint: 'rgba(255, 168, 72, 0.12)',
    fogBase: 0.05,
    particleType: 'embers',
    unlockedByDefault: false,
  };
}

function buildPiwnicaSzlaku(): ZoneData {
  const w = 22;
  const h = 21;
  const { tiles, props } = makeRoomShell(w, h, 'dirt', 'ash', 'ps', 11, 18);
  paintRect(tiles, 6, 6, 15, 12, 'stone_road');
  props.push(
    { id: 'ps_p1', type: 'amphora', x: 6, y: 6, blocks: true },
    { id: 'ps_p2', type: 'amphora', x: 7, y: 6, blocks: true },
    { id: 'ps_p3', type: 'barrel', x: 15, y: 6, blocks: true },
    { id: 'ps_p4', type: 'barricade', x: 11, y: 12, blocks: true },
    { id: 'ps_p5', type: 'torch', x: 7, y: 14, glow: '#ff9d3b' },
    { id: 'ps_p6', type: 'torch', x: 15, y: 14, glow: '#ff9d3b' },
  );
  return {
    id: 'piwnica_szlaku',
    name: 'Piwnica Przemytników',
    subtitle: 'Tajny skład pod gospodą',
    description: 'Ciasna piwnica wykopana pod gospodą „Pod Złamanym Kołem”. Między amforami z południa kryje się uzbrojona straż i skrzynia z łupem.',
    width: w,
    height: h,
    music: 'podziemia',
    ambient: 'barrows',
    safeCamp: false,
    isInterior: true,
    worldMapPos: { x: 50, y: 74 },
    spawnX: 11,
    spawnY: 16,
    defaultTile: 'dirt',
    tiles,
    props,
    containers: [
      {
        id: 'ps_chest_contraband',
        name: 'Skrzynia kontrabandy ze Szlaku',
        x: 11,
        y: 6,
        propType: 'chest',
        items: [
          { itemId: 'klucz_przemytnikow', qty: 1 },
          { itemId: 'wino_rzymskie', qty: 2 },
          { itemId: 'fibula_rzymska', qty: 1 },
        ],
        amber: 28,
        denars: 32,
        opened: false,
      },
      {
        id: 'ps_amphora_loot',
        name: 'Rzymska amfora',
        x: 16,
        y: 9,
        propType: 'amphora',
        items: [{ itemId: 'odwar_zywokost', qty: 2 }],
        denars: 15,
        opened: false,
      },
    ],
    portals: [
      { id: 'ps_to_karczma', label: 'Drabina do gospody „Pod Złamanym Kołem”', x: 11, y: 18, targetZone: 'karczma_szlak', targetX: 15, targetY: 8 },
    ],
    npcs: [],
    enemies: [
      makeEnemy('ps_bandit_1', 'bandit', 'Przemytnik z Toporem', 8, 10),
      makeEnemy('ps_bandit_2', 'bandit', 'Ochroniarz Składu', 14, 10),
      makeEnemy('ps_arch_1', 'bandit_archer', 'Łucznik Przemytników', 8, 7),
      makeEnemy('ps_arch_2', 'bandit_archer', 'Strzelec w Cieniu', 14, 7),
    ],
    traps: [
      { id: 'ps_t1', name: 'Sidła przy amforach', kind: 'snare', x: 8, y: 13, damage: 10, status: 'bleed', detectDc: 11, detected: false, disarmed: false, triggered: false },
      { id: 'ps_t2', name: 'Kolce pod deską', kind: 'spikes', x: 14, y: 13, damage: 11, status: 'poison', detectDc: 12, detected: false, disarmed: false, triggered: false },
    ],
    ambientTint: 'rgba(32, 22, 16, 0.22)',
    fogBase: 0.14,
    particleType: 'mist',
    unlockedByDefault: false,
  };
}

function buildKarczmaUjscie(): ZoneData {
  const w = 22;
  const h = 21;
  const { tiles, props } = makeRoomShell(w, h, 'village_floor', 'ash', 'ku', 11, 18);
  paintCircle(tiles, 11, 10, 3.2, 'sand');
  props.push(
    { id: 'ku_p1', type: 'campfire', x: 11, y: 10, glow: '#ffaa33', label: 'Piec Bursztynników' },
    { id: 'ku_p2', type: 'barrel', x: 5, y: 6, blocks: true },
    { id: 'ku_p3', type: 'barrel', x: 16, y: 6, blocks: true },
    { id: 'ku_p4', type: 'torch', x: 6, y: 15, glow: '#ffbb55' },
    { id: 'ku_p5', type: 'torch', x: 16, y: 15, glow: '#ffbb55' },
    { id: 'ku_p6', type: 'banner', x: 9, y: 4 },
    { id: 'ku_p7', type: 'banner', x: 13, y: 4 },
  );
  return {
    id: 'karczma_ujscie',
    name: 'Gospoda „Pod Słoną Falą”',
    subtitle: 'Nadmorski azyl bursztynników i żeglarzy',
    description: 'Ciepła izba nad ujściem Wisły. Poławiacze suszą tu wełniane płaszcze i wymieniają bursztyny na gorącą polewkę.',
    width: w,
    height: h,
    music: 'karczma',
    ambient: 'sea',
    safeCamp: true,
    isInterior: true,
    worldMapPos: { x: 63, y: 21 },
    spawnX: 11,
    spawnY: 16,
    defaultTile: 'village_floor',
    tiles,
    props,
    containers: [
      {
        id: 'ku_chest_amber',
        name: 'Kufer poławiaczy jantaru',
        x: 16,
        y: 9,
        propType: 'chest',
        items: [{ itemId: 'korale_bursztyn', qty: 1 }, { itemId: 'miod_sycony', qty: 1 }],
        amber: 24,
        opened: false,
      },
    ],
    portals: [
      { id: 'ku_to_ujscie', label: 'Wyjście do Ujścia Wisły', x: 11, y: 18, targetZone: 'ujscie', targetX: 13, targetY: 19 },
    ],
    npcs: [
      {
        id: 'swietlana_gospodyni',
        name: 'Swietłana',
        title: 'Gospodyni „Pod Słoną Falą”',
        role: 'merchant',
        portraitId: 'npc_woman',
        dialogueId: 'swietlana_gospodyni',
        x: 8,
        y: 7,
        homeX: 8,
        homeY: 7,
        merchantItems: ['miod_sycony', 'chleb_zytni', 'odwar_krwawnik', 'odwar_zywokost', 'bursztyn_amulecik', 'plaszcz_zeglarza'],
        spriteColor: '#2d5c6e',
        accentColor: '#ffbe47',
        barkGroup: 'merchant',
      },
      {
        id: 'jurgis_nurek',
        name: 'Jurgis',
        title: 'Stary Nurek Estów',
        role: 'fisher',
        portraitId: 'npc_milorad',
        dialogueId: 'jurgis_nurek',
        x: 14,
        y: 12,
        homeX: 14,
        homeY: 12,
        spriteColor: '#364d59',
        accentColor: '#9cf2ff',
        barkGroup: 'fisher',
      },
    ],
    enemies: [],
    ambientTint: 'rgba(130, 195, 220, 0.08)',
    fogBase: 0.05,
    particleType: 'embers',
    unlockedByDefault: false,
  };
}

export function createInitialZones(): Record<ZoneId, ZoneData> {
  return {
    osada: hydrateZoneProps(buildOsada()),
    gaj: hydrateZoneProps(buildGaj()),
    brod: hydrateZoneProps(buildBrod()),
    szlak: hydrateZoneProps(buildSzlak()),
    dymarki: hydrateZoneProps(buildDymarki()),
    kurhany: hydrateZoneProps(buildKurhany()),
    karczma: hydrateZoneProps(buildKarczma()),
    leze: hydrateZoneProps(buildLeze()),
    podziemia: hydrateZoneProps(buildPodziemia()),
    ujscie: hydrateZoneProps(buildUjscie()),
    baltyk: hydrateZoneProps(buildBaltyk()),
    piwnica_karczmy: hydrateZoneProps(buildPiwnicaKarczmy()),
    chata_ziemowita: hydrateZoneProps(buildChataZiemowita()),
    kuznia_wnetrze: hydrateZoneProps(buildKuzniaWnetrze()),
    piwnica_kuzni: hydrateZoneProps(buildPiwnicaKuzni()),
    chata_jagny: hydrateZoneProps(buildChataJagny()),
    karczma_szlak: hydrateZoneProps(buildKarczmaSzlak()),
    piwnica_szlaku: hydrateZoneProps(buildPiwnicaSzlaku()),
    karczma_ujscie: hydrateZoneProps(buildKarczmaUjscie()),
  };
}

export const ZONE_ORDER: ZoneId[] = ['osada', 'gaj', 'brod', 'szlak', 'dymarki', 'kurhany', 'ujscie', 'baltyk'];

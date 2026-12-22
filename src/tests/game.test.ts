import { describe, expect, it } from 'vitest';
import modalManagerRaw from '../ui/ModalManager.ts?raw';
import { AMBIENT_CONVERSATIONS, COMPANION_BANTER } from '../data/ambientDialogues';
import {
  BLENDER_CHAR_ANIMS,
  BLENDER_CHARS_SRC,
  BLENDER_ENEMIES_SRC,
  BLENDER_ENEMY_ANIMS,
  BLENDER_PROP_FRAMES,
  BLENDER_PROPS_SRC,
} from '../assets/gfx/blenderAssets';
import titleBgUrl from '../assets/gfx/title_bg.webp';
import paperGrainUrl from '../assets/gfx/paper_grain.webp';
import { ACHIEVEMENTS } from '../data/achievements';
import { BESTIARY } from '../data/bestiary';
import { ABILITIES, ARCHETYPES, DEITIES, HERO_PORTRAITS, TALENTS } from '../data/classes';
import { CODEX_ENTRIES } from '../data/codex';
import { COMPANION_TEMPLATES } from '../data/companions';
import { DIALOGUES } from '../data/dialogues';
import { ROAD_ENCOUNTERS } from '../data/encounters';
import { CLASS_LINES, COMPANION_LINES, DEITY_LINES, HERO_LINES, WEATHER_LINES, ZONE_ENTER_LINES } from '../data/heroLines';
import { ITEMS } from '../data/items';
import { QUESTS } from '../data/quests';
import { CRAFTING_RECIPES } from '../data/recipes';
import { getActiveItemSets, ITEM_SETS, WEAPON_RUNES } from '../data/sets';
import { formatChapterBody, STORY_CHAPTERS } from '../data/storyChapters';
import { INTRO_PRELOADER_LORE, ZONE_LORE_INTROS } from '../data/zoneLore';
import { createInitialZones } from '../data/zones';
import { ENEMY_AUDIO_PROFILE, getItemAudioKind, MUSIC_META, MUSIC_TRACK_ASSETS, NPC_AUDIO_PROFILE, TILE_STEP_MAP, ZONE_ACOUSTICS } from '../engine/AudioCatalog';
import { THEME_SPECS } from '../engine/AudioEngine';
import {
  getCombatSummary,
  getDamageReduction,
  getDenarExchangeRate,
  getEffectiveArmor,
  getEffectiveMaxHp,
  getEffectiveStats,
  getEnemyDamageModifier,
  getFlankBonus,
  getTradePrices,
  getWeaponInfo,
  grantXp,
  rollAttack,
  rollSavingThrow,
} from '../engine/CombatSystem';
import {
  cycleTrackedQuest,
  getCompanionQuestReadyMap,
  getEnhancedQuestMarkers,
  getWorldMapQuestIndicators,
  isQuestReadyToTurnIn,
  syncQuestProgress,
} from '../engine/QuestSystem';
import { decideCompanionAbility, decideEnemySpecial, getEnemiesToAlert, shouldEnemyLeash } from '../engine/TacticalAI';
import { buildBlockedSet, findPath, isTileWalkable } from '../engine/Pathfinding';
import { getPortraitUrl } from '../engine/Portraits';
import { DEFAULT_KEYBINDS, formatKeyCode, KEYBIND_META, resetKeybinds, setKeybind } from '../engine/KeybindSystem';
import { getChapterArtUrl, getEncounterArtUrl, getEpilogueArtUrl, getZoneLoreArtUrl } from '../engine/SceneArt';
import { TILE_ATLAS_ORDER, TILE_ATLAS_SRC, TileAtlas } from '../engine/TileAtlas';
import { NARRATOR_CLIPS, NARRATOR_SHEET_URL } from '../assets/voice/narratorManifest';
import { QUEST_VOICE_CLIPS, QUEST_VOICE_SHEET_URL } from '../assets/voice/questVoiceManifest';
import { VOICE_CLIPS, VOICE_SHEETS } from '../assets/voice/voiceManifest';
import { VoiceSystem } from '../engine/VoiceSystem';
import type { GameState, PartyMember } from '../types/game';

describe('Integralność danych gry Wrota Nawii', () => {
  it('wszystkie strefy mają poprawne wymiary, spawn na przechodnim polu oraz istniejące dialogi NPC', () => {
    const zones = createInitialZones();
    for (const [zid, zone] of Object.entries(zones)) {
      expect(zone.tiles.length).toBe(zone.height);
      expect(zone.tiles[0].length).toBe(zone.width);
      const blocked = buildBlockedSet(zone);
      expect(isTileWalkable(zone, zone.spawnX, zone.spawnY, blocked), `Spawn zablokowany w ${zid}`).toBe(true);

      for (const npc of zone.npcs) {
        expect(DIALOGUES[npc.dialogueId], `Brak dialogu ${npc.dialogueId} dla NPC ${npc.id}`).toBeDefined();
        if (npc.merchantItems) {
          for (const itemId of npc.merchantItems) {
            expect(ITEMS[itemId], `Brak przedmiotu sklepu ${itemId} u ${npc.id}`).toBeDefined();
          }
        }
      }

      for (const c of zone.containers) {
        for (const e of c.items) {
          expect(ITEMS[e.itemId], `Brak przedmiotu ${e.itemId} w pojemniku ${c.id}`).toBeDefined();
        }
      }

      for (const p of zone.portals) {
        expect(zones[p.targetZone], `Nieistniejąca strefa docelowa ${p.targetZone} w ${p.id}`).toBeDefined();
      }
    }
  });

  it('wszystkie drzewka dialogowe mają istniejący startNode i poprawne odsyłacze next/item/quest', () => {
    for (const [did, tree] of Object.entries(DIALOGUES)) {
      expect(tree.nodes[tree.startNode], `Brak startNode w ${did}`).toBeDefined();
      for (const rule of tree.entryRules ?? []) {
        expect(tree.nodes[rule.node], `Brak entryRule node ${rule.node} w ${did}`).toBeDefined();
      }
      for (const [nid, node] of Object.entries(tree.nodes)) {
        for (const ch of node.choices) {
          if (ch.next !== null) {
            expect(tree.nodes[ch.next], `Zły odsyłacz next=${ch.next} w ${did}.${nid}`).toBeDefined();
          }
          if (ch.effects?.giveItem) {
            expect(ITEMS[ch.effects.giveItem.id], `Nieznany giveItem ${ch.effects.giveItem.id} w ${did}.${nid}`).toBeDefined();
          }
          if (ch.effects?.takeItem) {
            expect(ITEMS[ch.effects.takeItem.id], `Nieznany takeItem ${ch.effects.takeItem.id} w ${did}.${nid}`).toBeDefined();
          }
          if (ch.effects?.startQuest) {
            expect(QUESTS[ch.effects.startQuest], `Nieznany startQuest ${ch.effects.startQuest} w ${did}.${nid}`).toBeDefined();
          }
          if (ch.effects?.completeQuest) {
            expect(QUESTS[ch.effects.completeQuest.id], `Nieznany completeQuest ${ch.effects.completeQuest.id} w ${did}.${nid}`).toBeDefined();
          }
          if (ch.effects?.unlockCodex) {
            expect(
              CODEX_ENTRIES.some((c) => c.id === ch.effects!.unlockCodex),
              `Nieznany unlockCodex ${ch.effects.unlockCodex} w ${did}.${nid}`,
            ).toBe(true);
          }
        }
      }
    }
  });

  it('klasy, bóstwa i towarzysze odwołują się do istniejących zdolności i przedmiotów', () => {
    for (const arch of Object.values(ARCHETYPES)) {
      for (const ab of arch.abilities) expect(ABILITIES[ab]).toBeDefined();
      for (const slotItem of Object.values(arch.startingEquipment)) {
        if (slotItem) expect(ITEMS[slotItem]).toBeDefined();
      }
    }
    for (const d of Object.values(DEITIES)) {
      expect(ABILITIES[d.startingAbility]).toBeDefined();
    }
    for (const c of Object.values(COMPANION_TEMPLATES)) {
      for (const ab of c.abilities) expect(ABILITIES[ab]).toBeDefined();
      for (const slotItem of Object.values(c.equipment)) {
        if (slotItem) expect(ITEMS[slotItem]).toBeDefined();
      }
    }
  });

  it('rozmowy przechodniów wskazują na istniejące strefy', () => {
    const zones = createInitialZones();
    expect(AMBIENT_CONVERSATIONS.length).toBeGreaterThanOrEqual(25);
    for (const conv of AMBIENT_CONVERSATIONS) {
      expect(conv.lines.length).toBeGreaterThanOrEqual(2);
      for (const z of conv.zones) {
        expect(zones[z]).toBeDefined();
      }
    }
  });

  it('wszystkie 11 stref (8 zewnętrznych + 3 wnętrza/podziemia) i 12 motywów muzycznych są spójne', () => {
    const zones = createInitialZones();
    expect(Object.keys(zones).length).toBe(19);
    const outerThemes = ['osada', 'gaj', 'brod', 'szlak', 'dymarki', 'kurhany', 'baltyk'].map((id) => zones[id as keyof typeof zones].music);
    expect(new Set(outerThemes).size).toBe(7);
    expect(zones.ujscie.music).toBe('baltyk');
    expect(zones.karczma.music).toBe('karczma');
    expect(zones.podziemia.music).toBe('podziemia');
    expect(zones.leze.isInterior).toBe(true);
    expect(Object.keys(THEME_SPECS).length).toBe(12);
    expect(THEME_SPECS.combat.intervalMs).toBeLessThan(THEME_SPECS.osada.intervalMs);
    expect(THEME_SPECS.combat_boss.intervalMs).toBeLessThan(THEME_SPECS.combat.intervalMs);
  });

  it('receptury rzemiosła, spotkania losowe, talenty, dokonania, SceneArt i nowe zadania są spójne', () => {
    expect(CRAFTING_RECIPES.length).toBe(12);
    for (const r of CRAFTING_RECIPES) {
      expect(ITEMS[r.outputItemId], `Brak outputItemId ${r.outputItemId}`).toBeDefined();
      for (const ing of r.ingredients) {
        expect(ITEMS[ing.itemId], `Brak składnika ${ing.itemId}`).toBeDefined();
      }
    }
    expect(ROAD_ENCOUNTERS.length).toBe(8);
    expect(TALENTS.length).toBe(8);
    expect(ACHIEVEMENTS.length).toBe(16);
    expect(ABILITIES.blask_znicza).toBeDefined();
    expect(ABILITIES.grad_strzal).toBeDefined();
    expect(QUESTS.serce_jantaru).toBeDefined();
    expect(QUESTS.tajemnica_znicza).toBeDefined();
    expect(QUESTS.dlug_radosza).toBeDefined();
    expect(getEncounterArtUrl('enc_wolf_pack').startsWith('data:image/svg+xml')).toBe(true);
    expect(getEpilogueArtUrl('harmony').startsWith('data:image/svg+xml')).toBe(true);
    const zones = createInitialZones();
    expect((zones.podziemia.traps ?? []).length).toBeGreaterThanOrEqual(3);
    expect(zones.podziemia.props.filter((p) => p.interactionKind === 'rune_puzzle').length).toBe(3);

    const voice = new VoiceSystem();
    expect(voice.speak('player', 'select', false, false)).toBe(false);
    expect(voice.speak('player', 'select', true, true)).toBe(false);

    // Bossowie w strefach
    const bosses = Object.values(zones).flatMap((z) => z.enemies.filter((e) => e.isBoss));
    expect(bosses.length).toBeGreaterThanOrEqual(6);
    expect(bosses.some((b) => b.kind === 'zlowieslaw')).toBe(true);
    expect(bosses.some((b) => b.kind === 'strzyga')).toBe(true);
    expect(bosses.some((b) => b.kind === 'morski_duch')).toBe(true);
  });

  it('obiekty interaktywne, kupcy i dialogi towarzyszy są poprawnie skonfigurowane', () => {
    const zones = createInitialZones();
    const osada = zones.osada;
    const znicz = osada.props.find((p) => p.type === 'znicz');
    expect(znicz?.interactable).toBe(true);
    expect(znicz?.interactionKind).toBe('znicz');
    const well = osada.props.find((p) => p.type === 'well');
    expect(well?.interactable).toBe(true);
    const merchants = osada.npcs.filter((n) => n.role === 'merchant' || (n.merchantItems?.length ?? 0) > 0);
    expect(merchants.length).toBeGreaterThanOrEqual(3);
    expect(DIALOGUES.talk_boruta).toBeDefined();
    expect(DIALOGUES.talk_dobroslawa).toBeDefined();
    expect(DIALOGUES.talk_radosz).toBeDefined();
  });

  it('kompletna warstwa akustyczna: 12 utworów MP3, 11 profili stref, podłoża, NPC, wrogowie, przedmioty i teksty bohatera', () => {
    const zones = createInitialZones();
    // 12 utworów audio + podział na relaksujące/niepokojące/bojowe
    expect(Object.keys(MUSIC_TRACK_ASSETS).length).toBe(12);
    for (const [k, asset] of Object.entries(MUSIC_TRACK_ASSETS)) {
      expect(typeof asset, `Brak assetu dla ${k}`).toBe('string');
      expect(asset.length, `Pusty asset dla ${k}`).toBeGreaterThan(0);
      expect(MUSIC_META[k as keyof typeof MUSIC_META]).toBeDefined();
    }
    const moods = Object.values(MUSIC_META).map((m) => m.mood);
    expect(moods.filter((m) => m === 'relax').length).toBe(7);
    expect(moods.filter((m) => m === 'eerie').length).toBe(3);
    expect(moods.filter((m) => m === 'combat').length).toBe(2);

    // 11 profili akustycznych stref
    for (const zid of Object.keys(zones)) {
      const prof = ZONE_ACOUSTICS[zid as keyof typeof ZONE_ACOUSTICS];
      expect(prof, `Brak profilu akustycznego dla ${zid}`).toBeDefined();
      expect(prof.dayDetails.length).toBeGreaterThan(0);
      expect(prof.nightDetails.length).toBeGreaterThan(0);
    }

    // Podłoża (12 TileType)
    const allTiles = ['grass', 'dirt', 'mud', 'water_shallow', 'water_deep', 'stone_road', 'moss', 'village_floor', 'bridge', 'wheat', 'ash', 'sand'];
    for (const t of allTiles) {
      expect(TILE_STEP_MAP[t as keyof typeof TILE_STEP_MAP]).toBeDefined();
    }

    // Wrogowie (14 EnemyKind) i NPC (14 NpcRole)
    const allEnemies = ['wolf', 'bandit', 'bandit_archer', 'utopiec', 'rusalka', 'leszy', 'poludnica', 'strzyga', 'draugr', 'bies', 'zlowieslaw', 'shaman', 'boar', 'morski_duch'];
    for (const e of allEnemies) expect(ENEMY_AUDIO_PROFILE[e as keyof typeof ENEMY_AUDIO_PROFILE]).toBeDefined();
    const allRoles = ['leader', 'priest', 'smith', 'merchant', 'healer', 'bard', 'guard', 'villager', 'fisher', 'smelter', 'woodcutter', 'spirit', 'companion', 'traveler'];
    for (const r of allRoles) expect(NPC_AUDIO_PROFILE[r as keyof typeof NPC_AUDIO_PROFILE]).toBeDefined();

    // Każdy przedmiot ma poprawny profil foley
    for (const item of Object.values(ITEMS)) {
      expect(typeof getItemAudioKind(item)).toBe('string');
    }

    // Bogate teksty bohatera, klas, bóstw, stref, pogody i towarzyszy (200+ linii)
    const totalLines =
      Object.values(HERO_LINES).flat().length +
      Object.values(CLASS_LINES).flatMap((c) => Object.values(c).flat()).length +
      Object.values(DEITY_LINES).flatMap((d) => Object.values(d).flat()).length +
      Object.values(ZONE_ENTER_LINES).flat().length +
      Object.values(WEATHER_LINES).flat().length +
      Object.values(COMPANION_LINES).flatMap((c) => Object.values(c).flat()).length;
    expect(totalLines).toBeGreaterThanOrEqual(200);
    expect(Object.keys(ZONE_ENTER_LINES).length).toBe(19);
    expect(Object.keys(CLASS_LINES).length).toBe(4);
    expect(Object.keys(DEITY_LINES).length).toBe(4);

    // Anti-repeat w VoiceSystem
    const voice = new VoiceSystem();
    const first = voice.pickLine('player', 'select');
    const second = voice.pickLine('player', 'select');
    expect(first.length).toBeGreaterThan(0);
    expect(second).not.toBe(first);
  });

  it('grafika i animacje 3.0: atlas WebP, panorama tytułowa, faktura pergaminu, portrety 2.0 i sceny 2.0', () => {
    expect(typeof TILE_ATLAS_SRC).toBe('string');
    expect(TILE_ATLAS_SRC.length).toBeGreaterThan(0);
    expect(typeof titleBgUrl).toBe('string');
    expect(titleBgUrl.length).toBeGreaterThan(0);
    expect(typeof paperGrainUrl).toBe('string');
    expect(paperGrainUrl.length).toBeGreaterThan(0);

    expect(TILE_ATLAS_ORDER.length).toBe(12);
    const atlas = new TileAtlas();
    expect(atlas.getTile('grass', 0)).toBeNull(); // bezpieczny fallback w Node bez DOM

    // Wszystkie portrety bohaterów i towarzyszy
    for (const pid of [...HERO_PORTRAITS, 'comp_boruta', 'comp_dobroslawa', 'comp_radosz', 'npc_wszebor', 'npc_zlowieslaw']) {
      const url = getPortraitUrl(pid);
      expect(url.startsWith('data:image/svg+xml')).toBe(true);
    }

    // Wszystkie 8 spotkań losowych i 3 Epilogi
    for (const enc of ROAD_ENCOUNTERS) {
      expect(getEncounterArtUrl(enc.id).startsWith('data:image/svg+xml')).toBe(true);
    }
    for (const endId of ['harmony', 'valor', 'shadow']) {
      expect(getEpilogueArtUrl(endId).startsWith('data:image/svg+xml')).toBe(true);
    }
  });
});

describe('Silnik gry: A* oraz mechanika walki', () => {
  it('A* wyznacza ścieżkę od bramy południowej do świętego Znicza w Grodzie Wiszno', () => {
    const zones = createInitialZones();
    const osada = zones.osada;
    const blocked = buildBlockedSet(osada);
    const path = findPath(osada, 18, 28, 18, 19, blocked);
    expect(path.length).toBeGreaterThan(3);
    const last = path[path.length - 1];
    expect(last.x).toBe(18);
    expect(last.y).toBe(19);
  });

  it('rzuty ataku i awans poziomu działają poprawnie', () => {
    const res = rollAttack(5, 12, 6, 10);
    expect(res.roll).toBeGreaterThanOrEqual(1);
    expect(res.roll).toBeLessThanOrEqual(20);
    if (res.hit) expect(res.damage).toBeGreaterThanOrEqual(6);

    const member: PartyMember = {
      id: 'test',
      isPlayer: true,
      name: 'Test',
      title: 'Test',
      portraitId: 'hero_m1',
      archetype: 'druzynnik',
      deity: 'perun',
      level: 1,
      xp: 0,
      xpToNext: 100,
      statPoints: 0,
      stats: { str: 14, dex: 10, con: 12, wis: 10, int: 10, cha: 10 },
      hp: 40,
      maxHp: 40,
      baseArmor: 12,
      equipment: { weapon: null, offhand: null, armor: null, amulet: null, ring: null },
      abilities: [],
      charges: {},
      cooldowns: {},
      statuses: [],
      x: 10,
      y: 10,
      facing: 0,
      path: [],
      targetEntityId: null,
      targetKind: null,
      attackTimer: 0,
      animTime: 0,
      attackAnim: 0,
      hurtFlash: 0,
      castAnim: 0,
      isMoving: false,
      alive: true,
    };
    const leveled = grantXp(member, 250);
    expect(leveled).toBe(true);
    expect(member.level).toBe(2);
    expect(member.statPoints).toBe(2);
  });

  it('głęboka mechanika walki, ekonomia i AI taktyczne (DR, podatności, flankowanie, rzuty obronne, wymiana denarów)', () => {
    const mkMember = (overrides: Partial<PartyMember> = {}): PartyMember => ({
      id: 'm1',
      isPlayer: true,
      name: 'Woj',
      title: 'Woj',
      portraitId: 'hero_m1',
      archetype: 'druzynnik',
      deity: 'perun',
      level: 2,
      xp: 0,
      xpToNext: 220,
      statPoints: 0,
      talentPoints: 0,
      talents: [],
      stats: { str: 14, dex: 12, con: 14, wis: 12, int: 12, cha: 14 },
      hp: 40,
      maxHp: 40,
      baseArmor: 12,
      equipment: { weapon: 'wlocznia_swaroga', offhand: 'tarcza_okuta', armor: 'kolczuga_zelazo', amulet: null, ring: null },
      abilities: ['cleave', 'shield_wall'],
      charges: { cleave: 2, shield_wall: 2 },
      cooldowns: {},
      statuses: [],
      x: 10,
      y: 10,
      facing: 0,
      path: [],
      targetEntityId: null,
      targetKind: null,
      attackTimer: 0,
      animTime: 0,
      attackAnim: 0,
      hurtFlash: 0,
      castAnim: 0,
      isMoving: false,
      alive: true,
      ...overrides,
    });

    const m = mkMember({ talents: ['mistrz_tarczy'], statuses: [{ type: 'mokosz_shield', remaining: 10, power: 4 }] });
    expect(getDamageReduction(m)).toBeGreaterThanOrEqual(3);

    // Podatności / odporności
    expect(getEnemyDamageModifier('draugr', { isSacred: true }).mult).toBe(1.35);
    expect(getEnemyDamageModifier('zlowieslaw', { element: 'bleed' }).mult).toBe(0.5);
    expect(getEnemyDamageModifier('morski_duch', { element: 'lightning', weather: 'storm' }).mult).toBe(1.45);
    expect(getEnemyDamageModifier('wolf', { element: 'bleed' }).mult).toBe(1.2);

    // Flankowanie
    const zones = createInitialZones();
    const enemy = { ...zones.kurhany.enemies[0], x: 12, y: 10, alive: true, statuses: [] };
    const allyOpp = mkMember({ id: 'm2', isPlayer: false, x: 14, y: 10 });
    expect(getFlankBonus(m, enemy, [m, allyOpp]).flanked).toBe(true);
    expect(getFlankBonus(m, enemy, [m]).flanked).toBe(false);

    // Rzuty obronne
    const sv = rollSavingThrow(20, 10, 5);
    expect(typeof sv.saved).toBe('boolean');

    // Handel i wymiana denarów
    const p1 = getTradePrices(100, 10, false, 0);
    const p2 = getTradePrices(100, 16, true, 25);
    expect(p2.buyPrice).toBeLessThan(p1.buyPrice);
    expect(p2.sellPrice).toBeGreaterThan(p1.sellPrice);
    expect(getDenarExchangeRate(10, false)).toBe(2);
    expect(getDenarExchangeRate(14, false)).toBe(3);

    // Podsumowanie taktyczne dla Karty Postaci
    const summary = getCombatSummary(m, 25);
    expect(summary.damageReduction).toBeGreaterThanOrEqual(3);
    expect(summary.shopDiscountPct).toBeGreaterThan(0);

    // TacticalAI: leczenie rannego sojusznika przez Dobrosławę
    const healer = mkMember({
      id: 'dobroslawa',
      isPlayer: false,
      abilities: ['herb_poultice'],
      charges: { herb_poultice: 2 },
      cooldowns: {},
    });
    const wounded = mkMember({ id: 'p2', hp: 10, maxHp: 50, x: 11, y: 10 });
    const healEnemy = { ...enemy, x: 12, y: 10, aggroRange: 8 };
    const healDec = decideCompanionAbility(healer, [healer, wounded], [healEnemy], {});
    expect(healDec?.abilityId).toBe('herb_poultice');
    expect(healDec?.targetId).toBe('p2');

    // TacticalAI: pack aggro i leash
    const eA = { ...enemy, id: 'ea', x: 10, y: 10, aggroRange: 8, homeX: 10, homeY: 10, isBoss: false };
    const eB = { ...enemy, id: 'eb', x: 13, y: 10, aggroRange: 3, homeX: 13, homeY: 10, isBoss: false };
    expect(getEnemiesToAlert(eA, [eA, eB], {}, 5.5).map((x) => x.id)).toEqual(['eb']);
    const farEnemy = { ...enemy, x: 30, y: 30, homeX: 5, homeY: 5, isBoss: false };
    expect(shouldEnemyLeash(farEnemy, [mkMember({ x: 5, y: 5 })])).toBe(true);

    // TacticalAI: shaman leczy rannego sojusznika
    const shaman = { ...enemy, id: 'sh1', kind: 'shaman' as const, x: 10, y: 10, maxHp: 40, hp: 40, isBoss: false };
    const buddy = { ...enemy, id: 'b1', x: 12, y: 10, maxHp: 40, hp: 15, isBoss: false };
    const shDec = decideEnemySpecial(shaman, [shaman, buddy], [m], {});
    expect(shDec?.kind).toBe('heal_ally');
  });

  it('System Zadań 3.0 (18 zadań, auto-progresja, znaczniki NPC, gotowość oddania, śledzik HUD, mapa świata)', () => {
    const zones = createInitialZones();
    const questList = Object.values(QUESTS);
    expect(questList.length).toBe(24);
    expect(QUESTS.skarbiec_wenedow).toBeDefined();
    expect(QUESTS.cien_pieczary).toBeDefined();
    expect(QUESTS.miod_dziadow).toBeDefined();
    expect(QUESTS.przymierze_estow).toBeDefined();

    for (const q of questList) {
      expect(q.stages.length, `Zadanie ${q.id} ma mniej niż 2 etapy`).toBeGreaterThanOrEqual(2);
      if (q.itemReward) {
        expect(ITEMS[q.itemReward], `Nieznany itemReward ${q.itemReward} w ${q.id}`).toBeDefined();
      }
      for (const st of q.stages) {
        expect(st.objectiveHint && st.objectiveHint.length > 0, `Brak objectiveHint w ${q.id}.${st.id}`).toBe(true);
        expect(st.targetZone && zones[st.targetZone], `Zły targetZone w ${q.id}.${st.id}`).toBeTruthy();
      }
    }

    // Matka Strzyg w Pieczarze ustawia flagę leze_strzyga_dead
    const lzStrzyga = zones.leze.enemies.find((e) => e.id === 'lz_strzyga');
    expect(lzStrzyga?.onKillFlag).toBe('leze_strzyga_dead');

    const baseState: GameState = {
      version: '3.0',
      currentZone: 'osada',
      party: [],
      selectedMemberIds: [],
      inventory: [],
      amber: 0,
      denars: 0,
      reputation: 0,
      gameMinutes: 480,
      dayCount: 1,
      formation: 'wedge',
      aiMode: 'aggressive',
      flags: {},
      quests: {},
      trackedQuestId: null,
      unlockedZones: ['osada'],
      unlockedCodex: [],
      zones: {},
      log: [],
      seenAmbientIds: [],
      seenBanterIds: [],
      playTimeSeconds: 0,
    };

    // Znaczniki początkowe: Ziemowit NIE ma '!' dla kupiec_z_poludnia / dlug_krwi
    const osadaMarkers = getEnhancedQuestMarkers(zones.osada.npcs, baseState);
    expect(osadaMarkers.get('wszebor')).toBe('!');
    expect(osadaMarkers.get('ziemowit')).toBeUndefined();

    // Nowe zadania we wnętrzach i Ujściu Wisły mają '!'
    expect(getEnhancedQuestMarkers(zones.karczma.npcs, baseState).get('boleslawa')).toBe('!');
    expect(getEnhancedQuestMarkers(zones.karczma.npcs, baseState).get('szymon_gawedziarz')).toBe('!');
    expect(getEnhancedQuestMarkers(zones.ujscie.npcs, baseState).get('algird')).toBe('!');

    // Auto-progresja i gotowość oddania
    baseState.quests = {
      kwiat_nocy: { status: 'active', stageIndex: 0, journal: [] },
      skarbiec_wenedow: { status: 'active', stageIndex: 0, journal: [] },
      cien_pieczary: { status: 'active', stageIndex: 0, journal: [] },
      miod_dziadow: { status: 'active', stageIndex: 0, journal: [] },
      przymierze_estow: { status: 'active', stageIndex: 0, journal: [] },
      kupiec_z_poludnia: { status: 'active', stageIndex: 0, journal: [] },
      proba_druzyny: { status: 'active', stageIndex: 0, journal: [] },
    };

    baseState.inventory.push({ itemId: 'kwiat_nocy', qty: 1 });
    baseState.flags.vault_unlocked = true;
    syncQuestProgress(baseState);
    expect(baseState.quests.kwiat_nocy.stageIndex).toBe(1);
    expect(isQuestReadyToTurnIn('kwiat_nocy', baseState)).toBe(true);
    expect(baseState.quests.skarbiec_wenedow.stageIndex).toBe(1);
    expect(isQuestReadyToTurnIn('skarbiec_wenedow', baseState)).toBe(false);

    baseState.inventory.push({ itemId: 'miecz_ksiecia', qty: 1 });
    baseState.inventory.push({ itemId: 'zioła_bylica', qty: 2 });
    baseState.inventory.push({ itemId: 'list_lucjusza', qty: 1 });
    baseState.inventory.push({ itemId: 'medal_boruty', qty: 1 });
    baseState.flags.leze_strzyga_dead = true;
    baseState.flags.tide_stone_inspected = true;
    syncQuestProgress(baseState);

    expect(baseState.quests.skarbiec_wenedow.stageIndex).toBe(2);
    expect(isQuestReadyToTurnIn('skarbiec_wenedow', baseState)).toBe(true);
    expect(baseState.quests.cien_pieczary.stageIndex).toBe(2);
    expect(isQuestReadyToTurnIn('cien_pieczary', baseState)).toBe(true);
    expect(isQuestReadyToTurnIn('miod_dziadow', baseState)).toBe(true);
    expect(isQuestReadyToTurnIn('przymierze_estow', baseState)).toBe(true);

    // Priorytet 'turnin' > '!' > '?'
    const osadaReady = getEnhancedQuestMarkers(zones.osada.npcs, baseState);
    expect(osadaReady.get('ziemowit')).toBe('turnin');
    expect(osadaReady.get('jagna')).toBe('turnin');
    expect(getEnhancedQuestMarkers(zones.karczma.npcs, baseState).get('boleslawa')).toBe('turnin');
    expect(getEnhancedQuestMarkers(zones.karczma.npcs, baseState).get('szymon_gawedziarz')).toBe('turnin');
    expect(getEnhancedQuestMarkers(zones.ujscie.npcs, baseState).get('algird')).toBe('turnin');

    // Towarzysze, śledzik HUD i wskaźniki na Mapie Świata
    expect(getCompanionQuestReadyMap(baseState).boruta).toBe(true);
    expect(getCompanionQuestReadyMap(baseState).dobroslawa).toBe(false);

    const firstTracked = cycleTrackedQuest(baseState, 1);
    const secondTracked = cycleTrackedQuest(baseState, 1);
    expect(firstTracked).toBeTruthy();
    expect(secondTracked).not.toBe(firstTracked);

    const mapIndicators = getWorldMapQuestIndicators(baseState);
    expect(mapIndicators.osada?.hasReady).toBe(true);
    expect(mapIndicators.dymarki?.hasReady).toBe(true);
    expect(mapIndicators.ujscie?.hasReady).toBe(true);
  });

  it('Narracja 3.0, Bestiariusz Taktyczny (14 istot), Zestawy Tematyczne i Kucie Runiczne', () => {
    const zones = createInitialZones();
    // Wszystkie 14 EnemyKind obecne w Bestiariuszu i spójne z Kodeksem
    const allEnemies = ['wolf', 'boar', 'bandit', 'bandit_archer', 'shaman', 'utopiec', 'rusalka', 'leszy', 'poludnica', 'strzyga', 'draugr', 'bies', 'morski_duch', 'zlowieslaw'];
    expect(BESTIARY.length).toBe(14);
    for (const ek of allEnemies) {
      expect(BESTIARY.some((b) => b.kind === ek), `Brak ${ek} w BESTIARY`).toBe(true);
    }
    for (const b of BESTIARY) {
      if (b.codexId) {
        expect(CODEX_ENTRIES.some((c) => c.id === b.codexId), `Nieznany codexId ${b.codexId}`).toBe(true);
      }
    }

    // Wszystkie wstawki towarzyszy wskazują na istniejących towarzyszy
    for (const [did, tree] of Object.entries(DIALOGUES)) {
      for (const [nid, node] of Object.entries(tree.nodes)) {
        if (node.interjection) {
          expect(COMPANION_TEMPLATES[node.interjection.companionId], `Zły companionId w ${did}.${nid}`).toBeDefined();
        }
      }
    }

    // Pogawędki towarzyszy (banters)
    expect(COMPANION_BANTER.length).toBeGreaterThanOrEqual(14);
    for (const b of COMPANION_BANTER) {
      for (const z of b.zones ?? []) expect(zones[z]).toBeDefined();
    }

    // Wszystkie przedmioty w zestawach i składniki run istnieją
    expect(ITEM_SETS.length).toBe(3);
    for (const set of ITEM_SETS) {
      for (const id of set.items) expect(ITEMS[id], `Brak ${id} w ${set.id}`).toBeDefined();
    }
    for (const rune of Object.values(WEAPON_RUNES)) {
      expect(ITEMS[rune.ingredientId], `Brak składnika ${rune.ingredientId} dla ${rune.id}`).toBeDefined();
    }

    // Premie zestawów i run w CombatSystem
    const baseHero: PartyMember = {
      id: 'hero',
      isPlayer: true,
      name: 'Woj',
      title: 'Woj',
      portraitId: 'hero_m1',
      archetype: 'druzynnik',
      deity: 'perun',
      level: 2,
      xp: 0,
      xpToNext: 200,
      statPoints: 0,
      stats: { str: 12, dex: 10, con: 10, wis: 10, int: 10, cha: 10 },
      hp: 40,
      maxHp: 40,
      baseArmor: 10,
      equipment: { weapon: 'wlocznia_jesion', offhand: null, armor: null, amulet: null, ring: null },
      weaponRune: null,
      abilities: [],
      charges: {},
      cooldowns: {},
      statuses: [],
      x: 10,
      y: 10,
      facing: 0,
      path: [],
      targetEntityId: null,
      targetKind: null,
      attackTimer: 0,
      animTime: 0,
      attackAnim: 0,
      hurtFlash: 0,
      castAnim: 0,
      isMoving: false,
      alive: true,
    };

    const baseW = getWeaponInfo(baseHero);
    expect(baseW.isSacred).toBe(false);

    // Runa Swarożyca czyni zwykłą włócznię świętą (+1 obr.)
    const swarHero = { ...baseHero, weaponRune: 'swarozyc' as const };
    expect(getWeaponInfo(swarHero).isSacred).toBe(true);
    expect(getWeaponInfo(swarHero).damageMin).toBe(baseW.damageMin + 1);

    // Runa Peruna (+2 obr., +1 trafienie)
    const perunHero = { ...baseHero, weaponRune: 'perun' as const };
    expect(getWeaponInfo(perunHero).damageMin).toBe(baseW.damageMin + 2);
    expect(getWeaponInfo(perunHero).hitBonus).toBe(baseW.hitBonus + 1);

    // Runa Welesa (+2 MĄD, +8 maks. PŻ)
    const welesHero = { ...baseHero, weaponRune: 'weles' as const };
    expect(getEffectiveStats(welesHero).wis).toBe(12);
    expect(getEffectiveMaxHp(welesHero)).toBe(getEffectiveMaxHp(baseHero) + 8);

    // Zestawy tematyczne: Dymarkowy, Bursztynowy, Przodków Wenedów
    const dymarkiHero = {
      ...baseHero,
      equipment: { ...baseHero.equipment, weapon: 'wlocznia_dymarkowa', offhand: 'tarcza_swiatowida' },
    };
    expect(getActiveItemSets(dymarkiHero).map((s) => s.def.id)).toContain('set_dymarki');
    expect(getEffectiveArmor(dymarkiHero)).toBeGreaterThanOrEqual(10 + 4 + 2);

    const balticHero = {
      ...baseHero,
      equipment: { ...baseHero.equipment, amulet: 'korale_bursztyn', armor: 'plaszcz_zeglarza' },
    };
    expect(getActiveItemSets(balticHero).map((s) => s.def.id)).toContain('set_baltyk');
    expect(getEffectiveStats(balticHero).wis).toBeGreaterThanOrEqual(14);

    const wenedHero = {
      ...baseHero,
      equipment: { ...baseHero.equipment, weapon: 'miecz_ksiecia', offhand: 'tarcza_przodkow' },
    };
    expect(getActiveItemSets(wenedHero).map((s) => s.def.id)).toContain('set_wenedowie');
    expect(getWeaponInfo(wenedHero).critThreshold).toBe(19);
  });

  it('Neural Voice Studio 3.0 (6 arkuszy MP3 offline, zero speechSynthesis)', () => {
    const sheets = ['hero_m', 'hero_f', 'boruta', 'dobroslawa', 'radosz', 'npcs'] as const;
    for (const s of sheets) {
      expect(typeof VOICE_SHEETS[s], `Brak arkusza ${s}`).toBe('string');
      expect(VOICE_SHEETS[s].length, `Pusty arkusz ${s}`).toBeGreaterThan(0);
    }
    const entries = Object.entries(VOICE_CLIPS);
    expect(entries.length).toBeGreaterThanOrEqual(250);
    for (const [k, meta] of entries) {
      expect(sheets.includes(meta.sheet), `Nieznany sheet dla ${k}`).toBe(true);
      expect(meta.duration, `Zła długość klipu ${k}`).toBeGreaterThan(0.1);
    }
    // Kwestia testowa z Ustawień
    expect(VOICE_CLIPS['hero_m|Ogień Znicza trzaska zdrowo, gęśle nastrojone — można ruszać na trakt!']).toBeDefined();

    // VoiceSystem zawsze wybiera nagraną linię dla każdego z głównych zdarzeń
    const voice = new VoiceSystem();
    for (const ev of ['select', 'attack', 'zone_enter', 'weather_change'] as const) {
      const line = voice.pickLine('player', ev, { zoneId: 'osada', weather: 'clear' });
      expect(VOICE_CLIPS[`hero_m|${line}`], `Brak klipu hero_m dla ${ev}: ${line}`).toBeDefined();
    }
    for (const comp of ['boruta', 'dobroslawa', 'radosz'] as const) {
      const line = voice.pickLine(comp, 'select');
      expect(VOICE_CLIPS[`${comp}|${line}`], `Brak klipu dla towarzysza ${comp}: ${line}`).toBeDefined();
    }
  });

  it('Fabuła 3.0 (Prolog + 4 Akty, tajemnica Sławomira, 4 zakończenia, autentyczność I w. n.e.)', () => {
    expect(STORY_CHAPTERS.length).toBe(5);
    for (const ch of STORY_CHAPTERS) {
      expect(ch.title.length).toBeGreaterThan(3);
      expect(formatChapterBody(ch, 'Mściwój', 'Swarożyc')).not.toContain('{name}');
      expect(getChapterArtUrl(ch.id).startsWith('data:image/svg+xml')).toBe(true);
    }

    // 4 zakończenia w tym ukryte 'redemption'
    for (const endId of ['harmony', 'valor', 'shadow', 'redemption']) {
      expect(getEpilogueArtUrl(endId).startsWith('data:image/svg+xml')).toBe(true);
    }

    // Zwrot fabularny: Wszebor -> Sławomir -> Odkupienie
    expect(DIALOGUES.wszebor.nodes.confess_past).toBeDefined();
    expect(DIALOGUES.wszebor.nodes.confess_past.choices.some((c) => c.effects?.setFlag === 'wszebor_confessed_zlowieslaw')).toBe(true);
    expect(DIALOGUES.zlowieslaw.nodes.confront_slawomir).toBeDefined();
    expect(DIALOGUES.zlowieslaw.nodes.redemption_ending).toBeDefined();
    expect(DIALOGUES.zlowieslaw.nodes.redemption_ending.choices.some((c) => c.effects?.triggerEpilogue === 'redemption')).toBe(true);

    // 4 nowe wpisy fabularne w Księdze Wiedzy
    for (const id of ['lore_zlowieslaw', 'lore_spisek_szlaku', 'lore_wrota_nawii', 'lore_przymierze_wenedow']) {
      expect(CODEX_ENTRIES.some((c) => c.id === id), `Brak wpisu kodeksu ${id}`).toBe(true);
    }

    // Autentyczność I w. n.e.: brak chrześcijańskiego krzyża i współczesnych modernizmów / AI-slop
    const forbidden = ['krzyż', 'biznes', 'loteria', 'dobrą energię', 'burdel', 'oprawa dźwiękowa'];
    for (const enc of ROAD_ENCOUNTERS) {
      for (const word of forbidden) expect(enc.description.toLowerCase()).not.toContain(word);
    }
    const textBlob = JSON.stringify({ HERO_LINES, COMPANION_LINES, DIALOGUES, AMBIENT_CONVERSATIONS }).toLowerCase();
    for (const word of ['biznes', 'loteria', 'dobrą energię', 'burdel', 'oprawa dźwiękowa']) {
      expect(textBlob, `Znaleziono modernizm/AI-slop: "${word}"`).not.toContain(word);
    }

    // Głos Narratora (Prolog + Akty I–IV + 4 Epilogi)
    expect(typeof NARRATOR_SHEET_URL).toBe('string');
    expect(NARRATOR_SHEET_URL.length).toBeGreaterThan(0);
    const narratorIds = ['prolog', 'akt1', 'akt2', 'akt3', 'akt4', 'epi_redemption', 'epi_harmony', 'epi_valor', 'epi_shadow'] as const;
    for (const tid of narratorIds) {
      expect(NARRATOR_CLIPS[tid]?.duration, `Brak narracji ${tid}`).toBeGreaterThan(1);
    }
  });

  it('Preloader, 11 opowieści krain oraz system bindowania klawiszy', () => {
    const zones = createInitialZones();
    expect(INTRO_PRELOADER_LORE.story.length).toBeGreaterThan(80);
    expect(getZoneLoreArtUrl('preloader').startsWith('data:image/svg+xml')).toBe(true);
    for (const zid of Object.keys(zones)) {
      const entry = ZONE_LORE_INTROS[zid as keyof typeof ZONE_LORE_INTROS];
      expect(entry, `Brak opowieści dla strefy ${zid}`).toBeDefined();
      expect(entry.story.length).toBeGreaterThan(50);
      expect(getZoneLoreArtUrl(zid).startsWith('data:image/svg+xml')).toBe(true);
    }

    // Bindowanie klawiszy (21 akcji, formatowanie, zamiana konfliktów, blokada Escape)
    expect(KEYBIND_META.length).toBe(21);
    expect(formatKeyCode('Space')).toBe('Spacja');
    expect(formatKeyCode('KeyE')).toBe('E');
    expect(formatKeyCode('ArrowUp')).toBe('↑');

    const withEsc = setKeybind(DEFAULT_KEYBINDS, 'inventory', 'Escape');
    expect(withEsc.inventory).toBe(DEFAULT_KEYBINDS.inventory);

    const swapped = setKeybind(DEFAULT_KEYBINDS, 'inventory', 'KeyJ');
    expect(swapped.inventory).toBe('KeyJ');
    expect(swapped.journal).toBe('KeyI');

    expect(resetKeybinds().inventory).toBe('KeyI');
  });

  it('Atlasy Blender 3D WebP (propsy, postacie, 14 wrogów) mają poprawne ramki i kotwice', () => {
    expect(BLENDER_PROPS_SRC.length).toBeGreaterThan(0);
    expect(BLENDER_CHARS_SRC.length).toBeGreaterThan(0);
    expect(BLENDER_ENEMIES_SRC.length).toBeGreaterThan(0);

    const requiredProps = [
      'hut', 'dugout', 'watchtower', 'gate', 'palisade',
      'merchant_tent', 'merchant_tent_roman', 'kurhan', 'shipwreck',
      'znicz', 'dymarka', 'mielerz', 'well',
      'oak', 'birch', 'pine', 'willow', 'dead_tree',
      'totem_perun', 'totem_weles', 'totem_mokosz', 'menhir',
      'boat', 'anvil', 'chest', 'chest_open', 'barrel', 'amphora',
      'rock', 'log_pile', 'signpost', 'campfire',
      'bush', 'barricade', 'torch', 'banner', 'skull_pile',
    ];
    for (const k of requiredProps) {
      const f = BLENDER_PROP_FRAMES[k];
      expect(f, `Brak sprite'a Blender 3D dla prop=${k}`).toBeDefined();
      expect(f.w).toBeGreaterThan(0);
      expect(f.h).toBeGreaterThan(0);
      expect(f.anchorX).toBeGreaterThan(0);
      expect(f.anchorX).toBeLessThan(1);
      expect(f.anchorY).toBeGreaterThan(0);
      expect(f.anchorY).toBeLessThan(1);
    }

    const requiredChars = [
      'hero_druzynnik', 'hero_zerca', 'hero_tropiciel', 'hero_wiedzma',
      'comp_boruta', 'comp_dobroslawa', 'comp_radosz',
      'npc_merchant', 'npc_guard', 'npc_priest', 'npc_smith', 'npc_healer',
      'npc_elder', 'npc_villager_m', 'npc_villager_f', 'npc_spirit',
    ];
    for (const k of requiredChars) {
      const a = BLENDER_CHAR_ANIMS[k];
      expect(a, `Brak animacji Blender 3D dla char=${k}`).toBeDefined();
      expect((a.idle ?? []).length).toBeGreaterThanOrEqual(2);
      expect((a.walk ?? []).length).toBeGreaterThanOrEqual(2);
      if (k.startsWith('hero_') || k.startsWith('comp_')) {
        expect((a.idle_back ?? []).length, `Brak idle_back dla ${k}`).toBeGreaterThanOrEqual(2);
        expect((a.walk_back ?? []).length, `Brak walk_back dla ${k}`).toBeGreaterThanOrEqual(2);
      }
    }

    const requiredEnemies = [
      'wolf', 'boar', 'bandit', 'bandit_archer', 'utopiec', 'rusalka',
      'poludnica', 'strzyga', 'draugr', 'shaman', 'leszy', 'bies',
      'morski_duch', 'zlowieslaw',
    ];
    for (const k of requiredEnemies) {
      const a = BLENDER_ENEMY_ANIMS[k];
      expect(a, `Brak animacji Blender 3D dla enemy=${k}`).toBeDefined();
      expect((a.idle ?? []).length).toBeGreaterThanOrEqual(2);
      expect((a.walk ?? []).length).toBeGreaterThanOrEqual(2);
      expect((a.attack ?? []).length).toBeGreaterThanOrEqual(2);
    }
  });

  it('3 powiązane questy poboczne i 18 kwestii głosowych NPC są zintegrowane z grą', () => {
    expect(Object.keys(QUESTS).length).toBeGreaterThanOrEqual(24);
    for (const qid of ['q_krzywa_waga', 'q_myto_w_blocie', 'q_sol_bez_smaku']) {
      expect(QUESTS[qid], `Brak zadania ${qid}`).toBeDefined();
    }
    expect(QUEST_VOICE_SHEET_URL.length).toBeGreaterThan(0);
    expect(Object.keys(QUEST_VOICE_CLIPS).length).toBe(33);
    for (const [cid, meta] of Object.entries(QUEST_VOICE_CLIPS)) {
      expect(meta.duration, `Pusty klip ${cid}`).toBeGreaterThan(0.5);
    }
    for (const [did, tree] of Object.entries(DIALOGUES)) {
      for (const [nid, node] of Object.entries(tree.nodes)) {
        if (node.voiceClipId) {
          expect(QUEST_VOICE_CLIPS[node.voiceClipId], `Brak klipu ${node.voiceClipId} dla ${did}.${nid}`).toBeDefined();
        }
      }
    }
    for (const did of ['msciwoj_kowal', 'kupiec_bogdan', 'chlopak_witek', 'straznik_radomir', 'zerca_dobromir']) {
      expect(DIALOGUES[did], `Brak dialogu ${did}`).toBeDefined();
    }
    const zones = createInitialZones();
    const seenNpc = new Set<string>();
    for (const z of Object.values(zones)) {
      for (const npc of z.npcs) {
        expect(seenNpc.has(npc.id), `Zduplikowane ID NPC ${npc.id} w ${z.id}`).toBe(false);
        seenNpc.add(npc.id);
      }
    }
  });

  it('Audyt QA: przechodniość i osiągalność A* wszystkich 11 stref oraz cele portali', () => {
    const zones = createInitialZones();
    const floodFill = (zone: ReturnType<typeof createInitialZones>[keyof ReturnType<typeof createInitialZones>]) => {
      const blocked = buildBlockedSet(zone);
      const vis = new Set<string>();
      const startKey = `${Math.round(zone.spawnX)},${Math.round(zone.spawnY)}`;
      const q: [number, number][] = [[Math.round(zone.spawnX), Math.round(zone.spawnY)]];
      vis.add(startKey);
      const dirs = [
        [1, 0], [-1, 0], [0, 1], [0, -1],
        [1, 1], [1, -1], [-1, 1], [-1, -1],
      ];
      while (q.length > 0) {
        const [cx, cy] = q.shift()!;
        for (const [dx, dy] of dirs) {
          const nx = cx + dx;
          const ny = cy + dy;
          const k = `${nx},${ny}`;
          if (vis.has(k)) continue;
          if (!isTileWalkable(zone, nx, ny, blocked)) continue;
          vis.add(k);
          q.push([nx, ny]);
        }
      }
      return { vis, blocked };
    };

    const isReachableOrAdjacent = (vis: Set<string>, x: number, y: number): boolean => {
      const rx = Math.round(x);
      const ry = Math.round(y);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (vis.has(`${rx + dx},${ry + dy}`)) return true;
        }
      }
      return false;
    };

    for (const [zid, zone] of Object.entries(zones)) {
      const { vis, blocked } = floodFill(zone);
      expect(vis.size, `Strefa ${zid} ma zbyt mały obszar przechodni`).toBeGreaterThan(20);

      for (const p of zone.portals) {
        expect(isReachableOrAdjacent(vis, p.x, p.y), `Portal ${p.id} (${p.x},${p.y}) nieosiągalny w ${zid}`).toBe(true);
        const target = zones[p.targetZone];
        const tBlocked = buildBlockedSet(target);
        expect(
          isTileWalkable(target, p.targetX, p.targetY, tBlocked),
          `Cel portalu ${p.id} -> ${p.targetZone}(${p.targetX},${p.targetY}) zablokowany`,
        ).toBe(true);
      }
      for (const npc of zone.npcs) {
        const key = `${Math.round(npc.x)},${Math.round(npc.y)}`;
        expect(blocked.has(key), `NPC ${npc.id} stoi na zablokowanym obiekcie (${npc.x},${npc.y}) w ${zid}`).toBe(false);
        expect(isTileWalkable(zone, npc.x, npc.y, blocked), `NPC ${npc.id} stoi na nieprzechodnim polu w ${zid}`).toBe(true);
        expect(isReachableOrAdjacent(vis, npc.x, npc.y), `NPC ${npc.id} (${npc.x},${npc.y}) nieosiągalny w ${zid}`).toBe(true);
      }
      for (const c of zone.containers) {
        expect(isReachableOrAdjacent(vis, c.x, c.y), `Pojemnik ${c.id} (${c.x},${c.y}) nieosiągalny w ${zid}`).toBe(true);
      }
      for (const en of zone.enemies) {
        expect(isReachableOrAdjacent(vis, en.x, en.y), `Wróg ${en.id} (${en.x},${en.y}) nieosiągalny w ${zid}`).toBe(true);
      }
    }
  });

  it('Audyt QA: krzywa balansu walki (poziom 1 -> bossowie 5-6) i poziomy trudności', () => {
    const zones = createInitialZones();
    for (const [zid, zone] of Object.entries(zones)) {
      for (const en of zone.enemies) {
        expect(en.maxHp, `Wróg ${en.id} w ${zid} ma maxHp <= 0`).toBeGreaterThan(0);
        expect(en.damageMin, `Wróg ${en.id} w ${zid} ma damageMin <= 0`).toBeGreaterThan(0);
        expect(en.damageMax, `Wróg ${en.id} w ${zid} ma damageMax < damageMin`).toBeGreaterThanOrEqual(en.damageMin);
        expect(en.xpReward, `Wróg ${en.id} w ${zid} ma xpReward <= 0`).toBeGreaterThan(0);
        expect(en.armor, `Wróg ${en.id} w ${zid} ma nienaturalny armor`).toBeGreaterThanOrEqual(8);
        expect(en.armor, `Wróg ${en.id} w ${zid} ma zbyt wysoki armor`).toBeLessThanOrEqual(24);
      }
    }
    // Deterministyczna próba 200 rzutów ataku (lvl 1 vs wilk, lvl 5 vs boss)
    let hitsWolf = 0;
    let hitsBoss = 0;
    for (let i = 0; i < 200; i++) {
      const rw = rollAttack(3, 11, 5, 10);
      expect(Number.isFinite(rw.damage)).toBe(true);
      if (rw.hit) hitsWolf++;
      const rb = rollAttack(7, 16, 10, 18);
      expect(Number.isFinite(rb.damage)).toBe(true);
      if (rb.hit) hitsBoss++;
    }
    expect(hitsWolf / 200).toBeGreaterThan(0.35);
    expect(hitsWolf / 200).toBeLessThan(0.95);
    expect(hitsBoss / 200).toBeGreaterThan(0.30);
    expect(hitsBoss / 200).toBeLessThan(0.90);
    const drMember: PartyMember = {
      id: 'qa_hero',
      isPlayer: true,
      name: 'QA',
      title: 'Test',
      portraitId: 'hero_m1',
      archetype: 'druzynnik',
      deity: 'perun',
      level: 1,
      xp: 0,
      xpToNext: 100,
      statPoints: 0,
      stats: { str: 12, dex: 10, con: 12, wis: 10, int: 10, cha: 10 },
      hp: 40,
      maxHp: 40,
      baseArmor: 12,
      equipment: { weapon: 'miecz_zelazny', offhand: null, armor: 'kubrak_skorzany', amulet: null, ring: null },
      abilities: [],
      charges: {},
      cooldowns: {},
      statuses: [],
      x: 0,
      y: 0,
      facing: 0,
      path: [],
      targetEntityId: null,
      targetKind: null,
      attackTimer: 0,
      animTime: 0,
      attackAnim: 0,
      hurtFlash: 0,
      castAnim: 0,
      isMoving: false,
      alive: true,
    };
    const dr = getDamageReduction(drMember);
    expect(dr).toBeGreaterThanOrEqual(0);
    expect(dr).toBeLessThanOrEqual(10);
    const mod = getEnemyDamageModifier('draugr', { isSacred: true, element: 'fire' });
    expect(Number.isFinite(mod.mult)).toBe(true);
    expect(mod.mult).toBeGreaterThan(1);
    const flankAlly = { ...drMember, id: 'qa_ally', x: 2, y: 0 };
    const flankEnemy = { ...zones.gaj.enemies[0], x: 1, y: 0, alive: true, statuses: [] };
    const flank = getFlankBonus(drMember, flankEnemy, [drMember, flankAlly]);
    expect(flank.hitBonus).toBeGreaterThanOrEqual(0);
  });

  it('Audyt kontrastu UI: brak ciemnego inline background na karcie .parchment-card', () => {
    expect(modalManagerRaw).not.toContain('class="parchment-card" style="margin-bottom:0.7rem;border-color:#d95d54;background:#2b1614;"');
    expect(modalManagerRaw).toContain('color:#ffe6e2');
  });

  it('8 nowych wnętrz (chaty, karczmy i 3 piwnice ze skarbami i wrogami) jest poprawnie podpiętych', () => {
    const zones = createInitialZones();
    const interiors = [
      'piwnica_karczmy',
      'chata_ziemowita',
      'kuznia_wnetrze',
      'piwnica_kuzni',
      'chata_jagny',
      'karczma_szlak',
      'piwnica_szlaku',
      'karczma_ujscie',
    ] as const;
    for (const zid of interiors) {
      expect(zones[zid].isInterior, `${zid} powinno być wnętrzem`).toBe(true);
      expect(zones[zid].portals.length, `${zid} musi mieć wyjście`).toBeGreaterThanOrEqual(1);
    }
    for (const cellarId of ['piwnica_karczmy', 'piwnica_kuzni', 'piwnica_szlaku'] as const) {
      expect(zones[cellarId].enemies.length, `${cellarId} musi mieć wrogów`).toBeGreaterThanOrEqual(2);
      expect(zones[cellarId].containers.length, `${cellarId} musi mieć skarby`).toBeGreaterThanOrEqual(1);
    }
    for (const qid of ['q_piwnica_miodu', 'q_ksiega_dlugow', 'q_sklad_przemytnikow']) {
      expect(QUESTS[qid], `Brak zadania ${qid}`).toBeDefined();
    }
    for (const did of [
      'bozydar_skarbnik',
      'grzymislaw_czeladnik',
      'milka_zielarka',
      'sedziwoj_karczmarz',
      'wilkomir_najemnik',
      'swietlana_gospodyni',
      'jurgis_nurek',
    ]) {
      expect(DIALOGUES[did], `Brak dialogu ${did}`).toBeDefined();
    }
  });
});

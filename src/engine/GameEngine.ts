import { ACHIEVEMENTS, loadGlobalAchievements, saveGlobalAchievements } from '../data/achievements';
import { ABILITIES, ARCHETYPES, DEITIES, TALENTS } from '../data/classes';
import { CODEX_ENTRIES } from '../data/codex';
import { COMPANION_TEMPLATES } from '../data/companions';
import { DIALOGUES } from '../data/dialogues';
import { getItem } from '../data/items';
import { QUESTS } from '../data/quests';
import { CRAFTING_RECIPES } from '../data/recipes';
import { WEAPON_RUNES, type WeaponRuneId } from '../data/sets';
import { getStoryChapter } from '../data/storyChapters';
import { loadGlobalSeenZoneIntros, saveGlobalSeenZoneIntros } from '../data/zoneLore';
import { createInitialZones } from '../data/zones';
import type {
  Ability,
  ArchetypeId,
  ContainerData,
  ContextMenuAction,
  Decal,
  DeityId,
  DialogueChoice,
  DialogueCondition,
  DialogueEffect,
  EnemyData,
  FactionId,
  FloatingText,
  FormationId,
  GameSettings,
  GameState,
  HoverTarget,
  LightningBolt,
  NpcData,
  Particle,
  PartyAIMode,
  PartyMember,
  PendingCast,
  Projectile,
  PropData,
  QuestMarkerType,
  SlashArc,
  SpeechBubble,
  Stats,
  TimeOfDayPhase,
  TrapData,
  WeatherType,
  WildlifeEntity,
  ZoneData,
  ZoneId,
  ZoneRuntimeState,
} from '../types/game';
import { AmbientSystem } from './AmbientSystem';
import { AudioEngine } from './AudioEngine';
import {
  addOrRefreshStatus,
  enemyScaledMultiplier,
  getDamageReduction,
  getEffectiveArmor,
  getEffectiveMaxHp,
  getEffectiveStats,
  getEnemyDamageModifier,
  getFlankBonus,
  getSaveStatForStatus,
  getWeaponInfo,
  grantXp,
  isHostileToParty,
  rollAttack,
  rollSavingThrow,
  tickStatuses,
} from './CombatSystem';
import {
  cycleTrackedQuest as cycleTrackedQuestInState,
  getEnhancedQuestMarkers,
  getTrackedQuestId,
  syncQuestProgress,
} from './QuestSystem';
import { type Camera, clamp, dist, lerp, screenToTile, tileToScreen, tileToWorld } from './IsoMath';
import { type KeyAction, loadKeybinds, resetKeybinds, saveKeybinds, setKeybind } from './KeybindSystem';
import { buildBlockedSet, findNearestWalkable, findPath, getFormationOffsets } from './Pathfinding';
import { loadSettings, saveGame, saveSettings } from './SaveSystem';
import { SpriteRenderer } from './SpriteRenderer';
import {
  computeKitePoint,
  decideCompanionAbility,
  decideEnemySpecial,
  getEnemiesToAlert,
  shouldEnemyLeash,
} from './TacticalAI';
import { VoiceSystem } from './VoiceSystem';

export interface EngineCallbacks {
  onHudUpdate: () => void;
  onOpenDialogue: (npc: NpcData | null, dialogueId: string, nodeId: string) => void;
  onCloseDialogue: () => void;
  onOpenShop: (npcId: string) => void;
  onOpenEpilogue: (endingId: string) => void;
  onToast: (msg: string) => void;
  onOpenPanel: (tab?: 'inventory' | 'crafting' | 'shop' | 'journal' | 'character' | 'codex' | 'worldmap' | 'stories' | 'keybinds' | 'menu' | 'help') => void;
  onOpenChapter?: (chapterId: string) => void;
  onOpenZoneIntro?: (zoneId: ZoneId) => void;
  onZoneTransition?: (name: string, subtitle: string) => void;
  onHoverChange?: (target: HoverTarget | null) => void;
  onContextMenu?: (x: number, y: number, title: string, actions: ContextMenuAction[]) => void;
  onCloseContextMenu?: () => void;
}

export class GameEngine {
  public state: GameState | null = null;
  public settings: GameSettings;
  public keybinds: Record<KeyAction, string> = loadKeybinds();
  public capturingKeybind = false;
  public audio: AudioEngine;
  public voice = new VoiceSystem();
  public weather: WeatherType = 'clear';
  private weatherTimer = 75;
  private stormBoltTimer = 7;
  private lightningFlash = 0;
  private stepSoundTimer = 0;
  private idleBarkTimer = 38;
  private lastTimePhase: TimeOfDayPhase = 'morning';
  private zoneEnterSpeakTimer = 0;
  private zoneEnterPendingId: ZoneId | null = null;
  private wildlife: WildlifeEntity[] = [];
  private lightningBolts: LightningBolt[] = [];
  private runeSequence: string[] = [];
  public zones: Record<ZoneId, ZoneData>;
  public camera: Camera = { x: 0, y: 0, zoom: 1.05, width: 1280, height: 720 };

  public paused = false;
  public inCombat = false;
  public highlightAll = false;
  public armedAbility: { memberId: string; abilityId: string } | null = null;
  private pendingCast: PendingCast | null = null;
  private aiAbilityTimers = new Map<string, number>();
  private kiteTimers = new Map<string, number>();
  public activeShopNpcId: string | null = null;
  public activeDialogue: { npcId: string | null; dialogueId: string; nodeId: string } | null = null;

  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer = new SpriteRenderer();
  private ambient = new AmbientSystem();
  private callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastTs = 0;
  private time = 0;
  private logId = 1;
  private floatId = 1;
  private projId = 1;
  private hudThrottle = 0;
  private particleSpawnTimer = 0;
  private saveCheckTimer = 0;

  private blocked = new Set<string>();
  private explored = new Set<string>();
  private visible = new Set<string>();
  private floatingTexts: FloatingText[] = [];
  private speechBubbles: SpeechBubble[] = [];
  private particles: Particle[] = [];
  private projectiles: Projectile[] = [];
  private decals: Decal[] = [];
  private slashArcs: SlashArc[] = [];
  private hoveredTile: { x: number; y: number } | null = null;
  private hoveredTarget: HoverTarget | null = null;
  private moveRipple: { x: number; y: number; age: number } | null = null;
  private screenShake = 0;
  private mouseScreen = { x: 0, y: 0 };
  private propTargetId: string | null = null;

  // Sterowanie myszą i klawiaturą
  private keys = new Set<string>();
  private dragStart: { x: number; y: number } | null = null;
  private dragBox: { x1: number; y1: number; x2: number; y2: number } | null = null;
  private panDrag: { lastX: number; lastY: number } | null = null;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Nie można utworzyć kontekstu 2D dla Canvas.');
    this.ctx = context;
    this.callbacks = callbacks;
    this.settings = loadSettings();
    this.audio = new AudioEngine(this.settings);
    this.voice.setDuckingCallback((duck) => this.audio.setDucking(duck));
    this.voice.setVolume(Math.max(0.45, this.settings.sfxVolume * 0.9));
    this.zones = createInitialZones();

    this.resize();
    this.bindEvents();
  }

  public get currentZone(): ZoneData {
    const id = this.state?.currentZone ?? 'osada';
    return this.zones[id];
  }

  public getTimePhase(): TimeOfDayPhase {
    if (!this.state) return 'noon';
    const hour = Math.floor((this.state.gameMinutes % 1440) / 60);
    if (hour >= 6 && hour < 11) return 'morning';
    if (hour >= 11 && hour < 18) return 'noon';
    if (hour >= 18 && hour < 21) return 'dusk';
    return 'night';
  }

  public getFormattedClock(): string {
    if (!this.state) return 'Dzień 1 · 08:00';
    const total = Math.floor(this.state.gameMinutes) % 1440;
    const hh = String(Math.floor(total / 60)).padStart(2, '0');
    const mm = String(total % 60).padStart(2, '0');
    const phaseName: Record<TimeOfDayPhase, string> = {
      morning: 'Ranek',
      noon: 'Południe',
      dusk: 'Zmierzch',
      night: 'Noc',
    };
    return `Dzień ${this.state.dayCount} · ${hh}:${mm} (${phaseName[this.getTimePhase()]})`;
  }

  // ==========================================================
  // Start nowej gry / wczytanie zapisu
  // ==========================================================
  public startNewGame(params: {
    name: string;
    portraitId: string;
    archetype: ArchetypeId;
    deity: DeityId;
    stats: Stats;
  }): void {
    this.zones = createInitialZones();
    const arch = ARCHETYPES[params.archetype];
    const deity = DEITIES[params.deity];
    const finalStats: Stats = { ...params.stats };
    for (const [k, v] of Object.entries(deity.statBonus)) {
      const key = k as keyof Stats;
      finalStats[key] += v ?? 0;
    }

    const abilities = Array.from(new Set([...arch.abilities, deity.startingAbility]));
    const charges: Record<string, number> = {};
    for (const abId of abilities) {
      charges[abId] = ABILITIES[abId]?.maxCharges ?? 2;
    }

    const player: PartyMember = {
      id: 'player',
      isPlayer: true,
      name: params.name.trim() || 'Mściwój',
      title: `${arch.name} · ${deity.name}`,
      portraitId: params.portraitId,
      archetype: params.archetype,
      deity: params.deity,
      level: 1,
      xp: 0,
      xpToNext: 220,
      statPoints: 0,
      talentPoints: 1,
      talents: [],
      stats: finalStats,
      hp: arch.baseHp,
      maxHp: arch.baseHp,
      baseArmor: arch.baseArmor,
      equipment: { ...arch.startingEquipment },
      abilities,
      charges,
      cooldowns: {},
      statuses: [],
      x: 18,
      y: 25,
      facing: -Math.PI / 2,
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
    player.hp = getEffectiveMaxHp(player);

    const unlockedCodex = CODEX_ENTRIES.filter((c) => c.unlockedByDefault).map((c) => c.id);

    this.state = {
      version: '1.0.0',
      currentZone: 'osada',
      party: [player],
      selectedMemberIds: ['player'],
      inventory: [...arch.startingItems.map((i) => ({ ...i })), { itemId: 'miod_sycony', qty: 1 }],
      amber: 45,
      denars: 12,
      reputation: 0,
      factions: { wiszno: 10, duchy: 0, szlak: 0, lugiowie: 0 },
      companionTrust: { boruta: 50, dobroslawa: 50, radosz: 50 },
      unlockedAchievements: loadGlobalAchievements(),
      gameMinutes: 510, // 08:30 rano
      dayCount: 1,
      formation: 'wedge',
      aiMode: 'aggressive',
      flags: {},
      quests: {},
      unlockedZones: ['osada', 'gaj', 'brod', 'szlak', 'dymarki'],
      unlockedCodex,
      zones: {},
      log: [],
      seenAmbientIds: [],
      seenBanterIds: [],
      seenChapters: [],
      seenZoneIntros: ['osada'],
      endingId: null,
      playTimeSeconds: 0,
    };
    const gSeen = loadGlobalSeenZoneIntros();
    if (!gSeen.includes('osada')) saveGlobalSeenZoneIntros([...gSeen, 'osada']);

    this.paused = false;
    this.inCombat = false;
    this.enterZone('osada', 18, 25, false);
    this.addLog('Witaj w Grodzie Wiszno (I wiek n.e.). Święty Znicz słabnie — porozmawiaj z żercą Wszeborem przy ogniu na środku placu.', 'quest');
    this.addLog('Wskazówka: Kliknij LPM na postaci/obiekcie lub PPM aby ruszyć drużyną. [Spacja] = Pauza taktyczna, [Tab] = Podświetlenie.', 'system');
    this.callbacks.onToast('Gród Wiszno — podejdź do żercy Wszebora przy Zniczu');
    saveGame('auto', this.state, 'Autozapis — początek drogi');
    this.startLoop();
    this.callbacks.onHudUpdate();
    this.triggerChapter('prolog');
  }

  public loadGameState(loaded: GameState): void {
    this.zones = createInitialZones();
    this.state = loaded;
    // Przywróć stan stref z zapisu
    for (const [zid, rt] of Object.entries(loaded.zones)) {
      const z = this.zones[zid as ZoneId];
      if (!z || !rt) continue;
      z.enemies = rt.enemies;
      z.containers = rt.containers;
      z.npcs = rt.npcs;
      if (rt.traps) z.traps = rt.traps;
    }
    for (const m of loaded.party) {
      if (m.talentPoints === undefined) m.talentPoints = 0;
      if (!m.talents) m.talents = [];
    }
    if (!loaded.factions) loaded.factions = { wiszno: 10, duchy: 0, szlak: 0, lugiowie: 0 };
    if (!loaded.companionTrust) loaded.companionTrust = { boruta: 50, dobroslawa: 50, radosz: 50 };
    if (!loaded.unlockedAchievements) loaded.unlockedAchievements = loadGlobalAchievements();
    if (!loaded.bestiaryKills) loaded.bestiaryKills = {};
    if (!loaded.seenChapters) loaded.seenChapters = ['prolog'];
    if (!loaded.seenZoneIntros) loaded.seenZoneIntros = [loaded.currentZone];
    this.paused = false;
    this.inCombat = false;
    this.armedAbility = null;
    this.activeDialogue = null;
    this.activeShopNpcId = null;
    this.enterZone(loaded.currentZone, loaded.party[0]?.x ?? 18, loaded.party[0]?.y ?? 25, false);
    this.syncQuests(true);
    this.addLog('Wczytano zapisaną kronikę wyprawy.', 'system');
    this.startLoop();
    this.callbacks.onHudUpdate();
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const tick = (ts: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      this.update(rawDt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  // ==========================================================
  // Zarządzanie strefami i mgłą wojny
  // ==========================================================
  public saveCurrentZoneRuntime(): void {
    if (!this.state) return;
    const z = this.currentZone;
    const rt: ZoneRuntimeState = {
      enemies: z.enemies,
      containers: z.containers,
      npcs: z.npcs,
      traps: z.traps,
      explored: Array.from(this.explored),
    };
    this.state.zones[z.id] = rt;
  }

  public enterZone(zoneId: ZoneId, spawnX?: number, spawnY?: number, autoSave = true): void {
    if (!this.state) return;
    if (this.state.currentZone !== zoneId && this.explored.size > 0) {
      this.saveCurrentZoneRuntime();
    }
    this.state.currentZone = zoneId;
    if (!this.state.unlockedZones.includes(zoneId)) {
      this.state.unlockedZones.push(zoneId);
    }

    const z = this.zones[zoneId];
    const rt = this.state.zones[zoneId];
    if (rt) {
      z.enemies = rt.enemies;
      z.containers = rt.containers;
      z.npcs = rt.npcs;
      if (rt.traps) z.traps = rt.traps;
      this.explored = new Set(rt.explored);
    } else {
      this.explored = new Set();
    }

    this.blocked = buildBlockedSet(z);
    this.floatingTexts = [];
    this.speechBubbles = [];
    this.particles = [];
    this.projectiles = [];
    this.decals = [];
    this.slashArcs = [];
    this.lightningBolts = [];
    this.armedAbility = null;
    this.pendingCast = null;
    this.propTargetId = null;
    this.hoveredTarget = null;
    this.runeSequence = [];
    this.ambient.reset();
    this.spawnWildlifeForZone(z);
    this.weather = z.isInterior ? 'clear' : z.id === 'brod' || z.id === 'kurhany' ? 'fog' : 'clear';
    this.weatherTimer = 65 + Math.random() * 55;

    const sx = spawnX ?? z.spawnX;
    const sy = spawnY ?? z.spawnY;
    const offsets = getFormationOffsets(this.state.formation, this.state.party.length);
    this.state.party.forEach((m, i) => {
      const pt = findNearestWalkable(z, sx + (offsets[i]?.x ?? 0), sy + (offsets[i]?.y ?? 0), this.blocked);
      m.x = pt.x;
      m.y = pt.y;
      m.path = [];
      m.targetEntityId = null;
      m.targetKind = null;
    });

    this.centerCameraOnParty();
    this.updateVisibility();
    this.audio.setTheme(z.music);
    this.audio.setZoneAcoustics(zoneId);
    const heroPortrait = this.state.party[0]?.portraitId ?? '';
    this.voice.preload(/_f\d|woman|zielarka|wiedzma/i.test(heroPortrait) ? 'hero_f' : 'hero_m');
    this.voice.preload('npcs');
    this.audio.setWeather(this.weather, Boolean(z.isInterior));
    this.audio.setTimePhase(this.getTimePhase());
    this.lastTimePhase = this.getTimePhase();
    this.zoneEnterPendingId = zoneId;
    this.zoneEnterSpeakTimer = 0.85;
    if (autoSave) {
      this.audio.playZoneTransition(zoneId);
      this.callbacks.onZoneTransition?.(z.name, z.subtitle);
    }

    if (z.discoveryCodexId) {
      this.unlockCodex(z.discoveryCodexId);
    }
    if (zoneId === 'baltyk') this.unlockAchievement('ach_baltic');
    if (zoneId === 'kurhany') {
      this.unlockCodex('lore_wrota_nawii');
      this.triggerChapter('akt4');
    }
    this.state.seenZoneIntros = this.state.seenZoneIntros ?? [];
    if (autoSave && !this.state.seenZoneIntros.includes(zoneId)) {
      this.state.seenZoneIntros.push(zoneId);
      const gSeen = loadGlobalSeenZoneIntros();
      if (!gSeen.includes(zoneId)) saveGlobalSeenZoneIntros([...gSeen, zoneId]);
      this.callbacks.onOpenZoneIntro?.(zoneId);
    }
    this.syncQuests(false);

    // Faza C: Wsparcie sojuszniczych frakcji w finale pod Kurhanami
    if (zoneId === 'kurhany' && this.state.factions) {
      if ((this.state.factions.lugiowie ?? 0) >= 20) {
        for (const m of this.state.party) if (m.alive) addOrRefreshStatus(m.statuses, 'perun_blessing', 90, 3);
        this.addLog('Sojusznicy ze Związku Lugiów wspierają twoją drużynę (+Błogosławieństwo Peruna)!', 'quest');
      }
      if ((this.state.factions.duchy ?? 0) >= 20) {
        for (const m of this.state.party) if (m.alive) addOrRefreshStatus(m.statuses, 'mokosz_shield', 90, 4);
        this.addLog('Duchy Puszczy i Wód otaczają drużynę ochroną (+Tarcza Mokoszy)!', 'quest');
      }
    }

    this.addLog(`Dotarłeś do lokacji: ${z.name} — ${z.subtitle}.`, 'lore');
    this.callbacks.onToast(`${z.name} — ${z.subtitle}`);
    if (autoSave) {
      this.saveCurrentZoneRuntime();
      saveGame('auto', this.state, `Autozapis — ${z.name}`);
    }
    this.callbacks.onHudUpdate();
  }

  public centerCameraOnParty(): void {
    const leader = this.state?.party[0];
    if (!leader) return;
    const w = tileToWorld(leader.x, leader.y);
    this.camera.x = w.x;
    this.camera.y = w.y - 16;
  }

  private updateVisibility(): void {
    if (!this.state) return;
    const z = this.currentZone;
    this.visible.clear();
    const radius = this.getTimePhase() === 'night' ? 8.5 : 10.5;
    for (const m of this.state.party) {
      if (!m.alive) continue;
      const mx = Math.round(m.x);
      const my = Math.round(m.y);
      const rCeil = Math.ceil(radius);
      for (let dy = -rCeil; dy <= rCeil; dy++) {
        for (let dx = -rCeil; dx <= rCeil; dx++) {
          if (dx * dx + dy * dy <= radius * radius) {
            const nx = mx + dx;
            const ny = my + dy;
            if (nx >= 0 && ny >= 0 && nx < z.width && ny < z.height) {
              const key = `${nx},${ny}`;
              this.visible.add(key);
              this.explored.add(key);
            }
          }
        }
      }
    }
  }

  // ==========================================================
  // Główna pętla symulacji
  // ==========================================================
  private update(dt: number): void {
    this.time += dt;
    if (!this.state) return;

    this.updateCameraPan(dt);
    this.screenShake = Math.max(0, this.screenShake - dt * 2.8);
    if (this.moveRipple) {
      this.moveRipple.age += dt;
      if (this.moveRipple.age >= 0.72) this.moveRipple = null;
    }

    // Jeśli trwa pauza lub otwarte okno dialogowe, zatrzymaj czas świata
    if (this.paused || this.activeDialogue || this.activeShopNpcId) {
      return;
    }

    this.state.playTimeSeconds += dt;
    // Czas gry: 1 sekunda realna = 0.25 minuty w świecie
    const prevMin = this.state.gameMinutes;
    this.state.gameMinutes += dt * 0.25;
    if (Math.floor(prevMin / 1440) < Math.floor(this.state.gameMinutes / 1440)) {
      this.state.dayCount += 1;
    }

    const z = this.currentZone;
    const activeNpcs = this.getVisibleNpcs();

    this.updateParty(dt, z, activeNpcs);
    this.updateNpcs(dt, z, activeNpcs);
    this.updateEnemies(dt, z);
    this.updateTraps(z);
    this.updateWeather(dt, z);
    this.updateWildlife(dt, z);
    this.updateLightningBolts(dt);
    this.updateProjectiles(dt);
    this.updateParticles(dt, z);
    this.updateFloatingTexts(dt);
    this.updateSpeechBubbles(dt);
    this.updateVisibility();

    // Pora dnia -> profil akustyczny (świerszcze, sowy, wilki w nocy)
    const curPhase = this.getTimePhase();
    if (curPhase !== this.lastTimePhase) {
      this.lastTimePhase = curPhase;
      this.audio.setTimePhase(curPhase);
    }

    // Komentarz bohatera po wejściu do nowej strefy
    if (this.zoneEnterPendingId) {
      this.zoneEnterSpeakTimer -= dt;
      if (this.zoneEnterSpeakTimer <= 0) {
        const enteredId = this.zoneEnterPendingId;
        this.zoneEnterPendingId = null;
        this.heroSpeak('zone_enter', true, { zoneId: enteredId });
      }
    }

    // Okazjonalne przemyślenia bohatera podczas spokojnej eksploracji
    if (!this.inCombat && !this.activeDialogue && !this.activeShopNpcId) {
      this.idleBarkTimer -= dt;
      if (this.idleBarkTimer <= 0) {
        this.idleBarkTimer = 42 + Math.random() * 26;
        this.heroSpeak('idle', true);
      }
    }

    // Ambientowe rozmowy przechodniów i pogawędki towarzyszy
    this.ambient.update(
      dt,
      z.id,
      activeNpcs,
      this.state.party,
      this.state.flags,
      this.getTimePhase(),
      this.state.seenAmbientIds,
      this.state.seenBanterIds,
      this.speechBubbles,
      (speaker, text) => {
        if (this.settings.showAmbientLog) this.addLog(`${speaker}: „${text}”`, 'ambient');
      },
      (speaker, text) => {
        this.addLog(`${speaker}: „${text}”`, 'dialogue');
      },
    );

    // Wykrycie trybu walki, bossa oraz dynamiczna zmiana muzyki
    const wasCombat = this.inCombat;
    const nearbyHostiles = z.enemies.filter((e) => {
      if (!isHostileToParty(e, this.state!.flags)) return false;
      if (e.aggroRange <= 0) return false;
      return this.state!.party.some((m) => m.alive && dist(m.x, m.y, e.x, e.y) <= Math.max(e.aggroRange + 1.5, 7.5));
    });
    this.inCombat = nearbyHostiles.length > 0;
    const bossActive = nearbyHostiles.some((e) => e.isBoss);
    const desiredTheme = this.inCombat ? (bossActive ? 'combat_boss' : 'combat') : z.music;
    if (this.audio.getCurrentTheme() !== desiredTheme) {
      this.audio.setTheme(desiredTheme);
    }
    if (this.inCombat && !wasCombat) {
      this.audio.playCombatStart(bossActive);
      if (this.settings.autoPauseEnemy && !this.paused) {
        this.paused = true;
        this.callbacks.onToast(bossActive ? 'Potężny przeciwnik! Pauza taktyczna.' : 'Wykryto wroga! Aktywna pauza taktyczna.');
      }
    } else if (!this.inCombat && wasCombat) {
      this.audio.playCombatVictory();
      // Ocucenie nieprzytomnych towarzyszy po wygranej walce
      for (const m of this.state.party) {
        if (!m.alive) {
          m.alive = true;
          m.hp = Math.max(8, Math.round(getEffectiveMaxHp(m) * 0.25));
          m.statuses = [];
          this.addLog(`${m.name} odzyskuje przytomność po zakończeniu walki (${m.hp} PŻ).`, 'system');
        }
      }
      this.heroSpeak('victory', true);
      this.addLog('Starcie zakończone. Cisza powraca nad krainę.', 'system');
    }

    // Starzenie kalkomanii na ziemi oraz łuków cięcia broni
    for (let i = this.decals.length - 1; i >= 0; i--) {
      this.decals[i].age += dt;
      if (this.decals[i].age >= this.decals[i].maxAge) this.decals.splice(i, 1);
    }
    for (let i = this.slashArcs.length - 1; i >= 0; i--) {
      this.slashArcs[i].age += dt;
      if (this.slashArcs[i].age >= this.slashArcs[i].maxAge) this.slashArcs.splice(i, 1);
    }

    // Okresowe odświeżanie HUD
    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.14) {
      this.hudThrottle = 0;
      this.callbacks.onHudUpdate();
    }

    // Autozapis co 3 minuty gry
    this.saveCheckTimer += dt;
    if (this.saveCheckTimer > 180) {
      this.saveCheckTimer = 0;
      this.saveCurrentZoneRuntime();
      saveGame('auto', this.state, `Autozapis — ${z.name}`);
    }
  }

  private updateCameraPan(dt: number): void {
    const panSpeed = 480 / this.camera.zoom;
    if (this.keys.has(this.keybinds.camUp) || this.keys.has('ArrowUp')) this.camera.y -= panSpeed * dt;
    if (this.keys.has(this.keybinds.camDown) || this.keys.has('ArrowDown')) this.camera.y += panSpeed * dt;
    if (this.keys.has(this.keybinds.camLeft) || this.keys.has('ArrowLeft')) this.camera.x -= panSpeed * dt;
    if (this.keys.has(this.keybinds.camRight) || this.keys.has('ArrowRight')) this.camera.x += panSpeed * dt;
  }

  private updateParty(dt: number, z: ZoneData, activeNpcs: NpcData[]): void {
    if (!this.state) return;
    let allDead = true;

    for (const m of this.state.party) {
      if (!m.alive) continue;
      allDead = false;
      m.animTime += dt;
      m.attackAnim = Math.max(0, m.attackAnim - dt * 3.5);
      m.hurtFlash = Math.max(0, m.hurtFlash - dt * 4);
      m.castAnim = Math.max(0, m.castAnim - dt * 2.2);
      m.attackTimer = Math.max(0, m.attackTimer - dt);

      for (const k of Object.keys(m.cooldowns)) {
        m.cooldowns[k] = Math.max(0, m.cooldowns[k] - dt);
      }

      const stunned = tickStatuses(
        m.statuses,
        dt,
        (dmg, kind) => {
          m.hp = Math.max(0, m.hp - dmg);
          m.hurtFlash = 0.6;
          this.addFloat(m.x, m.y, `-${dmg}`, kind === 'poison' ? '#8be36b' : '#ff6b5c');
          if (m.hp <= 0) this.onMemberDown(m);
        },
        (heal) => {
          const max = getEffectiveMaxHp(m);
          if (m.hp < max) {
            m.hp = Math.min(max, m.hp + heal);
            this.addFloat(m.x, m.y, `+${heal}`, '#6be3a8');
          }
        },
      );
      if (stunned || !m.alive) continue;

      // Sprawdź pendingCast (gdy gracz kliknął cel zdolności poza zasięgiem)
      if (this.pendingCast && this.pendingCast.memberId === m.id) {
        const pc = this.pendingCast;
        const ab = ABILITIES[pc.abilityId];
        if (!ab) {
          this.pendingCast = null;
        } else {
          let tx = pc.tx;
          let ty = pc.ty;
          if (pc.targetId) {
            const en = z.enemies.find((e) => e.id === pc.targetId && e.alive);
            const al = this.state.party.find((p) => p.id === pc.targetId);
            if (en) {
              tx = en.x;
              ty = en.y;
            } else if (al) {
              tx = al.x;
              ty = al.y;
            } else {
              this.pendingCast = null;
            }
          }
          if (this.pendingCast && dist(m.x, m.y, tx, ty) <= Math.max(1.5, ab.range) + 0.35) {
            this.pendingCast = null;
            m.path = [];
            this.castAbility(m, ab, tx, ty, pc.targetId);
            continue;
          }
        }
      }

      // Obsługa celu interakcji / ataku / pułapki
      if (m.targetEntityId && m.targetKind) {
        if (m.targetKind === 'trap') {
          const trap = (z.traps ?? []).find((t) => t.id === m.targetEntityId && !t.disarmed && !t.triggered);
          if (!trap) {
            m.targetEntityId = null;
          } else if (dist(m.x, m.y, trap.x, trap.y) <= 2.2) {
            m.path = [];
            m.isMoving = false;
            m.targetEntityId = null;
            this.disarmTrap(trap);
            continue;
          } else if (m.path.length === 0) {
            m.path = findPath(z, m.x, m.y, trap.x, trap.y, this.blocked);
          }
        } else if (m.targetKind === 'npc') {
          const npc = activeNpcs.find((n) => n.id === m.targetEntityId);
          if (!npc) {
            m.targetEntityId = null;
          } else if (dist(m.x, m.y, npc.x, npc.y) <= 2.3) {
            m.path = [];
            m.isMoving = false;
            m.targetEntityId = null;
            this.startDialogueWithNpc(npc);
            continue;
          } else if (m.path.length === 0) {
            m.path = findPath(z, m.x, m.y, npc.x, npc.y, this.blocked);
          }
        } else if (m.targetKind === 'container') {
          const c = z.containers.find((ct) => ct.id === m.targetEntityId);
          if (!c || c.opened) {
            m.targetEntityId = null;
          } else if (dist(m.x, m.y, c.x, c.y) <= 2.1) {
            m.path = [];
            m.isMoving = false;
            m.targetEntityId = null;
            this.openContainer(c);
            continue;
          } else if (m.path.length === 0) {
            m.path = findPath(z, m.x, m.y, c.x, c.y, this.blocked);
          }
        } else if (m.targetKind === 'portal') {
          const pt = z.portals.find((p) => p.id === m.targetEntityId);
          if (!pt) {
            m.targetEntityId = null;
          } else if (dist(m.x, m.y, pt.x, pt.y) <= 2.0) {
            m.path = [];
            m.targetEntityId = null;
            if (pt.reqFlag && !this.state.flags[pt.reqFlag]) {
              this.callbacks.onToast(pt.lockedMessage ?? 'Ta droga jest jeszcze zamknięta.');
              this.addLog(pt.lockedMessage ?? 'Ta droga jest jeszcze zamknięta.', 'system');
            } else {
              this.enterZone(pt.targetZone, pt.targetX, pt.targetY);
            }
            return;
          } else if (m.path.length === 0) {
            m.path = findPath(z, m.x, m.y, pt.x, pt.y, this.blocked);
          }
        } else if (m.targetKind === 'enemy') {
          const enemy = z.enemies.find((e) => e.id === m.targetEntityId && isHostileToParty(e, this.state!.flags));
          if (!enemy) {
            m.targetEntityId = null;
          } else {
            const wi = getWeaponInfo(m);
            const d = dist(m.x, m.y, enemy.x, enemy.y);
            if (d <= wi.range) {
              m.path = [];
              m.isMoving = false;
              if (m.attackTimer <= 0) {
                this.performMemberAttack(m, enemy);
              }
              continue;
            } else if (m.path.length === 0) {
              m.path = findPath(z, m.x, m.y, enemy.x, enemy.y, this.blocked);
            }
          }
        }
      }

      // AI drużyny gdy brak bezpośredniego rozkazu + inteligentne obrzędy + kiting
      if (this.state.aiMode !== 'manual') {
        const abTimer = (this.aiAbilityTimers.get(m.id) ?? 0) - dt;
        this.aiAbilityTimers.set(m.id, abTimer);
        if (this.inCombat && !m.isPlayer && abTimer <= 0 && !this.pendingCast) {
          this.aiAbilityTimers.set(m.id, 1.6);
          const decision = decideCompanionAbility(m, this.state.party, z.enemies, this.state.flags);
          if (decision) {
            const ab = ABILITIES[decision.abilityId];
            if (ab) {
              this.castAbility(m, ab, decision.tx, decision.ty, decision.targetId);
              continue;
            }
          }
        }

        // Kiting łucznika w zwarciu
        const kTimer = (this.kiteTimers.get(m.id) ?? 0) - dt;
        this.kiteTimers.set(m.id, kTimer);
        if (this.inCombat && getWeaponInfo(m).isRanged && kTimer <= 0) {
          const threat = z.enemies
            .filter((e) => isHostileToParty(e, this.state!.flags) && e.aggroRange > 0)
            .sort((a, b) => dist(m.x, m.y, a.x, a.y) - dist(m.x, m.y, b.x, b.y))[0];
          if (threat && dist(m.x, m.y, threat.x, threat.y) < 2.0) {
            const kp = computeKitePoint(m, threat, z, this.blocked, m);
            if (kp) {
              m.path = findPath(z, m.x, m.y, kp.x, kp.y, this.blocked);
              this.kiteTimers.set(m.id, 5.0);
            }
          }
        }

        if (!m.targetEntityId && m.path.length === 0) {
          const range = this.state.aiMode === 'aggressive' ? 7.2 : 3.8;
          const nearest = z.enemies
            .filter((e) => isHostileToParty(e, this.state!.flags) && e.aggroRange > 0 && dist(m.x, m.y, e.x, e.y) <= range)
            .sort((a, b) => dist(m.x, m.y, a.x, a.y) - dist(m.x, m.y, b.x, b.y))[0];
          if (nearest) {
            m.targetEntityId = nearest.id;
            m.targetKind = 'enemy';
          } else if (!this.inCombat && !m.isPlayer) {
            // Auto-Follow: trzymaj się lidera w szyku podczas eksploracji
            const leader = this.state.party.find((p) => p.isPlayer && p.alive);
            if (leader && dist(m.x, m.y, leader.x, leader.y) > 4.8) {
              const idx = this.state.party.indexOf(m);
              const offsets = getFormationOffsets(this.state.formation, this.state.party.length);
              const fx = leader.x + (offsets[idx]?.x ?? 1);
              const fy = leader.y + (offsets[idx]?.y ?? 1);
              m.path = findPath(z, m.x, m.y, fx, fy, this.blocked);
            }
          }
        }
      }

      // Ruch po ścieżce A* (spowolnienie na błocie i płytkiej wodzie, chyba że Tropiciel)
      const slowMult = m.statuses.some((s) => s.type === 'slow') ? 0.55 : 1;
      const curTile = z.tiles[Math.round(m.y)]?.[Math.round(m.x)];
      const terrainMult =
        (curTile === 'mud' || curTile === 'water_shallow') && m.archetype !== 'tropiciel' ? 0.78 : 1;
      const moveSpeed = 3.9 * slowMult * terrainMult;
      if (m.path.length > 0) {
        const next = m.path[0];
        const dx = next.x - m.x;
        const dy = next.y - m.y;
        const d = Math.hypot(dx, dy);
        if (d <= moveSpeed * dt + 0.04) {
          m.x = next.x;
          m.y = next.y;
          m.path.shift();
        } else {
          m.x += (dx / d) * moveSpeed * dt;
          m.y += (dy / d) * moveSpeed * dt;
          m.facing = Math.atan2(dy, dx);
        }
        m.isMoving = true;
        if (m.isPlayer) {
          this.stepSoundTimer -= dt;
          if (this.stepSoundTimer <= 0) {
            this.stepSoundTimer = 0.36;
            const tileType = z.tiles[Math.round(m.y)]?.[Math.round(m.x)] ?? 'dirt';
            this.audio.playFootstep(tileType, this.getPan(m.x, m.y));
            if (tileType === 'water_shallow') {
              this.decals.push({ x: m.x, y: m.y, kind: 'water_ripple', age: 0, maxAge: 1.0, size: 10 });
            } else if (tileType === 'sand' || tileType === 'mud' || tileType === 'ash') {
              this.decals.push({ x: m.x, y: m.y, kind: 'footprint', age: 0, maxAge: 9, size: 3, angle: m.facing });
            }
          }
        }
      } else {
        m.isMoving = false;
        if (m.isPlayer && this.propTargetId) {
          const prop = z.props.find((p) => p.id === this.propTargetId);
          this.propTargetId = null;
          if (prop && dist(m.x, m.y, prop.x, prop.y) <= 3.0) {
            this.interactWithProp(prop);
          }
        }
      }
    }

    if (allDead) {
      this.paused = true;
      this.callbacks.onToast('Twoja drużyna padła! Wczytaj ostatni zapis w Menu.');
      this.addLog('Cała drużyna poległa na szlaku. Otwórz Menu, by wczytać zapis.', 'combat');
      this.callbacks.onOpenPanel('menu');
    }
  }

  private updateNpcs(dt: number, z: ZoneData, activeNpcs: NpcData[]): void {
    const isNight = this.getTimePhase() === 'night' || this.getTimePhase() === 'dusk';
    for (const npc of activeNpcs) {
      npc.animTime = (npc.animTime ?? 0) + dt;
      // Dobowy rytm w Grodzie Wiszno: po zmierzchu mieszkańcy gromadzą się przy Zniczu
      if (z.id === 'osada' && isNight && npc.isPasserby && npc.role !== 'guard') {
        const tx = 18 + Math.cos(npc.homeX) * 2.6;
        const ty = 17 + Math.sin(npc.homeY) * 2.6;
        const dx = tx - npc.x;
        const dy = ty - npc.y;
        const d = Math.hypot(dx, dy);
        if (d > 1.2) {
          const speed = 1.1;
          npc.x += (dx / d) * speed * dt;
          npc.y += (dy / d) * speed * dt;
          npc.isMoving = true;
          continue;
        }
        npc.isMoving = false;
        continue;
      }
      if (!npc.patrol || npc.patrol.length === 0) {
        npc.isMoving = false;
        continue;
      }
      npc.waitTimer = (npc.waitTimer ?? 0) - dt;
      if (npc.waitTimer > 0) {
        npc.isMoving = false;
        continue;
      }
      const idx = npc.patrolIndex ?? 0;
      const target = npc.patrol[idx];
      const dx = target.x - npc.x;
      const dy = target.y - npc.y;
      const d = Math.hypot(dx, dy);
      const speed = npc.walkSpeed ?? 1.25;
      if (d <= speed * dt + 0.05) {
        npc.x = target.x;
        npc.y = target.y;
        npc.patrolIndex = (idx + 1) % npc.patrol.length;
        npc.waitTimer = 3.5 + Math.random() * 5;
        npc.isMoving = false;
      } else {
        const nx = npc.x + (dx / d) * speed * dt;
        const ny = npc.y + (dy / d) * speed * dt;
        if (!this.blocked.has(`${Math.round(nx)},${Math.round(ny)}`)) {
          npc.x = nx;
          npc.y = ny;
        } else {
          npc.patrolIndex = (idx + 1) % npc.patrol.length;
          npc.waitTimer = 2.0;
        }
        npc.facing = Math.atan2(dy, dx);
        npc.isMoving = true;
      }
    }
  }

  private updateEnemies(dt: number, z: ZoneData): void {
    if (!this.state) return;
    const dmgMult = enemyScaledMultiplier(this.settings.combatDifficulty);

    for (const e of z.enemies) {
      if (!e.alive) {
        if (e.deathAnim !== undefined && e.deathAnim < 1) {
          e.deathAnim = Math.min(1, e.deathAnim + dt / 0.85);
        }
        continue;
      }
      if (!isHostileToParty(e, this.state.flags)) continue;
      e.animTime += dt;
      e.attackAnim = Math.max(0, e.attackAnim - dt * 3.5);
      e.hurtFlash = Math.max(0, e.hurtFlash - dt * 4);
      e.attackTimer = Math.max(0, e.attackTimer - dt);

      const stunned = tickStatuses(
        e.statuses,
        dt,
        (dmg, kind) => {
          e.hp -= dmg;
          e.hurtFlash = 0.6;
          this.addFloat(e.x, e.y, `-${dmg}`, kind === 'swarozyc_fire' ? '#ff9940' : '#9ee670');
          if (e.hp <= 0) this.onEnemyKilled(e);
        },
        () => {},
      );
      if (stunned || !e.alive) continue;

      if (e.aggroRange <= 0) continue;

      // Leashing — wróg zbyt daleko od gniazda bez drużyny w pobliżu wraca i regeneruje się
      if (shouldEnemyLeash(e, this.state.party)) {
        const hd = dist(e.x, e.y, e.homeX, e.homeY);
        if (hd > 0.6) {
          const speed = e.moveSpeed * 0.9;
          e.x += ((e.homeX - e.x) / hd) * speed * dt;
          e.y += ((e.homeY - e.y) / hd) * speed * dt;
          e.isMoving = true;
        } else {
          e.isMoving = false;
        }
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.04 * dt);
        continue;
      }

      const target = this.state.party
        .filter((m) => m.alive && dist(e.x, e.y, m.x, m.y) <= Math.max(e.aggroRange, 7.5))
        .sort((a, b) => dist(e.x, e.y, a.x, a.y) - dist(e.x, e.y, b.x, b.y))[0];

      if (!target) {
        e.isMoving = false;
        continue;
      }

      // Pack aggro: zaalarmuj pobliskich sojuszników wroga
      for (const ally of getEnemiesToAlert(e, z.enemies, this.state.flags, 5.5)) {
        ally.aggroRange = 8.0;
      }

      const d = dist(e.x, e.y, target.x, target.y);

      // Zdolności specjalne bossów + Faza 2 (wściekłość < 50% PŻ)
      if (e.isBoss && !e.enraged && e.hp > 0 && e.hp <= e.maxHp * 0.5) {
        e.enraged = true;
        e.attackSpeed = Math.max(0.7, e.attackSpeed * 0.84);
        e.specialTimer = 1.0;
        this.screenShake = Math.min(1, this.screenShake + 0.7);
        this.audio.playEnemySfx(e.kind, 'special', this.getPan(e.x, e.y));
        this.speechBubbles.push({
          entityId: e.id,
          speakerName: e.name,
          text: 'Dosyć! Poznajcie mój prawdziwy gniew!',
          remaining: 3.4,
          duration: 3.4,
        });
        this.particles.push({ x: e.x, y: e.y, z: 6, vx: 0, vy: 0, vz: 0, size: 95, color: '#ff6644', alpha: 0.9, age: 0, maxAge: 0.8, kind: 'ring' });
        this.addLog(`${e.name} wpada w szał (Faza 2)!`, 'combat');
      }
      if (e.isBoss && d <= 6.5) {
        if (e.specialTimer === undefined) e.specialTimer = 4.5 + Math.random() * 1.5;
        e.specialTimer -= dt;
        if (e.specialTimer <= 0) {
          e.specialTimer = e.enraged ? 6.5 + Math.random() * 1.5 : 9 + Math.random() * 2;
          this.triggerBossSpecial(e, target, dmgMult);
        }
      } else if (!e.isBoss) {
        e.specialAbilityTimer = (e.specialAbilityTimer ?? 6 + Math.random() * 2) - dt;
        if (e.specialAbilityTimer <= 0) {
          const spec = decideEnemySpecial(e, z.enemies, this.state.party, this.state.flags);
          e.specialAbilityTimer = 8 + Math.random() * 2;
          if (spec) {
            if (spec.kind === 'heal_ally') {
              spec.targetEnemy.hp = Math.min(spec.targetEnemy.maxHp, spec.targetEnemy.hp + 16);
              this.addFloat(spec.targetEnemy.x, spec.targetEnemy.y, '+16', '#7fe0a6', 14);
              this.audio.playSfx('spirit');
              this.addLog(`${e.name} leczy ${spec.targetEnemy.name} (+16 PŻ).`, 'combat');
            } else if (spec.kind === 'curse') {
              this.tryApplyNegativeStatusToMember(spec.targetMember, 'fear', 5, 1, 13, e.id);
              this.audio.playSfx('spirit');
            } else if (spec.kind === 'bleed_lunge') {
              this.tryApplyNegativeStatusToMember(spec.targetMember, 'bleed', 6, 2, 12, e.id);
            } else if (spec.kind === 'chill_grasp') {
              this.tryApplyNegativeStatusToMember(spec.targetMember, 'slow', 5, 1, 12, e.id);
            }
          }
        }
      }
      if (d <= e.range) {
        e.isMoving = false;
        if (e.attackTimer <= 0) {
          e.attackTimer = e.attackSpeed;
          e.attackAnim = 1;
          const ac = getEffectiveArmor(target);
          const fearMod = e.statuses.some((s) => s.type === 'fear') ? -2 : 0;
          const nightUndeadBonus =
            this.getTimePhase() === 'night' &&
            (e.kind === 'draugr' || e.kind === 'bies' || e.kind === 'zlowieslaw' || e.kind === 'strzyga')
              ? 1.1
              : 1;
          const res = rollAttack(e.hitBonus + fearMod, ac, e.damageMin, e.damageMax, dmgMult * nightUndeadBonus);
          const pan = this.getPan(e.x, e.y);
          if (e.range > 2.2) {
            this.spawnProjectile(
              e.x,
              e.y,
              target.x,
              target.y,
              target.id,
              false,
              e.kind === 'bandit_archer' ? 'arrow' : 'spirit',
              res.damage,
              e.hitBonus + fearMod,
              e.id,
              {
                damageMin: Math.max(1, Math.round(e.damageMin * dmgMult * nightUndeadBonus)),
                damageMax: Math.max(2, Math.round(e.damageMax * dmgMult * nightUndeadBonus)),
                sourceName: e.name,
              },
            );
            this.audio.playWeaponAttack(e.kind === 'bandit_archer' ? 'bow' : 'staff', pan);
            this.audio.playEnemySfx(e.kind, 'attack', pan);
          } else if (res.hit) {
            this.audio.playEnemySfx(e.kind, 'attack', pan);
            this.applyDamageToMember(target, res.damage, res.crit, e.name);
          } else {
            this.addFloat(target.x, target.y, 'Chybienie', '#b8b0a2', 12);
            this.audio.playImpact(false, true, pan);
          }
        }
      } else {
        const slowMult = e.statuses.some((s) => s.type === 'slow') ? 0.5 : 1;
        const speed = e.moveSpeed * slowMult;
        const dx = target.x - e.x;
        const dy = target.y - e.y;
        const nx = e.x + (dx / d) * speed * dt;
        const ny = e.y + (dy / d) * speed * dt;
        if (!this.blocked.has(`${Math.round(nx)},${Math.round(ny)}`)) {
          e.x = nx;
          e.y = ny;
        } else {
          // Próbuj obejść przeszkodę
          if (!e.path || e.path.length === 0) {
            e.path = findPath(z, e.x, e.y, target.x, target.y, this.blocked);
          }
          if (e.path.length > 0) {
            const np = e.path[0];
            const pdx = np.x - e.x;
            const pdy = np.y - e.y;
            const pd = Math.hypot(pdx, pdy);
            if (pd < 0.15) e.path.shift();
            else {
              e.x += (pdx / pd) * speed * dt;
              e.y += (pdy / pd) * speed * dt;
            }
          }
        }
        e.isMoving = true;
      }
    }
  }

  private triggerBossSpecial(e: EnemyData, target: PartyMember, dmgMult: number): void {
    if (!this.state) return;
    const hitAoe = (radius: number, min: number, max: number, status: 'fear' | 'slow' | 'bleed', dur: number) => {
      for (const m of this.state!.party) {
        if (!m.alive || dist(e.x, e.y, m.x, m.y) > radius) continue;
        const dmg = Math.max(1, Math.round((min + Math.floor(Math.random() * (max - min + 1))) * dmgMult));
        this.applyDamageToMember(m, dmg, false, e.name);
        if (m.alive) addOrRefreshStatus(m.statuses, status, dur, 2, e.id);
      }
    };
    const shout = (text: string) => {
      this.speechBubbles.push({
        entityId: e.id,
        speakerName: e.name,
        text,
        remaining: 3.4,
        duration: 3.4,
        isAmbient: false,
      });
      this.addLog(`${e.name}: „${text}”`, 'combat');
    };

    e.attackAnim = 1;
    this.audio.playEnemySfx(e.kind, 'special', this.getPan(e.x, e.y));
    if (e.kind === 'zlowieslaw') {
      shout('Niech Nawia pochłonie wasz ogień!');
      this.audio.playSfx('spirit');
      this.screenShake = Math.min(1, this.screenShake + 0.65);
      this.decals.push({ x: e.x, y: e.y, kind: 'rune', age: 0, maxAge: 24, size: 22, color: '#66ffe0' });
      this.particles.push({ x: e.x, y: e.y, z: 6, vx: 0, vy: 0, vz: 0, size: 80, color: '#66ffe0', alpha: 0.9, age: 0, maxAge: 0.75, kind: 'ring' });
      hitAoe(4.2, 9, 15, 'fear', 4);
    } else if (e.kind === 'leszy') {
      shout('Korzenie puszczy splączą wasze kroki!');
      this.audio.playSfx('water');
      e.hp = Math.min(e.maxHp, e.hp + 18);
      this.addFloat(e.x, e.y, '+18', '#6be3a8', 15);
      this.particles.push({ x: e.x, y: e.y, z: 6, vx: 0, vy: 0, vz: 0, size: 75, color: '#7be088', alpha: 0.85, age: 0, maxAge: 0.7, kind: 'ring' });
      hitAoe(4.2, 6, 11, 'slow', 6);
    } else if (e.kind === 'rusalka') {
      shout('Poczujcie chłód głębiny!');
      this.audio.playSfx('water');
      this.particles.push({ x: e.x, y: e.y, z: 6, vx: 0, vy: 0, vz: 0, size: 82, color: '#73d9e6', alpha: 0.9, age: 0, maxAge: 0.75, kind: 'ring' });
      hitAoe(4.5, 7, 13, 'slow', 5);
    } else if (e.kind === 'strzyga') {
      shout('Krew… świeża krew!');
      this.audio.playSfx('slash');
      this.screenShake = Math.min(1, this.screenShake + 0.55);
      const dmg = Math.max(1, Math.round((11 + Math.floor(Math.random() * 8)) * dmgMult));
      this.applyDamageToMember(target, dmg, true, `${e.name} (Krwawy Skok)`);
      if (target.alive) addOrRefreshStatus(target.statuses, 'bleed', 8, 3, e.id);
    } else if (e.kind === 'bies') {
      shout('Drżyjcie przed cieniem!');
      this.audio.playSfx('thunder');
      this.screenShake = Math.min(1, this.screenShake + 0.65);
      this.lightningBolts.push({ x: target.x, y: target.y, age: 0, maxAge: 0.45, color: '#ff8a66' });
      this.lightningFlash = 0.5;
      hitAoe(4.5, 8, 14, 'fear', 5);
    } else if (e.kind === 'morski_duch') {
      shout('Słone głębiny pochłoną wasze kości!');
      this.audio.playSfx('thunder');
      this.screenShake = Math.min(1, this.screenShake + 0.65);
      this.lightningBolts.push({ x: target.x, y: target.y, age: 0, maxAge: 0.45, color: '#73e8ff' });
      this.lightningFlash = 0.52;
      this.particles.push({ x: e.x, y: e.y, z: 6, vx: 0, vy: 0, vz: 0, size: 92, color: '#45c7e0', alpha: 0.9, age: 0, maxAge: 0.8, kind: 'ring' });
      hitAoe(4.8, 8, 14, 'slow', 6);
    }
  }

  private tryApplyNegativeStatusToMember(
    m: PartyMember,
    status: import('../types/game').StatusEffectType,
    duration: number,
    power: number,
    dc: number,
    sourceId?: string,
  ): void {
    if (!m.alive) return;
    const stats = getEffectiveStats(m);
    const statKey = getSaveStatForStatus(status);
    const save = rollSavingThrow(stats[statKey], dc);
    if (save.saved) {
      this.addFloat(m.x, m.y, 'Oparte!', '#d9f0ff', 12);
      return;
    }
    addOrRefreshStatus(m.statuses, status, duration, power, sourceId);
  }

  private performMemberAttack(m: PartyMember, e: EnemyData): void {
    if (!this.state) return;
    const wi = getWeaponInfo(m);
    const pan = this.getPan(e.x, e.y);
    m.attackTimer = wi.attackSpeed;
    m.attackAnim = 1;
    const wKind = m.equipment.weapon ? getItem(m.equipment.weapon)?.weaponKind ?? 'sword' : 'dagger';
    const isPoisonedBlade = m.statuses.some((s) => s.type === 'poison_blade');
    this.audio.playWeaponAttack(wi.isRanged ? 'bow' : wKind, this.getPan(m.x, m.y));
    if (wi.isRanged) {
      this.spawnProjectile(
        m.x,
        m.y,
        e.x,
        e.y,
        e.id,
        true,
        'arrow',
        Math.round((wi.damageMin + wi.damageMax) / 2),
        wi.hitBonus,
        m.id,
        {
          damageMin: wi.damageMin,
          damageMax: wi.damageMax,
          critThreshold: wi.critThreshold,
          sourceName: m.name,
          poisonBlade: isPoisonedBlade,
          isSacred: wi.isSacred,
        },
      );
      return;
    }
    const flank = getFlankBonus(m, e, this.state.party);
    const elemMod = getEnemyDamageModifier(e.kind, {
      isSacred: wi.isSacred,
      element: 'physical',
      weather: this.weather,
      timePhase: this.getTimePhase(),
    });
    const res = rollAttack(
      wi.hitBonus + flank.hitBonus,
      e.armor,
      wi.damageMin,
      wi.damageMax,
      flank.dmgMult * elemMod.mult,
      wi.critThreshold,
    );
    if (res.hit) {
      if (flank.flanked) this.addFloat(e.x, e.y - 0.25, 'Flankowanie!', '#ffd875', 11);
      if (elemMod.reason) this.addFloat(e.x, e.y - 0.45, elemMod.reason, '#ffb85c', 11);
      this.applyDamageToEnemy(e, res.damage, res.crit, m.name);
      this.slashArcs.push({
        x: e.x,
        y: e.y,
        angle: Math.atan2(e.y - m.y, e.x - m.x),
        color: res.crit ? '#ffe066' : isPoisonedBlade ? '#7fe058' : wi.isSacred ? '#ffcf70' : '#f2ede0',
        age: 0,
        maxAge: 0.24,
        radius: res.crit ? 32 : 24,
      });
      if (e.alive && isPoisonedBlade) {
        addOrRefreshStatus(e.statuses, 'poison', 8, 3, m.id);
        this.addFloat(e.x, e.y, 'Zatrucie!', '#7fe058', 11);
      }
      this.audio.playImpact(res.crit, false, pan);
      if (res.crit && Math.random() < 0.65) {
        this.memberSpeak(m, 'crit', true);
      }
    } else {
      this.addFloat(e.x, e.y, 'Chybienie', '#b8b0a2', 12);
      this.addLog(`${m.name} chybia ${e.name} (k20: ${res.roll}).`, 'combat');
      this.audio.playImpact(false, true, pan);
    }
  }

  private applyDamageToEnemy(e: EnemyData, dmg: number, crit: boolean, sourceName: string): void {
    if (!e.alive) return;
    e.hp = Math.max(0, e.hp - dmg);
    e.hurtFlash = 1;
    if (e.aggroRange <= 0) e.aggroRange = 7.5;
    if (this.state) {
      for (const ally of getEnemiesToAlert(e, this.currentZone.enemies, this.state.flags, 5.5)) {
        ally.aggroRange = 8.0;
      }
    }
    this.addFloat(e.x, e.y, crit ? `KRYTYK -${dmg}!` : `-${dmg}`, crit ? '#ffe066' : '#ff8c66', crit ? 17 : 14);
    this.addLog(`${sourceName} zadaje ${dmg} obr. (${e.name})${crit ? ' — trafienie krytyczne!' : ''}`, 'combat');
    if (crit) this.screenShake = Math.min(1, this.screenShake + 0.65);
    this.decals.push({ x: e.x + (Math.random() - 0.5) * 0.4, y: e.y + (Math.random() - 0.5) * 0.4, kind: 'blood', age: 0, maxAge: 28, size: crit ? 12 : 8 });
    const sparkCount = crit ? 6 : 3;
    for (let i = 0; i < sparkCount; i++) {
      this.particles.push({
        x: e.x,
        y: e.y,
        z: 16,
        vx: (Math.random() - 0.5) * 3.4,
        vy: (Math.random() - 0.5) * 3.4,
        vz: 18 + Math.random() * 18,
        size: crit ? 4.2 : 3.0,
        color: crit ? '#ffe066' : '#ff7b4a',
        alpha: 0.95,
        age: 0,
        maxAge: 0.34 + Math.random() * 0.16,
        kind: i === 0 ? 'hit' : 'spark',
      });
    }
    if (e.hp <= 0) {
      this.onEnemyKilled(e);
    } else if (Math.random() < 0.5) {
      this.audio.playEnemySfx(e.kind, 'hurt', this.getPan(e.x, e.y));
    }
  }

  private applyDamageToMember(m: PartyMember, dmg: number, crit: boolean, sourceName: string): void {
    if (!m.alive) return;
    const dr = getDamageReduction(m);
    const finalDmg = Math.max(1, dmg - dr);
    m.hp = Math.max(0, m.hp - finalDmg);
    m.hurtFlash = 1;
    this.addFloat(m.x, m.y, crit ? `KRYTYK -${finalDmg}!` : `-${finalDmg}`, '#ff5e52', crit ? 16 : 14);
    this.addLog(`${sourceName} rani ${m.name} za ${finalDmg} obr.${dr > 0 ? ` (pancerz -${dr})` : ''}.`, 'combat');
    if (crit) this.screenShake = Math.min(1, this.screenShake + 0.55);
    this.decals.push({ x: m.x, y: m.y, kind: 'blood', age: 0, maxAge: 24, size: 7 });
    this.audio.playImpact(crit, false, this.getPan(m.x, m.y));

    const hpRatio = m.hp / Math.max(1, getEffectiveMaxHp(m));
    if (m.hp > 0 && hpRatio < 0.28) {
      this.memberSpeak(m, 'low_hp', true);
      if (this.settings.autoPauseLowHp && !this.paused) {
        this.paused = true;
        this.audio.setPausedMuffle(true);
        this.callbacks.onToast(`${m.name} jest ciężko ranny! Pauza taktyczna.`);
      }
    } else if (m.hp > 0 && Math.random() < 0.35) {
      this.memberSpeak(m, 'hurt', false);
    }
    if (m.hp <= 0) {
      this.onMemberDown(m);
    }
  }

  private onMemberDown(m: PartyMember): void {
    m.alive = false;
    m.hp = 0;
    m.path = [];
    m.targetEntityId = null;
    this.addLog(`${m.name} traci przytomność!`, 'combat');
    this.callbacks.onToast(`${m.name} padł w walce!`);
    this.callbacks.onHudUpdate();
  }

  private onEnemyKilled(e: EnemyData): void {
    if (!this.state) return;
    e.alive = false;
    e.hp = 0;
    e.deathAnim = 0.01;
    const isSpirit = e.kind === 'rusalka' || e.kind === 'poludnica' || e.kind === 'leszy' || e.kind === 'zlowieslaw' || e.kind === 'morski_duch' || e.kind === 'draugr' || e.kind === 'bies';
    for (let i = 0; i < 8; i++) {
      this.particles.push({
        x: e.x + (Math.random() - 0.5) * 0.5,
        y: e.y + (Math.random() - 0.5) * 0.5,
        z: 10 + Math.random() * 14,
        vx: (Math.random() - 0.5) * 2.2,
        vy: (Math.random() - 0.5) * 2.2,
        vz: 16 + Math.random() * 20,
        size: isSpirit ? 4.0 : 3.2,
        color: isSpirit ? '#7ef7eb' : '#d4c2a3',
        alpha: 0.85,
        age: 0,
        maxAge: 0.65 + Math.random() * 0.3,
        kind: 'spark',
      });
    }
    if (e.onKillFlag) {
      this.state.flags[e.onKillFlag] = true;
    }
    if (e.codexId) {
      this.unlockCodex(e.codexId);
    }
    this.state.bestiaryKills = this.state.bestiaryKills ?? {};
    this.state.bestiaryKills[e.kind] = (this.state.bestiaryKills[e.kind] ?? 0) + 1;
    if (e.id === 'lz_strzyga') this.unlockAchievement('ach_strzyga_lair');
    const amber = e.amberDrop[0] + Math.floor(Math.random() * (e.amberDrop[1] - e.amberDrop[0] + 1));
    const denars = e.denarDrop[0] + Math.floor(Math.random() * (e.denarDrop[1] - e.denarDrop[0] + 1));
    this.state.amber += amber;
    this.state.denars += denars;
    this.addLog(`Pokonano: ${e.name}! (+${e.xpReward} PD, +${amber} bursztynów${denars > 0 ? `, +${denars} denarów` : ''})`, 'loot');

    for (const drop of e.loot) {
      if (Math.random() <= drop.chance) {
        this.addItem(drop.itemId, drop.qty ?? 1);
        const it = getItem(drop.itemId);
        if (it) this.addLog(`Zdobyto: ${it.name}.`, 'loot');
      }
    }

    this.awardPartyXp(e.xpReward);
    this.audio.playEnemySfx(e.kind, 'death', this.getPan(e.x, e.y));
    this.unlockAchievement('ach_first_blood');
    if (e.isBoss) {
      this.unlockAchievement('ach_boss_slayer');
      this.heroSpeak('victory_boss', true);
    }

    if (e.kind === 'zlowieslaw') {
      this.state.flags.zlowieslaw_defeated = true;
      this.completeQuest('main_znicz', 'Pokonałeś Złowiesława w boju i ocaliłeś Znicz Wiszna.', 600, 120);
      setTimeout(() => {
        this.callbacks.onOpenEpilogue('valor');
      }, 900);
    }
    this.syncQuests(false);
    this.callbacks.onHudUpdate();
  }

  // ==========================================================
  // Zdolności i obrzędy
  // ==========================================================
  public armAbility(memberId: string, abilityId: string): void {
    if (!this.state) return;
    const m = this.state.party.find((p) => p.id === memberId && p.alive);
    const ab = ABILITIES[abilityId];
    if (!m || !ab) return;
    if ((m.cooldowns[abilityId] ?? 0) > 0) {
      this.callbacks.onToast(`${ab.name} jeszcze się odnawia.`);
      return;
    }
    if ((m.charges[abilityId] ?? 0) <= 0) {
      this.callbacks.onToast(`Brak ładunków: ${ab.name}. Odpocznij przy Obozowisku (R).`);
      return;
    }

    // Natychmiastowe użycie dla self / aoe_ally
    if (ab.targetType === 'self') {
      this.castAbility(m, ab, m.x, m.y, m.id);
      return;
    }
    if (ab.targetType === 'aoe_ally') {
      this.castAbility(m, ab, m.x, m.y);
      return;
    }
    if (ab.targetType === 'aoe_enemy' && ab.range <= 2.2) {
      this.castAbility(m, ab, m.x, m.y);
      return;
    }

    this.armedAbility = { memberId, abilityId };
    this.audio.playSfx('click');
    this.callbacks.onHudUpdate();
  }

  private castAbility(caster: PartyMember, ab: Ability, tx: number, ty: number, targetId?: string): void {
    if (!this.state) return;
    caster.charges[ab.id] = Math.max(0, (caster.charges[ab.id] ?? 1) - 1);
    caster.cooldowns[ab.id] = ab.cooldown;
    caster.castAnim = 1;
    this.armedAbility = null;

    const wisMod = Math.floor((getEffectiveStats(caster).wis - 10) / 2);
    this.audio.playSfx(ab.sound);
    this.memberSpeak(caster, 'cast', false);
    this.addLog(`${caster.name} wzywa: ${ab.name}!`, 'combat');

    this.particles.push({
      x: tx,
      y: ty,
      z: 4,
      vx: 0,
      vy: 0,
      vz: 0,
      size: (ab.aoeRadius ?? 1.4) * 28,
      color: ab.color,
      alpha: 0.9,
      age: 0,
      maxAge: 0.65,
      kind: 'ring',
    });
    this.castAbilityEffectExtras(ab, tx, ty);

    if (ab.targetType === 'self' || ab.targetType === 'ally') {
      const target = this.state.party.find((p) => p.id === (targetId ?? caster.id)) ?? caster;
      this.applyAbilityToAlly(target, ab, wisMod);
    } else if (ab.targetType === 'aoe_ally') {
      const r = ab.aoeRadius ?? 4;
      for (const ally of this.state.party) {
        if (ally.alive && dist(tx, ty, ally.x, ally.y) <= r) {
          this.applyAbilityToAlly(ally, ab, wisMod);
        }
      }
    } else if (ab.targetType === 'enemy') {
      const enemy = this.currentZone.enemies.find((e) => e.id === targetId && isHostileToParty(e, this.state!.flags));
      if (enemy) {
        this.applyAbilityToEnemy(caster, enemy, ab, wisMod);
      }
    } else if (ab.targetType === 'aoe_enemy') {
      const r = ab.aoeRadius ?? 2.2;
      for (const enemy of this.currentZone.enemies) {
        if (isHostileToParty(enemy, this.state.flags) && dist(tx, ty, enemy.x, enemy.y) <= r) {
          this.applyAbilityToEnemy(caster, enemy, ab, wisMod);
        }
      }
    }

    this.callbacks.onHudUpdate();
  }

  private applyAbilityToAlly(ally: PartyMember, ab: Ability, wisMod: number): void {
    if (ab.healMin && ab.healMax) {
      let heal = ab.healMin + Math.floor(Math.random() * (ab.healMax - ab.healMin + 1)) + Math.max(0, wisMod);
      if ((ally.talents ?? []).includes('szept_ziol')) heal = Math.round(heal * 1.35);
      const max = getEffectiveMaxHp(ally);
      if (!ally.alive) {
        ally.alive = true;
        ally.hp = Math.min(max, Math.max(heal, Math.round(max * 0.35)));
        this.addFloat(ally.x, ally.y, `Ocucono! +${ally.hp}`, '#8ef7d8', 15);
        this.addLog(`${ally.name} zostaje ocucony obrzędem ${ab.name}!`, 'system');
      } else {
        ally.hp = Math.min(max, ally.hp + heal);
        this.addFloat(ally.x, ally.y, `+${heal}`, '#6be3a8', 15);
      }
    }
    if (ab.removeNegative) {
      ally.statuses = ally.statuses.filter((s) => !['bleed', 'poison', 'slow', 'fear', 'stun'].includes(s.type));
    }
    if (ab.applyStatus) {
      addOrRefreshStatus(ally.statuses, ab.applyStatus, ab.statusDuration ?? 10, ab.statusPower ?? 2);
      this.addFloat(ally.x, ally.y, ab.name, ab.color, 12);
    }
  }

  private applyAbilityToEnemy(caster: PartyMember, enemy: EnemyData, ab: Ability, wisMod: number): void {
    if (ab.damageMin && ab.damageMax) {
      let dmg = ab.damageMin + Math.floor(Math.random() * (ab.damageMax - ab.damageMin + 1)) + Math.max(0, wisMod);
      const abElement =
        ab.sound === 'thunder'
          ? 'lightning'
          : ab.sound === 'fire'
            ? 'fire'
            : ab.sound === 'spirit'
              ? 'spirit'
              : ab.sound === 'water'
                ? 'water'
                : 'physical';
      const elemMod = getEnemyDamageModifier(enemy.kind, {
        isSacred: ab.sound === 'fire' || ab.sound === 'thunder',
        element: abElement,
        weather: this.weather,
        timePhase: this.getTimePhase(),
      });
      dmg = Math.max(1, Math.round(dmg * elemMod.mult));
      if (elemMod.reason) this.addFloat(enemy.x, enemy.y - 0.5, elemMod.reason, '#ffb85c', 11);

      // Faza A: Kombinacje żywiołów w walce!
      const standingInWater = this.currentZone.tiles[Math.round(enemy.y)]?.[Math.round(enemy.x)] === 'water_shallow';
      if ((ab.id === 'perun_bolt' || ab.id === 'boon_perun') && (enemy.statuses.some((s) => s.type === 'slow') || standingInWater)) {
        dmg = Math.round(dmg * 1.5);
        addOrRefreshStatus(enemy.statuses, 'stun', 3.5, 1);
        this.addFloat(enemy.x, enemy.y - 0.3, '⚡ PORAŻENIE!', '#ffe570', 16);
        this.addLog(`Kombinacja żywiołów: PORAŻENIE na ${enemy.name}! (+50% obr. i dłuższe ogłuszenie)`, 'combat');
        this.audio.playCombo('storm', this.getPan(enemy.x, enemy.y));
        this.unlockAchievement('ach_combo');
      } else if (ab.id === 'boon_swarozyc' && enemy.statuses.some((s) => s.type === 'poison')) {
        dmg += 12;
        this.screenShake = Math.min(1, this.screenShake + 0.55);
        this.addFloat(enemy.x, enemy.y - 0.3, '🔥 WYBUCH JADU!', '#ff943d', 16);
        this.addLog(`Kombinacja żywiołów: WYBUCH JADU! (+12 obr. ogniem)`, 'combat');
        this.audio.playCombo('fire', this.getPan(enemy.x, enemy.y));
        this.unlockAchievement('ach_combo');
      } else if ((ab.id === 'hex_weles' || ab.id === 'boon_weles') && enemy.statuses.some((s) => s.type === 'bleed')) {
        const max = getEffectiveMaxHp(caster);
        caster.hp = Math.min(max, caster.hp + 12);
        this.addFloat(caster.x, caster.y, '+12 Wyssanie', '#73f5e8', 14);
        this.addLog(`Kombinacja żywiołów: WYSSANIE NAWII leczy ${caster.name} (+12 PŻ).`, 'combat');
        this.audio.playCombo('curse', this.getPan(enemy.x, enemy.y));
        this.unlockAchievement('ach_combo');
      }

      this.applyDamageToEnemy(enemy, dmg, false, `${caster.name} (${ab.name})`);
    }
    if (ab.applyStatus && enemy.alive) {
      addOrRefreshStatus(enemy.statuses, ab.applyStatus, ab.statusDuration ?? 5, ab.statusPower ?? 2);
    }
  }

  // ==========================================================
  // Dialogi, warunki i efekty
  // ==========================================================
  public getVisibleNpcs(): NpcData[] {
    if (!this.state) return [];
    return this.currentZone.npcs.filter((n) => {
      if (n.hiddenIfFlag && this.state!.flags[n.hiddenIfFlag]) return false;
      if (n.visibleIfFlag && !this.state!.flags[n.visibleIfFlag]) return false;
      return true;
    });
  }

  public getQuestMarkerMap(): Map<string, QuestMarkerType> {
    if (!this.state) return new Map();
    return getEnhancedQuestMarkers(this.getVisibleNpcs(), this.state);
  }

  public syncQuests(silent = false): void {
    if (!this.state) return;
    const updates = syncQuestProgress(this.state);
    for (const u of updates) {
      const q = QUESTS[u.questId];
      if (!q) continue;
      if (!silent) {
        this.addLog(
          u.ready
            ? `Gotowe do oddania: „${q.title}”.`
            : `Aktualizacja zadania „${q.title}”.`,
          'quest',
        );
        if (u.ready) {
          this.audio.playUiSfx('quest_start');
          this.callbacks.onToast(`✓ Gotowe do oddania: ${q.title}`);
        }
      }
    }
    if (!this.state.trackedQuestId || this.state.quests[this.state.trackedQuestId]?.status !== 'active') {
      this.state.trackedQuestId = getTrackedQuestId(this.state);
    }
    const mainStage = this.state.quests.main_znicz?.stageIndex ?? 0;
    if (mainStage >= 1) this.triggerChapter('akt1');
    if (mainStage >= 2) this.triggerChapter('akt2');
    if (mainStage >= 4 || this.state.flags.barrows_unlocked) this.triggerChapter('akt3');
  }

  public triggerChapter(chapterId: string): void {
    if (!this.state) return;
    const ch = getStoryChapter(chapterId);
    if (!ch) return;
    this.state.seenChapters = this.state.seenChapters ?? [];
    if (this.state.seenChapters.includes(chapterId)) return;
    this.state.seenChapters.push(chapterId);
    this.addLog(`${ch.kicker}: ${ch.title} — ${ch.subtitle}`, 'lore');
    if (chapterId !== 'prolog') {
      this.audio.playSfx('spirit');
    }
    this.callbacks.onOpenChapter?.(chapterId);
  }

  public setTrackedQuest(questId: string | null): void {
    if (!this.state) return;
    if (questId && this.state.quests[questId]?.status === 'active') {
      this.state.trackedQuestId = questId;
    } else {
      this.state.trackedQuestId = getTrackedQuestId(this.state);
    }
    this.audio.playUiSfx('tab');
    this.callbacks.onHudUpdate();
  }

  public cycleTrackedQuest(dir: 1 | -1): void {
    if (!this.state) return;
    cycleTrackedQuestInState(this.state, dir);
    this.audio.playUiSfx('tab');
    this.callbacks.onHudUpdate();
  }

  public startDialogueWithNpc(npc: NpcData): void {
    if (!this.state) return;
    const tree = DIALOGUES[npc.dialogueId];
    if (!tree) return;
    let startNode = tree.startNode;
    if (tree.entryRules) {
      for (const rule of tree.entryRules) {
        if (this.checkCondition(rule.condition)) {
          startNode = rule.node;
          break;
        }
      }
    }
    this.activeDialogue = { npcId: npc.id, dialogueId: tree.id, nodeId: startNode };
    const node = tree.nodes[startNode];
    if (node?.onEnter) this.applyEffects(node.onEnter);
    this.audio.playNpcGreeting(npc, this.getPan(npc.x, npc.y));
    if (!node?.voiceClipId) {
      this.voice.speakNpcGreeting(npc, this.settings.voiceEnabled ?? true, this.settings.muted);
    }
    this.callbacks.onOpenDialogue(npc, tree.id, startNode);
  }

  public playDialogueVoice(clipId: string): boolean {
    return this.voice.playQuestClip(clipId, this.settings.voiceEnabled ?? true, this.settings.muted);
  }

  public stopDialogueVoice(): void {
    this.voice.stopNarration();
  }

  public selectDialogueChoice(choice: DialogueChoice): void {
    if (!this.activeDialogue || !this.state) return;
    const tree = DIALOGUES[this.activeDialogue.dialogueId];
    const npc = this.activeDialogue.npcId ? this.currentZone.npcs.find((n) => n.id === this.activeDialogue!.npcId) ?? null : null;

    if (choice.effects) {
      this.applyEffects(choice.effects);
    }

    if (choice.next === null || !tree?.nodes[choice.next]) {
      this.activeDialogue = null;
      this.callbacks.onCloseDialogue();
      this.callbacks.onHudUpdate();
      return;
    }

    this.activeDialogue.nodeId = choice.next;
    const nextNode = tree.nodes[choice.next];
    if (nextNode?.onEnter) this.applyEffects(nextNode.onEnter);
    this.audio.playUiSfx('dialogue_choice');
    this.callbacks.onOpenDialogue(npc, tree.id, choice.next);
    this.callbacks.onHudUpdate();
  }

  public closeDialogue(): void {
    this.activeDialogue = null;
    this.callbacks.onCloseDialogue();
    this.callbacks.onHudUpdate();
  }

  public checkCondition(cond?: DialogueCondition): boolean {
    if (!cond || !this.state) return true;
    const player = this.state.party[0];
    const effStats = getEffectiveStats(player);

    if (cond.flag && !this.state.flags[cond.flag]) return false;
    if (cond.notFlag && this.state.flags[cond.notFlag]) return false;
    if (cond.anyFlags && !cond.anyFlags.some((f) => this.state!.flags[f])) return false;
    if (cond.questStatus) {
      const st = this.state.quests[cond.questStatus.id]?.status ?? 'inactive';
      if (st !== cond.questStatus.status) return false;
    }
    if (cond.questStage) {
      const qs = this.state.quests[cond.questStage.id];
      const idx = qs?.stageIndex ?? 0;
      if (cond.questStage.eq !== undefined && idx !== cond.questStage.eq) return false;
      if (cond.questStage.min !== undefined && idx < cond.questStage.min) return false;
      if (cond.questStage.max !== undefined && idx > cond.questStage.max) return false;
    }
    if (cond.hasItem && this.getItemQty(cond.hasItem.id) < (cond.hasItem.qty ?? 1)) return false;
    if (cond.hasAmber !== undefined && this.state.amber < cond.hasAmber) return false;
    if (cond.hasDenars !== undefined && this.state.denars < cond.hasDenars) return false;
    if (cond.statCheck && effStats[cond.statCheck.stat] < cond.statCheck.min) return false;
    if (cond.deity && player.deity !== cond.deity) return false;
    if (cond.archetype && player.archetype !== cond.archetype) return false;
    if (cond.reputationMin !== undefined && this.state.reputation < cond.reputationMin) return false;
    if (cond.hasCompanion && !this.state.party.some((m) => m.id === cond.hasCompanion)) return false;
    if (cond.notHasCompanion && this.state.party.some((m) => m.id === cond.notHasCompanion)) return false;
    return true;
  }

  public applyEffects(eff: DialogueEffect): void {
    if (!this.state) return;
    if (eff.setFlag) {
      for (const f of Array.isArray(eff.setFlag) ? eff.setFlag : [eff.setFlag]) {
        this.state.flags[f] = true;
      }
    }
    if (eff.clearFlag) {
      for (const f of Array.isArray(eff.clearFlag) ? eff.clearFlag : [eff.clearFlag]) {
        delete this.state.flags[f];
      }
    }
    if (eff.startQuest) this.startQuest(eff.startQuest);
    if (eff.advanceQuest) this.advanceQuest(eff.advanceQuest.id, eff.advanceQuest.stageIndex, eff.advanceQuest.log);
    if (eff.completeQuest) {
      this.completeQuest(
        eff.completeQuest.id,
        eff.completeQuest.outcome,
        eff.completeQuest.xp,
        eff.completeQuest.amber,
        eff.completeQuest.denars,
        eff.completeQuest.item,
      );
    }
    if (eff.giveItem) {
      this.addItem(eff.giveItem.id, eff.giveItem.qty ?? 1);
      const it = getItem(eff.giveItem.id);
      if (it) this.addLog(`Otrzymano: ${it.name}.`, 'loot');
    }
    if (eff.takeItem) this.removeItem(eff.takeItem.id, eff.takeItem.qty ?? 1);
    if (eff.giveAmber) {
      this.state.amber += eff.giveAmber;
      this.addLog(`+${eff.giveAmber} bursztynów.`, 'loot');
    }
    if (eff.takeAmber) this.state.amber = Math.max(0, this.state.amber - eff.takeAmber);
    if (eff.giveDenars) {
      this.state.denars += eff.giveDenars;
      this.addLog(`+${eff.giveDenars} denarów.`, 'loot');
    }
    if (eff.takeDenars) this.state.denars = Math.max(0, this.state.denars - eff.takeDenars);
    if (eff.giveXp) this.awardPartyXp(eff.giveXp);
    if (eff.changeReputation) {
      this.state.reputation = clamp(this.state.reputation + eff.changeReputation, -100, 100);
    }
    if (eff.healParty) this.healPartyFull();
    if (eff.recruitCompanion) this.recruitCompanion(eff.recruitCompanion);
    if (eff.makeEnemiesHostile) {
      for (const id of eff.makeEnemiesHostile) {
        const e = this.currentZone.enemies.find((en) => en.id === id);
        if (e) e.aggroRange = 8.5;
      }
      this.audio.setTheme('combat');
    }
    if (eff.unlockZone && !this.state.unlockedZones.includes(eff.unlockZone)) {
      this.state.unlockedZones.push(eff.unlockZone);
      this.callbacks.onToast(`Odblokowano nową krainę: ${this.zones[eff.unlockZone].name}!`);
    }
    if (eff.unlockCodex) this.unlockCodex(eff.unlockCodex);
    if (eff.changeFaction) this.changeFaction(eff.changeFaction.faction, eff.changeFaction.delta);
    if (eff.changeTrust) this.changeTrust(eff.changeTrust.companionId, eff.changeTrust.delta);
    if (eff.grantAbility) {
      const comp = this.state.party.find((m) => m.id === eff.grantAbility!.companionId);
      const ab = ABILITIES[eff.grantAbility.abilityId];
      if (comp && ab && !comp.abilities.includes(ab.id)) {
        comp.abilities.push(ab.id);
        comp.charges[ab.id] = ab.maxCharges;
        this.addLog(`${comp.name} opanował mistrzowską zdolność: ${ab.name}!`, 'quest');
        this.callbacks.onToast(`Nowa zdolność: ${ab.name}!`);
      }
    }
    if (eff.setFlag) {
      const list = Array.isArray(eff.setFlag) ? eff.setFlag : [eff.setFlag];
      if (list.includes('leszy_peace')) this.unlockAchievement('ach_forest_friend');
      if (list.includes('rusalka_peace')) this.unlockAchievement('ach_water_keeper');
      if (list.includes('jantar_returned')) this.unlockAchievement('ach_royal_amber');
      if (list.includes('barrows_unlocked')) {
        this.unlockCodex('lore_wrota_nawii');
        this.triggerChapter('akt3');
      }
    }
    if (eff.openShop) {
      this.activeDialogue = null;
      this.callbacks.onCloseDialogue();
      this.activeShopNpcId = eff.openShop;
      this.callbacks.onOpenShop(eff.openShop);
    }
    if (eff.sound) {
      this.audio.playSfx(eff.sound);
    }
    this.syncQuests(false);
    if (eff.triggerEpilogue) {
      this.state.endingId = eff.triggerEpilogue;
      this.callbacks.onOpenEpilogue(eff.triggerEpilogue);
    }
  }

  // ==========================================================
  // Zadania, towarzysze, ekwipunek, obozowisko
  // ==========================================================
  public startQuest(questId: string): void {
    if (!this.state || !QUESTS[questId]) return;
    if (this.state.quests[questId]) return;
    const q = QUESTS[questId];
    this.state.quests[questId] = {
      status: 'active',
      stageIndex: 0,
      journal: [q.stages[0]?.text ?? q.summary],
    };
    if (!this.state.trackedQuestId || this.state.quests[this.state.trackedQuestId]?.status !== 'active') {
      this.state.trackedQuestId = questId;
    }
    this.syncQuests(true);
    this.audio.playUiSfx('quest_start');
    this.addLog(`Nowe zadanie: „${q.title}”.`, 'quest');
    this.callbacks.onToast(`Nowe zadanie: ${q.title}`);
  }

  public advanceQuest(questId: string, stageIndex: number, log?: string): void {
    if (!this.state || !QUESTS[questId]) return;
    if (!this.state.quests[questId]) this.startQuest(questId);
    const qs = this.state.quests[questId];
    if (qs.status !== 'active') return;
    qs.stageIndex = Math.max(qs.stageIndex, stageIndex);
    const text = log ?? QUESTS[questId].stages[stageIndex]?.text;
    if (text && !qs.journal.includes(text)) qs.journal.push(text);
    this.addLog(`Aktualizacja zadania „${QUESTS[questId].title}”.`, 'quest');
  }

  public completeQuest(questId: string, outcome: string, xp?: number, amber?: number, denars?: number, item?: string): void {
    if (!this.state || !QUESTS[questId]) return;
    if (!this.state.quests[questId]) this.startQuest(questId);
    const qs = this.state.quests[questId];
    if (qs.status === 'completed') return;
    const q = QUESTS[questId];
    qs.status = 'completed';
    qs.outcome = outcome;
    qs.journal.push(`Zakończono: ${outcome}`);
    const xpVal = xp ?? q.xpReward;
    const amberVal = amber ?? q.amberReward;
    const denarVal = denars ?? q.denarReward ?? 0;
    this.state.amber += amberVal;
    this.state.denars += denarVal;
    if (item ?? q.itemReward) {
      this.addItem((item ?? q.itemReward)!, 1);
    }
    this.awardPartyXp(xpVal);
    this.audio.playUiSfx('quest_complete');
    this.addLog(`Ukończono zadanie: „${q.title}” (+${xpVal} PD, +${amberVal} bursztynów).`, 'quest');
    if (questId === 'main_znicz') this.unlockAchievement('ach_defender');
    if (questId === 'skarbiec_wenedow') this.unlockAchievement('ach_vault_prince');
    if (questId === 'przymierze_estow') this.unlockAchievement('ach_aesti_pact');
    if (this.state.trackedQuestId === questId) {
      this.state.trackedQuestId = getTrackedQuestId(this.state);
    }
    this.syncQuests(false);
    this.callbacks.onToast(`Ukończono: ${q.title}`);
  }

  public recruitCompanion(compId: string): void {
    if (!this.state) return;
    const tpl = COMPANION_TEMPLATES[compId];
    if (!tpl || this.state.party.some((m) => m.id === compId)) return;
    const leader = this.state.party[0];
    const charges: Record<string, number> = {};
    for (const ab of tpl.abilities) charges[ab] = ABILITIES[ab]?.maxCharges ?? 2;

    const pt = findNearestWalkable(this.currentZone, leader.x + 1, leader.y + 1, this.blocked);
    const member: PartyMember = {
      id: tpl.id,
      isPlayer: false,
      name: tpl.name,
      title: tpl.title,
      portraitId: tpl.portraitId,
      archetype: tpl.archetype,
      deity: tpl.deity,
      level: Math.max(tpl.level, leader.level),
      xp: 0,
      xpToNext: leader.xpToNext,
      statPoints: 0,
      stats: { ...tpl.stats },
      hp: tpl.hp,
      maxHp: tpl.hp,
      baseArmor: tpl.baseArmor,
      equipment: { ...tpl.equipment },
      abilities: [...tpl.abilities],
      charges,
      cooldowns: {},
      statuses: [],
      x: pt.x,
      y: pt.y,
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
    member.hp = getEffectiveMaxHp(member);
    member.talents = [];
    member.talentPoints = 1;
    this.state.party.push(member);
    this.state.selectedMemberIds.push(member.id);
    this.state.flags[tpl.recruitmentFlag] = true;
    if (tpl.id === 'dobroslawa') this.startQuest('tajemnica_znicza');
    if (tpl.id === 'radosz') this.startQuest('dlug_radosza');
    this.addLog(`${tpl.name} (${tpl.title}) dołączył do twojej drużyny!`, 'quest');
    this.callbacks.onToast(`${tpl.name} dołącza do drużyny!`);
  }

  public openContainer(c: ContainerData): void {
    if (!this.state || c.opened) return;
    const pan = this.getPan(c.x, c.y);
    if (c.reqFlag && !this.state.flags[c.reqFlag]) {
      this.audio.playContainer('locked', pan);
      this.addLog(`${c.name} jest zapieczętowana! Najpierw aktywuj trzy kamienie runiczne (Słońce → Grom → Nawia).`, 'lore');
      this.callbacks.onToast('Skrzynia zapieczętowana! Rozwiąż zagadkę 3 run.');
      return;
    }
    c.opened = true;
    this.audio.playContainer(c.propType, pan);
    const summary: string[] = [];
    for (const entry of c.items) {
      this.addItem(entry.itemId, entry.qty);
      const it = getItem(entry.itemId);
      if (it) summary.push(`${it.name}${entry.qty > 1 ? ` x${entry.qty}` : ''}`);
    }
    const firstItem = c.items[0] ? getItem(c.items[0].itemId) : null;
    if (firstItem) {
      window.setTimeout(() => this.audio.playItemSfx(firstItem, 'loot', pan), 160);
    }
    if (c.amber) {
      this.state.amber += c.amber;
      summary.push(`${c.amber} bursztynów`);
    }
    if (c.denars) {
      this.state.denars += c.denars;
      summary.push(`${c.denars} denarów`);
    }
    if (c.grantFlag) this.state.flags[c.grantFlag] = true;
    if (c.codexId) this.unlockCodex(c.codexId);
    this.syncQuests(false);
    const msg = summary.length > 0 ? `Znaleziono (${c.name}): ${summary.join(', ')}.` : `Przeszukano: ${c.name}.`;
    this.addLog(msg, 'loot');
    if (summary.length > 0 && Math.random() < 0.7) {
      this.heroSpeak('loot', true);
    }
    this.callbacks.onToast(summary.length > 0 ? `Znaleziono: ${summary[0]}` : c.name);
    this.callbacks.onHudUpdate();
  }

  public restAtCamp(): void {
    if (!this.state) return;
    if (this.inCombat) {
      this.callbacks.onToast('Nie możesz rozbić obozu w trakcie walki!');
      return;
    }
    const z = this.currentZone;
    const lead = this.state.party[0];
    const nearFire =
      lead &&
      z.props.some((p) => (p.type === 'campfire' || p.type === 'znicz') && dist(lead.x, lead.y, p.x, p.y) <= 4.5);
    const hasScout = this.state.party.some((m) => m.alive && (m.archetype === 'tropiciel' || m.id === 'radosz'));
    const ambushChance = z.safeCamp || nearFire ? 0 : hasScout ? 0.1 : 0.25;

    this.state.gameMinutes += 480; // 8 godzin
    if (this.state.gameMinutes >= 1440 * this.state.dayCount) {
      this.state.dayCount += 1;
    }

    if (Math.random() < ambushChance) {
      for (const m of this.state.party) {
        if (!m.alive) continue;
        const max = getEffectiveMaxHp(m);
        m.hp = Math.max(1, Math.min(max, Math.round(m.hp + max * 0.4) - 6));
      }
      this.audio.playCombatStart(false);
      this.addLog('Nocny niepokój przerwał odpoczynek! Drużyna odzyskała tylko część sił (-6 PŻ z zasadzki).', 'combat');
      this.callbacks.onToast('Zasadzka w nocy! Tylko częściowy odpoczynek.');
      this.callbacks.onHudUpdate();
      return;
    }

    this.healPartyFull();
    this.audio.playPropSfx('campfire');
    this.addLog('Drużyna rozbiła obozowisko przy ognisku. Rany zabliźnione, ładunki obrzędów odnowione.', 'system');
    const comp = this.state.party.find((m) => !m.isPlayer && m.alive);
    if (comp) {
      this.memberSpeak(comp, 'camp', true);
    } else {
      this.heroSpeak('camp', true);
    }
    this.callbacks.onToast('Odpoczynek przy ognisku — pełne siły i obrzędy!');
    this.callbacks.onHudUpdate();
  }

  public getQuickConsumables(): { healId: string | null; buffId: string | null } {
    if (!this.state) return { healId: null, buffId: null };
    const healOrder = ['odwar_zywokost', 'wywar_burzy', 'odwar_krwawnik', 'chleb_zytni'];
    const buffOrder = ['jad_zmiji', 'miod_sycony', 'kadzidlo_jalowiec', 'wino_rzymskie'];
    const healId = healOrder.find((id) => this.getItemQty(id) > 0) ?? null;
    const buffId = buffOrder.find((id) => this.getItemQty(id) > 0) ?? null;
    return { healId, buffId };
  }

  public useQuickSlot(slot: 'heal' | 'buff'): void {
    if (!this.state) return;
    const { healId, buffId } = this.getQuickConsumables();
    const itemId = slot === 'heal' ? healId : buffId;
    if (!itemId) {
      this.callbacks.onToast(slot === 'heal' ? 'Brak odwarów leczniczych w plecaku.' : 'Brak maści, miodu lub kadzidła.');
      return;
    }
    const target = this.state.party.find((m) => m.id === this.state!.selectedMemberIds[0] && m.alive) ?? this.state.party.find((m) => m.alive);
    if (!target) return;
    this.useConsumable(target.id, itemId);
  }

  public healPartyFull(): void {
    if (!this.state) return;
    for (const m of this.state.party) {
      m.alive = true;
      m.hp = getEffectiveMaxHp(m);
      m.statuses = [];
      const extraCharge = (m.talents ?? []).includes('laska_znicza') ? 1 : 0;
      for (const abId of m.abilities) {
        m.charges[abId] = (ABILITIES[abId]?.maxCharges ?? 2) + extraCharge;
        m.cooldowns[abId] = 0;
      }
    }
  }

  public changeFaction(faction: FactionId, delta: number): void {
    if (!this.state) return;
    if (!this.state.factions) this.state.factions = { wiszno: 10, duchy: 0, szlak: 0, lugiowie: 0 };
    this.state.factions[faction] = clamp((this.state.factions[faction] ?? 0) + delta, -100, 100);
    const names: Record<FactionId, string> = {
      wiszno: 'Gród Wiszno',
      duchy: 'Duchy Puszczy i Wód',
      szlak: 'Szlak Bursztynowy',
      lugiowie: 'Związek Lugiów',
    };
    this.addLog(`Reputacja (${names[faction]}): ${delta >= 0 ? '+' : ''}${delta}.`, 'lore');
  }

  public changeTrust(companionId: string, delta: number): void {
    if (!this.state) return;
    if (!this.state.companionTrust) this.state.companionTrust = { boruta: 50, dobroslawa: 50, radosz: 50 };
    this.state.companionTrust[companionId] = clamp((this.state.companionTrust[companionId] ?? 50) + delta, 0, 100);
    const name = this.state.party.find((m) => m.id === companionId)?.name ?? companionId;
    this.addLog(`${name} ${delta >= 0 ? 'pochwala twoją decyzję' : 'ma wątpliwości'} (${delta >= 0 ? '+' : ''}${delta} Więzi).`, 'dialogue');
  }

  public unlockAchievement(id: string): void {
    if (!this.state) return;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return;
    if (!this.state.unlockedAchievements) this.state.unlockedAchievements = loadGlobalAchievements();
    if (this.state.unlockedAchievements.includes(id)) return;
    this.state.unlockedAchievements.push(id);
    saveGlobalAchievements(this.state.unlockedAchievements);
    this.audio.playUiSfx('achievement');
    this.addLog(`🏆 Dokonanie odblokowane: ${def.name} — ${def.desc}`, 'quest');
    this.callbacks.onToast(`🏆 Dokonanie: ${def.name}!`);
  }

  public craftRecipe(recipeId: string): boolean {
    if (!this.state) return false;
    const rec = CRAFTING_RECIPES.find((r) => r.id === recipeId);
    if (!rec) return false;
    if (rec.amberCost && this.state.amber < rec.amberCost) {
      this.callbacks.onToast(`Brakuje bursztynów (potrzeba ${rec.amberCost}).`);
      return false;
    }
    for (const ing of rec.ingredients) {
      if (this.getItemQty(ing.itemId) < ing.qty) {
        this.callbacks.onToast(`Brakuje składnika: ${getItem(ing.itemId)?.name ?? ing.itemId}.`);
        return false;
      }
    }
    if (rec.minStat) {
      const best = Math.max(...this.state.party.filter((m) => m.alive).map((m) => getEffectiveStats(m)[rec.minStat!.stat]));
      if (best < rec.minStat.min) {
        this.callbacks.onToast(`Wymagana cecha ${rec.minStat.stat.toUpperCase()} ≥ ${rec.minStat.min}.`);
        return false;
      }
    }
    if (rec.amberCost) this.state.amber -= rec.amberCost;
    for (const ing of rec.ingredients) this.removeItem(ing.itemId, ing.qty);
    const out = getItem(rec.outputItemId);
    const bestInt = Math.max(...this.state.party.filter((m) => m.alive).map((m) => getEffectiveStats(m).int));
    const masterwork = bestInt >= 13 && Math.random() < 0.25;
    let totalQty = rec.outputQty;
    let xpGain = 25;
    if (masterwork) {
      if (out?.stackable || out?.category === 'consumable') {
        totalQty += 1;
      } else if (rec.amberCost) {
        this.state.amber += Math.floor(rec.amberCost * 0.5);
      }
      xpGain += 20;
    }
    this.addItem(rec.outputItemId, totalQty);
    this.awardPartyXp(xpGain);
    if (out) this.audio.playItemSfx(out, 'craft');
    else this.audio.playSfx(rec.category === 'smithing' ? 'anvil' : rec.category === 'herbalism' ? 'water' : 'spirit');
    this.heroSpeak('craft', true);
    this.addLog(
      `${masterwork ? '✨ Mistrzowski wyrób! ' : ''}Wytworzono: ${out?.name ?? rec.name}${totalQty > 1 ? ` ×${totalQty}` : ''} (+${xpGain} PD).`,
      'loot',
    );
    this.unlockAchievement('ach_crafter');
    this.callbacks.onToast(masterwork ? `✨ Mistrzowski wyrób: ${out?.name ?? rec.name}!` : `Wytworzono: ${out?.name ?? rec.name}!`);
    this.callbacks.onHudUpdate();
    return true;
  }

  public enchantWeapon(memberId: string, runeId: WeaponRuneId): boolean {
    if (!this.state) return false;
    const m = this.state.party.find((p) => p.id === memberId);
    const rune = WEAPON_RUNES[runeId];
    if (!m || !rune) return false;
    if (!m.equipment.weapon) {
      this.callbacks.onToast(`${m.name} nie ma założonej broni!`);
      return false;
    }
    if (this.state.amber < rune.amberCost) {
      this.callbacks.onToast(`Brakuje bursztynów (potrzeba ${rune.amberCost}).`);
      return false;
    }
    if (this.getItemQty(rune.ingredientId) < rune.ingredientQty) {
      this.callbacks.onToast(`Brakuje składnika: ${getItem(rune.ingredientId)?.name ?? rune.ingredientId}.`);
      return false;
    }
    this.state.amber -= rune.amberCost;
    this.removeItem(rune.ingredientId, rune.ingredientQty);
    m.weaponRune = runeId;
    m.hp = Math.min(getEffectiveMaxHp(m), m.hp);
    this.awardPartyXp(30);
    this.audio.playSfx(runeId === 'perun' ? 'thunder' : runeId === 'swarozyc' ? 'anvil' : 'spirit');
    this.unlockAchievement('ach_master_smith');
    this.addLog(`${rune.symbol} Wyryto ${rune.name} na broni postaci ${m.name} (${rune.bonusDesc})! (+30 PD)`, 'loot');
    this.callbacks.onToast(`${rune.symbol} ${rune.name} wyryta!`);
    this.callbacks.onHudUpdate();
    return true;
  }

  public unlockTalent(memberId: string, talentId: string): boolean {
    if (!this.state) return false;
    const m = this.state.party.find((p) => p.id === memberId);
    const t = TALENTS.find((x) => x.id === talentId);
    if (!m || !t) return false;
    if ((m.talentPoints ?? 0) <= 0) return false;
    m.talents = m.talents ?? [];
    if (m.talents.includes(talentId)) return false;
    m.talents.push(talentId);
    m.talentPoints = (m.talentPoints ?? 1) - 1;
    if (talentId === 'twarda_skora') m.hp = getEffectiveMaxHp(m);
    if (talentId === 'laska_znicza') {
      for (const abId of m.abilities) m.charges[abId] = (m.charges[abId] ?? 0) + 1;
    }
    this.audio.playUiSfx('talent');
    this.addLog(`${m.name} poznaje talent: ${t.name} (${t.desc})`, 'quest');
    this.callbacks.onToast(`Nowy talent: ${t.name}!`);
    this.callbacks.onHudUpdate();
    return true;
  }

  private updateTraps(z: ZoneData): void {
    if (!this.state || !z.traps || z.traps.length === 0) return;
    for (const trap of z.traps) {
      if (trap.disarmed || trap.triggered) continue;
      // Wykrywanie pułapek przez drużynę
      if (!trap.detected) {
        const canSpot = this.state.party.some((m) => {
          if (!m.alive) return false;
          const bonus = (m.archetype === 'tropiciel' || m.archetype === 'wiedzma' ? 2.5 : 0) + ((m.talents ?? []).includes('oko_tropiciela') ? 3 : 0);
          return dist(m.x, m.y, trap.x, trap.y) <= 3.6 + bonus;
        });
        if (canSpot) {
          trap.detected = true;
          this.audio.playTrap('detect', this.getPan(trap.x, trap.y));
          this.heroSpeak('trap_found', true);
          this.addLog(`Wykryto pułapkę: ${trap.name}! Kliknij ją lub naciśnij [E], by rozbroić.`, 'lore');
          this.callbacks.onToast(`⚠ Wykryto pułapkę: ${trap.name}!`);
        }
      }
      // Wyzwolenie przy wejściu w środek pułapki
      const victim = this.state.party.find((m) => m.alive && dist(m.x, m.y, trap.x, trap.y) < 0.72);
      if (victim) {
        trap.triggered = true;
        trap.detected = true;
        this.audio.playTrap('trigger', this.getPan(trap.x, trap.y));
        this.applyDamageToMember(victim, trap.damage, false, trap.name);
        if (trap.status && victim.alive) {
          addOrRefreshStatus(victim.statuses, trap.status, 8, 3);
        }
        this.decals.push({ x: trap.x, y: trap.y, kind: trap.kind === 'nawia_rune' ? 'rune' : 'blood', age: 0, maxAge: 35, size: 12, color: '#66ffe0' });
        this.screenShake = Math.min(1, this.screenShake + 0.5);
        this.callbacks.onToast(`Pułapka uruchomiona: ${trap.name}!`);
      }
    }
  }

  public disarmTrap(trap: TrapData): void {
    if (!this.state || trap.disarmed || trap.triggered) return;
    const actor =
      this.state.party.find((m) => m.id === this.state!.selectedMemberIds[0] && m.alive) ??
      this.state.party.find((m) => m.alive);
    if (!actor) return;
    const stats = getEffectiveStats(actor);
    const bestStat = Math.max(stats.dex, stats.int);
    const roleBonus =
      (actor.archetype === 'tropiciel' || actor.archetype === 'wiedzma' ? 3 : 0) +
      ((actor.talents ?? []).includes('oko_tropiciela') ? 3 : 0);
    const check = rollSavingThrow(bestStat, trap.detectDc, roleBonus);
    if (check.roll === 1) {
      trap.triggered = true;
      trap.detected = true;
      this.audio.playTrap('trigger', this.getPan(trap.x, trap.y));
      this.applyDamageToMember(actor, trap.damage, false, trap.name);
      if (trap.status && actor.alive) addOrRefreshStatus(actor.statuses, trap.status, 8, 3);
      this.callbacks.onToast(`Krytyczna porażka! Pułapka ${trap.name} odpaliła!`);
      this.callbacks.onHudUpdate();
      return;
    }
    if (!check.saved) {
      this.audio.playUiSfx('error');
      this.addLog(`${actor.name} nie zdołał rozbroić ${trap.name} (test: ${check.total}/${trap.detectDc}). Spróbuj ponownie.`, 'lore');
      this.callbacks.onToast(`Nie udało się rozbroić (${check.total}/${trap.detectDc}).`);
      return;
    }
    trap.disarmed = true;
    trap.detected = true;
    this.awardPartyXp(35);
    this.audio.playTrap('disarm', this.getPan(trap.x, trap.y));
    this.heroSpeak('trap_disarm', true);
    let salvage = '';
    if (Math.random() < 0.35) {
      const matId = trap.kind === 'spikes' ? 'ruda_darniowa' : 'zioła_bylica';
      this.addItem(matId, 1);
      salvage = ` + ${getItem(matId)?.name ?? matId}`;
    }
    this.addLog(`Rozbrojono pułapkę: ${trap.name} (+35 PD${salvage}).`, 'lore');
    this.unlockAchievement('ach_disarm');
    this.callbacks.onToast(`Rozbrojono: ${trap.name} (+35 PD${salvage})`);
    this.callbacks.onHudUpdate();
  }

  private updateWeather(dt: number, z: ZoneData): void {
    this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.4);
    if (z.isInterior) {
      this.weather = 'clear';
      return;
    }
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      this.weatherTimer = 65 + Math.random() * 60;
      const prevWeather = this.weather;
      const roll = Math.random();
      if (z.id === 'kurhany' || z.id === 'brod') {
        this.weather = roll < 0.45 ? 'fog' : roll < 0.72 ? 'rain' : roll < 0.88 ? 'storm' : 'clear';
      } else if (z.id === 'gaj') {
        this.weather = roll < 0.4 ? 'clear' : roll < 0.65 ? 'rain' : roll < 0.85 ? 'fog' : 'storm';
      } else {
        this.weather = roll < 0.52 ? 'clear' : roll < 0.74 ? 'fog' : roll < 0.9 ? 'rain' : 'storm';
      }
      if (this.weather !== prevWeather) {
        this.audio.setWeather(this.weather, Boolean(z.isInterior));
        this.heroSpeak('weather_change', true, { weather: this.weather });
      }
      this.callbacks.onHudUpdate();
    }
    if (this.weather === 'storm') {
      this.stormBoltTimer -= dt;
      if (this.stormBoltTimer <= 0) {
        this.stormBoltTimer = 6 + Math.random() * 8;
        this.lightningFlash = 0.85;
        this.screenShake = Math.min(1, this.screenShake + 0.35);
        this.audio.playSfx('thunder');
        const lead = this.state?.party[0];
        if (lead) {
          this.lightningBolts.push({
            x: lead.x + (Math.random() - 0.5) * 14,
            y: lead.y + (Math.random() - 0.5) * 10,
            age: 0,
            maxAge: 0.45,
            color: '#c9e8ff',
          });
        }
      }
    }
  }

  private spawnWildlifeForZone(z: ZoneData): void {
    const out: WildlifeEntity[] = [];
    const add = (kind: WildlifeEntity['kind'], x: number, y: number) => {
      out.push({ id: `wl_${out.length}`, kind, x, y, vx: 0, vy: 0, homeX: x, homeY: y, phase: Math.random() * 10, waitTimer: 1 + Math.random() * 3 });
    };
    if (z.id === 'osada') {
      add('chicken', 16, 22);
      add('chicken', 17, 23);
      add('chicken', 23, 19);
      add('dog', 19, 21);
      add('crow', 14, 15);
    } else if (z.id === 'gaj') {
      add('deer', 20, 16);
      add('deer', 14, 21);
      add('crow', 11, 13);
      add('crow', 22, 12);
    } else if (z.id === 'brod') {
      add('dragonfly', 14, 17);
      add('dragonfly', 22, 18);
      add('dragonfly', 15, 22);
      add('crow', 19, 14);
    } else if (z.id === 'szlak') {
      add('crow', 15, 13);
      add('deer', 25, 17);
    } else if (z.id === 'dymarki' || z.id === 'kurhany') {
      add('crow', 16, 15);
      add('crow', 21, 18);
    } else if (z.id === 'ujscie' || z.id === 'baltyk') {
      add('seagull', 13, 12);
      add('seagull', 21, 11);
      add('seagull', 17, 14);
    }
    this.wildlife = out;
  }

  private updateWildlife(dt: number, z: ZoneData): void {
    const lead = this.state?.party[0];
    for (const w of this.wildlife) {
      if (w.kind === 'crow' || w.kind === 'seagull') {
        w.phase += dt * 0.5;
        w.x = w.homeX + Math.cos(w.phase) * 7;
        w.y = w.homeY + Math.sin(w.phase * 0.7) * 5;
        continue;
      }
      if (w.kind === 'dragonfly') {
        w.phase += dt * 2.2;
        w.x = w.homeX + Math.sin(w.phase) * 1.8;
        w.y = w.homeY + Math.cos(w.phase * 1.4) * 1.2;
        continue;
      }
      w.waitTimer -= dt;
      if (w.waitTimer <= 0) {
        w.waitTimer = 2 + Math.random() * 4;
        const a = Math.random() * Math.PI * 2;
        const speed = w.kind === 'deer' ? 1.4 : 0.7;
        w.vx = Math.cos(a) * speed;
        w.vy = Math.sin(a) * speed;
      }
      // Płochliwy odskok od drużyny
      if (lead && dist(lead.x, lead.y, w.x, w.y) < 3.0 && (w.kind === 'deer' || w.kind === 'chicken')) {
        const dx = w.x - lead.x;
        const dy = w.y - lead.y;
        const d = Math.max(0.2, Math.hypot(dx, dy));
        w.vx = (dx / d) * 2.2;
        w.vy = (dy / d) * 2.2;
      }
      const nx = w.x + w.vx * dt;
      const ny = w.y + w.vy * dt;
      if (nx > 2 && ny > 2 && nx < z.width - 2 && ny < z.height - 2 && !this.blocked.has(`${Math.round(nx)},${Math.round(ny)}`)) {
        w.x = nx;
        w.y = ny;
      }
    }
  }

  private updateLightningBolts(dt: number): void {
    for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
      this.lightningBolts[i].age += dt;
      if (this.lightningBolts[i].age >= this.lightningBolts[i].maxAge) this.lightningBolts.splice(i, 1);
    }
  }

  public awardPartyXp(amount: number): void {
    if (!this.state) return;
    for (const m of this.state.party) {
      const share = m.alive ? amount : Math.round(amount * 0.5);
      const leveled = grantXp(m, share);
      if (leveled) {
        this.audio.playUiSfx('levelup');
        if (m.alive) this.memberSpeak(m, 'levelup', true);
        this.addLog(`${m.name} osiąga poziom ${m.level}! (+2 pkt cech i +1 talent w Karcie Postaci)`, 'quest');
        this.callbacks.onToast(`${m.name} — awans na poziom ${m.level}!`);
      }
    }
  }

  public addItem(itemId: string, qty = 1): void {
    if (!this.state || !getItem(itemId)) return;
    const it = getItem(itemId)!;
    if (it.stackable || it.category === 'consumable' || it.category === 'material') {
      const ex = this.state.inventory.find((e) => e.itemId === itemId);
      if (ex) {
        ex.qty += qty;
        this.syncQuests(false);
        return;
      }
    }
    this.state.inventory.push({ itemId, qty });
    this.syncQuests(false);
  }

  public removeItem(itemId: string, qty = 1): boolean {
    if (!this.state) return false;
    const idx = this.state.inventory.findIndex((e) => e.itemId === itemId);
    if (idx < 0) return false;
    const ex = this.state.inventory[idx];
    if (ex.qty < qty) return false;
    ex.qty -= qty;
    if (ex.qty <= 0) this.state.inventory.splice(idx, 1);
    return true;
  }

  public getItemQty(itemId: string): number {
    if (!this.state) return 0;
    return this.state.inventory.filter((e) => e.itemId === itemId).reduce((acc, e) => acc + e.qty, 0);
  }

  public equipItem(memberId: string, itemId: string): void {
    if (!this.state) return;
    const m = this.state.party.find((p) => p.id === memberId);
    const it = getItem(itemId);
    if (!m || !it || !it.slot) return;
    if (!this.removeItem(itemId, 1)) return;
    const prev = m.equipment[it.slot];
    if (prev) this.addItem(prev, 1);
    m.equipment[it.slot] = itemId;
    m.hp = Math.min(m.hp, getEffectiveMaxHp(m));
    this.audio.playItemSfx(it, 'equip');
    this.callbacks.onHudUpdate();
  }

  public unequipSlot(memberId: string, slot: keyof PartyMember['equipment']): void {
    if (!this.state) return;
    const m = this.state.party.find((p) => p.id === memberId);
    if (!m || !m.equipment[slot]) return;
    const prevItem = getItem(m.equipment[slot]!);
    this.addItem(m.equipment[slot]!, 1);
    m.equipment[slot] = null;
    m.hp = Math.min(m.hp, getEffectiveMaxHp(m));
    if (prevItem) this.audio.playItemSfx(prevItem, 'unequip');
    else this.audio.playUiSfx('click');
    this.callbacks.onHudUpdate();
  }

  public useConsumable(memberId: string, itemId: string): void {
    if (!this.state) return;
    const it = getItem(itemId);
    const m = this.state.party.find((p) => p.id === memberId && (p.alive || !!it?.effect?.healHp));
    if (!m || !it || !it.effect) return;
    if (!this.removeItem(itemId, 1)) return;
    if (!m.alive && it.effect.healHp) {
      const max = getEffectiveMaxHp(m);
      m.alive = true;
      m.hp = Math.min(max, Math.max(it.effect.healHp, Math.round(max * 0.35)));
      this.addFloat(m.x, m.y, `Ocucono! +${m.hp}`, '#8ef7d8', 15);
      this.addLog(`${m.name} zostaje ocucony: ${it.name}!`, 'system');
    } else if (it.effect.healHp) {
      const max = getEffectiveMaxHp(m);
      m.hp = Math.min(max, m.hp + it.effect.healHp);
      this.addFloat(m.x, m.y, `+${it.effect.healHp}`, '#6be3a8', 15);
    }
    if (it.effect.cureStatus) {
      m.statuses = m.statuses.filter((s) => !it.effect!.cureStatus!.includes(s.type));
    }
    if (it.effect.buffStatus) {
      addOrRefreshStatus(m.statuses, it.effect.buffStatus, it.effect.buffDuration ?? 18, 2);
    }
    if (it.effect.restoreCharges) {
      for (const abId of m.abilities) {
        const max = ABILITIES[abId]?.maxCharges ?? 2;
        m.charges[abId] = Math.min(max, (m.charges[abId] ?? 0) + 1);
      }
    }
    this.audio.playItemSfx(it, 'use', this.getPan(m.x, m.y));
    this.addLog(`${m.name} używa: ${it.name}.`, 'system');
    this.callbacks.onHudUpdate();
  }

  public unlockCodex(id: string): void {
    if (!this.state || this.state.unlockedCodex.includes(id)) return;
    const entry = CODEX_ENTRIES.find((c) => c.id === id);
    if (!entry) return;
    this.state.unlockedCodex.push(id);
    this.addLog(`Nowy wpis w Księdze Wiedzy: „${entry.title}”.`, 'lore');
    if (this.state.unlockedCodex.length >= 10) this.unlockAchievement('ach_scholar');
  }

  public togglePause(): void {
    this.paused = !this.paused;
    this.audio.setPausedMuffle(this.paused);
    this.audio.playUiSfx(this.paused ? 'pause_on' : 'pause_off');
    this.callbacks.onHudUpdate();
  }

  public cycleFormation(): void {
    if (!this.state) return;
    const list: FormationId[] = ['wedge', 'line', 'circle', 'flank'];
    const idx = (list.indexOf(this.state.formation) + 1) % list.length;
    this.state.formation = list[idx];
    this.audio.playSfx('click');
    this.callbacks.onHudUpdate();
  }

  public cycleAiMode(): void {
    if (!this.state) return;
    const list: PartyAIMode[] = ['aggressive', 'defensive', 'manual'];
    const idx = (list.indexOf(this.state.aiMode) + 1) % list.length;
    this.state.aiMode = list[idx];
    this.audio.playSfx('click');
    this.callbacks.onHudUpdate();
  }

  public updateSettings(patch: Partial<GameSettings>): void {
    this.settings = { ...this.settings, ...patch };
    saveSettings(this.settings);
    this.audio.updateSettings(this.settings);
    this.voice.setVolume(Math.max(0.45, this.settings.sfxVolume * 0.9));
    this.callbacks.onHudUpdate();
  }

  public addLog(text: string, kind: GameState['log'][number]['kind']): void {
    if (!this.state) return;
    const mins = Math.floor(this.state.gameMinutes) % 1440;
    const time = `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
    this.state.log.push({ id: this.logId++, time, text, kind });
    if (this.state.log.length > 140) this.state.log.shift();
  }

  private addFloat(x: number, y: number, text: string, color: string, size = 14): void {
    this.floatingTexts.push({ id: this.floatId++, x, y, z: 38, text, color, age: 0, maxAge: 1.25, size });
  }

  private spawnProjectile(
    sx: number,
    sy: number,
    tx: number,
    ty: number,
    targetId: string,
    targetIsEnemy: boolean,
    kind: Projectile['kind'],
    damage: number,
    hitBonus: number,
    sourceId: string,
    opts?: {
      damageMin?: number;
      damageMax?: number;
      critThreshold?: number;
      sourceName?: string;
      poisonBlade?: boolean;
      isSacred?: boolean;
    },
  ): void {
    this.projectiles.push({
      id: this.projId++,
      x: sx,
      y: sy,
      startX: sx,
      startY: sy,
      targetX: tx,
      targetY: ty,
      targetId,
      targetIsEnemy,
      speed: kind === 'arrow' ? 11 : 7.5,
      progress: 0,
      kind,
      color: kind === 'arrow' ? '#f0deb0' : '#7ae8e0',
      damage,
      hitBonus,
      sourceId,
      damageMin: opts?.damageMin,
      damageMax: opts?.damageMax,
      critThreshold: opts?.critThreshold,
      sourceName: opts?.sourceName,
      poisonBlade: opts?.poisonBlade,
      isSacred: opts?.isSacred,
    });
  }

  private updateProjectiles(dt: number): void {
    if (!this.state) return;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const d = Math.max(0.5, dist(p.startX, p.startY, p.targetX, p.targetY));
      p.progress += (p.speed / d) * dt;
      p.x = lerp(p.startX, p.targetX, Math.min(1, p.progress));
      p.y = lerp(p.startY, p.targetY, Math.min(1, p.progress));
      if (p.progress >= 1) {
        const dMin = p.damageMin ?? Math.max(2, p.damage - 2);
        const dMax = p.damageMax ?? p.damage + 2;
        if (p.targetIsEnemy) {
          const e = this.currentZone.enemies.find((en) => en.id === p.targetId && en.alive);
          if (e) {
            const elemMod = getEnemyDamageModifier(e.kind, {
              isSacred: p.isSacred,
              element: 'physical',
              weather: this.weather,
              timePhase: this.getTimePhase(),
            });
            const res = rollAttack(p.hitBonus, e.armor, dMin, dMax, elemMod.mult, p.critThreshold ?? 20);
            const pan = this.getPan(e.x, e.y);
            if (res.hit) {
              if (elemMod.reason) this.addFloat(e.x, e.y - 0.35, elemMod.reason, '#ffb85c', 11);
              this.applyDamageToEnemy(e, res.damage, res.crit, p.sourceName ?? 'Strzał');
              if (e.alive && p.poisonBlade) {
                addOrRefreshStatus(e.statuses, 'poison', 8, 3, p.sourceId);
                this.addFloat(e.x, e.y, 'Zatrucie!', '#7fe058', 11);
              }
              this.audio.playImpact(res.crit, false, pan);
              const shooter = this.state.party.find((m) => m.id === p.sourceId);
              if (shooter && res.crit && Math.random() < 0.65) {
                this.memberSpeak(shooter, 'crit', true);
              }
            } else {
              this.addFloat(e.x, e.y, 'Chybienie', '#b8b0a2', 12);
              this.audio.playImpact(false, true, pan);
            }
          }
        } else {
          const m = this.state.party.find((pm) => pm.id === p.targetId && pm.alive);
          if (m) {
            const res = rollAttack(p.hitBonus, getEffectiveArmor(m), dMin, dMax);
            const pan = this.getPan(m.x, m.y);
            if (res.hit) {
              this.applyDamageToMember(m, res.damage, res.crit, p.sourceName ?? 'Atak z dystansu');
              this.audio.playImpact(res.crit, false, pan);
            } else {
              this.addFloat(m.x, m.y, 'Chybienie', '#b8b0a2', 12);
              this.audio.playImpact(false, true, pan);
            }
          }
        }
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number, z: ZoneData): void {
    this.particleSpawnTimer -= dt;
    if (this.particleSpawnTimer <= 0 && z.particleType !== 'none' && this.particles.length < 48) {
      this.particleSpawnTimer = 0.28;
      const leader = this.state?.party[0];
      if (leader) {
        const px = leader.x + (Math.random() - 0.5) * 16;
        const py = leader.y + (Math.random() - 0.5) * 16;
        const color =
          z.particleType === 'embers' ? '#ff9d3b' : z.particleType === 'wisps' ? '#70ffe0' : z.particleType === 'leaves' ? '#9ab858' : '#d8e8ea';
        this.particles.push({
          x: px,
          y: py,
          z: z.particleType === 'leaves' ? 42 : 12,
          vx: (Math.random() - 0.5) * 0.6,
          vy: (Math.random() - 0.5) * 0.6,
          vz: z.particleType === 'leaves' ? -10 : 8,
          size: z.particleType === 'mist' ? 14 : 2.6,
          color,
          alpha: z.particleType === 'mist' ? 0.14 : 0.72,
          age: 0,
          maxAge: 2.8 + Math.random() * 1.5,
          kind: z.particleType === 'embers' ? 'spark' : 'firefly',
        });
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.age += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
      if (pt.age >= pt.maxAge) this.particles.splice(i, 1);
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      this.floatingTexts[i].age += dt;
      if (this.floatingTexts[i].age >= this.floatingTexts[i].maxAge) this.floatingTexts.splice(i, 1);
    }
  }

  private updateSpeechBubbles(dt: number): void {
    for (let i = this.speechBubbles.length - 1; i >= 0; i--) {
      this.speechBubbles[i].remaining -= dt;
      if (this.speechBubbles[i].remaining <= 0) this.speechBubbles.splice(i, 1);
    }
  }

  // ==========================================================
  // Renderowanie
  // ==========================================================
  public castAbilityEffectExtras(ab: Ability, tx: number, ty: number): void {
    if (ab.sound === 'thunder' || ab.sound === 'fire') {
      this.screenShake = Math.min(1, this.screenShake + 0.5);
      this.decals.push({ x: tx, y: ty, kind: 'scorch', age: 0, maxAge: 22, size: 12 });
      if (ab.sound === 'thunder') {
        this.lightningBolts.push({ x: tx, y: ty, age: 0, maxAge: 0.42, color: '#ffe570' });
        this.lightningFlash = 0.6;
      }
    } else if (ab.sound === 'spirit' || ab.sound === 'water') {
      this.decals.push({ x: tx, y: ty, kind: 'rune', age: 0, maxAge: 16, size: 15, color: ab.color });
    }
  }

  public getActiveBoss(): EnemyData | null {
    if (!this.state) return null;
    return (
      this.currentZone.enemies.find(
        (e) =>
          e.isBoss &&
          isHostileToParty(e, this.state!.flags) &&
          e.aggroRange > 0 &&
          this.state!.party.some((m) => m.alive && dist(m.x, m.y, e.x, e.y) <= 10.5),
      ) ?? null
    );
  }

  public talkToCompanion(memberId: string): void {
    if (!this.state) return;
    const member = this.state.party.find((m) => m.id === memberId && !m.isPlayer);
    if (!member) return;
    const dlgId = `talk_${memberId}`;
    if (!DIALOGUES[dlgId]) return;
    this.activeDialogue = { npcId: null, dialogueId: dlgId, nodeId: DIALOGUES[dlgId].startNode };
    this.audio.playSfx('click');
    this.callbacks.onOpenDialogue(
      {
        id: member.id,
        name: member.name,
        title: member.title,
        role: 'companion',
        portraitId: member.portraitId,
        dialogueId: dlgId,
        x: member.x,
        y: member.y,
        homeX: member.x,
        homeY: member.y,
        spriteColor: '#29545c',
        accentColor: '#8cd4c9',
      },
      dlgId,
      DIALOGUES[dlgId].startNode,
    );
  }

  public getPan(worldTileX: number, worldTileY: number): number {
    const w = tileToWorld(worldTileX, worldTileY);
    const dx = w.x - this.camera.x;
    return clamp(dx / Math.max(260, (this.camera.width * 0.48) / this.camera.zoom), -0.9, 0.9);
  }

  public heroSpeak(event: import('./VoiceSystem').VoiceEvent, showBubble = false, extraCtx?: Partial<import('./VoiceSystem').VoiceContext>): void {
    const hero = this.state?.party[0];
    if (!hero || !hero.alive) return;
    this.memberSpeak(hero, event, showBubble, extraCtx);
  }

  public memberSpeak(m: PartyMember, event: import('./VoiceSystem').VoiceEvent, showBubble = false, extraCtx?: Partial<import('./VoiceSystem').VoiceContext>): void {
    if (!this.state) return;
    const ctx = {
      archetype: m.archetype,
      deity: m.deity,
      portraitId: m.portraitId,
      zoneId: this.state.currentZone,
      weather: this.weather,
      timePhase: this.getTimePhase(),
      ...extraCtx,
    };
    const text = this.voice.pickLine(m.id, event, ctx);
    if (showBubble && text) {
      this.speechBubbles.push({
        entityId: m.id,
        speakerName: m.name,
        text,
        remaining: Math.min(4.6, Math.max(2.6, text.length * 0.065)),
        duration: Math.min(4.6, Math.max(2.6, text.length * 0.065)),
        isCompanion: !m.isPlayer,
      });
      if (event === 'zone_enter' || event === 'victory_boss' || event === 'camp' || event === 'idle') {
        this.addLog(`${m.name}: „${text}”`, 'dialogue');
      }
    }
    if (this.settings.voiceEnabled !== false && !this.settings.muted && text) {
      this.voice.speak(m.id, event, true, false, { ...ctx, forceText: text });
    }
  }

  public interactWithProp(prop: PropData): void {
    if (!this.state || !prop.interactionKind) return;
    const key = `inspected_${prop.id}`;
    const pan = this.getPan(prop.x, prop.y);
    if (prop.interactionKind !== 'campfire' && prop.interactionKind !== 'signpost') {
      this.audio.playPropSfx(prop.interactionKind, this.runeSequence.length, pan);
    }
    switch (prop.interactionKind) {
      case 'znicz':
        this.healPartyFull();
        for (const m of this.state.party) {
          if (m.alive) addOrRefreshStatus(m.statuses, 'perun_blessing', 45, 2);
        }
        this.audio.playSfx('spirit');
        this.addLog('Zbliżasz dłonie do świętego Znicza. Ciepło Swarożyca goi rany i umacnia ducha drużyny (+Błogosławieństwo).', 'lore');
        this.callbacks.onToast('Święty Znicz — drużyna uzdrowiona i pobłogosławiona!');
        break;
      case 'shrine_perun':
        this.unlockCodex('god_perun');
        if (this.state.amber >= 5) {
          this.state.amber -= 5;
          for (const m of this.state.party) if (m.alive) addOrRefreshStatus(m.statuses, 'perun_blessing', 60, 3);
          this.audio.playSfx('thunder');
          this.addLog('Składasz 5 bursztynów przed posągiem Peruna. Gromowładny zsyła siłę (+Błogosławieństwo Peruna).', 'lore');
          this.callbacks.onToast('Dar Peruna: +Błogosławieństwo na 60s!');
        } else {
          this.audio.playSfx('spirit');
          this.addLog('Modlisz się pod dębem Peruna. (Złożenie ofiary wymaga 5 bursztynów.)', 'lore');
          this.callbacks.onToast('Potrzebujesz 5 bursztynów na ofiarę dla Peruna.');
        }
        break;
      case 'shrine_weles':
        this.unlockCodex('god_weles');
        if (this.state.amber >= 5) {
          this.state.amber -= 5;
          for (const m of this.state.party) {
            if (m.alive) {
              for (const abId of m.abilities) m.charges[abId] = ABILITIES[abId]?.maxCharges ?? 2;
              addOrRefreshStatus(m.statuses, 'regen', 35, 3);
            }
          }
          this.audio.playSfx('spirit');
          this.addLog('Składasz 5 bursztynów Welesowi. Ładunki obrzędów odnowione (+Regeneracja).', 'lore');
          this.callbacks.onToast('Dar Welesa: obrzędy odnowione!');
        } else {
          this.addLog('Szepty przodków niosą się wokół posągu Welesa. (Ofiara: 5 bursztynów.)', 'lore');
          this.callbacks.onToast('Potrzebujesz 5 bursztynów na ofiarę dla Welesa.');
        }
        break;
      case 'shrine_mokosz':
        this.unlockCodex('god_mokosz');
        this.healPartyFull();
        for (const m of this.state.party) if (m.alive) addOrRefreshStatus(m.statuses, 'mokosz_shield', 50, 4);
        this.audio.playSfx('water');
        this.addLog('Kłaniasz się Matce Ziemi Mokoszy. Źródło obmywa rany i otula drużynę ochronną rosą.', 'lore');
        this.callbacks.onToast('Łaska Mokoszy: pełne PŻ i Tarcza!');
        break;
      case 'well':
        for (const m of this.state.party) {
          if (m.alive) {
            m.hp = Math.min(getEffectiveMaxHp(m), m.hp + 16);
            if (this.state.flags.well_blessed) {
              m.statuses = m.statuses.filter((s) => s.type !== 'poison' && s.type !== 'bleed');
            }
          }
        }
        this.audio.playSfx('water');
        this.addLog('Czerpiesz chłodną wodę ze studni (+16 PŻ).', 'system');
        this.callbacks.onToast('Zimna woda ze studni: +16 PŻ');
        break;
      case 'campfire':
        this.restAtCamp();
        return;
      case 'anvil':
      case 'dymarka':
        for (const m of this.state.party) {
          if (m.alive) addOrRefreshStatus(m.statuses, 'sharpened', 45, 2);
        }
        this.unlockCodex('craft_dymarki');
        this.audio.playSfx('anvil');
        this.addLog('Naostrzyłeś broń drużyny przy kowadle i żarze (+2 obrażenia wręcz przez 45s).', 'system');
        this.callbacks.onToast('Broń naostrzona! (+2 obr. wręcz)');
        break;
      case 'signpost':
        this.audio.playSfx('click');
        this.callbacks.onOpenPanel('worldmap');
        return;
      case 'menhir':
      case 'kurhan':
        if (this.currentZone.id === 'baltyk' && prop.type === 'menhir' && !this.state.flags.tide_stone_inspected) {
          this.state.flags.tide_stone_inspected = true;
          this.awardPartyXp(35);
          this.unlockCodex('lore_baltyk');
          this.audio.playSfx('spirit');
          this.addLog('Badasz Kamień Przypływów nad Słonym Morzem. Wyryte fale wskazują dawne przymierze żeglarzy Estów i Wenedów (+35 PD).', 'quest');
          this.callbacks.onToast('Zbadano Kamień Przypływów — wróć do Algirda!');
          this.syncQuests(false);
        } else if (!this.state.flags[key]) {
          this.state.flags[key] = true;
          this.awardPartyXp(20);
          this.unlockCodex('lore_kurhany');
          this.audio.playSfx('spirit');
          this.addLog(`Badasz ${prop.label ?? 'starożytny kamień'}. Pradawne ryty opowiadają o przodkach sprzed wieków (+20 PD).`, 'lore');
          this.callbacks.onToast('Zbadano starożytny ryt (+20 PD)');
        } else {
          this.callbacks.onToast('Te runy już odczytałeś.');
        }
        break;
      case 'boat':
        this.audio.playSfx('water');
        this.addLog('Stara dłubanka kołysze się na wodzie — wycięta z jednego dębowego pnia.', 'lore');
        this.callbacks.onToast('Dłubanka rybacka nad brzegiem');
        break;
      case 'shipwreck':
        this.unlockCodex('lore_baltyk');
        this.audio.playSfx('spirit');
        this.addLog('Wrak rzymskiej galery z roztrzaskanym dziobem. Wokół leżą potłuczone amfory i ślady walki z morskim sztormem.', 'lore');
        this.callbacks.onToast('Wrak rzymskiej galery — sprawdź kufer obok!');
        break;
      case 'rune_puzzle': {
        if (this.state.flags.vault_unlocked) {
          this.callbacks.onToast('Pieczęć skarbca jest już otwarta!');
          return;
        }
        const expected = ['pd_p1', 'pd_p2', 'pd_p3']; // Słońce -> Grom -> Nawia
        const idx = this.runeSequence.length;
        if (prop.id === expected[idx]) {
          this.runeSequence.push(prop.id);
          this.audio.playSfx('spirit');
          this.decals.push({ x: prop.x, y: prop.y, kind: 'rune', age: 0, maxAge: 60, size: 22, color: prop.glow ?? '#66ffe0' });
          this.callbacks.onToast(`Zapłonął ${prop.label} (${this.runeSequence.length}/3)!`);
          if (this.runeSequence.length === 3) {
            this.state.flags.vault_unlocked = true;
            this.syncQuests(false);
            this.awardPartyXp(180);
            this.audio.playSfx('levelup');
            this.screenShake = 0.7;
            this.unlockAchievement('ach_runes');
            this.addLog('Wszystkie trzy runy zabrzmiały w zgodzie! Królewska skrzynia Wenedów w skarbcu stoi otworem (+180 PD)!', 'quest');
            this.callbacks.onToast('Skarbiec otwarty! Odbierz Miecz Księcia Wenedów!');
          }
        } else {
          this.runeSequence = [];
          this.audio.playSfx('thunder');
          this.screenShake = 0.45;
          this.addLog('Zła kolejność kamieni! Pamiętaj: Słońce (I) → Grom (II) → Nawia (III).', 'lore');
          this.callbacks.onToast('Zła kolejność! Słońce → Grom → Nawia.');
        }
        break;
      }
    }
    this.callbacks.onHudUpdate();
  }

  public quickInteractNearest(): void {
    if (!this.state || this.activeDialogue || this.activeShopNpcId) return;
    const lead = this.state.party[0];
    if (!lead) return;
    let bestDist = 3.2;
    let action: (() => void) | null = null;

    for (const npc of this.getVisibleNpcs()) {
      const d = dist(lead.x, lead.y, npc.x, npc.y);
      if (d < bestDist) {
        bestDist = d;
        action = () => this.startDialogueWithNpc(npc);
      }
    }
    for (const c of this.currentZone.containers) {
      if (c.opened) continue;
      const d = dist(lead.x, lead.y, c.x, c.y);
      if (d < bestDist) {
        bestDist = d;
        action = () => this.openContainer(c);
      }
    }
    for (const trap of this.currentZone.traps ?? []) {
      if (!trap.detected || trap.disarmed || trap.triggered) continue;
      const d = dist(lead.x, lead.y, trap.x, trap.y);
      if (d < bestDist) {
        bestDist = d;
        action = () => this.disarmTrap(trap);
      }
    }
    for (const prop of this.currentZone.props) {
      if (!prop.interactable) continue;
      const d = dist(lead.x, lead.y, prop.x, prop.y);
      if (d < bestDist) {
        bestDist = d;
        action = () => this.interactWithProp(prop);
      }
    }
    for (const portal of this.currentZone.portals) {
      const d = dist(lead.x, lead.y, portal.x, portal.y);
      if (d < bestDist) {
        bestDist = d;
        action = () => {
          if (portal.reqFlag && !this.state!.flags[portal.reqFlag]) {
            this.callbacks.onToast(portal.lockedMessage ?? 'Ta droga jest jeszcze zamknięta.');
          } else {
            this.enterZone(portal.targetZone, portal.targetX, portal.targetY);
          }
        };
      }
    }

    if (action) action();
    else this.callbacks.onToast('Brak obiektu do interakcji w pobliżu.');
  }

  private render(): void {
    if (!this.state) return;
    this.renderer.render(this.ctx, this.camera, {
      zone: this.currentZone,
      party: this.state.party,
      selectedMemberIds: this.state.selectedMemberIds,
      npcs: this.getVisibleNpcs(),
      enemies: this.currentZone.enemies,
      containers: this.currentZone.containers,
      explored: this.explored,
      visible: this.visible,
      floatingTexts: this.floatingTexts,
      speechBubbles: this.speechBubbles,
      particles: this.particles,
      projectiles: this.projectiles,
      decals: this.decals,
      slashArcs: this.slashArcs,
      traps: this.currentZone.traps ?? [],
      wildlife: this.wildlife,
      lightningBolts: this.lightningBolts,
      weather: this.weather,
      lightningFlash: this.lightningFlash,
      armedPreview: (() => {
        if (!this.armedAbility || !this.state) return null;
        const caster = this.state.party.find((m) => m.id === this.armedAbility!.memberId);
        const ab = ABILITIES[this.armedAbility.abilityId];
        if (!caster || !ab) return null;
        return { x: caster.x, y: caster.y, range: ab.range, aoeRadius: ab.aoeRadius ?? 1.2, color: ab.color };
      })(),
      highlightAll: this.highlightAll,
      hoveredTile: this.hoveredTile,
      hoveredTarget: this.hoveredTarget,
      dragBox: this.dragBox,
      time: this.time,
      timePhase: this.getTimePhase(),
      questMarkerNpcIds: this.getQuestMarkerMap(),
      moveRipple: this.moveRipple,
      screenShake: this.screenShake,
      flags: this.state.flags,
    });
  }

  public renderMinimap(mmCanvas: HTMLCanvasElement): void {
    if (!this.state) return;
    const mctx = mmCanvas.getContext('2d');
    if (!mctx) return;
    const z = this.currentZone;
    const cw = mmCanvas.width;
    const ch = mmCanvas.height;
    mctx.fillStyle = '#0f0b08';
    mctx.fillRect(0, 0, cw, ch);
    const sx = cw / z.width;
    const sy = ch / z.height;

    for (let y = 0; y < z.height; y++) {
      for (let x = 0; x < z.width; x++) {
        if (!this.explored.has(`${x},${y}`)) continue;
        const t = z.tiles[y][x];
        mctx.fillStyle =
          t === 'water_deep' || t === 'water_shallow'
            ? '#3b7382'
            : t === 'dirt' || t === 'stone_road' || t === 'village_floor'
              ? '#856b49'
              : t === 'ash'
                ? '#59534e'
                : '#445e31';
        mctx.fillRect(x * sx, y * sy, sx + 0.5, sy + 0.5);
      }
    }
    // Nieotwarte skrzynie (bursztynowe kropki)
    mctx.fillStyle = '#d49b4b';
    for (const c of z.containers) {
      if (!c.opened && this.explored.has(`${Math.round(c.x)},${Math.round(c.y)}`)) {
        mctx.fillRect(c.x * sx - 1, c.y * sy - 1, 2.2, 2.2);
      }
    }
    // Portale (złote romby)
    for (const p of z.portals) {
      const px = p.x * sx;
      const py = p.y * sy;
      mctx.fillStyle = '#f5cf78';
      mctx.beginPath();
      mctx.moveTo(px, py - 2.6);
      mctx.lineTo(px + 2.6, py);
      mctx.lineTo(px, py + 2.6);
      mctx.lineTo(px - 2.6, py);
      mctx.closePath();
      mctx.fill();
    }
    // NPC (kupcy na złoto, towarzysze na turkusowo, mieszkańcy na niebiesko) + znaczniki zadań (! / turnin)
    const markers = this.getQuestMarkerMap();
    for (const n of this.getVisibleNpcs()) {
      const nx = Math.round(n.x);
      const ny = Math.round(n.y);
      const marker = markers.get(n.id);
      if (marker === 'turnin') {
        mctx.fillStyle = '#ffe878';
        mctx.beginPath();
        mctx.arc(n.x * sx, n.y * sy, 3.5, 0, Math.PI * 2);
        mctx.fill();
        mctx.fillStyle = '#7ef79c';
        mctx.beginPath();
        mctx.arc(n.x * sx, n.y * sy, 2.1, 0, Math.PI * 2);
        mctx.fill();
      } else if (marker === '!') {
        mctx.fillStyle = '#140c05';
        mctx.beginPath();
        mctx.arc(n.x * sx, n.y * sy, 3.3, 0, Math.PI * 2);
        mctx.fill();
        mctx.fillStyle = '#ffd85c';
        mctx.beginPath();
        mctx.arc(n.x * sx, n.y * sy, 2.2, 0, Math.PI * 2);
        mctx.fill();
      } else if (this.visible.has(`${nx},${ny}`)) {
        const isMerch = n.role === 'merchant' || !!(n.merchantItems && n.merchantItems.length > 0);
        mctx.fillStyle = isMerch ? '#ffd15c' : n.role === 'companion' ? '#4ad6c8' : '#6ec6e6';
        mctx.fillRect(n.x * sx - (isMerch ? 1.6 : 1), n.y * sy - (isMerch ? 1.6 : 1), isMerch ? 3.4 : 2.5, isMerch ? 3.4 : 2.5);
      }
    }
    // Wrogowie
    mctx.fillStyle = '#e04f43';
    for (const e of z.enemies) {
      if (isHostileToParty(e, this.state.flags) && this.visible.has(`${Math.round(e.x)},${Math.round(e.y)}`)) {
        mctx.fillRect(e.x * sx - 1.2, e.y * sy - 1.2, 2.6, 2.6);
      }
    }
    // Drużyna
    mctx.fillStyle = '#7ef084';
    for (const m of this.state.party) {
      if (m.alive) mctx.fillRect(m.x * sx - 1.5, m.y * sy - 1.5, 3.2, 3.2);
    }
  }

  public panCameraToMinimapPos(normX: number, normY: number): void {
    const z = this.currentZone;
    const tx = clamp(normX * z.width, 0, z.width - 1);
    const ty = clamp(normY * z.height, 0, z.height - 1);
    const w = tileToWorld(tx, ty);
    this.camera.x = w.x;
    this.camera.y = w.y;
  }

  // ==========================================================
  // Obsługa zdarzeń wejścia
  // ==========================================================
  public resize = (): void => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.camera.width = w;
    this.camera.height = h;
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.resize);
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onMouseUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  private onMouseDown = (e: MouseEvent): void => {
    this.audio.unlock();
    if (!this.state || this.activeDialogue || this.activeShopNpcId) return;
    if (e.button === 1) {
      this.panDrag = { lastX: e.clientX, lastY: e.clientY };
      return;
    }
    if (e.button === 0) {
      this.callbacks.onCloseContextMenu?.();
      this.dragStart = { x: e.clientX, y: e.clientY };
      this.dragBox = null;
    } else if (e.button === 2) {
      const tile = screenToTile(e.clientX, e.clientY, this.camera);
      const openedMenu = this.tryOpenContextMenu(tile.x, tile.y, e.clientX, e.clientY);
      if (!openedMenu) {
        this.callbacks.onCloseContextMenu?.();
        this.issueMoveOrInteract(tile.x, tile.y);
      }
    }
  };

  private findHoverTarget(tx: number, ty: number, sx: number, sy: number): HoverTarget | null {
    if (!this.state) return null;

    // 1. Wrogowie / Bossowie
    const enemy = this.currentZone.enemies.find(
      (e) => e.alive && !(e.hiddenIfFlag && this.state!.flags[e.hiddenIfFlag]) && this.visible.has(`${Math.round(e.x)},${Math.round(e.y)}`) && dist(e.x, e.y, tx, ty) < 1.1,
    );
    if (enemy) {
      const isNeutral = !!(enemy.neutralIfFlag && this.state.flags[enemy.neutralIfFlag]) || enemy.aggroRange <= 0;
      return {
        kind: enemy.isBoss ? 'boss' : 'enemy',
        id: enemy.id,
        name: enemy.name,
        subtitle: enemy.isBoss ? `Boss · Poziom ${enemy.level}` : `Przeciwnik · Poziom ${enemy.level}`,
        hint: isNeutral ? 'Neutralny / dialog · PPM: Opcje' : 'LPM: Atakuj · PPM: Opcje',
        hp: enemy.hp,
        maxHp: enemy.maxHp,
        level: enemy.level,
        threat: enemy.level >= (this.state.party[0]?.level ?? 1) + 2 ? 'Groźny' : 'Równy',
        screenX: sx,
        screenY: sy,
      };
    }

    // 2. NPC / Kupcy / Towarzysze
    const npc = this.getVisibleNpcs().find(
      (n) => this.visible.has(`${Math.round(n.x)},${Math.round(n.y)}`) && dist(n.x, n.y, tx, ty) < 1.05,
    );
    if (npc) {
      const isMerch = npc.role === 'merchant' || !!(npc.merchantItems && npc.merchantItems.length > 0);
      const isComp = npc.role === 'companion';
      return {
        kind: isMerch ? 'merchant' : isComp ? 'companion' : 'npc',
        id: npc.id,
        name: npc.name,
        subtitle: isMerch ? `⚖ Kupiec · ${npc.title}` : isComp ? `★ Towarzysz · ${npc.title}` : npc.title,
        hint: isMerch ? 'LPM: Rozmowa · PPM: Szybki handel' : 'LPM: Rozmowa · PPM: Opcje',
        screenX: sx,
        screenY: sy,
      };
    }

    // 3. Skrzynie / Zioła
    const cont = this.currentZone.containers.find(
      (c) => !c.opened && this.visible.has(`${Math.round(c.x)},${Math.round(c.y)}`) && dist(c.x, c.y, tx, ty) < 1.05,
    );
    if (cont) {
      return {
        kind: 'container',
        id: cont.id,
        name: cont.name,
        subtitle: cont.propType === 'herb_patch' ? 'Zioła / Surowce' : 'Skrzynia / Zasób',
        hint: 'LPM: Przeszukaj · E: Szybkie otwarcie',
        screenX: sx,
        screenY: sy,
      };
    }

    // 4. Wykryte pułapki
    const trap = (this.currentZone.traps ?? []).find((tr) => tr.detected && !tr.disarmed && !tr.triggered && dist(tr.x, tr.y, tx, ty) < 1.0);
    if (trap) {
      return {
        kind: 'trap',
        id: trap.id,
        name: trap.name,
        subtitle: 'Wykryta pułapka',
        hint: 'LPM / E: Rozbrój (+35 PD)',
        screenX: sx,
        screenY: sy,
      };
    }

    // 4b. Portale
    const portal = this.currentZone.portals.find((p) => dist(p.x, p.y, tx, ty) < 1.45);
    if (portal) {
      return {
        kind: 'portal',
        id: portal.id,
        name: portal.label,
        subtitle: 'Przejście do innej krainy',
        hint: 'LPM: Przejdź (nowa muzyka i lokacja)',
        screenX: sx,
        screenY: sy,
      };
    }

    // 5. Interaktywne obiekty świata (Znicz, posągi, studnia, kowadło, ognisko...)
    const prop = this.currentZone.props.find(
      (p) => p.interactable && this.visible.has(`${Math.round(p.x)},${Math.round(p.y)}`) && dist(p.x, p.y, tx, ty) < 1.15,
    );
    if (prop) {
      const descMap: Record<string, string> = {
        znicz: 'LPM/E: Modlitwa i uzdrowienie przy ogniu',
        shrine_perun: 'LPM/E: Ofiara 5 burszt. → Błogosławieństwo Peruna',
        shrine_weles: 'LPM/E: Ofiara 5 burszt. → Odnowienie obrzędów',
        shrine_mokosz: 'LPM/E: Modlitwa → Pełne PŻ i Tarcza Mokoszy',
        well: 'LPM/E: Napij się chłodnej wody (+16 PŻ)',
        campfire: 'LPM/E: Rozbij obozowisko (odpoczynek)',
        anvil: 'LPM/E: Naostrz broń (+2 obr. wręcz)',
        dymarka: 'LPM/E: Zahartuj ostrza w żarze (+2 obr. wręcz)',
        signpost: 'LPM/E: Otwórz Mapę Świata',
        menhir: 'LPM/E: Zbadaj pradawne runy (+20 PD)',
        kurhan: 'LPM/E: Zbadaj kopiec przodków (+20 PD)',
        boat: 'LPM/E: Obejrzyj dłubankę',
      };
      return {
        kind: 'prop',
        id: prop.id,
        name: prop.label ?? prop.type,
        subtitle: 'Obiekt interaktywny',
        hint: descMap[prop.interactionKind ?? ''] ?? 'LPM/E: Zbadaj',
        screenX: sx,
        screenY: sy,
      };
    }

    return null;
  }

  private tryOpenContextMenu(tx: number, ty: number, sx: number, sy: number): boolean {
    if (!this.state || !this.callbacks.onContextMenu) return false;

    const npc = this.getVisibleNpcs().find((n) => dist(n.x, n.y, tx, ty) < 1.1);
    if (npc) {
      const isMerch = npc.role === 'merchant' || !!(npc.merchantItems && npc.merchantItems.length > 0);
      const actions: ContextMenuAction[] = [];
      if (isMerch) {
        actions.push({
          label: 'Handluj od razu',
          icon: '⚖️',
          accent: 'gold',
          action: () => {
            this.activeShopNpcId = npc.id;
            this.callbacks.onOpenShop(npc.id);
          },
        });
      }
      actions.push({
        label: 'Porozmawiaj',
        icon: '💬',
        accent: 'blue',
        action: () => this.startDialogueWithNpc(npc),
      });
      if (!isMerch && this.getItemQty('chleb_zytni') > 0) {
        actions.push({
          label: 'Podaruj podpłomyk (+3 Cześć)',
          icon: '🎁',
          accent: 'green',
          action: () => {
            if (this.removeItem('chleb_zytni', 1)) {
              this.state!.reputation = clamp(this.state!.reputation + 3, -100, 100);
              this.audio.playSfx('amber');
              this.addLog(`Podarowałeś podpłomyk: ${npc.name} (+3 Cześć).`, 'dialogue');
              this.callbacks.onToast(`${npc.name} dziękuje! (+3 Cześć)`);
              this.callbacks.onHudUpdate();
            }
          },
        });
      }
      actions.push({
        label: 'Obejrzyj',
        icon: '👁️',
        action: () => this.addLog(`${npc.name} — ${npc.title}.`, 'lore'),
      });
      this.callbacks.onContextMenu(sx, sy, isMerch ? `⚖ ${npc.name}` : npc.name, actions);
      return true;
    }

    const enemy = this.findEnemyAt(tx, ty);
    if (enemy) {
      this.callbacks.onContextMenu(sx, sy, enemy.isBoss ? `☠ ${enemy.name}` : `⚔ ${enemy.name}`, [
        {
          label: 'Atakuj całą drużyną',
          icon: '⚔️',
          accent: 'red',
          action: () => {
            for (const m of this.state!.party) {
              if (!m.alive) continue;
              m.targetEntityId = enemy.id;
              m.targetKind = 'enemy';
              m.path = findPath(this.currentZone, m.x, m.y, enemy.x, enemy.y, this.blocked);
            }
            this.audio.playSfx('horn');
          },
        },
        {
          label: 'Oceń przeciwnika',
          icon: '👁️',
          action: () => {
            this.addLog(`${enemy.name} — Poz. ${enemy.level}, PŻ ${enemy.hp}/${enemy.maxHp}, Obrona ${enemy.armor}, Obr. ${enemy.damageMin}-${enemy.damageMax}.`, 'combat');
            this.callbacks.onToast(`${enemy.name}: PŻ ${enemy.hp}/${enemy.maxHp} · Obrona ${enemy.armor}`);
          },
        },
      ]);
      return true;
    }

    const prop = this.currentZone.props.find((p) => p.interactable && dist(p.x, p.y, tx, ty) < 1.15);
    if (prop) {
      const actions: ContextMenuAction[] = [
        {
          label: 'Użyj / Zbadaj',
          icon: '✨',
          accent: 'gold',
          action: () => this.interactWithProp(prop),
        },
      ];
      if (prop.interactionKind === 'anvil' || prop.interactionKind === 'dymarka') {
        actions.push({
          label: 'Otwórz Kuźnię / Rzemiosło',
          icon: '⚒️',
          accent: 'gold',
          action: () => this.callbacks.onOpenPanel('crafting'),
        });
      }
      this.callbacks.onContextMenu(sx, sy, prop.label ?? prop.type, actions);
      return true;
    }

    const cont = this.currentZone.containers.find((c) => !c.opened && dist(c.x, c.y, tx, ty) < 1.1);
    if (cont) {
      this.callbacks.onContextMenu(sx, sy, cont.name, [
        {
          label: 'Otwórz / Zbierz',
          icon: '🎒',
          accent: 'gold',
          action: () => this.openContainer(cont),
        },
      ]);
      return true;
    }

    return false;
  }

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.state) return;
    if (this.panDrag) {
      this.camera.x -= (e.clientX - this.panDrag.lastX) / this.camera.zoom;
      this.camera.y -= (e.clientY - this.panDrag.lastY) / this.camera.zoom;
      this.panDrag = { lastX: e.clientX, lastY: e.clientY };
      return;
    }
    this.mouseScreen = { x: e.clientX, y: e.clientY };
    this.hoveredTile = screenToTile(e.clientX, e.clientY, this.camera);
    const target = this.findHoverTarget(this.hoveredTile.x, this.hoveredTile.y, e.clientX, e.clientY);
    this.hoveredTarget = target;
    this.callbacks.onHoverChange?.(target);
    this.canvas.style.cursor = target
      ? target.kind === 'enemy' || target.kind === 'boss'
        ? 'crosshair'
        : target.kind === 'merchant' || target.kind === 'npc' || target.kind === 'companion'
          ? 'pointer'
          : 'grab'
      : 'default';
    if (this.dragStart) {
      const d = Math.hypot(e.clientX - this.dragStart.x, e.clientY - this.dragStart.y);
      if (d > 10) {
        this.dragBox = { x1: this.dragStart.x, y1: this.dragStart.y, x2: e.clientX, y2: e.clientY };
      }
    }
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 1) {
      this.panDrag = null;
      return;
    }
    if (!this.state || e.button !== 0 || !this.dragStart) return;

    if (this.dragBox) {
      // Zaznaczenie ramką
      const minX = Math.min(this.dragBox.x1, this.dragBox.x2);
      const maxX = Math.max(this.dragBox.x1, this.dragBox.x2);
      const minY = Math.min(this.dragBox.y1, this.dragBox.y2);
      const maxY = Math.max(this.dragBox.y1, this.dragBox.y2);
      const picked = this.state.party
        .filter((m) => {
          const sp = tileToScreen(m.x, m.y, this.camera);
          return sp.x >= minX && sp.x <= maxX && sp.y >= minY && sp.y <= maxY;
        })
        .map((m) => m.id);
      if (picked.length > 0) {
        this.state.selectedMemberIds = picked;
        this.callbacks.onHudUpdate();
      }
      this.dragStart = null;
      this.dragBox = null;
      return;
    }

    const tile = screenToTile(e.clientX, e.clientY, this.camera);
    this.dragStart = null;

    // Użycie uzbrojonej zdolności (z automatycznym podejściem pendingCast gdy poza zasięgiem)
    if (this.armedAbility) {
      const caster = this.state.party.find((m) => m.id === this.armedAbility!.memberId);
      const ab = ABILITIES[this.armedAbility.abilityId];
      if (caster && ab) {
        const tryCastOrWalk = (tx: number, ty: number, targetId?: string) => {
          if (ab.range <= 0 || dist(caster.x, caster.y, tx, ty) <= ab.range + 0.35) {
            this.castAbility(caster, ab, tx, ty, targetId);
          } else {
            this.pendingCast = { memberId: caster.id, abilityId: ab.id, tx, ty, targetId };
            this.armedAbility = null;
            caster.path = findPath(this.currentZone, caster.x, caster.y, tx, ty, this.blocked);
            this.callbacks.onToast(`${caster.name} podchodzi bliżej, by rzucić ${ab.name}...`);
            this.callbacks.onHudUpdate();
          }
        };
        if (ab.targetType === 'enemy') {
          const en = this.findEnemyAt(tile.x, tile.y);
          if (en) {
            tryCastOrWalk(en.x, en.y, en.id);
            return;
          }
        } else if (ab.targetType === 'ally') {
          const al = this.state.party.find((m) => dist(m.x, m.y, tile.x, tile.y) < 1.2);
          if (al) {
            tryCastOrWalk(al.x, al.y, al.id);
            return;
          }
        } else if (ab.targetType === 'aoe_enemy') {
          tryCastOrWalk(tile.x, tile.y);
          return;
        }
      }
      this.armedAbility = null;
      this.callbacks.onHudUpdate();
      return;
    }

    // Sprawdź kliknięcie w członka drużyny
    const clickedMember = this.state.party.find((m) => dist(m.x, m.y, tile.x, tile.y) < 0.85);
    if (clickedMember) {
      this.state.selectedMemberIds = [clickedMember.id];
      this.audio.playUiSfx('select_member');
      this.memberSpeak(clickedMember, 'select', true);
      this.callbacks.onHudUpdate();
      return;
    }

    this.issueMoveOrInteract(tile.x, tile.y);
  };

  private findEnemyAt(tx: number, ty: number): EnemyData | undefined {
    if (!this.state) return undefined;
    return this.currentZone.enemies.find((e) => isHostileToParty(e, this.state!.flags) && dist(e.x, e.y, tx, ty) < 1.15);
  }

  public issueMoveOrInteract(tx: number, ty: number): void {
    if (!this.state) return;
    const z = this.currentZone;
    const selected = this.state.party.filter((m) => this.state!.selectedMemberIds.includes(m.id) && m.alive);
    if (selected.length === 0) return;

    // 1. Atak na wroga
    const enemy = this.findEnemyAt(tx, ty);
    if (enemy) {
      for (const m of selected) {
        m.targetEntityId = enemy.id;
        m.targetKind = 'enemy';
        m.path = findPath(z, m.x, m.y, enemy.x, enemy.y, this.blocked);
      }
      this.audio.playUiSfx('click');
      this.memberSpeak(selected[0], 'attack', false);
      return;
    }

    // 1b. Podejście i rozbrajanie wykrytej pułapki
    const trap = (z.traps ?? []).find((tr) => tr.detected && !tr.disarmed && !tr.triggered && dist(tr.x, tr.y, tx, ty) < 1.05);
    if (trap) {
      const lead = selected[0];
      if (dist(lead.x, lead.y, trap.x, trap.y) <= 2.2) {
        this.disarmTrap(trap);
      } else {
        lead.targetEntityId = trap.id;
        lead.targetKind = 'trap';
        lead.path = findPath(z, lead.x, lead.y, trap.x, trap.y, this.blocked);
      }
      return;
    }

    // 2. Rozmowa z NPC
    const npc = this.getVisibleNpcs().find((n) => dist(n.x, n.y, tx, ty) < 1.1);
    if (npc) {
      const lead = selected[0];
      lead.targetEntityId = npc.id;
      lead.targetKind = 'npc';
      lead.path = findPath(z, lead.x, lead.y, npc.x, npc.y, this.blocked);
      if (dist(lead.x, lead.y, npc.x, npc.y) <= 2.3) {
        lead.targetEntityId = null;
        this.startDialogueWithNpc(npc);
      }
      return;
    }

    // 3. Pojemnik / zioła / skrzynia
    const cont = z.containers.find((c) => !c.opened && dist(c.x, c.y, tx, ty) < 1.1);
    if (cont) {
      const lead = selected[0];
      lead.targetEntityId = cont.id;
      lead.targetKind = 'container';
      lead.path = findPath(z, lead.x, lead.y, cont.x, cont.y, this.blocked);
      if (dist(lead.x, lead.y, cont.x, cont.y) <= 2.1) {
        lead.targetEntityId = null;
        this.openContainer(cont);
      }
      return;
    }

    // 4. Portal wyjścia ze strefy
    const portal = z.portals.find((p) => dist(p.x, p.y, tx, ty) < 1.45);
    if (portal) {
      const lead = selected[0];
      lead.targetEntityId = portal.id;
      lead.targetKind = 'portal';
      lead.path = findPath(z, lead.x, lead.y, portal.x, portal.y, this.blocked);
      return;
    }

    // 4b. Interaktywny obiekt świata (Znicz, posągi, studnia, ognisko, kowadło...)
    const prop = z.props.find((p) => p.interactable && dist(p.x, p.y, tx, ty) < 1.15);
    if (prop) {
      const lead = selected[0];
      if (dist(lead.x, lead.y, prop.x, prop.y) <= 2.8) {
        this.interactWithProp(prop);
      } else {
        this.propTargetId = prop.id;
        lead.targetEntityId = null;
        lead.targetKind = null;
        lead.path = findPath(z, lead.x, lead.y, prop.x, prop.y, this.blocked);
      }
      return;
    }

    // 5. Zwykły ruch w szyku
    const offsets = getFormationOffsets(this.state.formation, selected.length);
    selected.forEach((m, i) => {
      m.targetEntityId = null;
      m.targetKind = null;
      const gx = tx + (offsets[i]?.x ?? 0);
      const gy = ty + (offsets[i]?.y ?? 0);
      m.path = findPath(z, m.x, m.y, gx, gy, this.blocked);
    });
    this.moveRipple = { x: tx, y: ty, age: 0 };
    const tileType = z.tiles[Math.round(ty)]?.[Math.round(tx)] ?? 'dirt';
    this.audio.playFootstep(tileType, this.getPan(tx, ty));
    this.memberSpeak(selected[0], 'move', false);
  }

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    this.camera.zoom = clamp(this.camera.zoom + (e.deltaY < 0 ? 0.1 : -0.1), 0.72, 1.55);
  };

  private isAnyModalOpen(): boolean {
    if (this.activeDialogue || this.activeShopNpcId) return true;
    const ids = ['modal-dialogue', 'modal-panel', 'modal-epilogue'];
    return ids.some((id) => (document.querySelector(`#${id}`) as HTMLDialogElement | null)?.open);
  }

  public holdPosition(): void {
    if (!this.state) return;
    this.pendingCast = null;
    for (const m of this.state.party) {
      m.path = [];
      m.targetEntityId = null;
      m.targetKind = null;
    }
    this.audio.playUiSfx('click');
    this.callbacks.onToast('Drużyna wstrzymała ruch (H).');
    this.callbacks.onHudUpdate();
  }

  public attackNearestAll(): void {
    if (!this.state) return;
    const lead = this.state.party.find((m) => m.alive);
    if (!lead) return;
    const enemy = this.currentZone.enemies
      .filter((e) => isHostileToParty(e, this.state!.flags) && this.visible.has(`${Math.round(e.x)},${Math.round(e.y)}`))
      .sort((a, b) => dist(lead.x, lead.y, a.x, a.y) - dist(lead.x, lead.y, b.x, b.y))[0];
    if (!enemy) {
      this.callbacks.onToast('Brak widocznego wroga w zasięgu.');
      return;
    }
    this.state.selectedMemberIds = this.state.party.filter((m) => m.alive).map((m) => m.id);
    for (const m of this.state.party) {
      if (!m.alive) continue;
      m.targetEntityId = enemy.id;
      m.targetKind = 'enemy';
      m.path = findPath(this.currentZone, m.x, m.y, enemy.x, enemy.y, this.blocked);
    }
    this.audio.playUiSfx('click');
    this.memberSpeak(lead, 'attack', false);
    this.callbacks.onToast(`Atak całej drużyny na: ${enemy.name}!`);
    this.callbacks.onHudUpdate();
  }

  public updateKeybind(action: KeyAction, code: string): void {
    this.keybinds = setKeybind(this.keybinds, action, code);
    saveKeybinds(this.keybinds);
    this.callbacks.onHudUpdate();
  }

  public resetAllKeybinds(): void {
    this.keybinds = resetKeybinds();
    this.callbacks.onHudUpdate();
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    // Nie przechwytuj klawiszy, gdy użytkownik pisze w polu input lub nagrywa skrót
    if (this.capturingKeybind) return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    this.keys.add(e.code);

    if (!this.state) return;

    if (e.code === 'Escape') {
      if (this.armedAbility || this.pendingCast) {
        this.armedAbility = null;
        this.pendingCast = null;
        this.callbacks.onHudUpdate();
      }
      return;
    }
    if (this.isAnyModalOpen()) return;

    const kb = this.keybinds;
    if (e.code === kb.highlight) {
      e.preventDefault();
      this.highlightAll = true;
      return;
    }
    if (e.code === kb.pause) {
      e.preventDefault();
      this.togglePause();
      return;
    }
    if (e.code === kb.attackAll && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      this.attackNearestAll();
      return;
    }
    if (e.code === kb.hold) {
      this.holdPosition();
      return;
    }
    if (e.code === kb.inventory) this.callbacks.onOpenPanel('inventory');
    if (e.code === kb.crafting) this.callbacks.onOpenPanel('crafting');
    if (e.code === kb.quickHeal) this.useQuickSlot('heal');
    if (e.code === kb.quickBuff) this.useQuickSlot('buff');
    if (e.code === kb.interact) this.quickInteractNearest();
    if (e.code === kb.journal) this.callbacks.onOpenPanel('journal');
    if (e.code === kb.character) this.callbacks.onOpenPanel('character');
    if (e.code === kb.worldmap) this.callbacks.onOpenPanel('worldmap');
    if (e.code === kb.codex) this.callbacks.onOpenPanel('codex');
    if (e.code === kb.camp) this.restAtCamp();
    if (e.code === kb.centerCamera) this.centerCameraOnParty();
    if (e.code === 'Digit0') {
      this.state.selectedMemberIds = this.state.party.map((m) => m.id);
      this.callbacks.onHudUpdate();
    }
    if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
      const idx = Number(e.code.replace('Digit', '')) - 1;
      const m = this.state.party[idx];
      if (m) {
        this.state.selectedMemberIds = [m.id];
        this.callbacks.onHudUpdate();
      }
    }
    if (e.code === kb.quickSave) {
      e.preventDefault();
      this.saveCurrentZoneRuntime();
      if (saveGame('quick', this.state, `Szybki zapis — ${this.currentZone.name}`)) {
        this.callbacks.onToast(`Zapisano stan gry (${e.code}).`);
        this.audio.playSfx('amber');
      }
    }
    if (e.code === kb.menu) {
      e.preventDefault();
      this.callbacks.onOpenPanel('menu');
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    if (e.code === this.keybinds.highlight) {
      this.highlightAll = false;
    }
  };
}

// ============================================================
// WROTA NAWII: Pieśń Popiołu i Bursztynu
// Główne typy i kontrakty danych (TypeScript strict)
// ============================================================

export type StatKey = 'str' | 'dex' | 'con' | 'wis' | 'int' | 'cha';

export interface Stats {
  str: number; // Siła
  dex: number; // Zręczność
  con: number; // Budowa
  wis: number; // Mądrość
  int: number; // Rozum
  cha: number; // Charyzma / Cześć
}

export type ArchetypeId = 'druzynnik' | 'zerca' | 'tropiciel' | 'wiedzma';
export type DeityId = 'perun' | 'weles' | 'mokosz' | 'swarozyc';
export type ZoneId =
  | 'osada'
  | 'gaj'
  | 'brod'
  | 'szlak'
  | 'dymarki'
  | 'kurhany'
  | 'karczma'
  | 'leze'
  | 'podziemia'
  | 'ujscie'
  | 'baltyk'
  | 'piwnica_karczmy'
  | 'chata_ziemowita'
  | 'kuznia_wnetrze'
  | 'piwnica_kuzni'
  | 'chata_jagny'
  | 'karczma_szlak'
  | 'piwnica_szlaku'
  | 'karczma_ujscie';

export type FactionId = 'wiszno' | 'duchy' | 'szlak' | 'lugiowie';

export interface AchievementDef {
  id: string;
  name: string;
  icon: string;
  desc: string;
}
export type FormationId = 'wedge' | 'line' | 'circle' | 'flank';
export type PartyAIMode = 'aggressive' | 'defensive' | 'manual';
export type TimeOfDayPhase = 'morning' | 'noon' | 'dusk' | 'night';

export type ItemSlot = 'weapon' | 'offhand' | 'armor' | 'amulet' | 'ring';
export type ItemCategory =
  | 'weapon'
  | 'offhand'
  | 'armor'
  | 'amulet'
  | 'ring'
  | 'consumable'
  | 'quest'
  | 'material';

export type WeaponKind = 'sword' | 'axe' | 'spear' | 'staff' | 'bow' | 'dagger';

export interface ItemEffect {
  healHp?: number;
  restoreCharges?: boolean;
  buffStatus?: StatusEffectType;
  buffDuration?: number;
  cureStatus?: StatusEffectType[];
  xpBonus?: number;
  description?: string;
}

export interface Item {
  id: string;
  name: string;
  category: ItemCategory;
  slot?: ItemSlot;
  weaponKind?: WeaponKind;
  description: string;
  value: number; // wartość w bursztynach (waluta główna)
  damageMin?: number;
  damageMax?: number;
  range?: number; // zasięg w kafelkach (<=1.8 walka wręcz)
  attackSpeed?: number; // sekundy między ciosami
  armor?: number;
  hitBonus?: number;
  statBonus?: Partial<Stats>;
  maxHpBonus?: number;
  rarity: 'common' | 'fine' | 'sacred' | 'relic';
  icon: string; // klucz rysowania ikony SVG
  questItem?: boolean;
  stackable?: boolean;
  effect?: ItemEffect;
}

export interface InventoryEntry {
  itemId: string;
  qty: number;
}

export type StatusEffectType =
  | 'bleed'
  | 'poison'
  | 'stun'
  | 'slow'
  | 'fear'
  | 'perun_blessing'
  | 'mokosz_shield'
  | 'regen'
  | 'swarozyc_fire'
  | 'sharpened'
  | 'poison_blade';

export interface ActiveStatus {
  type: StatusEffectType;
  remaining: number; // sekundy
  power: number;
  sourceId?: string;
}

export type AbilityTargetType = 'enemy' | 'ally' | 'self' | 'aoe_enemy' | 'aoe_ally';

export interface Ability {
  id: string;
  name: string;
  description: string;
  icon: string;
  archetype?: ArchetypeId;
  deity?: DeityId;
  targetType: AbilityTargetType;
  range: number;
  aoeRadius?: number;
  cooldown: number; // sekundy
  maxCharges: number; // ładunki odnawiane przy Obozowisku
  damageMin?: number;
  damageMax?: number;
  healMin?: number;
  healMax?: number;
  applyStatus?: StatusEffectType;
  statusDuration?: number;
  statusPower?: number;
  removeNegative?: boolean;
  sound: 'thunder' | 'spirit' | 'water' | 'fire' | 'slash' | 'arrow' | 'horn' | 'heal';
  color: string;
}

export interface EquipmentState {
  weapon: string | null;
  offhand: string | null;
  armor: string | null;
  amulet: string | null;
  ring: string | null;
}

export interface PartyMember {
  id: string;
  isPlayer: boolean;
  name: string;
  title: string;
  portraitId: string;
  archetype: ArchetypeId;
  deity: DeityId;
  level: number;
  xp: number;
  xpToNext: number;
  statPoints: number;
  talentPoints?: number;
  talents?: string[];
  stats: Stats;
  hp: number;
  maxHp: number;
  baseArmor: number;
  equipment: EquipmentState;
  weaponRune?: 'perun' | 'swarozyc' | 'weles' | null;
  abilities: string[];
  charges: Record<string, number>;
  cooldowns: Record<string, number>;
  statuses: ActiveStatus[];
  // Pozycja w świecie
  x: number;
  y: number;
  facing: number; // radiany
  path: GridPoint[];
  targetEntityId: string | null;
  targetKind: 'enemy' | 'npc' | 'container' | 'portal' | 'trap' | null;
  attackTimer: number;
  animTime: number;
  attackAnim: number;
  hurtFlash: number;
  castAnim: number;
  isMoving: boolean;
  alive: boolean;
  personalFlag?: string;
}

export interface ArchetypeDef {
  id: ArchetypeId;
  name: string;
  shortDesc: string;
  lore: string;
  primaryStat: StatKey;
  baseHp: number;
  hpPerLevel: number;
  baseArmor: number;
  baseStats: Stats;
  startingEquipment: EquipmentState;
  startingItems: InventoryEntry[];
  abilities: string[];
  spriteColor: string;
  accentColor: string;
}

export interface DeityDef {
  id: DeityId;
  name: string;
  domain: string;
  bonusDesc: string;
  statBonus: Partial<Stats>;
  startingAbility: string;
  color: string;
  symbol: string;
}

export interface CompanionTemplate {
  id: string;
  name: string;
  title: string;
  portraitId: string;
  archetype: ArchetypeId;
  deity: DeityId;
  level: number;
  stats: Stats;
  hp: number;
  baseArmor: number;
  equipment: EquipmentState;
  weaponRune?: 'perun' | 'swarozyc' | 'weles' | null;
  abilities: string[];
  bio: string;
  recruitmentFlag: string;
  personalQuestId: string;
  spriteColor: string;
  accentColor: string;
}

export interface GridPoint {
  x: number;
  y: number;
}

export type TileType =
  | 'grass'
  | 'dirt'
  | 'mud'
  | 'water_shallow'
  | 'water_deep'
  | 'stone_road'
  | 'moss'
  | 'village_floor'
  | 'bridge'
  | 'wheat'
  | 'ash'
  | 'sand';

export type PropType =
  | 'hut'
  | 'dugout'
  | 'palisade'
  | 'gate'
  | 'watchtower'
  | 'totem_perun'
  | 'totem_weles'
  | 'totem_mokosz'
  | 'znicz'
  | 'dymarka'
  | 'mielerz'
  | 'oak'
  | 'birch'
  | 'pine'
  | 'willow'
  | 'dead_tree'
  | 'reeds'
  | 'boat'
  | 'merchant_tent'
  | 'amphora'
  | 'menhir'
  | 'kurhan'
  | 'well'
  | 'anvil'
  | 'barricade'
  | 'bush'
  | 'flowers'
  | 'rock'
  | 'campfire'
  | 'herb_patch'
  | 'chest'
  | 'barrel'
  | 'torch'
  | 'banner'
  | 'fence'
  | 'signpost'
  | 'log_pile'
  | 'skull_pile'
  | 'shipwreck';

export type PropInteractionKind =
  | 'znicz'
  | 'shrine_perun'
  | 'shrine_weles'
  | 'shrine_mokosz'
  | 'well'
  | 'campfire'
  | 'anvil'
  | 'dymarka'
  | 'signpost'
  | 'menhir'
  | 'kurhan'
  | 'boat'
  | 'rune_puzzle'
  | 'shipwreck';

export interface PropData {
  id: string;
  type: PropType;
  x: number;
  y: number;
  scale?: number;
  blocks?: boolean;
  label?: string;
  glow?: string;
  variant?: number;
  interactable?: boolean;
  interactionKind?: PropInteractionKind;
}

export interface ContainerData {
  id: string;
  name: string;
  x: number;
  y: number;
  propType: 'chest' | 'barrel' | 'herb_patch' | 'amphora' | 'skull_pile';
  items: InventoryEntry[];
  amber?: number;
  denars?: number;
  opened: boolean;
  reqFlag?: string;
  grantFlag?: string;
  respawn?: boolean;
  codexId?: string;
}

export interface PortalData {
  id: string;
  label: string;
  x: number;
  y: number;
  targetZone: ZoneId;
  targetX: number;
  targetY: number;
  reqFlag?: string;
  lockedMessage?: string;
}

export type NpcRole =
  | 'leader'
  | 'priest'
  | 'smith'
  | 'merchant'
  | 'healer'
  | 'bard'
  | 'guard'
  | 'villager'
  | 'fisher'
  | 'smelter'
  | 'woodcutter'
  | 'spirit'
  | 'companion'
  | 'traveler';

export interface NpcData {
  id: string;
  name: string;
  title: string;
  role: NpcRole;
  portraitId: string;
  dialogueId: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  facing?: number;
  patrol?: GridPoint[];
  patrolIndex?: number;
  waitTimer?: number;
  walkSpeed?: number;
  spriteColor: string;
  accentColor: string;
  isPasserby?: boolean; // przechodzień biorący udział w rozmowach ambientowych
  merchantItems?: string[]; // oferta handlowa
  questMarkerFor?: string[]; // ID zadań, które ta postać zleca / kończy
  hiddenIfFlag?: string;
  visibleIfFlag?: string;
  barkGroup?: string; // klucz grupy kwestii jednorazowych
  animTime?: number;
  isMoving?: boolean;
}

export type EnemyKind =
  | 'wolf'
  | 'bandit'
  | 'bandit_archer'
  | 'utopiec'
  | 'rusalka'
  | 'leszy'
  | 'poludnica'
  | 'strzyga'
  | 'draugr'
  | 'bies'
  | 'zlowieslaw'
  | 'shaman'
  | 'boar'
  | 'morski_duch';

export interface EnemyData {
  id: string;
  templateId: string;
  name: string;
  kind: EnemyKind;
  level: number;
  hp: number;
  maxHp: number;
  armor: number;
  hitBonus: number;
  damageMin: number;
  damageMax: number;
  range: number;
  attackSpeed: number;
  moveSpeed: number;
  aggroRange: number;
  xpReward: number;
  amberDrop: [number, number];
  denarDrop: [number, number];
  loot: { itemId: string; chance: number; qty?: number }[];
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  facing: number;
  alive: boolean;
  isBoss?: boolean;
  specialAbility?: string;
  specialCooldown?: number;
  specialTimer?: number;
  specialAbilityTimer?: number;
  enraged?: boolean;
  attackTimer: number;
  statuses: ActiveStatus[];
  animTime: number;
  attackAnim: number;
  hurtFlash: number;
  deathAnim?: number;
  isMoving: boolean;
  neutralIfFlag?: string; // np. jeśli gracz zawarł pokój z Leszym lub Rusałką
  hiddenIfFlag?: string;
  onKillFlag?: string;
  codexId?: string;
  path?: GridPoint[];
}

export type MusicTheme =
  | 'title'
  | 'osada'
  | 'gaj'
  | 'brod'
  | 'szlak'
  | 'dymarki'
  | 'kurhany'
  | 'karczma'
  | 'podziemia'
  | 'baltyk'
  | 'combat'
  | 'combat_boss';

export type WeatherType = 'clear' | 'fog' | 'rain' | 'storm';

export interface TrapData {
  id: string;
  name: string;
  kind: 'snare' | 'spikes' | 'nawia_rune';
  x: number;
  y: number;
  damage: number;
  status?: StatusEffectType;
  detectDc: number;
  detected: boolean;
  disarmed: boolean;
  triggered: boolean;
}

export interface WildlifeEntity {
  id: string;
  kind: 'chicken' | 'dog' | 'deer' | 'crow' | 'dragonfly' | 'seagull';
  x: number;
  y: number;
  vx: number;
  vy: number;
  homeX: number;
  homeY: number;
  phase: number;
  waitTimer: number;
}

export interface LightningBolt {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  color: string;
}

export interface CraftingRecipe {
  id: string;
  name: string;
  category: 'herbalism' | 'smithing' | 'talisman';
  description: string;
  outputItemId: string;
  outputQty: number;
  ingredients: { itemId: string; qty: number }[];
  amberCost?: number;
  minStat?: { stat: StatKey; min: number };
}

export interface TalentDef {
  id: string;
  name: string;
  icon: string;
  desc: string;
}

export interface RoadEncounterChoice {
  text: string;
  tag?: string;
  condition?: DialogueCondition;
  outcomeText: string;
  effects?: DialogueEffect & { damageParty?: number };
}

export interface RoadEncounter {
  id: string;
  title: string;
  icon: string;
  description: string;
  choices: RoadEncounterChoice[];
}

export interface HoverTarget {
  kind: 'merchant' | 'npc' | 'companion' | 'enemy' | 'boss' | 'container' | 'prop' | 'portal' | 'trap';
  id: string;
  name: string;
  subtitle: string;
  hint: string;
  hp?: number;
  maxHp?: number;
  level?: number;
  screenX: number;
  screenY: number;
  threat?: string;
}

export interface ContextMenuAction {
  label: string;
  icon: string;
  action: () => void;
  accent?: 'gold' | 'red' | 'blue' | 'green';
}

export interface Decal {
  x: number;
  y: number;
  kind: 'blood' | 'scorch' | 'rune' | 'footprint' | 'water_ripple';
  age: number;
  maxAge: number;
  size: number;
  color?: string;
  angle?: number;
}

export interface SlashArc {
  x: number;
  y: number;
  angle: number;
  color: string;
  age: number;
  maxAge: number;
  radius: number;
}

export interface ZoneData {
  id: ZoneId;
  name: string;
  subtitle: string;
  description: string;
  width: number;
  height: number;
  music: MusicTheme;
  ambient: 'village' | 'forest' | 'river' | 'road' | 'forge' | 'barrows' | 'sea';
  safeCamp: boolean;
  isInterior?: boolean;
  traps?: TrapData[];
  worldMapPos: { x: number; y: number }; // procentowe położenie na mapie świata
  spawnX: number;
  spawnY: number;
  defaultTile: TileType;
  tiles: TileType[][];
  props: PropData[];
  containers: ContainerData[];
  portals: PortalData[];
  npcs: NpcData[];
  enemies: EnemyData[];
  ambientTint: string;
  fogBase: number; // 0..1 gęstość mgły atmosferycznej
  particleType: 'none' | 'leaves' | 'fireflies' | 'embers' | 'mist' | 'wisps';
  discoveryCodexId?: string;
  unlockedByDefault?: boolean;
  unlockFlag?: string;
}

export type QuestMarkerType = '!' | 'turnin' | '?';

export interface QuestStage {
  id: string;
  text: string;
  objectiveHint?: string;
  targetZone?: ZoneId;
  completed?: boolean;
}

export interface Quest {
  id: string;
  title: string;
  type: 'main' | 'side' | 'companion';
  giver: string;
  zone: ZoneId;
  summary: string;
  stages: QuestStage[];
  xpReward: number;
  amberReward: number;
  denarReward?: number;
  itemReward?: string;
}

export interface QuestState {
  status: 'inactive' | 'active' | 'completed' | 'failed';
  stageIndex: number;
  journal: string[];
  outcome?: string;
}

export interface DialogueCondition {
  flag?: string;
  notFlag?: string;
  anyFlags?: string[];
  questStatus?: { id: string; status: 'inactive' | 'active' | 'completed' | 'failed' };
  questStage?: { id: string; min?: number; max?: number; eq?: number };
  hasItem?: { id: string; qty?: number };
  hasAmber?: number;
  hasDenars?: number;
  statCheck?: { stat: StatKey; min: number };
  deity?: DeityId;
  archetype?: ArchetypeId;
  reputationMin?: number;
  hasCompanion?: string;
  notHasCompanion?: string;
}

export interface DialogueEffect {
  setFlag?: string | string[];
  clearFlag?: string | string[];
  startQuest?: string;
  advanceQuest?: { id: string; stageIndex: number; log?: string };
  completeQuest?: { id: string; outcome: string; xp?: number; amber?: number; denars?: number; item?: string };
  failQuest?: { id: string; outcome: string };
  giveItem?: { id: string; qty?: number };
  takeItem?: { id: string; qty?: number };
  giveAmber?: number;
  takeAmber?: number;
  giveDenars?: number;
  takeDenars?: number;
  giveXp?: number;
  changeReputation?: number;
  healParty?: boolean;
  recruitCompanion?: string;
  openShop?: string; // npcId
  triggerCombat?: string[]; // enemy template IDs lub konkretne enemy ID w bieżącej strefie
  makeEnemiesHostile?: string[]; // enemy IDs
  unlockZone?: ZoneId;
  travelToZone?: { zone: ZoneId; x: number; y: number };
  unlockCodex?: string;
  triggerEpilogue?: string; // ID zakończenia
  changeFaction?: { faction: FactionId; delta: number };
  changeTrust?: { companionId: string; delta: number };
  grantAbility?: { companionId: string; abilityId: string };
  sound?: 'quest' | 'amber' | 'heal' | 'horn' | 'thunder' | 'spirit';
}

export interface DialogueChoice {
  text: string;
  next: string | null; // null zamyka dialog
  condition?: DialogueCondition;
  showIfLocked?: boolean;
  tag?: string; // np. "[Mądrość 13+]", "[Wyznawca Peruna]", "[Handel]"
  effects?: DialogueEffect;
}

export interface DialogueInterjection {
  companionId: string;
  text: string;
  condition?: DialogueCondition;
}

export interface DialogueNode {
  id: string;
  speaker?: string;
  portraitId?: string;
  text: string;
  voiceClipId?: string;
  interjection?: DialogueInterjection;
  onEnter?: DialogueEffect;
  choices: DialogueChoice[];
}

export interface DialogueTree {
  id: string;
  startNode: string;
  /** Warunkowe nadpisanie węzła startowego (sprawdzane od góry do dołu) */
  entryRules?: { condition: DialogueCondition; node: string }[];
  nodes: Record<string, DialogueNode>;
}

export interface AmbientLine {
  speakerRole: NpcRole | 'any' | string; // konkretne npcId lub rola
  text: string;
  delay: number; // sekundy po poprzedniej linii
}

export interface AmbientConversation {
  id: string;
  zones: ZoneId[];
  requireFlag?: string;
  forbidFlag?: string;
  timeOfDay?: TimeOfDayPhase[];
  lines: AmbientLine[];
}

export interface AmbientBark {
  id: string;
  group: string; // odpowiada npc.barkGroup lub roli
  text: string;
  requireFlag?: string;
  forbidFlag?: string;
  timeOfDay?: TimeOfDayPhase[];
}

export interface CompanionBanter {
  id: string;
  zones?: ZoneId[];
  companions: string[]; // wymagani towarzysze (lub 'player')
  lines: { speakerId: string; text: string; delay: number }[];
}

export interface CodexEntry {
  id: string;
  category: 'bostwa' | 'bestie' | 'swiat' | 'rzemioslo';
  title: string;
  subtitle: string;
  content: string;
  unlockedByDefault?: boolean;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  age: number;
  maxAge: number;
  size?: number;
}

export interface SpeechBubble {
  entityId: string;
  speakerName: string;
  text: string;
  remaining: number;
  duration: number;
  isAmbient?: boolean;
  isCompanion?: boolean;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  targetId: string;
  targetIsEnemy: boolean;
  speed: number;
  progress: number;
  kind: 'arrow' | 'spear' | 'lightning' | 'fire' | 'spirit' | 'water';
  color: string;
  damage: number;
  damageMin?: number;
  damageMax?: number;
  critThreshold?: number;
  sourceName?: string;
  poisonBlade?: boolean;
  isSacred?: boolean;
  hitBonus: number;
  sourceId: string;
  applyStatus?: StatusEffectType;
  statusDuration?: number;
  statusPower?: number;
}

export interface PendingCast {
  memberId: string;
  abilityId: string;
  tx: number;
  ty: number;
  targetId?: string;
}

export interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  alpha: number;
  age: number;
  maxAge: number;
  kind: 'spark' | 'smoke' | 'leaf' | 'firefly' | 'wisp' | 'ring' | 'blood' | 'mist' | 'hit';
}

export interface LogMessage {
  id: number;
  time: string;
  text: string;
  kind: 'system' | 'combat' | 'dialogue' | 'ambient' | 'quest' | 'loot' | 'lore';
}

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  ambientVolume: number;
  muted: boolean;
  autoPauseEnemy: boolean;
  autoPauseLowHp: boolean;
  showAmbientLog: boolean;
  voiceEnabled?: boolean;
  combatDifficulty: 'story' | 'normal' | 'hard';
}

export interface ZoneRuntimeState {
  enemies: EnemyData[];
  containers: ContainerData[];
  npcs: NpcData[];
  traps?: TrapData[];
  explored: string[]; // spakowane współrzędne "x,y" dla mgły wojny
}

export interface GameState {
  version: string;
  slotLabel?: string;
  savedAt?: number;
  currentZone: ZoneId;
  party: PartyMember[];
  selectedMemberIds: string[];
  inventory: InventoryEntry[];
  amber: number; // bursztyny — główna waluta plemienna
  denars: number; // rzymskie denary — waluta kupiecka
  reputation: number; // Cześć (-100 .. +100)
  factions?: Record<FactionId, number>;
  companionTrust?: Record<string, number>;
  unlockedAchievements?: string[];
  bestiaryKills?: Record<string, number>;
  gameMinutes: number; // czas gry w minutach od początku (np. 480 = 08:00)
  dayCount: number;
  formation: FormationId;
  aiMode: PartyAIMode;
  flags: Record<string, boolean>;
  quests: Record<string, QuestState>;
  trackedQuestId?: string | null;
  unlockedZones: ZoneId[];
  unlockedCodex: string[];
  zones: Partial<Record<ZoneId, ZoneRuntimeState>>;
  log: LogMessage[];
  seenAmbientIds: string[];
  seenBanterIds: string[];
  seenChapters?: string[];
  seenZoneIntros?: ZoneId[];
  endingId?: string | null;
  playTimeSeconds: number;
}

export interface SaveSlotMeta {
  slotKey: string;
  label: string;
  playerName: string;
  zoneName: string;
  level: number;
  dayCount: number;
  savedAt: number;
  isAuto?: boolean;
  isQuick?: boolean;
}

export type PanelTab =
  | 'inventory'
  | 'crafting'
  | 'shop'
  | 'journal'
  | 'character'
  | 'codex'
  | 'worldmap'
  | 'stories'
  | 'keybinds'
  | 'menu'
  | 'help';

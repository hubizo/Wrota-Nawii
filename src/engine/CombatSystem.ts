import { getItem } from '../data/items';
import { getActiveItemSets } from '../data/sets';
import type {
  ActiveStatus,
  EnemyData,
  EnemyKind,
  PartyMember,
  StatKey,
  Stats,
  StatusEffectType,
  TimeOfDayPhase,
  WeatherType,
} from '../types/game';

const SACRED_WEAPONS = new Set([
  'wlocznia_swaroga',
  'topor_swaroga',
  'miecz_ksiecia',
  'kostur_gromu',
  'trojzab_baltyku',
]);

export function getEffectiveStats(m: PartyMember): Stats {
  const out: Stats = { ...m.stats };
  for (const id of Object.values(m.equipment)) {
    const it = getItem(id);
    if (it?.statBonus) {
      for (const [k, v] of Object.entries(it.statBonus)) {
        const key = k as keyof Stats;
        out[key] += v ?? 0;
      }
    }
  }
  for (const set of getActiveItemSets(m)) {
    if (set.def.statBonus) {
      for (const [k, v] of Object.entries(set.def.statBonus)) {
        out[k as keyof Stats] += v ?? 0;
      }
    }
  }
  if (m.weaponRune === 'weles') out.wis += 2;
  return out;
}

export function getEffectiveMaxHp(m: PartyMember): number {
  let bonus = (m.talents ?? []).includes('twarda_skora') ? 12 : 0;
  for (const id of Object.values(m.equipment)) {
    const it = getItem(id);
    if (it?.maxHpBonus) bonus += it.maxHpBonus;
  }
  for (const set of getActiveItemSets(m)) {
    if (set.def.maxHpBonus) bonus += set.def.maxHpBonus;
  }
  if (m.weaponRune === 'weles') bonus += 8;
  const conMod = Math.floor((getEffectiveStats(m).con - 10) / 2);
  return Math.max(16, m.maxHp + bonus + conMod * m.level);
}

export function getEffectiveArmor(m: PartyMember): number {
  const stats = getEffectiveStats(m);
  let ac = m.baseArmor + Math.floor((stats.dex - 10) / 2);
  if ((m.talents ?? []).includes('mistrz_tarczy')) ac += 2;
  for (const id of Object.values(m.equipment)) {
    const it = getItem(id);
    if (it?.armor) ac += it.armor;
  }
  for (const set of getActiveItemSets(m)) {
    if (set.def.armorBonus) ac += set.def.armorBonus;
  }
  for (const s of m.statuses) {
    if (s.type === 'mokosz_shield') ac += s.power;
    if (s.type === 'perun_blessing') ac += 1;
    if (s.type === 'fear') ac -= 2;
  }
  return ac;
}

export function getDamageReduction(m: PartyMember): number {
  const armorItem = getItem(m.equipment.armor)?.armor ?? 0;
  const offhandItem = getItem(m.equipment.offhand)?.armor ?? 0;
  const eqArmor = armorItem + offhandItem;
  const shieldTalent = (m.talents ?? []).includes('mistrz_tarczy') ? 1 : 0;
  const mokoszBonus = m.statuses.some((s) => s.type === 'mokosz_shield') ? 2 : 0;
  return Math.floor(eqArmor / 3) + shieldTalent + mokoszBonus;
}

export function getWeaponInfo(m: PartyMember): {
  damageMin: number;
  damageMax: number;
  range: number;
  attackSpeed: number;
  hitBonus: number;
  isRanged: boolean;
  critThreshold: number;
  isSacred: boolean;
} {
  const stats = getEffectiveStats(m);
  const w = getItem(m.equipment.weapon);
  const isRanged = w?.weaponKind === 'bow';
  const statBonus = isRanged ? Math.floor((stats.dex - 10) / 2) : Math.floor((stats.str - 10) / 2);
  const talents = m.talents ?? [];
  const blessing = m.statuses.some((s) => s.type === 'perun_blessing') ? 2 : 0;
  const sharpened = !isRanged && m.statuses.some((s) => s.type === 'sharpened') ? 2 : 0;
  const heavyHand = !isRanged && talents.includes('ciezka_reka') ? 2 : 0;
  const eagleEye = talents.includes('sokole_oko');
  const fear = m.statuses.some((s) => s.type === 'fear') ? -2 : 0;
  const activeSets = getActiveItemSets(m);
  const setDmg = activeSets.reduce((acc, s) => acc + (s.def.damageBonus ?? 0), 0);
  const setHit = activeSets.reduce((acc, s) => acc + (s.def.hitBonus ?? 0), 0);
  const setCrit = activeSets.reduce((acc, s) => acc + (s.def.critShift ?? 0), 0);
  const runeDmg = m.weaponRune === 'perun' ? 2 : m.weaponRune === 'swarozyc' ? 1 : 0;
  const runeHit = m.weaponRune === 'perun' ? 1 : 0;
  const critThreshold = Math.max(17, (talents.includes('oko_tropiciela') ? 19 : 20) - setCrit);
  const isSacred =
    m.weaponRune === 'swarozyc' ||
    (!!w && (SACRED_WEAPONS.has(w.id) || w.rarity === 'relic' || w.rarity === 'sacred'));

  return {
    damageMin: Math.max(2, (w?.damageMin ?? 2) + Math.max(0, statBonus) + blessing + sharpened + heavyHand + setDmg + runeDmg),
    damageMax: Math.max(4, (w?.damageMax ?? 5) + Math.max(0, statBonus) + blessing + sharpened + heavyHand + setDmg + runeDmg),
    range: (w?.range ?? 1.45) + (eagleEye ? 1 : 0),
    attackSpeed: w?.attackSpeed ?? 1.35,
    hitBonus: (w?.hitBonus ?? 0) + statBonus + Math.floor(m.level / 2) + blessing + fear + (eagleEye ? 2 : 0) + setHit + runeHit,
    isRanged,
    critThreshold,
    isSacred,
  };
}

export function getEnemyDamageModifier(
  enemyKind: EnemyKind,
  opts: {
    isSacred?: boolean;
    element?: 'physical' | 'lightning' | 'fire' | 'spirit' | 'water' | 'poison' | 'bleed';
    weather?: WeatherType;
    timePhase?: TimeOfDayPhase;
  } = {},
): { mult: number; reason?: string } {
  const isUndead =
    enemyKind === 'draugr' ||
    enemyKind === 'bies' ||
    enemyKind === 'zlowieslaw' ||
    enemyKind === 'strzyga' ||
    enemyKind === 'poludnica';
  const isWater = enemyKind === 'utopiec' || enemyKind === 'rusalka' || enemyKind === 'morski_duch';
  const isLiving =
    enemyKind === 'wolf' ||
    enemyKind === 'boar' ||
    enemyKind === 'bandit' ||
    enemyKind === 'bandit_archer' ||
    enemyKind === 'shaman';

  if (isUndead) {
    if (opts.isSacred || opts.element === 'fire') {
      return { mult: 1.35, reason: 'Święty ogień!' };
    }
    if (opts.element === 'bleed' || opts.element === 'poison') {
      return { mult: 0.5, reason: 'Odporność upiora' };
    }
  }
  if (isWater && opts.element === 'lightning') {
    return { mult: opts.weather === 'storm' ? 1.45 : 1.3, reason: 'Przewodnictwo wody!' };
  }
  if (opts.weather === 'storm' && opts.element === 'lightning') {
    return { mult: 1.15, reason: 'Moc burzy!' };
  }
  if (isLiving && opts.element === 'bleed') {
    return { mult: 1.2 };
  }
  return { mult: 1 };
}

export function getFlankBonus(
  attacker: PartyMember,
  targetEnemy: EnemyData,
  allParty: PartyMember[],
): { flanked: boolean; hitBonus: number; dmgMult: number } {
  if (targetEnemy.statuses.some((s) => s.type === 'stun' || s.type === 'fear' || s.type === 'slow')) {
    return { flanked: true, hitBonus: 2, dmgMult: 1.15 };
  }
  const attAngle = Math.atan2(attacker.y - targetEnemy.y, attacker.x - targetEnemy.x);
  const hasOppositeAlly = allParty.some((m) => {
    if (!m.alive || m.id === attacker.id) return false;
    if (Math.hypot(m.x - targetEnemy.x, m.y - targetEnemy.y) > 2.6) return false;
    const allyAngle = Math.atan2(m.y - targetEnemy.y, m.x - targetEnemy.x);
    let diff = Math.abs(attAngle - allyAngle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    return diff >= 1.1;
  });
  if (hasOppositeAlly) {
    return { flanked: true, hitBonus: 2, dmgMult: 1.15 };
  }
  return { flanked: false, hitBonus: 0, dmgMult: 1 };
}

export function getSaveStatForStatus(status: StatusEffectType): StatKey {
  if (status === 'poison' || status === 'bleed') return 'con';
  if (status === 'slow') return 'dex';
  return 'wis';
}

export function rollSavingThrow(
  statValue: number,
  dc: number,
  bonus = 0,
): { saved: boolean; roll: number; total: number } {
  const roll = Math.floor(Math.random() * 20) + 1;
  const mod = Math.floor((statValue - 10) / 2);
  const total = roll + mod + bonus;
  const saved = roll === 20 || (roll !== 1 && total >= dc);
  return { saved, roll, total };
}

export function getTradePrices(
  baseValue: number,
  cha: number,
  hasNoble: boolean,
  factionRep = 0,
): { buyPrice: number; sellPrice: number; discountPct: number } {
  const chaBonus = Math.max(0, Math.floor((cha - 10) / 2) * 0.03);
  const discount = Math.min(0.35, chaBonus + (hasNoble ? 0.2 : 0) + (factionRep >= 20 ? 0.08 : 0));
  const sellMult = Math.min(0.78, 0.55 + Math.max(0, Math.floor((cha - 10) / 2) * 0.02) + (hasNoble ? 0.15 : 0));
  return {
    buyPrice: Math.max(1, Math.round(baseValue * (1 - discount))),
    sellPrice: Math.max(2, Math.floor(baseValue * sellMult)),
    discountPct: Math.round(discount * 100),
  };
}

export function getDenarExchangeRate(cha: number, hasNoble: boolean): number {
  return cha >= 14 || hasNoble ? 3 : 2;
}

export function getCombatSummary(
  m: PartyMember,
  factionRep = 0,
): {
  hitBonus: number;
  critChancePct: number;
  damageMin: number;
  damageMax: number;
  armor: number;
  damageReduction: number;
  saveFort: number;
  saveRef: number;
  saveWill: number;
  trapDetectRange: number;
  shopDiscountPct: number;
} {
  const stats = getEffectiveStats(m);
  const wi = getWeaponInfo(m);
  const talents = m.talents ?? [];
  const hasNoble = talents.includes('szlachetny_rod');
  const trapBonus =
    (m.archetype === 'tropiciel' || m.archetype === 'wiedzma' ? 2.5 : 0) +
    (talents.includes('oko_tropiciela') ? 3 : 0);
  const { discountPct } = getTradePrices(100, stats.cha, hasNoble, factionRep);

  return {
    hitBonus: wi.hitBonus,
    critChancePct: (21 - wi.critThreshold) * 5,
    damageMin: wi.damageMin,
    damageMax: wi.damageMax,
    armor: getEffectiveArmor(m),
    damageReduction: getDamageReduction(m),
    saveFort: Math.floor((stats.con - 10) / 2),
    saveRef: Math.floor((stats.dex - 10) / 2),
    saveWill: Math.floor((stats.wis - 10) / 2),
    trapDetectRange: +(3.6 + trapBonus).toFixed(1),
    shopDiscountPct: discountPct,
  };
}

export function rollAttack(
  hitBonus: number,
  targetArmor: number,
  dmgMin: number,
  dmgMax: number,
  dmgMultiplier = 1,
  critThreshold = 20,
): { hit: boolean; crit: boolean; roll: number; damage: number } {
  const roll = Math.floor(Math.random() * 20) + 1;
  const crit = roll >= critThreshold;
  const hit = crit || (roll !== 1 && roll + hitBonus >= targetArmor);
  if (!hit) {
    return { hit: false, crit: false, roll, damage: 0 };
  }
  const base = dmgMin + Math.floor(Math.random() * (dmgMax - dmgMin + 1));
  const damage = Math.max(1, Math.round(base * (crit ? 2 : 1) * dmgMultiplier));
  return { hit: true, crit, roll, damage };
}

export function addOrRefreshStatus(
  list: ActiveStatus[],
  type: StatusEffectType,
  duration: number,
  power = 1,
  sourceId?: string,
): void {
  const existing = list.find((s) => s.type === type);
  if (existing) {
    existing.remaining = Math.max(existing.remaining, duration);
    existing.power = Math.max(existing.power, power);
  } else {
    list.push({ type, remaining: duration, power, sourceId });
  }
}

export function tickStatuses(
  statuses: ActiveStatus[],
  dt: number,
  onTickDamage: (dmg: number, kind: StatusEffectType) => void,
  onTickHeal: (heal: number) => void,
): boolean {
  let stunned = false;
  for (let i = statuses.length - 1; i >= 0; i--) {
    const s = statuses[i];
    const prevSec = Math.floor(s.remaining);
    s.remaining -= dt;
    const curSec = Math.floor(s.remaining);
    if (s.type === 'stun') stunned = true;

    if (curSec < prevSec) {
      if (s.type === 'bleed' || s.type === 'poison' || s.type === 'swarozyc_fire') {
        onTickDamage(Math.max(1, s.power), s.type);
      } else if (s.type === 'regen') {
        onTickHeal(Math.max(1, s.power));
      }
    }

    if (s.remaining <= 0) {
      statuses.splice(i, 1);
    }
  }
  return stunned;
}

export function grantXp(m: PartyMember, amount: number): boolean {
  if (amount <= 0) return false;
  m.xp += amount;
  let leveled = false;
  while (m.xp >= m.xpToNext) {
    m.xp -= m.xpToNext;
    m.level += 1;
    m.xpToNext = Math.round(m.xpToNext * 1.45 + 120);
    m.statPoints += 2;
    m.talentPoints = (m.talentPoints ?? 0) + 1;
    const hpGain = m.archetype === 'druzynnik' ? 9 : m.archetype === 'tropiciel' ? 7 : 6;
    m.maxHp += hpGain;
    if (m.alive) m.hp = getEffectiveMaxHp(m);
    leveled = true;
  }
  return leveled;
}

export function enemyScaledMultiplier(difficulty: 'story' | 'normal' | 'hard'): number {
  if (difficulty === 'story') return 0.65;
  if (difficulty === 'hard') return 1.3;
  return 1.0;
}

export function isHostileToParty(e: EnemyData, flags: Record<string, boolean>): boolean {
  if (!e.alive) return false;
  if (e.hiddenIfFlag && flags[e.hiddenIfFlag]) return false;
  if (e.neutralIfFlag && flags[e.neutralIfFlag]) return false;
  return true;
}

export const STATUS_COLORS: Record<StatusEffectType, string> = {
  bleed: '#d94c4c',
  poison: '#73bd59',
  stun: '#ffe066',
  slow: '#8cb3c9',
  fear: '#b388d9',
  perun_blessing: '#f5be4f',
  mokosz_shield: '#6bb0d6',
  regen: '#6be3a8',
  swarozyc_fire: '#ff7d33',
  sharpened: '#e8d9a8',
  poison_blade: '#7fe058',
};

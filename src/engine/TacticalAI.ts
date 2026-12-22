import { ABILITIES } from '../data/classes';
import { getEffectiveMaxHp, getWeaponInfo, isHostileToParty } from './CombatSystem';
import { dist } from './IsoMath';
import { findNearestWalkable } from './Pathfinding';
import type { EnemyData, GridPoint, PartyMember, ZoneData } from '../types/game';

export interface CompanionAbilityDecision {
  abilityId: string;
  tx: number;
  ty: number;
  targetId?: string;
}

export type EnemySpecialDecision =
  | { kind: 'heal_ally'; targetEnemy: EnemyData }
  | { kind: 'curse'; targetMember: PartyMember }
  | { kind: 'bleed_lunge'; targetMember: PartyMember }
  | { kind: 'chill_grasp'; targetMember: PartyMember };

const HEAL_ABILITIES = new Set([
  'herb_poultice',
  'sacred_ash',
  'boon_mokosz',
  'ancestral_ward',
  'mist_veil',
  'blask_znicza',
  'hunter_salve',
]);

const SUPPORT_AOE_ABILITIES = new Set([
  'shield_wall',
  'battle_cry',
  'snare',
  'cleave',
  'grad_strzal',
  'boon_weles',
]);

const OFFENSE_SINGLE_ABILITIES = new Set([
  'perun_bolt',
  'aimed_shot',
  'hex_weles',
  'boon_perun',
  'boon_swarozyc',
]);

export function decideCompanionAbility(
  member: PartyMember,
  party: PartyMember[],
  enemies: EnemyData[],
  flags: Record<string, boolean>,
): CompanionAbilityDecision | null {
  if (!member.alive) return null;
  const ready = member.abilities.filter(
    (id) => ABILITIES[id] && (member.charges[id] ?? 0) > 0 && (member.cooldowns[id] ?? 0) <= 0,
  );
  if (ready.length === 0) return null;

  const hostiles = enemies.filter((e) => isHostileToParty(e, flags) && e.aggroRange > 0);
  if (hostiles.length === 0) return null;

  // 1. Priorytet: Leczenie rannego sojusznika (< 55% PŻ)
  const injured = party
    .filter((p) => p.alive && p.hp / Math.max(1, getEffectiveMaxHp(p)) < 0.55)
    .sort((a, b) => a.hp / Math.max(1, getEffectiveMaxHp(a)) - b.hp / Math.max(1, getEffectiveMaxHp(b)));

  if (injured.length > 0) {
    const worst = injured[0];
    for (const abId of ready) {
      if (!HEAL_ABILITIES.has(abId)) continue;
      const ab = ABILITIES[abId];
      if (ab.targetType === 'self') {
        if (worst.id === member.id) {
          return { abilityId: abId, tx: member.x, ty: member.y, targetId: member.id };
        }
        continue;
      }
      if (ab.targetType === 'aoe_ally') {
        if (dist(member.x, member.y, worst.x, worst.y) <= (ab.aoeRadius ?? 4.5)) {
          return { abilityId: abId, tx: member.x, ty: member.y };
        }
      } else if (dist(member.x, member.y, worst.x, worst.y) <= Math.max(ab.range, 0.5) + 0.3) {
        return { abilityId: abId, tx: worst.x, ty: worst.y, targetId: worst.id };
      }
    }
  }

  // 2. Priorytet: Wsparcie / AoE gdy w pobliżu >= 2 wrogów
  const nearHostiles = hostiles.filter((e) => dist(member.x, member.y, e.x, e.y) <= 4.5);
  if (nearHostiles.length >= 2) {
    for (const abId of ready) {
      if (!SUPPORT_AOE_ABILITIES.has(abId)) continue;
      const ab = ABILITIES[abId];
      if (ab.targetType === 'aoe_ally') {
        return { abilityId: abId, tx: member.x, ty: member.y };
      }
      const target = nearHostiles.sort((a, b) => dist(member.x, member.y, a.x, a.y) - dist(member.x, member.y, b.x, b.y))[0];
      if (target && dist(member.x, member.y, target.x, target.y) <= Math.max(ab.range, 1.8) + 0.4) {
        return { abilityId: abId, tx: target.x, ty: target.y, targetId: target.id };
      }
    }
  }

  // 3. Priorytet: Ofensywa pojedyncza na twardym celu lub bossie
  const focus = hostiles
    .filter((e) => e.hp > 14 || e.isBoss)
    .sort((a, b) => (b.isBoss ? 1 : 0) - (a.isBoss ? 1 : 0) || dist(member.x, member.y, a.x, a.y) - dist(member.x, member.y, b.x, b.y))[0];
  if (focus) {
    for (const abId of ready) {
      if (!OFFENSE_SINGLE_ABILITIES.has(abId)) continue;
      const ab = ABILITIES[abId];
      const charges = member.charges[abId] ?? 0;
      if (!focus.isBoss && charges <= 1) continue;
      if (dist(member.x, member.y, focus.x, focus.y) <= ab.range + 0.25) {
        return { abilityId: abId, tx: focus.x, ty: focus.y, targetId: focus.id };
      }
    }
  }

  return null;
}

export function computeKitePoint(
  actor: { x: number; y: number; equipment?: PartyMember['equipment'] },
  threat: { x: number; y: number },
  zone: ZoneData,
  blocked: Set<string>,
  member?: PartyMember,
): GridPoint | null {
  if (member && !getWeaponInfo(member).isRanged) return null;
  const d = dist(actor.x, actor.y, threat.x, threat.y);
  if (d >= 2.0) return null;

  const dx = actor.x - threat.x;
  const dy = actor.y - threat.y;
  const len = Math.max(0.01, Math.hypot(dx, dy));
  const nx = actor.x + (dx / len) * 3.0;
  const ny = actor.y + (dy / len) * 3.0;
  const pt = findNearestWalkable(zone, nx, ny, blocked, 3);
  if (dist(pt.x, pt.y, threat.x, threat.y) <= d + 0.6) return null;
  return pt;
}

export function getEnemiesToAlert(
  triggeredEnemy: EnemyData,
  allEnemies: EnemyData[],
  flags: Record<string, boolean>,
  radius = 5.5,
): EnemyData[] {
  return allEnemies.filter((e) => {
    if (e.id === triggeredEnemy.id) return false;
    if (!isHostileToParty(e, flags)) return false;
    if (e.aggroRange >= 7.5) return false;
    return dist(e.x, e.y, triggeredEnemy.x, triggeredEnemy.y) <= radius;
  });
}

export function shouldEnemyLeash(enemy: EnemyData, party: PartyMember[]): boolean {
  if (enemy.isBoss) return false;
  const homeDist = dist(enemy.x, enemy.y, enemy.homeX, enemy.homeY);
  if (homeDist <= 14) return false;
  const nearestParty = party
    .filter((m) => m.alive)
    .reduce((best, m) => Math.min(best, dist(enemy.x, enemy.y, m.x, m.y)), Infinity);
  return nearestParty > 9.5;
}

export function decideEnemySpecial(
  enemy: EnemyData,
  allEnemies: EnemyData[],
  party: PartyMember[],
  flags: Record<string, boolean>,
): EnemySpecialDecision | null {
  if (enemy.isBoss || !enemy.alive) return null;
  const aliveParty = party.filter((m) => m.alive);
  if (aliveParty.length === 0) return null;

  if (enemy.kind === 'shaman') {
    const woundedAlly = allEnemies.find(
      (e) => e.id !== enemy.id && isHostileToParty(e, flags) && e.hp / Math.max(1, e.maxHp) < 0.65 && dist(enemy.x, enemy.y, e.x, e.y) <= 6,
    );
    if (woundedAlly) return { kind: 'heal_ally', targetEnemy: woundedAlly };
    const target = aliveParty.sort((a, b) => dist(enemy.x, enemy.y, a.x, a.y) - dist(enemy.x, enemy.y, b.x, b.y))[0];
    if (target && dist(enemy.x, enemy.y, target.x, target.y) <= 6.5) return { kind: 'curse', targetMember: target };
  }

  if (enemy.kind === 'wolf') {
    const target = aliveParty.find((m) => dist(enemy.x, enemy.y, m.x, m.y) <= 2.2);
    if (target) return { kind: 'bleed_lunge', targetMember: target };
  }

  if (enemy.kind === 'utopiec') {
    const target = aliveParty.find((m) => dist(enemy.x, enemy.y, m.x, m.y) <= 2.2);
    if (target) return { kind: 'chill_grasp', targetMember: target };
  }

  return null;
}

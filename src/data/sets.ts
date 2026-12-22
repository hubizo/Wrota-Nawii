import type { PartyMember, Stats } from '../types/game';

export type WeaponRuneId = 'perun' | 'swarozyc' | 'weles';

export interface WeaponRuneDef {
  id: WeaponRuneId;
  name: string;
  symbol: string;
  ingredientId: string;
  ingredientQty: number;
  amberCost: number;
  bonusDesc: string;
}

export const WEAPON_RUNES: Record<WeaponRuneId, WeaponRuneDef> = {
  perun: {
    id: 'perun',
    name: 'Runa Peruna',
    symbol: '⚡',
    ingredientId: 'ruda_darniowa',
    ingredientQty: 1,
    amberCost: 25,
    bonusDesc: '+2 obr. broni, +1 trafienie',
  },
  swarozyc: {
    id: 'swarozyc',
    name: 'Runa Swarożyca',
    symbol: '🔥',
    ingredientId: 'zioła_bylica',
    ingredientQty: 1,
    amberCost: 25,
    bonusDesc: 'Święty ogień (+35% vs upiory), +1 obr.',
  },
  weles: {
    id: 'weles',
    name: 'Runa Welesa',
    symbol: '🌙',
    ingredientId: 'kosc_upiora',
    ingredientQty: 1,
    amberCost: 25,
    bonusDesc: '+2 MĄD, +8 maks. PŻ',
  },
};

export interface ItemSetDef {
  id: string;
  name: string;
  items: string[];
  required: number;
  damageBonus?: number;
  armorBonus?: number;
  hitBonus?: number;
  critShift?: number;
  maxHpBonus?: number;
  statBonus?: Partial<Stats>;
  bonusDesc: string;
}

export const ITEM_SETS: ItemSetDef[] = [
  {
    id: 'set_dymarki',
    name: 'Zestaw Dymarkowy (Swarożyca)',
    items: ['wlocznia_swaroga', 'topor_swaroga', 'wlocznia_dymarkowa', 'tarcza_swiatowida', 'tarcza_okuta', 'pierscien_ognia'],
    required: 2,
    damageBonus: 2,
    armorBonus: 2,
    statBonus: { str: 1 },
    bonusDesc: '+2 obr. broni, +2 Obrona, +1 SIŁ',
  },
  {
    id: 'set_baltyk',
    name: 'Zestaw Bursztynowy (Słonego Morza)',
    items: ['trojzab_baltyku', 'plaszcz_zeglarza', 'korale_bursztyn', 'amulet_burzy', 'zbroja_bursztynowa', 'jantar_krolewski'],
    required: 2,
    maxHpBonus: 12,
    statBonus: { wis: 2, cha: 2 },
    bonusDesc: '+12 PŻ, +2 MĄD, +2 CZE',
  },
  {
    id: 'set_wenedowie',
    name: 'Zestaw Przodków Wenedów',
    items: ['miecz_ksiecia', 'tarcza_przodkow', 'pierscien_welesa', 'krog_welesa', 'fibula_przeworska'],
    required: 2,
    hitBonus: 2,
    critShift: 1,
    maxHpBonus: 10,
    bonusDesc: '+2 trafienie, +5% szansy krytyka, +10 PŻ',
  },
];

export interface ActiveItemSet {
  def: ItemSetDef;
  count: number;
}

export function getActiveItemSets(m: PartyMember): ActiveItemSet[] {
  const equipped = new Set(Object.values(m.equipment).filter((id): id is string => Boolean(id)));
  const active: ActiveItemSet[] = [];
  for (const def of ITEM_SETS) {
    let count = 0;
    for (const id of def.items) {
      if (equipped.has(id)) count += 1;
    }
    if (count >= def.required) {
      active.push({ def, count });
    }
  }
  return active;
}

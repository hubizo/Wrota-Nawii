// ============================================================
// WROTA NAWII: System Zadań 3.0
// Automatyczna progresja etapów, wykrywanie gotowości oddania,
// inteligentne znaczniki NPC, śledzik HUD oraz mapa świata.
// ============================================================

import { QUESTS } from '../data/quests';
import type { GameState, NpcData, QuestMarkerType, ZoneId } from '../types/game';

export const QUEST_GIVER_NPCS: Record<string, string[]> = {
  main_znicz: ['wszebor'],
  lzy_rusalki: ['slawek'],
  kwasne_zelazo: ['mscislaw'],
  kupiec_z_poludnia: ['lucjusz'],
  glos_debu: ['jarogniew'],
  syn_kowala: ['bogumil'],
  dlug_krwi: ['weleslaw_lug'],
  kwiat_nocy: ['jagna'],
  piesn_geslarza: ['milorad'],
  ofiara_mokoszy: ['radomila'],
  serce_jantaru: ['sambor'],
  skarbiec_wenedow: ['szymon_gawedziarz'],
  cien_pieczary: ['mscislaw'],
  miod_dziadow: ['boleslawa'],
  przymierze_estow: ['algird'],
  q_krzywa_waga: ['msciwoj_kowal'],
  q_myto_w_blocie: ['straznik_radomir'],
  q_sol_bez_smaku: ['boleslawa'],
  q_piwnica_miodu: ['boleslawa'],
  q_ksiega_dlugow: ['bozydar_skarbnik'],
  q_sklad_przemytnikow: ['wilkomir_najemnik'],
};

export const QUEST_TURNIN_NPCS: Record<string, string[]> = {
  main_znicz: ['zlowieslaw_npc'],
  lzy_rusalki: ['slawek'],
  kwasne_zelazo: ['mscislaw'],
  kupiec_z_poludnia: ['lucjusz', 'ziemowit'],
  glos_debu: ['jarogniew'],
  syn_kowala: ['bogumil'],
  dlug_krwi: ['weleslaw_lug', 'ziemowit'],
  kwiat_nocy: ['jagna'],
  piesn_geslarza: ['milorad'],
  ofiara_mokoszy: ['radomila'],
  serce_jantaru: ['sambor'],
  skarbiec_wenedow: ['szymon_gawedziarz'],
  cien_pieczary: ['mscislaw'],
  miod_dziadow: ['boleslawa'],
  przymierze_estow: ['algird'],
  q_krzywa_waga: ['msciwoj_kowal'],
  q_myto_w_blocie: ['straznik_radomir', 'zerca_dobromir'],
  q_sol_bez_smaku: ['boleslawa'],
  q_piwnica_miodu: ['boleslawa'],
  q_ksiega_dlugow: ['bozydar_skarbnik'],
  q_sklad_przemytnikow: ['wilkomir_najemnik'],
};

export interface QuestSyncUpdate {
  questId: string;
  stageIndex: number;
  text: string;
  ready: boolean;
}

export interface QuestObjectiveInfo {
  hint: string;
  targetZone?: ZoneId;
  ready: boolean;
}

export interface WorldMapQuestIndicator {
  count: number;
  hasReady: boolean;
  titles: string[];
}

function getItemQty(state: GameState, itemId: string): number {
  return state.inventory.find((e) => e.itemId === itemId)?.qty ?? 0;
}

function hasItem(state: GameState, itemId: string, qty = 1): boolean {
  return getItemQty(state, itemId) >= qty;
}

export function getOuterZoneFor(zoneId: ZoneId): ZoneId {
  switch (zoneId) {
    case 'karczma':
    case 'piwnica_karczmy':
    case 'chata_ziemowita':
    case 'kuznia_wnetrze':
    case 'piwnica_kuzni':
    case 'chata_jagny':
      return 'osada';
    case 'karczma_szlak':
    case 'piwnica_szlaku':
      return 'szlak';
    case 'karczma_ujscie':
      return 'ujscie';
    case 'leze':
      return 'dymarki';
    case 'podziemia':
      return 'kurhany';
    default:
      return zoneId;
  }
}

export function isQuestReadyToTurnIn(questId: string, state: GameState): boolean {
  const qs = state.quests[questId];
  if (!qs || qs.status !== 'active') return false;
  const f = state.flags;

  switch (questId) {
    case 'main_znicz':
      return Boolean(f.barrows_unlocked || hasItem(state, 'klucz_kurhanu'));
    case 'lzy_rusalki':
      return Boolean(f.rusalka_peace || f.rusalka_gone);
    case 'kwasne_zelazo':
      return Boolean(hasItem(state, 'dowod_sabotazu') || f.kuba_spared || hasItem(state, 'kadzidlo_jalowiec'));
    case 'kupiec_z_poludnia':
      return Boolean(hasItem(state, 'list_lucjusza') || f.gniewko_dead || f.gniewko_peace);
    case 'glos_debu':
      return Boolean(f.leszy_peace || f.leszy_dead);
    case 'syn_kowala':
      return Boolean(f.tadek_rescued);
    case 'dlug_krwi':
      return hasItem(state, 'odwar_krwawnik');
    case 'kwiat_nocy':
      return hasItem(state, 'kwiat_nocy');
    case 'piesn_geslarza':
      return hasItem(state, 'gesle_milorada');
    case 'ofiara_mokoszy':
      return hasItem(state, 'dzban_swiety');
    case 'proba_druzyny':
      return hasItem(state, 'medal_boruty');
    case 'serce_jantaru':
      return hasItem(state, 'jantar_krolewski');
    case 'tajemnica_znicza':
      return Boolean(f.leszy_peace || f.well_blessed);
    case 'dlug_radosza':
      return Boolean(f.lucjusz_reported || f.lucjusz_paid || f.jantar_returned);
    case 'skarbiec_wenedow':
      return hasItem(state, 'miecz_ksiecia');
    case 'cien_pieczary':
      return Boolean(f.leze_strzyga_dead);
    case 'miod_dziadow':
      return getItemQty(state, 'zioła_bylica') >= 2 || hasItem(state, 'wino_rzymskie');
    case 'przymierze_estow':
      return Boolean(f.tide_stone_inspected || f.morski_car_peace || f.morski_car_dead || hasItem(state, 'fibula_rzymska'));
    case 'q_krzywa_waga':
      return Boolean(hasItem(state, 'odwaznik_falszywy') || f.witek_debt_cleared || f.bogdan_blackmailed);
    case 'q_myto_w_blocie':
      return Boolean(f.skrzynka_opened || hasItem(state, 'skrzynka_z_pieczescia'));
    case 'q_sol_bez_smaku':
      return Boolean(f.dobromir_salt_confessed || hasItem(state, 'dzbanek_czystej_soli'));
    case 'q_piwnica_miodu':
      return hasItem(state, 'beczulka_przedniego_miodu');
    case 'q_ksiega_dlugow':
      return hasItem(state, 'tabliczka_danin');
    case 'q_sklad_przemytnikow':
      return hasItem(state, 'klucz_przemytnikow');
    default:
      return false;
  }
}

function computeTargetStage(questId: string, state: GameState): number {
  const f = state.flags;
  const z = state.currentZone;

  switch (questId) {
    case 'main_znicz':
      if (f.barrows_unlocked || hasItem(state, 'klucz_kurhanu')) return 4;
      if (hasItem(state, 'figurka_peruna') || f.gniewko_dead || f.lucjusz_reported) return 3;
      if (f.leszy_peace || f.leszy_dead || f.rusalka_peace) return 2;
      if (f.talked_wszebor) return 1;
      return 0;
    case 'lzy_rusalki':
      if (f.rusalka_peace || f.rusalka_gone) return 2;
      if (hasItem(state, 'naszyjnik_rusalki')) return 1;
      return 0;
    case 'kwasne_zelazo':
      if (hasItem(state, 'dowod_sabotazu') || f.kuba_spared) return 2;
      if (z === 'dymarki') return 1;
      return 0;
    case 'kupiec_z_poludnia':
      if (hasItem(state, 'list_lucjusza') || f.gniewko_dead || f.gniewko_peace) return 2;
      if (z === 'szlak') return 1;
      return 0;
    case 'glos_debu':
      if (f.leszy_peace || f.leszy_dead) return 2;
      if (z === 'gaj') return 1;
      return 0;
    case 'syn_kowala':
      if (f.tadek_rescued) return 2;
      if (z === 'brod') return 1;
      return 0;
    case 'dlug_krwi':
      if (hasItem(state, 'odwar_krwawnik') || z === 'osada') return 1;
      return 0;
    case 'kwiat_nocy':
      return hasItem(state, 'kwiat_nocy') ? 1 : 0;
    case 'piesn_geslarza':
      return hasItem(state, 'gesle_milorada') ? 1 : 0;
    case 'ofiara_mokoszy':
      return hasItem(state, 'dzban_swiety') ? 1 : 0;
    case 'proba_druzyny':
      return hasItem(state, 'medal_boruty') ? 1 : 0;
    case 'serce_jantaru':
      if (hasItem(state, 'jantar_krolewski')) return 2;
      if (z === 'baltyk') return 1;
      return 0;
    case 'tajemnica_znicza':
      return f.leszy_peace || f.well_blessed ? 1 : 0;
    case 'dlug_radosza':
      return f.lucjusz_reported || f.lucjusz_paid || f.jantar_returned ? 1 : 0;
    case 'skarbiec_wenedow':
      if (hasItem(state, 'miecz_ksiecia')) return 2;
      if (f.vault_unlocked) return 1;
      return 0;
    case 'cien_pieczary':
      if (f.leze_strzyga_dead) return 2;
      if (z === 'leze') return 1;
      return 0;
    case 'miod_dziadow':
      return getItemQty(state, 'zioła_bylica') >= 2 || hasItem(state, 'wino_rzymskie') ? 1 : 0;
    case 'przymierze_estow':
      return f.tide_stone_inspected || f.morski_car_peace || f.morski_car_dead || hasItem(state, 'fibula_rzymska') ? 1 : 0;
    case 'q_krzywa_waga':
      if (f.bogdan_blackmailed || f.witek_debt_cleared || f.odwaznik_exposed) return 2;
      if (hasItem(state, 'odwaznik_falszywy') || f.talked_chlopak_witek) return 1;
      return 0;
    case 'q_myto_w_blocie':
      return f.skrzynka_opened || hasItem(state, 'skrzynka_z_pieczescia') ? 1 : 0;
    case 'q_sol_bez_smaku':
      return f.dobromir_salt_confessed || hasItem(state, 'dzbanek_czystej_soli') ? 1 : 0;
    case 'q_piwnica_miodu':
      return hasItem(state, 'beczulka_przedniego_miodu') ? 1 : 0;
    case 'q_ksiega_dlugow':
      return hasItem(state, 'tabliczka_danin') ? 1 : 0;
    case 'q_sklad_przemytnikow':
      return hasItem(state, 'klucz_przemytnikow') ? 1 : 0;
    default:
      return 0;
  }
}

export function syncQuestProgress(state: GameState): QuestSyncUpdate[] {
  const updates: QuestSyncUpdate[] = [];
  for (const [questId, qs] of Object.entries(state.quests)) {
    if (qs.status !== 'active') continue;
    const q = QUESTS[questId];
    if (!q) continue;
    const maxStage = Math.max(0, q.stages.length - 1);
    const nextStage = Math.min(maxStage, computeTargetStage(questId, state));
    if (nextStage > qs.stageIndex) {
      qs.stageIndex = nextStage;
      const stageText = q.stages[nextStage]?.text;
      if (stageText && !qs.journal.includes(stageText)) {
        qs.journal.push(stageText);
      }
      updates.push({
        questId,
        stageIndex: nextStage,
        text: stageText ?? q.summary,
        ready: isQuestReadyToTurnIn(questId, state),
      });
    }
  }
  return updates;
}

function isNpcReadyToTurnIn(npcId: string, questId: string, state: GameState): boolean {
  const turnIns = QUEST_TURNIN_NPCS[questId] ?? [];
  if (!turnIns.includes(npcId)) return false;
  const qs = state.quests[questId];
  if (!qs || qs.status !== 'active') return false;

  if (questId === 'kupiec_z_poludnia') {
    if (npcId === 'ziemowit') return hasItem(state, 'list_lucjusza') && !state.flags.lucjusz_reported;
    return isQuestReadyToTurnIn(questId, state);
  }
  if (questId === 'dlug_krwi') {
    if (npcId === 'ziemowit') return !state.flags.lug_gone;
    return hasItem(state, 'odwar_krwawnik') && !state.flags.lug_gone;
  }
  return isQuestReadyToTurnIn(questId, state);
}

function canNpcOfferQuest(npcId: string, questId: string, state: GameState): boolean {
  const givers = QUEST_GIVER_NPCS[questId] ?? [];
  if (!givers.includes(npcId)) return false;
  const qs = state.quests[questId];
  if (qs && qs.status !== 'inactive') return false;
  const f = state.flags;
  if (questId === 'cien_pieczary' && f.leze_strzyga_dead) return false;
  if (questId === 'miod_dziadow' && f.boleslawa_feast_done) return false;
  if (questId === 'skarbiec_wenedow' && f.skarbiec_wenedow_done) return false;
  if (questId === 'przymierze_estow' && f.estowie_pact_done) return false;
  return true;
}

export function getEnhancedQuestMarkers(npcs: NpcData[], state: GameState): Map<string, QuestMarkerType> {
  const map = new Map<string, QuestMarkerType>();
  for (const npc of npcs) {
    const related = new Set<string>(npc.questMarkerFor ?? []);
    for (const [qid, list] of Object.entries(QUEST_GIVER_NPCS)) {
      if (list.includes(npc.id)) related.add(qid);
    }
    for (const [qid, list] of Object.entries(QUEST_TURNIN_NPCS)) {
      if (list.includes(npc.id)) related.add(qid);
    }
    if (related.size === 0) continue;

    let marker: QuestMarkerType | undefined;
    // Priorytet 1: gotowe do oddania ('turnin')
    for (const qid of related) {
      if (isNpcReadyToTurnIn(npc.id, qid, state)) {
        marker = 'turnin';
        break;
      }
    }
    // Priorytet 2: nowe zadanie do przyjęcia ('!')
    if (!marker) {
      for (const qid of related) {
        if (canNpcOfferQuest(npc.id, qid, state)) {
          marker = '!';
          break;
        }
      }
    }
    // Priorytet 3: zadanie w toku ('?')
    if (!marker) {
      for (const qid of npc.questMarkerFor ?? []) {
        const qs = state.quests[qid];
        if (qs?.status === 'active') {
          marker = '?';
          break;
        }
      }
    }

    if (marker) map.set(npc.id, marker);
  }
  return map;
}

export function getActiveQuestIds(state: GameState): string[] {
  const ids = Object.entries(state.quests)
    .filter(([id, qs]) => qs.status === 'active' && Boolean(QUESTS[id]))
    .map(([id]) => id);
  ids.sort((a, b) => {
    const qa = QUESTS[a];
    const qb = QUESTS[b];
    if (qa.type === 'main' && qb.type !== 'main') return -1;
    if (qb.type === 'main' && qa.type !== 'main') return 1;
    const ra = isQuestReadyToTurnIn(a, state) ? 1 : 0;
    const rb = isQuestReadyToTurnIn(b, state) ? 1 : 0;
    if (ra !== rb) return rb - ra;
    return qa.title.localeCompare(qb.title, 'pl');
  });
  return ids;
}

export function getTrackedQuestId(state: GameState): string | null {
  const activeIds = getActiveQuestIds(state);
  if (activeIds.length === 0) return null;
  if (state.trackedQuestId && activeIds.includes(state.trackedQuestId)) {
    return state.trackedQuestId;
  }
  return activeIds.includes('main_znicz') ? 'main_znicz' : activeIds[0];
}

export function cycleTrackedQuest(state: GameState, dir: 1 | -1): string | null {
  const activeIds = getActiveQuestIds(state);
  if (activeIds.length === 0) return null;
  const current = getTrackedQuestId(state);
  const idx = current ? activeIds.indexOf(current) : 0;
  const nextIdx = (idx + dir + activeIds.length) % activeIds.length;
  state.trackedQuestId = activeIds[nextIdx];
  return state.trackedQuestId;
}

export function getQuestCurrentObjective(questId: string, state: GameState): QuestObjectiveInfo {
  const q = QUESTS[questId];
  const qs = state.quests[questId];
  if (!q || !qs) {
    return { hint: '', ready: false };
  }
  const idx = Math.max(0, Math.min(q.stages.length - 1, qs.stageIndex));
  const stage = q.stages[idx];
  const ready = isQuestReadyToTurnIn(questId, state);
  return {
    hint: stage?.objectiveHint ?? stage?.text ?? q.summary,
    targetZone: stage?.targetZone ?? q.zone,
    ready,
  };
}

export function getCompanionQuestReadyMap(state: GameState): Record<string, boolean> {
  return {
    boruta: isQuestReadyToTurnIn('proba_druzyny', state),
    dobroslawa: isQuestReadyToTurnIn('tajemnica_znicza', state),
    radosz: isQuestReadyToTurnIn('dlug_radosza', state),
  };
}

export function getWorldMapQuestIndicators(state: GameState): Partial<Record<ZoneId, WorldMapQuestIndicator>> {
  const out: Partial<Record<ZoneId, WorldMapQuestIndicator>> = {};
  for (const qid of getActiveQuestIds(state)) {
    const q = QUESTS[qid];
    const obj = getQuestCurrentObjective(qid, state);
    const rawZone = obj.targetZone ?? q.zone;
    const mapZone = getOuterZoneFor(rawZone);
    if (!out[mapZone]) {
      out[mapZone] = { count: 0, hasReady: false, titles: [] };
    }
    const entry = out[mapZone]!;
    entry.count += 1;
    if (obj.ready) entry.hasReady = true;
    entry.titles.push(`${obj.ready ? '✓ ' : ''}${q.title}`);
  }
  return out;
}

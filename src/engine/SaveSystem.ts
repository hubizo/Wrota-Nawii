import type { GameSettings, GameState, SaveSlotMeta } from '../types/game';
import { createInitialZones } from '../data/zones';

const PREFIX = 'wrota_nawii_save_';
const SETTINGS_KEY = 'wrota_nawii_settings_v1';

export const SAVE_SLOTS = [
  { key: 'auto', label: 'Autozapis', isAuto: true },
  { key: 'quick', label: 'Szybki zapis (F5)', isQuick: true },
  { key: 'slot1', label: 'Zapis I' },
  { key: 'slot2', label: 'Zapis II' },
  { key: 'slot3', label: 'Zapis III' },
  { key: 'slot4', label: 'Zapis IV' },
  { key: 'slot5', label: 'Zapis V' },
];

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.72,
  musicVolume: 0.45,
  sfxVolume: 0.72,
  ambientVolume: 0.48,
  muted: false,
  autoPauseEnemy: true,
  autoPauseLowHp: true,
  showAmbientLog: true,
  voiceEnabled: true,
  combatDifficulty: 'normal',
};

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignoruj błędy limitu storage
  }
}

export function saveGame(slotKey: string, state: GameState, customLabel?: string): boolean {
  try {
    const copy: GameState = {
      ...state,
      savedAt: Date.now(),
      slotLabel: customLabel ?? SAVE_SLOTS.find((s) => s.key === slotKey)?.label ?? slotKey,
    };
    localStorage.setItem(PREFIX + slotKey, JSON.stringify(copy));
    return true;
  } catch {
    return false;
  }
}

export function loadGame(slotKey: string): GameState | null {
  try {
    const raw = localStorage.getItem(PREFIX + slotKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !Array.isArray(parsed.party) || !parsed.currentZone) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function deleteSave(slotKey: string): void {
  try {
    localStorage.removeItem(PREFIX + slotKey);
  } catch {
    // ignoruj
  }
}

export function listSaves(): (SaveSlotMeta | null)[] {
  const zoneNames = createInitialZones();
  return SAVE_SLOTS.map((slot) => {
    const state = loadGame(slot.key);
    if (!state) return null;
    const hero = state.party[0];
    return {
      slotKey: slot.key,
      label: state.slotLabel ?? slot.label,
      playerName: hero?.name ?? 'Wędrowiec',
      zoneName: zoneNames[state.currentZone]?.name ?? state.currentZone,
      level: hero?.level ?? 1,
      dayCount: state.dayCount ?? 1,
      savedAt: state.savedAt ?? Date.now(),
      isAuto: slot.isAuto,
      isQuick: slot.isQuick,
    };
  });
}

export function hasAnySave(): boolean {
  return listSaves().some((s) => s !== null);
}

export function getLatestSaveKey(): string | null {
  const valid = listSaves().filter((s): s is SaveSlotMeta => s !== null);
  if (valid.length === 0) return null;
  valid.sort((a, b) => b.savedAt - a.savedAt);
  return valid[0].slotKey;
}

export function exportSaveJson(state: GameState): string {
  return JSON.stringify({ ...state, exportedAt: Date.now() }, null, 2);
}

export function importSaveJson(raw: string): GameState | null {
  try {
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !Array.isArray(parsed.party) || parsed.party.length === 0 || !parsed.currentZone) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

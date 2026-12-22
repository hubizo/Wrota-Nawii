// ============================================================
// KeybindSystem — Pełne bindowanie klawiszy (zapis localStorage)
// ============================================================

export type KeyAction =
  | 'pause'
  | 'highlight'
  | 'interact'
  | 'quickHeal'
  | 'quickBuff'
  | 'attackAll'
  | 'hold'
  | 'inventory'
  | 'crafting'
  | 'character'
  | 'journal'
  | 'codex'
  | 'worldmap'
  | 'camp'
  | 'centerCamera'
  | 'quickSave'
  | 'menu'
  | 'camUp'
  | 'camDown'
  | 'camLeft'
  | 'camRight';

export interface KeybindMeta {
  action: KeyAction;
  label: string;
  group: 'Akcje' | 'Panele' | 'Kamera';
}

export const DEFAULT_KEYBINDS: Record<KeyAction, string> = {
  pause: 'Space',
  highlight: 'Tab',
  interact: 'KeyE',
  quickHeal: 'KeyQ',
  quickBuff: 'KeyX',
  attackAll: 'KeyA',
  hold: 'KeyH',
  inventory: 'KeyI',
  crafting: 'KeyV',
  character: 'KeyC',
  journal: 'KeyJ',
  codex: 'KeyK',
  worldmap: 'KeyM',
  camp: 'KeyR',
  centerCamera: 'KeyF',
  quickSave: 'F5',
  menu: 'F9',
  camUp: 'KeyW',
  camDown: 'KeyS',
  camLeft: 'KeyA',
  camRight: 'KeyD',
};

export const KEYBIND_META: KeybindMeta[] = [
  { action: 'pause', label: 'Pauza taktyczna', group: 'Akcje' },
  { action: 'highlight', label: 'Podświetl obiekty i NPC (przytrzymaj)', group: 'Akcje' },
  { action: 'interact', label: 'Szybka interakcja / podnieś / rozbrój', group: 'Akcje' },
  { action: 'quickHeal', label: 'Szybkie leczenie (odwar)', group: 'Akcje' },
  { action: 'quickBuff', label: 'Szybkie wzmocnienie / maść', group: 'Akcje' },
  { action: 'attackAll', label: 'Atak całej drużyny', group: 'Akcje' },
  { action: 'hold', label: 'Wstrzymaj drużynę', group: 'Akcje' },
  { action: 'camp', label: 'Obozowisko i odpoczynek', group: 'Akcje' },
  { action: 'quickSave', label: 'Szybki zapis', group: 'Akcje' },

  { action: 'inventory', label: 'Ekwipunek', group: 'Panele' },
  { action: 'crafting', label: 'Rzemiosło i Runy', group: 'Panele' },
  { action: 'character', label: 'Karta Postaci i Talenty', group: 'Panele' },
  { action: 'journal', label: 'Kronika Zadań', group: 'Panele' },
  { action: 'codex', label: 'Księga Wiedzy i Bestiariusz', group: 'Panele' },
  { action: 'worldmap', label: 'Mapa Świata', group: 'Panele' },
  { action: 'menu', label: 'Menu, Zapisy i Opcje', group: 'Panele' },

  { action: 'centerCamera', label: 'Wycentruj kamerę na drużynie', group: 'Kamera' },
  { action: 'camUp', label: 'Przesuń kamerę w górę', group: 'Kamera' },
  { action: 'camDown', label: 'Przesuń kamerę w dół', group: 'Kamera' },
  { action: 'camLeft', label: 'Przesuń kamerę w lewo', group: 'Kamera' },
  { action: 'camRight', label: 'Przesuń kamerę w prawo', group: 'Kamera' },
];

const STORAGE_KEY = 'wrota_nawii_keybinds_v1';

export function formatKeyCode(code: string): string {
  if (!code) return '—';
  if (code === 'Space') return 'Spacja';
  if (code === 'Tab') return 'Tab';
  if (code === 'Enter') return 'Enter';
  if (code === 'Escape') return 'Esc';
  if (code === 'ArrowUp') return '↑';
  if (code === 'ArrowDown') return '↓';
  if (code === 'ArrowLeft') return '←';
  if (code === 'ArrowRight') return '→';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'Shift';
  if (code === 'ControlLeft' || code === 'ControlRight') return 'Ctrl';
  if (code === 'AltLeft' || code === 'AltRight') return 'Alt';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code;
}

export function loadKeybinds(): Record<KeyAction, string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_KEYBINDS };
    const parsed = JSON.parse(raw) as Partial<Record<KeyAction, string>>;
    return { ...DEFAULT_KEYBINDS, ...parsed };
  } catch {
    return { ...DEFAULT_KEYBINDS };
  }
}

export function saveKeybinds(binds: Record<KeyAction, string>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(binds));
  } catch {
    // ignoruj brak storage
  }
}

export function resetKeybinds(): Record<KeyAction, string> {
  const next = { ...DEFAULT_KEYBINDS };
  saveKeybinds(next);
  return next;
}

export function setKeybind(
  binds: Record<KeyAction, string>,
  action: KeyAction,
  newCode: string,
): Record<KeyAction, string> {
  if (!newCode || newCode === 'Escape') return { ...binds };
  const next = { ...binds };
  const isCam = action === 'camUp' || action === 'camDown' || action === 'camLeft' || action === 'camRight';
  const prevCode = next[action];

  // Zamień konfliktujący klawisz wyłącznie w obrębie tej samej kategorii (kamera vs akcje/panele)
  for (const meta of KEYBIND_META) {
    if (meta.action === action) continue;
    const otherIsCam = meta.group === 'Kamera' && meta.action !== 'centerCamera';
    if (isCam === otherIsCam && next[meta.action] === newCode) {
      next[meta.action] = prevCode;
    }
  }
  next[action] = newCode;
  return next;
}

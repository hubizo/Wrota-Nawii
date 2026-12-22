import type { AchievementDef, FactionId } from '../types/game';

export const FACTION_META: Record<FactionId, { name: string; icon: string; color: string; bonusDesc: string }> = {
  wiszno: { name: 'Gród Wiszno', icon: '🔥', color: '#f0b849', bonusDesc: '20+: Odwary i chwała grodu w finale.' },
  duchy: { name: 'Duchy Puszczy i Wód', icon: '🌿', color: '#70e0a8', bonusDesc: '20+: Tarcza Mokoszy pod Kurhanami.' },
  szlak: { name: 'Szlak Bursztynowy', icon: '⚖️', color: '#f5b938', bonusDesc: '20+: Zasoby kupców w finale.' },
  lugiowie: { name: 'Związek Lugiów', icon: '⚔️', color: '#e06e58', bonusDesc: '20+: Błogosławieństwo Peruna pod Kurhanami.' },
};

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'ach_first_blood', name: 'Pierwsza Krew', icon: '⚔️', desc: 'Pokonaj pierwszego przeciwnika w walce.' },
  { id: 'ach_boss_slayer', name: 'Pogromca Bossów', icon: '☠️', desc: 'Pokonaj legendarnego przeciwnika lub ducha.' },
  { id: 'ach_crafter', name: 'Mistrz Rzemiosła', icon: '⚒️', desc: 'Wytwórz przedmiot w Kuźni, Zielarstwie lub Talizmanach.' },
  { id: 'ach_disarm', name: 'Ostrożny Trop', icon: '🧩', desc: 'Wykryj i rozbrój pułapkę.' },
  { id: 'ach_runes', name: 'Władca Run', icon: 'ᛟ', desc: 'Rozwiąż zagadkę trzech kamieni pod Wielkim Kurhanem.' },
  { id: 'ach_forest_friend', name: 'Przyjaciel Puszczy', icon: '🦌', desc: 'Zawrzyj pokój z Leszym w Świętym Gaju.' },
  { id: 'ach_water_keeper', name: 'Opiekun Wód', icon: '💧', desc: 'Uspokój Rusałkę Marzannę nad Brodem na Wiśle.' },
  { id: 'ach_baltic', name: 'Ku Słonemu Morzu', icon: '🌊', desc: 'Dotrzyj nad Brzeg Jantaru (Bałtyk).' },
  { id: 'ach_royal_amber', name: 'Złoty Jantar', icon: '🟡', desc: 'Odzyskaj Jantar Królewski z Brzegu Bałtyku.' },
  { id: 'ach_combo', name: 'Taniec Żywiołów', icon: '⚡', desc: 'Wykonaj kombinację żywiołów w walce.' },
  { id: 'ach_scholar', name: 'Badacz Przodków', icon: '📖', desc: 'Odkryj co najmniej 10 wpisów w Księdze Wiedzy.' },
  { id: 'ach_defender', name: 'Obrońca Znicza', icon: '🔥', desc: 'Ukończ główny wątek „Pieśń Popiołu i Bursztynu”.' },
  { id: 'ach_vault_prince', name: 'Dziedzic Wenedów', icon: '👑', desc: 'Ukończ zadanie „Skarbiec Księcia Wenedów”.' },
  { id: 'ach_strzyga_lair', name: 'Pogromca Pieczary', icon: '🦇', desc: 'Zgładź Matkę Strzyg w Pieczarze pod Dymarkami.' },
  { id: 'ach_aesti_pact', name: 'Przymierze Słonego Morza', icon: '⛵', desc: 'Ukończ zadanie „Przymierze Żeglarzy Estów”.' },
  { id: 'ach_master_smith', name: 'Runiczny Kowal', icon: 'ᛉ', desc: 'Wyryj świętą runę na broni w Rzemiośle.' },
];

const GLOBAL_KEY = 'wrota_nawii_achievements_v1';

export function loadGlobalAchievements(): string[] {
  try {
    const raw = localStorage.getItem(GLOBAL_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function saveGlobalAchievements(list: string[]): void {
  try {
    localStorage.setItem(GLOBAL_KEY, JSON.stringify(Array.from(new Set(list))));
  } catch {
    // ignoruj brak storage
  }
}

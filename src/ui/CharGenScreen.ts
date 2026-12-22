import { ARCHETYPES, DEITIES, HERO_PORTRAITS, SLAVIC_NAMES, STAT_LABELS } from '../data/classes';
import type { UiSfxKind } from '../engine/FoleySynth';
import { getPortraitUrl } from '../engine/Portraits';
import type { ArchetypeId, DeityId, StatKey, Stats } from '../types/game';

export interface CharGenResult {
  name: string;
  portraitId: string;
  archetype: ArchetypeId;
  deity: DeityId;
  stats: Stats;
}

export class CharGenScreen {
  private container: HTMLElement;
  private onStart: (res: CharGenResult) => void;
  private onBack: () => void;
  private onUiSfx?: (kind: UiSfxKind) => void;

  private name = 'Mściwój';
  private portraitId = HERO_PORTRAITS[0];
  private archetype: ArchetypeId = 'druzynnik';
  private deity: DeityId = 'perun';
  private stats: Stats = { ...ARCHETYPES.druzynnik.baseStats };
  private pool = 6;

  constructor(container: HTMLElement, onStart: (res: CharGenResult) => void, onBack: () => void, onUiSfx?: (kind: UiSfxKind) => void) {
    this.container = container;
    this.onStart = onStart;
    this.onBack = onBack;
    this.onUiSfx = onUiSfx;
  }

  public show(): void {
    this.container.classList.remove('hidden');
    this.render();
  }

  public hide(): void {
    this.container.classList.add('hidden');
  }

  private render(): void {
    const arch = ARCHETYPES[this.archetype];
    const deity = DEITIES[this.deity];
    const statKeys: StatKey[] = ['str', 'dex', 'con', 'wis', 'int', 'cha'];

    this.container.innerHTML = `
      <div class="chargen-frame">
        <div class="chargen-header">
          <h1>Stwórz Bohatera Rodu</h1>
          <button type="button" id="cg-roll-btn" class="btn btn-sm">🎲 Rzut Kośćmi</button>
        </div>

        <div class="chargen-body scroller">
          <!-- Lewa kolumna: Portret i imię -->
          <div class="cg-box">
            <h2>Wizerunek i Imię</h2>
            <div class="cg-portrait-preview">
              <img src="${getPortraitUrl(this.portraitId)}" alt="Wybrany portret" />
            </div>
            <div class="cg-portrait-grid">
              ${HERO_PORTRAITS.map(
                (pid) => `
                  <button type="button" class="cg-portrait-opt ${pid === this.portraitId ? 'active' : ''}" data-pid="${pid}" aria-label="Portret ${pid}">
                    <img src="${getPortraitUrl(pid)}" alt="" />
                  </button>`,
              ).join('')}
            </div>
            <label for="cg-name-input" style="font-size:0.8rem;color:var(--text-muted);display:block;margin-bottom:0.25rem;">Imię bohatera:</label>
            <div class="cg-name-row">
              <input id="cg-name-input" class="cg-input" type="text" maxlength="20" value="${this.name}" />
              <button type="button" id="cg-rand-name" class="btn btn-sm" title="Losuj imię słowiańskie">Losuj</button>
            </div>
          </div>

          <!-- Środkowa kolumna: Stan/Klasa i Bóstwo -->
          <div class="cg-box">
            <h2>Droga Życia (Klasa)</h2>
            <div class="cg-choice-grid">
              ${(Object.keys(ARCHETYPES) as ArchetypeId[])
                .map((id) => {
                  const a = ARCHETYPES[id];
                  return `
                    <button type="button" class="cg-card ${id === this.archetype ? 'active' : ''}" data-arch="${id}">
                      <div class="cg-card-title">${a.name}</div>
                      <div class="cg-card-desc">${a.shortDesc}</div>
                    </button>`;
                })
                .join('')}
            </div>
            <p style="font-size:0.84rem;color:var(--parchment-dim);margin:0 0 0.9rem;line-height:1.4;">${arch.lore}</p>

            <h2>Bóstwo Opiekuńcze</h2>
            <div class="cg-choice-grid">
              ${(Object.keys(DEITIES) as DeityId[])
                .map((id) => {
                  const d = DEITIES[id];
                  return `
                    <button type="button" class="cg-card ${id === this.deity ? 'active' : ''}" data-deity="${id}">
                      <div class="cg-card-title">${d.symbol} ${d.name}</div>
                      <div class="cg-card-desc">${d.domain}<br/><span style="color:var(--amber-glow);">${d.bonusDesc}</span></div>
                    </button>`;
                })
                .join('')}
            </div>
          </div>

          <!-- Prawa kolumna: Cechy -->
          <div class="cg-box">
            <h2>Cechy Postaci</h2>
            ${statKeys
              .map((k) => {
                const bonus = deity.statBonus[k] ?? 0;
                const total = this.stats[k] + bonus;
                return `
                  <div class="cg-stat-row" title="${STAT_LABELS[k].desc}">
                    <div>
                      <strong>${STAT_LABELS[k].name}</strong>
                      ${bonus ? `<span style="color:var(--amber-glow);font-size:0.75rem;"> (+${bonus})</span>` : ''}
                    </div>
                    <div class="cg-stat-controls">
                      <button type="button" class="btn cg-stat-btn" data-dec="${k}" ${this.stats[k] <= 7 ? 'disabled' : ''}>−</button>
                      <span class="cg-stat-val">${total}</span>
                      <button type="button" class="btn cg-stat-btn" data-inc="${k}" ${this.pool <= 0 || this.stats[k] >= 18 ? 'disabled' : ''}>+</button>
                    </div>
                  </div>`;
              })
              .join('')}
            <div class="cg-pool">
              <span>Punkty do rozdania:</span>
              <strong style="color:var(--amber-glow);font-size:1.05rem;">${this.pool}</strong>
            </div>
            <p style="font-size:0.77rem;color:var(--text-muted);margin:0.7rem 0 0;line-height:1.35;">
              Zdrowie startowe: <strong>${arch.baseHp + Math.floor((this.stats.con + (deity.statBonus.con ?? 0) - 10) / 2)}</strong> ·
              Obrona: <strong>${arch.baseArmor + Math.floor((this.stats.dex + (deity.statBonus.dex ?? 0) - 10) / 2)}</strong>
            </p>
          </div>
        </div>

        <div class="chargen-footer">
          <button type="button" id="cg-back-btn" class="btn">← Powrót</button>
          <button type="button" id="cg-start-btn" class="btn btn-primary">Wkrocz do Grodu Wiszno →</button>
        </div>
      </div>
    `;

    this.container.querySelector('#cg-name-input')?.addEventListener('input', (e) => {
      this.name = (e.target as HTMLInputElement).value;
    });
    this.container.querySelector('#cg-rand-name')?.addEventListener('click', () => {
      this.onUiSfx?.('dice');
      this.name = SLAVIC_NAMES[Math.floor(Math.random() * SLAVIC_NAMES.length)];
      this.render();
    });
    this.container.querySelectorAll('[data-pid]').forEach((el) => {
      el.addEventListener('click', () => {
        this.onUiSfx?.('tab');
        this.portraitId = (el as HTMLElement).dataset.pid!;
        this.render();
      });
    });
    this.container.querySelectorAll('[data-arch]').forEach((el) => {
      el.addEventListener('click', () => {
        this.onUiSfx?.('tab');
        this.archetype = (el as HTMLElement).dataset.arch as ArchetypeId;
        this.stats = { ...ARCHETYPES[this.archetype].baseStats };
        this.pool = 6;
        this.render();
      });
    });
    this.container.querySelectorAll('[data-deity]').forEach((el) => {
      el.addEventListener('click', () => {
        this.deity = (el as HTMLElement).dataset.deity as DeityId;
        this.onUiSfx?.(`deity_${this.deity}` as UiSfxKind);
        this.render();
      });
    });
    this.container.querySelectorAll('[data-inc]').forEach((el) => {
      el.addEventListener('click', () => {
        const k = (el as HTMLElement).dataset.inc as StatKey;
        if (this.pool > 0 && this.stats[k] < 18) {
          this.onUiSfx?.('click');
          this.stats[k] += 1;
          this.pool -= 1;
          this.render();
        }
      });
    });
    this.container.querySelectorAll('[data-dec]').forEach((el) => {
      el.addEventListener('click', () => {
        const k = (el as HTMLElement).dataset.dec as StatKey;
        if (this.stats[k] > 7) {
          this.onUiSfx?.('click');
          this.stats[k] -= 1;
          this.pool += 1;
          this.render();
        }
      });
    });
    this.container.querySelector('#cg-roll-btn')?.addEventListener('click', () => {
      this.onUiSfx?.('dice');
      const rollStat = () => 9 + Math.floor(Math.random() * 7);
      this.stats = {
        str: rollStat(),
        dex: rollStat(),
        con: rollStat(),
        wis: rollStat(),
        int: rollStat(),
        cha: rollStat(),
      };
      this.pool = 4;
      this.render();
    });
    this.container.querySelector('#cg-back-btn')?.addEventListener('click', () => {
      this.onUiSfx?.('close');
      this.onBack();
    });
    this.container.querySelector('#cg-start-btn')?.addEventListener('click', () => {
      this.onUiSfx?.('quest_start');
      this.onStart({
        name: this.name.trim() || 'Mściwój',
        portraitId: this.portraitId,
        archetype: this.archetype,
        deity: this.deity,
        stats: { ...this.stats },
      });
    });
  }
}

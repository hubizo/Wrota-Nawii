import { ABILITIES } from '../data/classes';
import { getItem } from '../data/items';
import { QUESTS } from '../data/quests';
import { getEffectiveMaxHp, STATUS_COLORS } from '../engine/CombatSystem';
import type { GameEngine } from '../engine/GameEngine';
import { formatKeyCode } from '../engine/KeybindSystem';
import { getPortraitUrl } from '../engine/Portraits';
import {
  getActiveQuestIds,
  getCompanionQuestReadyMap,
  getQuestCurrentObjective,
  getTrackedQuestId,
} from '../engine/QuestSystem';
import type { ContextMenuAction, HoverTarget, PanelTab } from '../types/game';

const FORMATION_LABELS = { wedge: 'Klin', line: 'Linia', circle: 'Krąg', flank: 'Flanka' };
const AI_LABELS = { aggressive: 'Agresywne', defensive: 'Obronne', manual: 'Ręczne' };

export class HudController {
  private container: HTMLElement;
  private engine: GameEngine;
  private onOpenPanel: (tab: PanelTab) => void;
  private toastMsg = '';
  private toastUntil = 0;
  private trackerCollapsed = false;
  private logFilter: 'all' | 'combat' | 'quest' | 'dialogue' | 'loot' = 'all';

  private tooltipEl: HTMLElement | null = null;
  private ctxMenuEl: HTMLElement | null = null;
  private zoneBannerEl: HTMLElement | null = null;
  private lowHpVignetteEl: HTMLElement | null = null;
  private zoneBannerTimer: number | null = null;

  constructor(container: HTMLElement, engine: GameEngine, onOpenPanel: (tab: PanelTab) => void) {
    this.container = container;
    this.engine = engine;
    this.onOpenPanel = onOpenPanel;
    this.buildShell();
  }

  public showToast(msg: string): void {
    this.toastMsg = msg;
    this.toastUntil = performance.now() + 3400;
    this.render();
  }

  public showZoneTransition(name: string, subtitle: string): void {
    if (!this.zoneBannerEl) return;
    this.zoneBannerEl.innerHTML = `
      <div class="zone-banner-rune">✦ ᛟ ✦</div>
      <div class="zone-banner-title">${name}</div>
      <div class="zone-banner-sub">${subtitle}</div>
    `;
    this.zoneBannerEl.classList.remove('hidden');
    this.zoneBannerEl.classList.remove('fade-out');
    if (this.zoneBannerTimer !== null) window.clearTimeout(this.zoneBannerTimer);
    this.zoneBannerTimer = window.setTimeout(() => {
      this.zoneBannerEl?.classList.add('fade-out');
      window.setTimeout(() => this.zoneBannerEl?.classList.add('hidden'), 650);
    }, 2100);
  }

  public setHoverTarget(target: HoverTarget | null): void {
    if (!this.tooltipEl) return;
    if (!target) {
      this.tooltipEl.classList.add('hidden');
      return;
    }
    const kindLabels: Record<HoverTarget['kind'], string> = {
      merchant: '⚖ Kupiec',
      npc: 'Mieszkaniec',
      companion: '★ Towarzysz',
      enemy: '⚔ Wróg',
      boss: '☠ Boss',
      container: 'Skrzynia / Zioła',
      prop: 'Obiekt',
      portal: 'Przejście',
      trap: '⚠ Pułapka',
    };
    const hpBar =
      target.hp !== undefined && target.maxHp
        ? `<div class="tt-hp"><div class="tt-hp-fill" style="width:${Math.max(0, Math.min(100, (target.hp / target.maxHp) * 100))}%"></div><span>${Math.round(target.hp)}/${target.maxHp} PŻ</span></div>`
        : '';
    this.tooltipEl.className = `hover-tooltip kind-${target.kind}`;
    this.tooltipEl.innerHTML = `
      <div class="tt-head">
        <span class="tt-badge">${kindLabels[target.kind]}</span>
        <span class="tt-name">${target.name}</span>
      </div>
      <div class="tt-sub">${target.subtitle}${target.threat ? ` · ${target.threat}` : ''}</div>
      ${hpBar}
      <div class="tt-hint">${target.hint}</div>
    `;
    const x = Math.min(window.innerWidth - 250, Math.max(12, target.screenX + 18));
    const y = Math.min(window.innerHeight - 135, Math.max(50, target.screenY + 14));
    this.tooltipEl.style.left = `${x}px`;
    this.tooltipEl.style.top = `${y}px`;
  }

  public showContextMenu(x: number, y: number, title: string, actions: ContextMenuAction[]): void {
    if (!this.ctxMenuEl) return;
    this.ctxMenuEl.innerHTML = `
      <div class="ctx-title">${title}</div>
      ${actions
        .map(
          (a, i) =>
            `<button type="button" class="ctx-item accent-${a.accent ?? 'none'}" data-ctx-idx="${i}"><span>${a.icon}</span><span>${a.label}</span></button>`,
        )
        .join('')}
    `;
    const px = Math.min(window.innerWidth - 220, Math.max(8, x));
    const py = Math.min(window.innerHeight - 200, Math.max(48, y));
    this.ctxMenuEl.style.left = `${px}px`;
    this.ctxMenuEl.style.top = `${py}px`;
    this.ctxMenuEl.classList.remove('hidden');

    this.ctxMenuEl.querySelectorAll('[data-ctx-idx]').forEach((btn) => {
      btn.addEventListener('mouseenter', () => this.engine.audio.playUiSfx('hover'));
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const idx = Number((btn as HTMLElement).dataset.ctxIdx);
        this.engine.audio.playUiSfx('click');
        this.hideContextMenu();
        actions[idx]?.action();
      });
    });
  }

  public hideContextMenu(): void {
    this.ctxMenuEl?.classList.add('hidden');
  }

  private buildShell(): void {
    this.container.innerHTML = `
      <div id="low-hp-vignette" class="low-hp-vignette hidden"></div>
      <header class="hud-top hud-interactive" id="hud-top"></header>
      <nav class="hud-left hud-interactive" id="hud-left" aria-label="Narzędzia drużyny"></nav>
      <div class="center-hud-area" id="hud-center"></div>
      <aside class="hud-right hud-interactive scroller" id="hud-right" aria-label="Drużyna"></aside>
      <footer class="hud-bottom hud-interactive" id="hud-bottom"></footer>
      <div id="hover-tooltip" class="hover-tooltip hidden"></div>
      <div id="context-menu" class="context-menu hud-interactive hidden"></div>
      <div id="zone-banner" class="zone-banner hidden"></div>
    `;
    this.tooltipEl = this.container.querySelector('#hover-tooltip');
    this.ctxMenuEl = this.container.querySelector('#context-menu');
    this.zoneBannerEl = this.container.querySelector('#zone-banner');
    this.lowHpVignetteEl = this.container.querySelector('#low-hp-vignette');
  }

  public render(): void {
    const state = this.engine.state;
    if (!state) return;

    // Ostrzegawcza czerwona winieta przy niskim PŻ bohatera
    const hero = state.party[0];
    if (hero && this.lowHpVignetteEl) {
      const ratio = hero.hp / Math.max(1, getEffectiveMaxHp(hero));
      this.lowHpVignetteEl.classList.toggle('hidden', !hero.alive || ratio > 0.3);
    }

    // 1. Górny pasek z nazwą aktualnej muzyki strefowej / bojowej
    const topEl = this.container.querySelector('#hud-top');
    if (topEl) {
      const meta = this.engine.audio.getCurrentTrackMeta();
      const trackLabel = meta.label;
      const weatherMap = {
        clear: '☀ Pogodnie',
        fog: '🌫 Mgła',
        rain: '🌧 Deszcz',
        storm: '⛈ Burza Peruna',
      };
      topEl.innerHTML = `
        <div class="hud-top-group">
          <span class="hud-zone-title">${this.engine.currentZone.name}</span>
          <span class="hud-pill">${this.engine.getFormattedClock()}</span>
          ${!this.engine.currentZone.isInterior ? `<span class="hud-pill">${weatherMap[this.engine.weather]}</span>` : ''}
          <span class="hud-pill hud-music ${this.engine.inCombat ? 'music-combat' : ''}" title="${meta.moodLabel}: ${meta.description}">♪ ${trackLabel}</span>
          ${this.engine.inCombat ? `<span class="hud-pill combat">⚔ W walce</span>` : ''}
          ${this.engine.paused ? `<span class="hud-pill paused">❚❚ Pauza</span>` : ''}
        </div>
        <div class="hud-top-group">
          <span class="hud-pill" title="Bursztyny — waluta plemienna">🟡 ${state.amber} burszt.</span>
          <span class="hud-pill" title="Rzymskie denary — waluta kupiecka">⚪ ${state.denars} den.</span>
          <span class="hud-pill" title="Cześć w oczach ludu">✦ Cześć: ${state.reputation >= 0 ? '+' : ''}${state.reputation}</span>
          <button type="button" class="btn btn-sm" id="hud-mute-btn" title="Wycisz / włącz dźwięk">
            ${this.engine.settings.muted ? '🔇' : '🔊'}
          </button>
        </div>
      `;
      topEl.querySelector('#hud-mute-btn')?.addEventListener('click', () => {
        this.engine.audio.unlock();
        const nextMuted = !this.engine.settings.muted;
        this.engine.updateSettings({ muted: nextMuted });
        if (!nextMuted) this.engine.audio.playUiSfx('click');
      });
    }

    // 2. Lewy pasek narzędzi
    const leftEl = this.container.querySelector('#hud-left');
    if (leftEl) {
      const kb = this.engine.keybinds;
      const buttons: { id: string; icon: string; key: string; title: string; onClick: () => void }[] = [
        { id: 'worldmap', icon: '🗺️', key: formatKeyCode(kb.worldmap), title: 'Mapa świata', onClick: () => this.onOpenPanel('worldmap') },
        { id: 'journal', icon: '📜', key: formatKeyCode(kb.journal), title: 'Kronika zadań', onClick: () => this.onOpenPanel('journal') },
        { id: 'inventory', icon: '🎒', key: formatKeyCode(kb.inventory), title: 'Ekwipunek', onClick: () => this.onOpenPanel('inventory') },
        { id: 'crafting', icon: '⚒️', key: formatKeyCode(kb.crafting), title: 'Rzemiosło, zielarstwo i kuźnia', onClick: () => this.onOpenPanel('crafting') },
        { id: 'character', icon: '🛡️', key: formatKeyCode(kb.character), title: 'Karta postaci i talenty', onClick: () => this.onOpenPanel('character') },
        { id: 'codex', icon: '📖', key: formatKeyCode(kb.codex), title: 'Księga wiedzy', onClick: () => this.onOpenPanel('codex') },
        { id: 'interact', icon: '✨', key: formatKeyCode(kb.interact), title: 'Szybka interakcja z najbliższym obiektem / NPC', onClick: () => this.engine.quickInteractNearest() },
        { id: 'camp', icon: '🔥', key: formatKeyCode(kb.camp), title: 'Obozowisko (odpoczynek)', onClick: () => this.engine.restAtCamp() },
        { id: 'ai', icon: '⚔', key: 'AI', title: `Zachowanie drużyny: ${AI_LABELS[state.aiMode]}`, onClick: () => this.engine.cycleAiMode() },
        { id: 'form', icon: '◬', key: 'Szyk', title: `Szyk: ${FORMATION_LABELS[state.formation]}`, onClick: () => this.engine.cycleFormation() },
        { id: 'menu', icon: '⚙️', key: 'Menu', title: 'Zapis / Wczytanie / Ustawienia', onClick: () => this.onOpenPanel('menu') },
      ];
      leftEl.innerHTML = buttons
        .map(
          (b) => `
            <button type="button" class="tool-btn" data-tool="${b.id}" title="${b.title}">
              <span>${b.icon}</span>
              <span class="tool-key">${b.key}</span>
            </button>`,
        )
        .join('');
      buttons.forEach((b) => {
        leftEl.querySelector(`[data-tool="${b.id}"]`)?.addEventListener('click', () => {
          this.engine.audio.unlock();
          b.onClick();
        });
      });
    }

    // 3. Środek: pasek Bossa, pauza, toasty, podpowiedź zdolności
    const centerEl = this.container.querySelector('#hud-center');
    if (centerEl) {
      const boss = this.engine.getActiveBoss();
      const showToast = performance.now() < this.toastUntil && this.toastMsg;
      const armedName = this.engine.armedAbility ? ABILITIES[this.engine.armedAbility.abilityId]?.name : null;

      // Śledzik aktywnego zadania (Kronika Zadań 3.0)
      const activeIds = getActiveQuestIds(state);
      const trackedId = getTrackedQuestId(state);
      const trackedQuest = trackedId ? QUESTS[trackedId] : null;
      const obj = trackedId ? getQuestCurrentObjective(trackedId, state) : null;
      const targetZoneName = obj?.targetZone ? this.engine.zones[obj.targetZone]?.name : undefined;

      centerEl.innerHTML = `
        ${
          trackedQuest && obj
            ? `<div class="quest-tracker hud-interactive ${obj.ready ? 'qt-is-ready' : ''} ${this.trackerCollapsed ? 'collapsed' : ''}">
                <div class="qt-head">
                  <span class="qt-title" id="qt-open-btn" title="Otwórz Kronikę Zadań (J)">${obj.ready ? '✓' : '📜'} ${trackedQuest.title}</span>
                  <div class="qt-controls">
                    ${
                      activeIds.length > 1
                        ? `<button type="button" class="qt-nav" id="qt-prev-btn" title="Poprzednie zadanie">◀</button>
                           <span class="qt-count">${activeIds.indexOf(trackedId!) + 1}/${activeIds.length}</span>
                           <button type="button" class="qt-nav" id="qt-next-btn" title="Następne zadanie">▶</button>`
                        : ''
                    }
                    <button type="button" class="qt-toggle" id="qt-toggle-btn" title="Zwiń / rozwiń">${this.trackerCollapsed ? '+' : '−'}</button>
                  </div>
                </div>
                ${
                  this.trackerCollapsed
                    ? ''
                    : `<div class="qt-body" id="qt-body-btn">
                        ${obj.ready ? `<div class="qt-ready">✓ Gotowe do oddania!</div>` : ''}
                        <div>${obj.hint}</div>
                        ${targetZoneName ? `<div class="qt-zone">📍 ${targetZoneName}</div>` : ''}
                      </div>`
                }
              </div>`
            : ''
        }
        ${
          boss
            ? `<div class="boss-bar-wrap">
                <div class="boss-bar-name">☠ ${boss.name} <span>Poz. ${boss.level}</span></div>
                <div class="boss-hp-track">
                  <div class="boss-hp-fill" style="width:${Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100))}%"></div>
                  <span class="boss-hp-text">${Math.round(boss.hp)} / ${boss.maxHp}</span>
                </div>
              </div>`
            : ''
        }
        ${this.engine.paused ? `<div class="pause-banner">Pauza Taktyczna · [Spacja] wznawia</div>` : ''}
        ${showToast ? `<div class="toast-banner">${this.toastMsg}</div>` : ''}
        ${armedName ? `<div class="armed-hint">Wybierz cel dla: <strong>${armedName}</strong> · [Esc] anuluje</div>` : ''}
      `;
      centerEl.querySelector('#qt-toggle-btn')?.addEventListener('click', () => {
        this.engine.audio.playUiSfx('tab');
        this.trackerCollapsed = !this.trackerCollapsed;
        this.render();
      });
      centerEl.querySelector('#qt-prev-btn')?.addEventListener('click', () => this.engine.cycleTrackedQuest(-1));
      centerEl.querySelector('#qt-next-btn')?.addEventListener('click', () => this.engine.cycleTrackedQuest(1));
      centerEl.querySelector('#qt-open-btn')?.addEventListener('click', () => this.onOpenPanel('journal'));
      centerEl.querySelector('#qt-body-btn')?.addEventListener('click', () => this.onOpenPanel('journal'));
    }

    // 4. Prawy pasek portretów drużyny + przycisk rozmowy z towarzyszem + Minimapa z legendą
    const rightEl = this.container.querySelector('#hud-right');
    if (rightEl) {
      const compReadyMap = getCompanionQuestReadyMap(state);
      const cards = state.party
        .map((m, idx) => {
          const maxHp = getEffectiveMaxHp(m);
          const pct = Math.max(0, Math.min(100, (m.hp / maxHp) * 100));
          const hpClass = pct > 55 ? 'healthy' : pct > 28 ? 'warn' : '';
          const selected = state.selectedMemberIds.includes(m.id);
          const compReady = !m.isPlayer && Boolean(compReadyMap[m.id]);
          return `
            <div class="party-card ${selected ? 'selected' : ''} ${m.alive ? '' : 'dead'}" data-member="${m.id}" title="${m.name} (${idx + 1})">
              <div class="party-portrait-wrap">
                <img src="${getPortraitUrl(m.portraitId)}" alt="${m.name}" />
                ${!m.isPlayer ? `<button type="button" class="party-talk-btn ${compReady ? 'quest-ready' : ''}" data-talk="${m.id}" title="${compReady ? `Porozmawiaj z ${m.name} — zadanie gotowe!` : `Porozmawiaj z ${m.name}`}">${compReady ? '✓' : '💬'}</button>` : ''}
                ${m.statPoints > 0 ? `<span class="party-levelup-badge">+${m.statPoints}</span>` : ''}
                <div class="party-statuses">
                  ${m.statuses.map((s) => `<span class="status-dot" style="background:${STATUS_COLORS[s.type]}" title="${s.type}"></span>`).join('')}
                </div>
              </div>
              <div class="party-name">${m.name}</div>
              <div class="hp-bar">
                <div class="hp-bar-fill ${hpClass}" style="width:${pct}%"></div>
                <span class="hp-text">${Math.round(m.hp)}/${maxHp}</span>
              </div>
            </div>`;
        })
        .join('');

      const existingMm = rightEl.querySelector('#hud-minimap') as HTMLCanvasElement | null;
      if (!existingMm || rightEl.querySelectorAll('.party-card').length !== state.party.length) {
        rightEl.innerHTML = `
          ${cards}
          <button type="button" id="hud-select-all" class="btn btn-sm party-select-all">Wszyscy (0)</button>
          <div class="minimap-wrap">
            <canvas id="hud-minimap" class="minimap-canvas" width="96" height="96" title="Kliknij, aby przesunąć kamerę"></canvas>
            <div class="minimap-legend">
              <span title="Kupcy"><i style="background:#ffd15c"></i>K</span>
              <span title="Zadania (! / ✓)"><i style="background:#7ef79c"></i>!</span>
              <span title="Wrogowie"><i style="background:#e04f43"></i>W</span>
              <span title="Drużyna"><i style="background:#7ef084"></i>D</span>
            </div>
          </div>
        `;
        rightEl.querySelector('#hud-select-all')?.addEventListener('click', () => {
          state.selectedMemberIds = state.party.map((m) => m.id);
          this.engine.audio.playUiSfx('select_all');
          this.engine.heroSpeak('select', false);
          this.render();
        });
      } else {
        state.party.forEach((m) => {
          const card = rightEl.querySelector(`[data-member="${m.id}"]`);
          if (!card) return;
          card.classList.toggle('selected', state.selectedMemberIds.includes(m.id));
          card.classList.toggle('dead', !m.alive);
          const maxHp = getEffectiveMaxHp(m);
          const pct = Math.max(0, Math.min(100, (m.hp / maxHp) * 100));
          const fill = card.querySelector('.hp-bar-fill') as HTMLElement | null;
          if (fill) {
            fill.style.width = `${pct}%`;
            fill.className = `hp-bar-fill ${pct > 55 ? 'healthy' : pct > 28 ? 'warn' : ''}`;
          }
          const txt = card.querySelector('.hp-text');
          if (txt) txt.textContent = `${Math.round(m.hp)}/${maxHp}`;
        });
      }

      rightEl.querySelectorAll('[data-member]').forEach((card) => {
        (card as HTMLElement).onclick = () => {
          const id = (card as HTMLElement).dataset.member!;
          state.selectedMemberIds = [id];
          this.engine.audio.playUiSfx('select_member');
          const member = state.party.find((p) => p.id === id);
          if (member) this.engine.memberSpeak(member, 'select', true);
          this.render();
        };
      });
      rightEl.querySelectorAll('[data-talk]').forEach((btn) => {
        (btn as HTMLElement).onclick = (ev) => {
          ev.stopPropagation();
          this.engine.talkToCompanion((btn as HTMLElement).dataset.talk!);
        };
      });

      const mm = rightEl.querySelector('#hud-minimap') as HTMLCanvasElement | null;
      if (mm) {
        if (!mm.dataset.bound) {
          mm.dataset.bound = '1';
          mm.style.cursor = 'pointer';
          mm.addEventListener('click', (ev) => {
            const rect = mm.getBoundingClientRect();
            const nx = (ev.clientX - rect.left) / rect.width;
            const ny = (ev.clientY - rect.top) / rect.height;
            this.engine.panCameraToMinimapPos(nx, ny);
          });
        }
        this.engine.renderMinimap(mm);
      }
    }

    // 5. Dolny panel zdolności + Kronika Wydarzeń + Pauza
    const bottomEl = this.container.querySelector('#hud-bottom');
    if (bottomEl) {
      const activeMember = state.party.find((m) => m.id === state.selectedMemberIds[0]) ?? state.party[0];
      const abilityButtons = activeMember.abilities
        .slice(0, 4)
        .map((abId) => {
          const ab = ABILITIES[abId];
          if (!ab) return '';
          const charges = activeMember.charges[abId] ?? 0;
          const cd = Math.ceil(activeMember.cooldowns[abId] ?? 0);
          const isArmed =
            this.engine.armedAbility?.memberId === activeMember.id &&
            this.engine.armedAbility?.abilityId === abId;
          return `
            <button type="button" class="ability-btn ${isArmed ? 'armed' : ''}" data-ab="${abId}" title="${ab.name}: ${ab.description}" ${charges <= 0 || cd > 0 || !activeMember.alive ? 'disabled' : ''}>
              <span class="ab-charges">${charges}</span>
              <span class="ab-symbol">${ab.icon}</span>
              <span>${ab.name.split(' ')[0]}</span>
              ${cd > 0 ? `<span class="ab-cd">${cd}s</span>` : ''}
            </button>`;
        })
        .join('');

      const filteredLog = state.log.filter((l) => {
        if (this.logFilter === 'all') return true;
        if (this.logFilter === 'combat') return l.kind === 'combat';
        if (this.logFilter === 'quest') return l.kind === 'quest' || l.kind === 'lore';
        if (this.logFilter === 'dialogue') return l.kind === 'dialogue' || l.kind === 'ambient';
        return l.kind === 'loot' || l.kind === 'system';
      });
      const logLines = filteredLog
        .slice(-26)
        .map((l) => `<p class="log-line log-${l.kind}"><span class="log-time">[${l.time}]</span>${l.text}</p>`)
        .join('');

      const quick = this.engine.getQuickConsumables();
      const healQty = quick.healId ? this.engine.getItemQty(quick.healId) : 0;
      const buffQty = quick.buffId ? this.engine.getItemQty(quick.buffId) : 0;
      const healName = quick.healId ? getItem(quick.healId)?.name ?? 'Odwar' : 'Brak';
      const buffName = quick.buffId ? getItem(quick.buffId)?.name ?? 'Eliksir' : 'Brak';

      bottomEl.innerHTML = `
        <div class="ability-bar">
          <div class="ability-bar-header">
            <span><strong>${activeMember.name}</strong> · Obrzędy i Zdolności</span>
            <span>Szyk: ${FORMATION_LABELS[state.formation]} · AI: ${AI_LABELS[state.aiMode]}</span>
          </div>
          <div class="ability-slots">${abilityButtons}</div>
          <div class="ability-quick-actions">
            <button type="button" class="btn btn-sm" id="hud-btn-qheal" title="Szybkie leczenie (${formatKeyCode(this.engine.keybinds.quickHeal)}): ${healName}" ${quick.healId ? '' : 'disabled'}>🧪 ${formatKeyCode(this.engine.keybinds.quickHeal)} (${healQty})</button>
            <button type="button" class="btn btn-sm" id="hud-btn-qbuff" title="Szybkie wzmocnienie/maść (${formatKeyCode(this.engine.keybinds.quickBuff)}): ${buffName}" ${quick.buffId ? '' : 'disabled'}>✨ ${formatKeyCode(this.engine.keybinds.quickBuff)} (${buffQty})</button>
            <button type="button" class="btn btn-sm" id="hud-btn-center" title="Wycentruj kamerę (${formatKeyCode(this.engine.keybinds.centerCamera)})">${formatKeyCode(this.engine.keybinds.centerCamera)}</button>
            <button type="button" class="btn btn-sm" id="hud-btn-tab" title="Podświetl obiekty (${formatKeyCode(this.engine.keybinds.highlight)})">${formatKeyCode(this.engine.keybinds.highlight)}</button>
          </div>
        </div>
        <div class="chronicle-panel">
          <div class="chronicle-filters">
            <button type="button" class="cf-btn ${this.logFilter === 'all' ? 'active' : ''}" data-lf="all" title="Wszystkie wpisy">Wszystko</button>
            <button type="button" class="cf-btn ${this.logFilter === 'combat' ? 'active' : ''}" data-lf="combat" title="Walka">⚔</button>
            <button type="button" class="cf-btn ${this.logFilter === 'quest' ? 'active' : ''}" data-lf="quest" title="Zadania i wiedza">📜</button>
            <button type="button" class="cf-btn ${this.logFilter === 'dialogue' ? 'active' : ''}" data-lf="dialogue" title="Dialogi i przechodnie">💬</button>
            <button type="button" class="cf-btn ${this.logFilter === 'loot' ? 'active' : ''}" data-lf="loot" title="Łupy i system">🎒</button>
          </div>
          <div class="chronicle-log scroller" id="hud-chronicle-log">${logLines || '<p class="log-line" style="opacity:0.6;">Brak wpisów w tej kategorii.</p>'}</div>
        </div>
        <div class="hud-clock-box">
          <button type="button" id="hud-pause-btn" class="btn pause-btn ${this.engine.paused ? 'is-paused' : ''}">
            <span>${this.engine.paused ? '▶ WZNÓW' : '❚❚ PAUZA'}</span>
            <span style="font-size:0.68rem;opacity:0.85;">[${formatKeyCode(this.engine.keybinds.pause)}]</span>
          </button>
          <button type="button" id="hud-quicksave-btn" class="btn btn-sm">Zapis (${formatKeyCode(this.engine.keybinds.quickSave)})</button>
        </div>
      `;

      bottomEl.querySelectorAll('[data-lf]').forEach((el) => {
        el.addEventListener('click', () => {
          this.logFilter = (el as HTMLElement).dataset.lf as typeof this.logFilter;
          this.engine.audio.playUiSfx('tab');
          this.render();
        });
      });

      bottomEl.querySelectorAll('[data-ab]').forEach((el) => {
        el.addEventListener('click', () => {
          this.engine.armAbility(activeMember.id, (el as HTMLElement).dataset.ab!);
        });
      });
      bottomEl.querySelector('#hud-pause-btn')?.addEventListener('click', () => this.engine.togglePause());
      bottomEl.querySelector('#hud-btn-qheal')?.addEventListener('click', () => this.engine.useQuickSlot('heal'));
      bottomEl.querySelector('#hud-btn-qbuff')?.addEventListener('click', () => this.engine.useQuickSlot('buff'));
      bottomEl.querySelector('#hud-btn-center')?.addEventListener('click', () => {
        this.engine.audio.playUiSfx('click');
        this.engine.centerCameraOnParty();
      });
      bottomEl.querySelector('#hud-btn-tab')?.addEventListener('click', () => {
        this.engine.audio.playUiSfx('tab');
        this.engine.highlightAll = !this.engine.highlightAll;
      });
      bottomEl.querySelector('#hud-quicksave-btn')?.addEventListener('click', () => {
        this.engine.audio.playUiSfx('save');
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'F5' }));
      });

      const logContainer = bottomEl.querySelector('#hud-chronicle-log');
      if (logContainer) {
        logContainer.scrollTop = logContainer.scrollHeight;
      }
    }
  }
}

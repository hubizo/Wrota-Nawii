import { ACHIEVEMENTS, FACTION_META } from '../data/achievements';
import { BESTIARY } from '../data/bestiary';
import { DEITIES, STAT_LABELS, TALENTS } from '../data/classes';
import { CODEX_ENTRIES } from '../data/codex';
import { DIALOGUES } from '../data/dialogues';
import { ROAD_ENCOUNTERS } from '../data/encounters';
import { getItem } from '../data/items';
import { QUESTS } from '../data/quests';
import { CRAFTING_RECIPES } from '../data/recipes';
import { getActiveItemSets, WEAPON_RUNES, type WeaponRuneId } from '../data/sets';
import { formatChapterBody, getStoryChapter, STORY_CHAPTERS } from '../data/storyChapters';
import {
  INTRO_PRELOADER_LORE,
  loadGlobalSeenZoneIntros,
  ZONE_LORE_INTROS,
} from '../data/zoneLore';
import { ZONE_ORDER } from '../data/zones';
import {
  getCombatSummary,
  getDenarExchangeRate,
  getEffectiveArmor,
  getEffectiveMaxHp,
  getEffectiveStats,
  getTradePrices,
  getWeaponInfo,
} from '../engine/CombatSystem';
import type { GameEngine } from '../engine/GameEngine';
import { formatKeyCode, KEYBIND_META, type KeyAction } from '../engine/KeybindSystem';
import type { NarratorTrackId } from '../assets/voice/narratorManifest';
import { getPortraitUrl } from '../engine/Portraits';
import {
  getQuestCurrentObjective,
  getTrackedQuestId,
  getWorldMapQuestIndicators,
  isQuestReadyToTurnIn,
} from '../engine/QuestSystem';
import { getEncounterArtUrl, getEpilogueArtUrl, getChapterArtUrl, getZoneLoreArtUrl } from '../engine/SceneArt';
import {
  deleteSave,
  exportSaveJson,
  importSaveJson,
  listSaves,
  loadGame,
  SAVE_SLOTS,
  saveGame,
} from '../engine/SaveSystem';
import type { DialogueChoice, DialogueCondition, FactionId, ItemSlot, NpcData, PanelTab, StatKey, ZoneId } from '../types/game';

const SLOT_LABELS: Record<ItemSlot, string> = {
  weapon: 'Broń',
  offhand: 'Tarcza',
  armor: 'Pancerz',
  amulet: 'Amulet',
  ring: 'Zapinka',
};

export class ModalManager {
  private dlgModal: HTMLDialogElement;
  private dlgContent: HTMLElement;
  private panelModal: HTMLDialogElement;
  private panelContent: HTMLElement;
  private epilogueModal: HTMLDialogElement;
  private epilogueContent: HTMLElement;
  private engine: GameEngine;

  private activeTab: PanelTab = 'inventory';
  private activeQuestId: string | null = 'main_znicz';
  private journalFilter: 'active' | 'completed' | 'all' | 'story' = 'active';
  private pendingChapterId: string | null = null;
  private pendingZoneIntro: ZoneId | null = null;
  private activeKeybindListener: ((e: KeyboardEvent) => void) | null = null;
  private activeCodexCat: 'all' | 'bostwa' | 'bestie' | 'swiat' | 'rzemioslo' | 'bestiariusz' | 'dokonania' = 'all';
  private activeCraftCat: 'all' | 'herbalism' | 'smithing' | 'talisman' | 'runes' = 'all';
  private invFilter: 'all' | 'gear' | 'consumable' | 'material' | 'quest' = 'all';
  private invSort: 'default' | 'value' | 'name' = 'default';
  private activeMemberId: string | null = null;
  private dlgChoices: DialogueChoice[] = [];
  private onReturnTitle: () => void;

  constructor(engine: GameEngine, onReturnTitle: () => void) {
    this.engine = engine;
    this.onReturnTitle = onReturnTitle;
    this.dlgModal = document.querySelector('#modal-dialogue')!;
    this.dlgContent = document.querySelector('#modal-dialogue-content')!;
    this.panelModal = document.querySelector('#modal-panel')!;
    this.panelContent = document.querySelector('#modal-panel-content')!;
    this.epilogueModal = document.querySelector('#modal-epilogue')!;
    this.epilogueContent = document.querySelector('#modal-epilogue-content')!;

    this.dlgModal.addEventListener('close', () => {
      this.dlgModal.returnValue = '';
      if (this.engine.activeDialogue) {
        this.engine.activeDialogue = null;
      }
      if (this.pendingChapterId && !this.epilogueModal.open) {
        const nextId = this.pendingChapterId;
        this.pendingChapterId = null;
        window.setTimeout(() => this.openChapterCard(nextId), 120);
      }
    });
    this.panelModal.addEventListener('close', () => {
      this.panelModal.returnValue = '';
      this.engine.activeShopNpcId = null;
      this.clearKeybindCapture();
      this.engine.voice.stopNarration();
      this.engine.audio.playUiSfx('close');
    });
    this.epilogueModal.addEventListener('close', () => {
      this.epilogueModal.returnValue = '';
      this.engine.voice.stopNarration();
      if (this.pendingZoneIntro) {
        const nextZone = this.pendingZoneIntro;
        this.pendingZoneIntro = null;
        window.setTimeout(() => this.openZoneLoreCard(nextZone, true), 140);
      } else if (this.pendingChapterId && !this.dlgModal.open) {
        const nextChap = this.pendingChapterId;
        this.pendingChapterId = null;
        window.setTimeout(() => this.openChapterCard(nextChap), 140);
      }
    });

    // Skróty klawiszowe 1-6 w dialogach
    window.addEventListener('keydown', (e) => {
      if (!this.dlgModal.open) return;
      const n = Number(e.key);
      if (n >= 1 && n <= this.dlgChoices.length) {
        e.preventDefault();
        this.engine.selectDialogueChoice(this.dlgChoices[n - 1]);
      }
    });
  }

  // ==========================================================
  // Okno dialogowe z NPC
  // ==========================================================
  public openDialogue(npc: NpcData | null, dialogueId: string, nodeId: string): void {
    const tree = DIALOGUES[dialogueId];
    const node = tree?.nodes[nodeId];
    if (!node) return;

    const speaker = node.speaker ?? npc?.name ?? 'Nieznajomy';
    const portraitId = node.portraitId ?? npc?.portraitId ?? 'npc_villager';

    // Filtruj dostępne odpowiedzi
    const availableChoices: { choice: DialogueChoice; locked: boolean }[] = [];
    for (const c of node.choices) {
      const ok = this.engine.checkCondition(c.condition);
      if (ok || c.showIfLocked) {
        availableChoices.push({ choice: c, locked: !ok });
      }
    }
    this.dlgChoices = availableChoices.filter((x) => !x.locked).map((x) => x.choice);

    const interj =
      node.interjection &&
      this.engine.state?.party.some((m) => m.id === node.interjection!.companionId && m.alive) &&
      this.engine.checkCondition(node.interjection.condition)
        ? node.interjection
        : null;
    const interjName = interj
      ? this.engine.state?.party.find((m) => m.id === interj.companionId)?.name ?? 'Towarzysz'
      : '';

    this.dlgContent.innerHTML = `
      <div class="dialog-header">
        <h1 id="dialogue-speaker-name">${speaker}${npc?.title ? ` — <span style="font-size:0.85rem;color:var(--text-muted);font-weight:400;">${npc.title}</span>` : ''}</h1>
        <div style="display:flex;gap:8px;align-items:center;">
          ${node.voiceClipId ? `<button type="button" class="btn btn-sm" id="btn-dlg-replay-voice" title="Odsłuchaj kwestię">🔊 Odsłuchaj</button>` : ''}
          <form method="dialog"><button class="btn btn-sm" value="close">Zakończ</button></form>
        </div>
      </div>
      <div class="dialog-body scroller">
        <div class="dlg-layout">
          <div class="dlg-portrait">
            <img src="${getPortraitUrl(portraitId)}" alt="${speaker}" />
          </div>
          <div>
            <p class="dlg-text">${node.text}</p>
            ${interj ? `<div class="dlg-interjection"><strong>${interjName}:</strong> „${interj.text}”</div>` : ''}
            <div class="dlg-choices">
              ${(() => {
                let hotkeyNum = 0;
                return availableChoices
                  .map((item, idx) => {
                    const numLabel = item.locked ? '🔒' : `[${++hotkeyNum}]`;
                    const lockReason = item.locked ? this.describeLockReason(item.choice.condition) : '';
                    return `
                      <button type="button" class="dlg-choice-btn ${item.locked ? 'locked' : ''}" data-didx="${idx}" ${item.locked ? 'disabled' : ''}>
                        <span class="dlg-choice-num">${numLabel}</span>
                        <span>
                          ${item.choice.tag ? `<span class="dlg-choice-tag">${item.choice.tag}</span>` : ''}
                          ${item.choice.text}
                          ${lockReason ? `<span class="dlg-lock-reason">(${lockReason})</span>` : ''}
                        </span>
                      </button>`;
                  })
                  .join('');
              })()}
            </div>
          </div>
        </div>
      </div>
    `;

    this.dlgContent.querySelectorAll('[data-didx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number((btn as HTMLElement).dataset.didx);
        const item = availableChoices[idx];
        if (item && !item.locked) {
          this.engine.selectDialogueChoice(item.choice);
        }
      });
    });

    if (node.voiceClipId) {
      this.engine.playDialogueVoice(node.voiceClipId);
      this.dlgContent.querySelector('#btn-dlg-replay-voice')?.addEventListener('click', () => {
        this.engine.playDialogueVoice(node.voiceClipId!);
      });
    }

    if (!this.dlgModal.open) {
      this.dlgModal.showModal();
    }
  }

  public closeDialogue(): void {
    this.engine.stopDialogueVoice();
    if (this.dlgModal.open) this.dlgModal.close();
  }

  private describeLockReason(cond?: DialogueCondition): string {
    const state = this.engine.state;
    if (!cond || !state) return 'Niespełniony warunek';
    const player = state.party[0];
    const eff = getEffectiveStats(player);
    const parts: string[] = [];
    if (cond.statCheck && eff[cond.statCheck.stat] < cond.statCheck.min) {
      parts.push(`${STAT_LABELS[cond.statCheck.stat].name} ${cond.statCheck.min} — masz ${eff[cond.statCheck.stat]}`);
    }
    if (cond.hasItem && this.engine.getItemQty(cond.hasItem.id) < (cond.hasItem.qty ?? 1)) {
      const itName = getItem(cond.hasItem.id)?.name ?? cond.hasItem.id;
      const qty = cond.hasItem.qty ?? 1;
      parts.push(`Wymaga: ${itName}${qty > 1 ? ` ×${qty}` : ''}`);
    }
    if (cond.hasAmber !== undefined && state.amber < cond.hasAmber) {
      parts.push(`Wymaga: ${cond.hasAmber} burszt.`);
    }
    if (cond.hasDenars !== undefined && state.denars < cond.hasDenars) {
      parts.push(`Wymaga: ${cond.hasDenars} den.`);
    }
    if (cond.deity && player.deity !== cond.deity) {
      parts.push(`Wyznawca: ${DEITIES[cond.deity].name}`);
    }
    if (cond.reputationMin !== undefined && state.reputation < cond.reputationMin) {
      parts.push(`Wymagana Cześć ≥ ${cond.reputationMin}`);
    }
    return parts.join(' · ') || 'Warunek nie został spełniony';
  }

  // ==========================================================
  // Główne okna panelowe (Ekwipunek, Handel, Dziennik, Postać, Kodeks, Mapa, Menu, Pomoc)
  // ==========================================================
  public openPanel(tab?: PanelTab): void {
    if (tab) this.activeTab = tab;
    if (!this.activeMemberId && this.engine.state) {
      this.activeMemberId = this.engine.state.selectedMemberIds[0] ?? this.engine.state.party[0]?.id ?? null;
    }
    const openSfx: Record<PanelTab, import('../engine/FoleySynth').UiSfxKind> = {
      inventory: 'open_bag',
      crafting: 'open_craft',
      shop: 'open_shop',
      character: 'open_book',
      journal: 'open_book',
      codex: 'open_book',
      worldmap: 'open_map',
      stories: 'open_book',
      keybinds: 'click',
      menu: 'click',
      help: 'open_book',
    };
    this.engine.audio.playUiSfx(openSfx[this.activeTab] ?? 'click');
    this.renderPanel();
    if (!this.panelModal.open) {
      this.panelModal.showModal();
    }
  }

  public openShop(npcId: string): void {
    this.engine.activeShopNpcId = npcId;
    this.openPanel('shop');
  }

  private renderPanel(): void {
    const state = this.engine.state;
    const isMenuOnly = !state && (this.activeTab === 'menu' || this.activeTab === 'help');

    const tabs: { id: PanelTab; label: string }[] = state
      ? [
          { id: 'inventory', label: '🎒 Ekwipunek' },
          { id: 'crafting', label: '⚒️ Rzemiosło' },
          ...(this.engine.activeShopNpcId ? [{ id: 'shop' as PanelTab, label: '⚖️ Handel' }] : []),
          { id: 'character', label: '🛡️ Postać' },
          { id: 'journal', label: '📜 Kronika Zadań' },
          { id: 'codex', label: '📖 Księga Wiedzy' },
          { id: 'worldmap', label: '🗺️ Mapa Świata' },
          { id: 'stories', label: '🪶 Opowieści' },
          { id: 'keybinds', label: '⌨️ Klawisze' },
          { id: 'menu', label: '⚙️ Zapis i Opcje' },
          { id: 'help', label: '❓ Sterowanie' },
        ]
      : [
          { id: 'menu', label: '⚙️ Wczytaj / Opcje' },
          { id: 'stories', label: '🪶 Opowieści' },
          { id: 'keybinds', label: '⌨️ Klawisze' },
          { id: 'help', label: '❓ Sterowanie' },
        ];

    const titleMap: Record<PanelTab, string> = {
      inventory: 'Ekwipunek Drużyny',
      crafting: 'Rzemiosło, Zielarstwo i Kuźnia',
      shop: 'Handel i Wymiana',
      journal: 'Kronika Zadań',
      character: 'Karta Postaci i Talenty',
      codex: 'Księga Wiedzy i Bestiariusz',
      worldmap: 'Mapa Krainy Wenedów',
      stories: 'Opowieści Krain i Wstęp',
      keybinds: 'Bindowanie Klawiszy',
      menu: isMenuOnly ? 'Wczytaj Kronikę i Ustawienia' : 'Menu, Zapisy i Ustawienia',
      help: 'Instrukcja i Sterowanie',
    };

    this.panelContent.innerHTML = `
      <div class="dialog-header">
        <h1 id="modal-panel-title">${titleMap[this.activeTab]}</h1>
        <form method="dialog"><button class="btn btn-sm" value="close">Zamknij [Esc]</button></form>
      </div>
      <div class="dialog-tabs">
        ${tabs
          .map(
            (t) => `<button type="button" class="dialog-tab ${t.id === this.activeTab ? 'active' : ''}" data-tab="${t.id}">${t.label}</button>`,
          )
          .join('')}
      </div>
      <div class="dialog-body scroller" id="modal-tab-body"></div>
    `;

    this.panelContent.querySelectorAll('[data-tab]').forEach((el) => {
      el.addEventListener('click', () => {
        this.activeTab = (el as HTMLElement).dataset.tab as PanelTab;
        this.engine.audio.playUiSfx('tab');
        this.renderPanel();
      });
    });

    const body = this.panelContent.querySelector('#modal-tab-body') as HTMLElement;
    switch (this.activeTab) {
      case 'inventory':
        this.renderInventory(body);
        break;
      case 'crafting':
        this.renderCrafting(body);
        break;
      case 'shop':
        this.renderShop(body);
        break;
      case 'character':
        this.renderCharacter(body);
        break;
      case 'journal':
        this.renderJournal(body);
        break;
      case 'codex':
        this.renderCodex(body);
        break;
      case 'worldmap':
        this.renderWorldMap(body);
        break;
      case 'stories':
        this.renderStories(body);
        break;
      case 'keybinds':
        this.renderKeybinds(body);
        break;
      case 'menu':
        this.renderMenu(body);
        break;
      case 'help':
        this.renderHelp(body);
        break;
    }
  }

  private renderMemberSwitcher(container: HTMLElement): void {
    const state = this.engine.state;
    if (!state || state.party.length <= 1) return;
    const bar = document.createElement('div');
    bar.style.cssText = 'display:flex;gap:0.4rem;margin-bottom:0.75rem;flex-wrap:wrap;';
    bar.innerHTML = state.party
      .map(
        (m) =>
          `<button type="button" class="btn btn-sm ${m.id === this.activeMemberId ? 'btn-primary' : ''}" data-sw="${m.id}">${m.name}${m.statPoints > 0 ? ` (+${m.statPoints})` : ''}</button>`,
      )
      .join('');
    bar.querySelectorAll('[data-sw]').forEach((b) => {
      b.addEventListener('click', () => {
        this.activeMemberId = (b as HTMLElement).dataset.sw!;
        this.renderPanel();
      });
    });
    container.appendChild(bar);
  }

  private renderInventory(body: HTMLElement): void {
    const state = this.engine.state!;
    this.renderMemberSwitcher(body);
    const member = state.party.find((m) => m.id === this.activeMemberId) ?? state.party[0];
    const wi = getWeaponInfo(member);
    const activeRune = member.weaponRune ? WEAPON_RUNES[member.weaponRune] : null;
    const activeSets = getActiveItemSets(member);

    type InvFilter = 'all' | 'gear' | 'consumable' | 'material' | 'quest';
    type InvSort = 'default' | 'value' | 'name';
    const invFilters: { id: InvFilter; label: string }[] = [
      { id: 'all', label: 'Wszystkie' },
      { id: 'gear', label: 'Oręż i Strój' },
      { id: 'consumable', label: 'Użytkowe' },
      { id: 'material', label: 'Surowce' },
      { id: 'quest', label: 'Fabularne' },
    ];
    const sortLabels: Record<InvSort, string> = {
      default: 'Domyślnie',
      value: 'Wartość ↓',
      name: 'Nazwa A–Z',
    };

    const filteredInv = state.inventory
      .filter((entry) => {
        const it = getItem(entry.itemId);
        if (!it) return false;
        if (this.invFilter === 'all') return true;
        if (this.invFilter === 'gear') return Boolean(it.slot);
        return it.category === this.invFilter;
      })
      .slice();

    if (this.invSort === 'value') {
      filteredInv.sort((a, b) => (getItem(b.itemId)?.value ?? 0) - (getItem(a.itemId)?.value ?? 0));
    } else if (this.invSort === 'name') {
      filteredInv.sort((a, b) => (getItem(a.itemId)?.name ?? '').localeCompare(getItem(b.itemId)?.name ?? '', 'pl'));
    }

    const wrap = document.createElement('div');
    wrap.className = 'inv-layout';
    wrap.innerHTML = `
      <div class="inv-box">
        <h3>${member.name} — Założone</h3>
        ${(Object.keys(SLOT_LABELS) as ItemSlot[])
          .map((slot) => {
            const it = getItem(member.equipment[slot]);
            const runeTag = slot === 'weapon' && activeRune && it ? ` <span class="rune-badge" title="${activeRune.bonusDesc}">${activeRune.symbol} ${activeRune.name}</span>` : '';
            return `
              <div class="slot-row">
                <span class="slot-label">${SLOT_LABELS[slot]}</span>
                <span style="flex:1;color:${it ? 'var(--parchment)' : 'var(--text-muted)'}">${it ? it.name : '— puste —'}${runeTag}</span>
                ${it ? `<button type="button" class="btn btn-sm" data-unequip="${slot}">Zdejmij</button>` : ''}
              </div>`;
          })
          .join('')}
        ${
          activeSets.length > 0
            ? `<div class="set-bonus-box">
                ${activeSets.map((s) => `<div><strong>✦ ${s.def.name}</strong> (${s.count}/${s.def.required}+): ${s.def.bonusDesc}</div>`).join('')}
              </div>`
            : ''
        }
        <p style="font-size:0.8rem;color:var(--text-muted);margin:0.65rem 0 0;">
          Obrażenia: <strong style="color:var(--text-gold);">${wi.damageMin}–${wi.damageMax}</strong> ·
          Obrona: <strong style="color:var(--text-gold);">${getEffectiveArmor(member)}</strong><br/>
          Bursztyny: <strong>${state.amber}</strong> · Denary: <strong>${state.denars}</strong>
        </p>
      </div>
      <div class="inv-box">
        <h3>Worek podróżny (${filteredInv.length}/${state.inventory.length})</h3>
        <div class="inv-filters">
          ${invFilters.map((f) => `<button type="button" class="btn btn-sm ${f.id === this.invFilter ? 'btn-primary' : ''}" data-ifilter="${f.id}">${f.label}</button>`).join('')}
          <button type="button" class="btn btn-sm" id="btn-inv-sort" style="margin-left:auto;">Sortuj: ${sortLabels[this.invSort]}</button>
        </div>
        <div class="item-list">
          ${
            filteredInv.length === 0
              ? `<p style="color:var(--text-muted);font-style:italic;">Brak przedmiotów w tej kategorii.</p>`
              : filteredInv
                  .map((entry) => {
                    const it = getItem(entry.itemId);
                    if (!it) return '';
                    const statsMeta = [
                      it.damageMin ? `Obr: ${it.damageMin}-${it.damageMax}` : '',
                      it.armor ? `Obrona: +${it.armor}` : '',
                      it.statBonus
                        ? Object.entries(it.statBonus)
                            .map(([k, v]) => `${STAT_LABELS[k as StatKey].short} +${v}`)
                            .join(', ')
                        : '',
                      `${it.value} b.`,
                    ]
                      .filter(Boolean)
                      .join(' · ');
                    let compareHtml = '';
                    if (it.slot === 'weapon' && it.damageMin && it.damageMax) {
                      const eq = getItem(member.equipment.weapon);
                      const avgNew = (it.damageMin + it.damageMax) / 2;
                      const avgOld = eq && eq.damageMin && eq.damageMax ? (eq.damageMin + eq.damageMax) / 2 : 3.5;
                      const d = +(avgNew - avgOld).toFixed(1);
                      if (d !== 0) {
                        compareHtml = `<span style="color:${d > 0 ? '#7ee081' : '#ff8a80'};font-weight:700;"> ${d > 0 ? '▲ +' : '▼ '}${d} śr. obr.</span>`;
                      }
                    } else if ((it.slot === 'armor' || it.slot === 'offhand') && it.armor !== undefined) {
                      const eq = getItem(member.equipment[it.slot]);
                      const d = it.armor - (eq?.armor ?? 0);
                      if (d !== 0) {
                        compareHtml = `<span style="color:${d > 0 ? '#7ee081' : '#ff8a80'};font-weight:700;"> ${d > 0 ? '▲ +' : '▼ '}${d} AC</span>`;
                      }
                    }
                    const canUseOnMember = it.category === 'consumable' && (member.alive || !!it.effect?.healHp);
                    return `
                      <div class="item-row rarity-${it.rarity}">
                        <div class="item-info">
                          <div class="item-name">${it.name}${entry.qty > 1 ? ` ×${entry.qty}` : ''}${compareHtml}</div>
                          <div class="item-meta">${statsMeta} — ${it.description}</div>
                        </div>
                        <div class="item-actions">
                          ${it.slot ? `<button type="button" class="btn btn-sm btn-primary" data-equip="${it.id}">Załóż</button>` : ''}
                          ${it.category === 'consumable' ? `<button type="button" class="btn btn-sm" data-use="${it.id}" ${canUseOnMember ? '' : 'disabled'}>${!member.alive && it.effect?.healHp ? 'Ocuć' : 'Użyj'}</button>` : ''}
                        </div>
                      </div>`;
                  })
                  .join('')
          }
        </div>
      </div>
    `;
    body.appendChild(wrap);

    wrap.querySelectorAll('[data-ifilter]').forEach((b) => {
      b.addEventListener('click', () => {
        this.invFilter = (b as HTMLElement).dataset.ifilter as typeof this.invFilter;
        this.engine.audio.playUiSfx('tab');
        this.renderPanel();
      });
    });
    wrap.querySelector('#btn-inv-sort')?.addEventListener('click', () => {
      const order: Array<typeof this.invSort> = ['default', 'value', 'name'];
      this.invSort = order[(order.indexOf(this.invSort) + 1) % order.length];
      this.engine.audio.playUiSfx('tab');
      this.renderPanel();
    });
    wrap.querySelectorAll('[data-unequip]').forEach((b) => {
      b.addEventListener('click', () => {
        this.engine.unequipSlot(member.id, (b as HTMLElement).dataset.unequip as ItemSlot);
        this.renderPanel();
      });
    });
    wrap.querySelectorAll('[data-equip]').forEach((b) => {
      b.addEventListener('click', () => {
        this.engine.equipItem(member.id, (b as HTMLElement).dataset.equip!);
        this.renderPanel();
      });
    });
    wrap.querySelectorAll('[data-use]').forEach((b) => {
      b.addEventListener('click', () => {
        this.engine.useConsumable(member.id, (b as HTMLElement).dataset.use!);
        this.renderPanel();
      });
    });
  }

  private renderCrafting(body: HTMLElement): void {
    const state = this.engine.state!;
    type CraftCat = 'all' | 'herbalism' | 'smithing' | 'talisman' | 'runes';
    const cats: { id: CraftCat; label: string }[] = [
      { id: 'all', label: 'Wszystkie' },
      { id: 'herbalism', label: '🌿 Zielarstwo' },
      { id: 'smithing', label: '⚒️ Kuźnia i Dymarka' },
      { id: 'talisman', label: '🟡 Talizmany' },
      { id: 'runes', label: 'ᛉ Kucie Runiczne' },
    ];
    const bestInt = Math.max(...state.party.filter((m) => m.alive).map((m) => getEffectiveStats(m).int));
    const headHtml = `
      <div style="display:flex;gap:0.35rem;margin-bottom:0.8rem;flex-wrap:wrap;align-items:center;">
        ${cats.map((c) => `<button type="button" class="btn btn-sm ${c.id === this.activeCraftCat ? 'btn-primary' : ''}" data-rcat="${c.id}">${c.label}</button>`).join('')}
        <span style="margin-left:auto;color:var(--amber-glow);font-size:0.84rem;">
          ${bestInt >= 13 ? `<span style="color:#8ef7d8;margin-right:0.65rem;">✨ Szansa Mistrzowskiego Wyrobu: 25% (ROZ ${bestInt})</span>` : `<span style="color:var(--text-muted);margin-right:0.65rem;">ROZ ${bestInt}/13 do Mistrzowskiego Wyrobu</span>`}
          🟡 ${state.amber} burszt.
        </span>
      </div>`;

    if (this.activeCraftCat === 'runes') {
      const member = state.party.find((m) => m.id === this.activeMemberId) ?? state.party[0];
      const weapon = getItem(member.equipment.weapon);
      const curRune = member.weaponRune ? WEAPON_RUNES[member.weaponRune] : null;
      body.innerHTML = headHtml;
      this.renderMemberSwitcher(body);
      const runeBox = document.createElement('div');
      runeBox.innerHTML = `
        <div class="inv-box" style="margin-bottom:0.75rem;">
          <h3>${member.name} — Aktualna broń: ${weapon ? weapon.name : 'brak broni!'}</h3>
          <p style="font-size:0.84rem;color:var(--text-muted);margin:0;">
            ${curRune ? `Aktywna runa: <strong style="color:var(--text-gold);">${curRune.symbol} ${curRune.name}</strong> (${curRune.bonusDesc})` : 'Brak wyrytej runy. Wybierz jedną z trzech świętych run poniżej, aby wzmocnić oręż.'}
          </p>
        </div>
        <div class="item-list">
          ${(Object.keys(WEAPON_RUNES) as WeaponRuneId[])
            .map((rid) => {
              const r = WEAPON_RUNES[rid];
              const haveIng = this.engine.getItemQty(r.ingredientId);
              const ok = Boolean(weapon) && state.amber >= r.amberCost && haveIng >= r.ingredientQty;
              const isCurrent = member.weaponRune === rid;
              return `
                <div class="item-row ${isCurrent ? 'rarity-sacred' : 'rarity-fine'}">
                  <div class="item-info">
                    <div class="item-name">${r.symbol} ${r.name}${isCurrent ? ' (aktywna)' : ''}</div>
                    <div class="item-meta">${r.bonusDesc}</div>
                    <div class="item-meta" style="margin-top:0.2rem;">
                      Składniki: <span style="color:${haveIng >= r.ingredientQty ? '#7ee081' : '#ff8a80'};">${getItem(r.ingredientId)?.name ?? r.ingredientId} (${haveIng}/${r.ingredientQty})</span>
                      · <span style="color:${state.amber >= r.amberCost ? '#ffd975' : '#ff8a80'};">${r.amberCost} burszt.</span>
                    </div>
                  </div>
                  <button type="button" class="btn btn-sm btn-primary" data-rune="${rid}" ${ok && !isCurrent ? '' : 'disabled'}>${isCurrent ? 'Wyryta' : 'Wyryj runę'}</button>
                </div>`;
            })
            .join('')}
        </div>`;
      body.appendChild(runeBox);
      body.querySelectorAll('[data-rcat]').forEach((b) => {
        b.addEventListener('click', () => {
          this.activeCraftCat = (b as HTMLElement).dataset.rcat as CraftCat;
          this.renderPanel();
        });
      });
      body.querySelectorAll('[data-rune]').forEach((b) => {
        b.addEventListener('click', () => {
          if (this.engine.enchantWeapon(member.id, (b as HTMLElement).dataset.rune as WeaponRuneId)) {
            this.renderPanel();
          }
        });
      });
      return;
    }

    const filtered = CRAFTING_RECIPES.filter((r) => this.activeCraftCat === 'all' || r.category === this.activeCraftCat);

    body.innerHTML = `
      ${headHtml}
      <div class="item-list">
        ${filtered
          .map((rec) => {
            const hasAmber = !rec.amberCost || state.amber >= rec.amberCost;
            const hasIngs = rec.ingredients.every((ing) => this.engine.getItemQty(ing.itemId) >= ing.qty);
            const canCraft = hasAmber && hasIngs;
            const ingText = rec.ingredients
              .map((ing) => {
                const have = this.engine.getItemQty(ing.itemId);
                const col = have >= ing.qty ? '#7ee081' : '#ff8a80';
                return `<span style="color:${col};">${getItem(ing.itemId)?.name ?? ing.itemId} (${have}/${ing.qty})</span>`;
              })
              .join(' · ');
            return `
              <div class="item-row rarity-${getItem(rec.outputItemId)?.rarity ?? 'common'}">
                <div class="item-info">
                  <div class="item-name">${rec.name}</div>
                  <div class="item-meta">${rec.description}</div>
                  <div class="item-meta" style="margin-top:0.2rem;">
                    Składniki: ${ingText}${rec.amberCost ? ` · <span style="color:${hasAmber ? '#ffd975' : '#ff8a80'};">${rec.amberCost} burszt.</span>` : ''}
                  </div>
                </div>
                <button type="button" class="btn btn-sm btn-primary" data-craft="${rec.id}" ${canCraft ? '' : 'disabled'}>Wytwórz</button>
              </div>`;
          })
          .join('')}
      </div>
    `;

    body.querySelectorAll('[data-rcat]').forEach((b) => {
      b.addEventListener('click', () => {
        this.activeCraftCat = (b as HTMLElement).dataset.rcat as CraftCat;
        this.renderPanel();
      });
    });
    body.querySelectorAll('[data-craft]').forEach((b) => {
      b.addEventListener('click', () => {
        if (this.engine.craftRecipe((b as HTMLElement).dataset.craft!)) {
          this.renderPanel();
        }
      });
    });
  }

  private renderShop(body: HTMLElement): void {
    const state = this.engine.state!;
    const npc = this.engine.currentZone.npcs.find((n) => n.id === this.engine.activeShopNpcId);
    if (!npc || !npc.merchantItems) {
      body.innerHTML = `<p>Kupiec zamknął kram.</p>`;
      return;
    }
    const noble = state.party.some((m) => (m.talents ?? []).includes('szlachetny_rod'));
    const bestCha = Math.max(...state.party.map((m) => getEffectiveStats(m).cha));
    const wisznoRep = state.factions?.wiszno ?? 0;
    const buyPrice = (base: number) => getTradePrices(base, bestCha, noble, wisznoRep).buyPrice;
    const sellPrice = (base: number) => getTradePrices(base, bestCha, noble, wisznoRep).sellPrice;
    const discountPct = getTradePrices(100, bestCha, noble, wisznoRep).discountPct;
    const exchangeRate = getDenarExchangeRate(bestCha, noble);

    const matEntries = state.inventory.filter((e) => {
      const it = getItem(e.itemId);
      return it && it.category === 'material' && !it.questItem;
    });
    const matTotal = matEntries.reduce((sum, e) => sum + sellPrice(getItem(e.itemId)!.value) * e.qty, 0);

    body.innerHTML = `
      <p style="margin:0 0 0.55rem;font-size:0.9rem;color:var(--parchment-dim);">
        Kupiec: <strong>${npc.name}</strong> (${npc.title}) · Twoje środki:
        <strong style="color:var(--amber-glow);">${state.amber} bursztynów</strong> oraz <strong>${state.denars} denarów</strong>
        ${discountPct > 0 ? `<span style="color:#7ee081;margin-left:0.4rem;">(−${discountPct}% z CZE/frakcji)</span>` : ''}
      </p>
      <div style="display:flex;gap:0.45rem;align-items:center;flex-wrap:wrap;margin:0 0 0.75rem;padding:0.4rem 0.6rem;background:#241a10;border:1px solid var(--bronze-dark);border-radius:4px;font-size:0.82rem;">
        <span>💱 Wymiana denarów (1 den. → <strong style="color:var(--amber-glow);">${exchangeRate} b.</strong>):</span>
        <button type="button" class="btn btn-sm" id="shop-ex-1" ${state.denars >= 1 ? '' : 'disabled'}>1 den. → ${exchangeRate} b.</button>
        <button type="button" class="btn btn-sm" id="shop-ex-5" ${state.denars >= 5 ? '' : 'disabled'}>5 den. → ${exchangeRate * 5} b.</button>
        <button type="button" class="btn btn-sm" id="shop-sell-mats" style="margin-left:auto;" ${matTotal > 0 ? '' : 'disabled'}>🪙 Sprzedaj surowce (+${matTotal} b.)</button>
      </div>
      <div class="inv-layout">
        <div class="inv-box">
          <h3>Towary na sprzedaż</h3>
          <div class="item-list">
            ${npc.merchantItems
              .map((id) => {
                const it = getItem(id);
                if (!it) return '';
                const price = buyPrice(it.value);
                return `
                  <div class="item-row rarity-${it.rarity}">
                    <div class="item-info">
                      <div class="item-name">${it.name}</div>
                      <div class="item-meta">${price} burszt. — ${it.description}</div>
                    </div>
                    <button type="button" class="btn btn-sm btn-primary" data-buy="${id}" ${state.amber < price ? 'disabled' : ''}>Kup</button>
                  </div>`;
              })
              .join('')}
          </div>
        </div>
        <div class="inv-box">
          <h3>Twoje przedmioty (skup 55%)</h3>
          <div class="item-list">
            ${state.inventory
              .filter((e) => !getItem(e.itemId)?.questItem)
              .map((e) => {
                const it = getItem(e.itemId);
                if (!it) return '';
                const sellVal = sellPrice(it.value);
                return `
                  <div class="item-row">
                    <div class="item-info">
                      <div class="item-name">${it.name}${e.qty > 1 ? ` ×${e.qty}` : ''}</div>
                      <div class="item-meta">+${sellVal} burszt.</div>
                    </div>
                    <button type="button" class="btn btn-sm" data-sell="${it.id}">Sprzedaj</button>
                  </div>`;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;

    body.querySelector('#shop-ex-1')?.addEventListener('click', () => {
      if (state.denars < 1) return;
      state.denars -= 1;
      state.amber += exchangeRate;
      this.engine.audio.playCoin('sell');
      this.engine.addLog(`Wymieniono 1 rzymski denar na ${exchangeRate} bursztynów.`, 'loot');
      this.renderPanel();
    });
    body.querySelector('#shop-sell-mats')?.addEventListener('click', () => {
      if (matTotal <= 0) return;
      let earned = 0;
      for (const entry of matEntries) {
        const it = getItem(entry.itemId);
        if (!it) continue;
        const qty = entry.qty;
        if (this.engine.removeItem(entry.itemId, qty)) {
          earned += sellPrice(it.value) * qty;
        }
      }
      if (earned > 0) {
        state.amber += earned;
        this.engine.audio.playCoin('sell');
        this.engine.addLog(`Sprzedano wszystkie surowce za ${earned} bursztynów.`, 'loot');
        this.renderPanel();
      }
    });
    body.querySelector('#shop-ex-5')?.addEventListener('click', () => {
      if (state.denars < 5) return;
      state.denars -= 5;
      state.amber += exchangeRate * 5;
      this.engine.audio.playCoin('sell');
      this.engine.addLog(`Wymieniono 5 rzymskich denarów na ${exchangeRate * 5} bursztynów.`, 'loot');
      this.renderPanel();
    });
    body.querySelectorAll('[data-buy]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = getItem((b as HTMLElement).dataset.buy!);
        const price = it ? buyPrice(it.value) : 0;
        if (!it || state.amber < price) {
          this.engine.audio.playUiSfx('error');
          return;
        }
        state.amber -= price;
        this.engine.addItem(it.id, 1);
        this.engine.audio.playCoin('buy');
        if (Math.random() < 0.4) this.engine.heroSpeak('shop', false);
        this.engine.addLog(`Kupiono: ${it.name} za ${price} bursztynów.`, 'loot');
        this.renderPanel();
      });
    });
    body.querySelectorAll('[data-sell]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = getItem((b as HTMLElement).dataset.sell!);
        if (!it) return;
        const sellVal = sellPrice(it.value);
        if (this.engine.removeItem(it.id, 1)) {
          state.amber += sellVal;
          this.engine.audio.playCoin('sell');
          this.engine.addLog(`Sprzedano: ${it.name} (+${sellVal} bursztynów).`, 'loot');
          this.renderPanel();
        }
      });
    });
  }

  private renderCharacter(body: HTMLElement): void {
    const state = this.engine.state!;
    this.renderMemberSwitcher(body);
    const m = state.party.find((p) => p.id === this.activeMemberId) ?? state.party[0];
    const eff = getEffectiveStats(m);
    const wi = getWeaponInfo(m);
    const summary = getCombatSummary(m, state.factions?.wiszno ?? 0);

    const wrap = document.createElement('div');
    wrap.className = 'dlg-layout';
    wrap.innerHTML = `
      <div>
        <div class="dlg-portrait" style="margin-bottom:0.65rem;">
          <img src="${getPortraitUrl(m.portraitId)}" alt="${m.name}" />
        </div>
        <div class="stat-tile">
          <div class="stat-tile-val">Poz. ${m.level}</div>
          <div class="stat-tile-lbl">PD: ${m.xp} / ${m.xpToNext}</div>
        </div>
      </div>
      <div>
        <h3 style="margin:0 0 0.25rem;color:var(--text-gold);">${m.name}</h3>
        <p style="margin:0 0 0.6rem;color:var(--text-muted);font-size:0.88rem;">${m.title}</p>
        ${
          !m.isPlayer
            ? (() => {
                const trust = state.companionTrust?.[m.id] ?? 50;
                return `<div style="margin-bottom:0.65rem;padding:0.4rem 0.6rem;background:#1a2b2e;border:1px solid #4ad6c8;border-radius:4px;font-size:0.8rem;">
                  <div style="display:flex;justify-content:space-between;margin-bottom:0.2rem;"><span>Więź i zaufanie</span><strong style="color:#8cf7ec;">${trust}/100</strong></div>
                  <div class="hp-bar"><div class="hp-bar-fill healthy" style="width:${trust}%;background:linear-gradient(90deg,#2d8c83,#66e0d4);"></div></div>
                </div>`;
              })()
            : ''
        }
        <div class="stats-grid" style="margin-bottom:0.65rem;">
          <div class="stat-tile"><div class="stat-tile-val">${Math.round(m.hp)}/${getEffectiveMaxHp(m)}</div><div class="stat-tile-lbl">Punkty Życia</div></div>
          <div class="stat-tile"><div class="stat-tile-val">${getEffectiveArmor(m)} <span style="font-size:0.75rem;color:#8ef7d8;">(−${summary.damageReduction})</span></div><div class="stat-tile-lbl">Obrona (DR)</div></div>
          <div class="stat-tile"><div class="stat-tile-val">${wi.damageMin}–${wi.damageMax}</div><div class="stat-tile-lbl">Obrażenia</div></div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:0.35rem;margin-bottom:0.75rem;font-size:0.76rem;color:var(--parchment-dim);background:#1a130c;border:1px solid var(--bronze-dark);border-radius:3px;padding:0.4rem 0.55rem;">
          <span>🎯 Trafienie: <strong style="color:var(--text-gold);">${summary.hitBonus >= 0 ? '+' : ''}${summary.hitBonus}</strong></span>
          <span>💥 Krytyk: <strong style="color:var(--amber-glow);">${summary.critChancePct}%</strong></span>
          <span>🛡 Rzuty: <strong>${summary.saveFort}/${summary.saveRef}/${summary.saveWill}</strong></span>
          <span>⚠ Pułapki: <strong>${summary.trapDetectRange} m</strong></span>
          <span>⚖ Zniżka: <strong>−${summary.shopDiscountPct}%</strong></span>
        </div>
        ${(() => {
          const rune = m.weaponRune ? WEAPON_RUNES[m.weaponRune] : null;
          const sets = getActiveItemSets(m);
          if (!rune && sets.length === 0) return '';
          return `<div class="set-bonus-box" style="margin-bottom:0.7rem;">
            ${rune ? `<div><strong>${rune.symbol} ${rune.name}</strong> (na broni): ${rune.bonusDesc}</div>` : ''}
            ${sets.map((s) => `<div><strong>✦ ${s.def.name}</strong> (${s.count}/${s.def.required}+): ${s.def.bonusDesc}</div>`).join('')}
          </div>`;
        })()}
        <div class="inv-box">
          <h3>Cechy ${m.statPoints > 0 ? `<span style="color:var(--amber-glow);">(+${m.statPoints} pkt do rozdania!)</span>` : ''}</h3>
          ${(Object.keys(STAT_LABELS) as StatKey[])
            .map(
              (k) => `
                <div class="cg-stat-row">
                  <span><strong>${STAT_LABELS[k].name}</strong> <span style="color:var(--text-muted);font-size:0.78rem;">— ${STAT_LABELS[k].desc}</span></span>
                  <span class="cg-stat-controls">
                    <span class="cg-stat-val">${eff[k]}</span>
                    ${m.statPoints > 0 ? `<button type="button" class="btn btn-sm btn-primary" data-up="${k}">+</button>` : ''}
                  </span>
                </div>`,
            )
            .join('')}
        </div>
        <div class="inv-box" style="margin-top:0.75rem;">
          <h3>Talenty i Specjalizacje ${(m.talentPoints ?? 0) > 0 ? `<span style="color:var(--amber-glow);">(+${m.talentPoints} pkt!)</span>` : ''}</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:0.42rem;">
            ${TALENTS.map((t) => {
              const owned = (m.talents ?? []).includes(t.id);
              const canPick = !owned && (m.talentPoints ?? 0) > 0;
              return `
                <div class="save-slot" style="margin:0;${owned ? 'border-color:#7ee081;background:#1a2b1d;' : ''}">
                  <div style="flex:1;min-width:0;">
                    <div style="font-weight:700;font-size:0.84rem;color:${owned ? '#9af0a5' : 'var(--text-gold)'};">${t.icon} ${t.name}</div>
                    <div style="font-size:0.72rem;color:var(--text-muted);">${t.desc}</div>
                  </div>
                  ${owned ? `<span style="color:#7ee081;font-weight:700;">✓</span>` : `<button type="button" class="btn btn-sm btn-primary" data-talent="${t.id}" ${canPick ? '' : 'disabled'}>Wybierz</button>`}
                </div>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;
    body.appendChild(wrap);

    wrap.querySelectorAll('[data-talent]').forEach((b) => {
      b.addEventListener('click', () => {
        if (this.engine.unlockTalent(m.id, (b as HTMLElement).dataset.talent!)) {
          this.renderPanel();
        }
      });
    });

    wrap.querySelectorAll('[data-up]').forEach((b) => {
      b.addEventListener('click', () => {
        const k = (b as HTMLElement).dataset.up as StatKey;
        if (m.statPoints <= 0) return;
        m.stats[k] += 1;
        m.statPoints -= 1;
        m.hp = getEffectiveMaxHp(m);
        this.engine.audio.playUiSfx('talent');
        this.renderPanel();
      });
    });
  }

  private renderJournal(body: HTMLElement): void {
    const state = this.engine.state!;
    const factions = state.factions ?? { wiszno: 10, duchy: 0, szlak: 0, lugiowie: 0 };
    const factionsHtml = `
      <div class="inv-box" style="margin-bottom:0.8rem;">
        <h3>Frakcje i Sojusznicy</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:0.45rem;">
          ${(Object.keys(FACTION_META) as FactionId[])
            .map((fid) => {
              const fm = FACTION_META[fid];
              const val = factions[fid] ?? 0;
              const pct = Math.max(0, Math.min(100, val + 20));
              return `<div style="background:#1a130c;border:1px solid var(--bronze-dark);border-radius:3px;padding:0.35rem 0.5rem;" title="${fm.bonusDesc}">
                <div style="display:flex;justify-content:space-between;font-size:0.78rem;"><span>${fm.icon} ${fm.name}</span><strong style="color:${fm.color};">${val >= 0 ? '+' : ''}${val}</strong></div>
                <div class="hp-bar" style="margin-top:3px;"><div class="hp-bar-fill" style="width:${pct}%;background:${fm.color};"></div></div>
              </div>`;
            })
            .join('')}
        </div>
      </div>`;

    const allQuestIds = Object.keys(state.quests).filter((id) => Boolean(QUESTS[id]));
    const activeCount = allQuestIds.filter((id) => state.quests[id].status === 'active').length;
    const completedCount = allQuestIds.filter((id) => state.quests[id].status === 'completed').length;

    const seenChapters = state.seenChapters ?? ['prolog'];
    const tabsHtml = `
      <div class="journal-tabs">
        <button type="button" class="btn btn-sm ${this.journalFilter === 'active' ? 'btn-primary' : ''}" data-jfilter="active">Aktywne (${activeCount})</button>
        <button type="button" class="btn btn-sm ${this.journalFilter === 'completed' ? 'btn-primary' : ''}" data-jfilter="completed">Ukończone (${completedCount})</button>
        <button type="button" class="btn btn-sm ${this.journalFilter === 'all' ? 'btn-primary' : ''}" data-jfilter="all">Wszystkie (${allQuestIds.length})</button>
        <button type="button" class="btn btn-sm ${this.journalFilter === 'story' ? 'btn-primary' : ''}" data-jfilter="story">📖 Opowieść (${seenChapters.length}/${STORY_CHAPTERS.length})</button>
      </div>`;

    if (this.journalFilter === 'story') {
      const hero = state.party[0];
      const deityName = DEITIES[hero.deity]?.name ?? 'Swarożyc';
      const unlockedChapters = STORY_CHAPTERS.filter((c) => seenChapters.includes(c.id));
      body.innerHTML = `
        ${factionsHtml}
        ${tabsHtml}
        <div class="chapter-story-list">
          ${unlockedChapters
            .map(
              (ch) => `
                <article class="parchment-card chapter-card">
                  <img src="${getChapterArtUrl(ch.id)}" alt="${ch.title}" style="width:100%;height:auto;border-radius:3px;margin-bottom:0.65rem;display:block;"/>
                  <div class="chapter-kicker">${ch.kicker}</div>
                  <h3 style="margin:0.1rem 0 0.15rem;">${ch.title}</h3>
                  <p style="font-size:0.82rem;color:#473018;opacity:0.9;margin:0 0 0.5rem;">${ch.subtitle}</p>
                  <blockquote class="chapter-quote">${ch.quote}</blockquote>
                  <p style="white-space:pre-line;line-height:1.45;margin:0 0 0.55rem;">${formatChapterBody(ch, hero.name, deityName)}</p>
                  <button type="button" class="btn btn-sm" data-narrate="${ch.id}">🔊 Odsłuchaj rozdział</button>
                </article>`,
            )
            .join('')}
        </div>`;
      body.querySelectorAll('[data-narrate]').forEach((b) => {
        b.addEventListener('click', () => {
          const tid = (b as HTMLElement).dataset.narrate as NarratorTrackId;
          if (b.textContent?.startsWith('⏹')) {
            this.engine.voice.stopNarration();
            b.textContent = '🔊 Odsłuchaj rozdział';
            return;
          }
          body.querySelectorAll('[data-narrate]').forEach((other) => (other.textContent = '🔊 Odsłuchaj rozdział'));
          const started = this.engine.voice.playNarration(tid, true, this.engine.settings.muted, () => {
            b.textContent = '🔊 Odsłuchaj rozdział';
          });
          if (started) b.textContent = '⏹ Zatrzymaj głos';
        });
      });
      body.querySelectorAll('[data-jfilter]').forEach((b) => {
        b.addEventListener('click', () => {
          this.journalFilter = (b as HTMLElement).dataset.jfilter as typeof this.journalFilter;
          this.engine.audio.playUiSfx('tab');
          this.renderPanel();
        });
      });
      return;
    }

    if (allQuestIds.length === 0) {
      body.innerHTML = `${factionsHtml}${tabsHtml}<div class="parchment-card"><h3>Kronika jest jeszcze pusta</h3><p>Porozmawiaj z żercą Wszeborem przy świętym Zniczu w Grodzie Wiszno, aby rozpocząć główny wątek „Pieśń Popiołu i Bursztynu”.</p></div>`;
      body.querySelectorAll('[data-jfilter]').forEach((b) => {
        b.addEventListener('click', () => {
          this.journalFilter = (b as HTMLElement).dataset.jfilter as typeof this.journalFilter;
          this.engine.audio.playUiSfx('tab');
          this.renderPanel();
        });
      });
      return;
    }

    const filteredIds = allQuestIds
      .filter((id) => {
        if (this.journalFilter === 'active') return state.quests[id].status === 'active';
        if (this.journalFilter === 'completed') return state.quests[id].status === 'completed';
        return true;
      })
      .sort((a, b) => {
        const qa = QUESTS[a];
        const qb = QUESTS[b];
        const sa = state.quests[a].status === 'completed' ? 1 : 0;
        const sb = state.quests[b].status === 'completed' ? 1 : 0;
        if (sa !== sb) return sa - sb;
        if (qa.type === 'main' && qb.type !== 'main') return -1;
        if (qb.type === 'main' && qa.type !== 'main') return 1;
        const ra = isQuestReadyToTurnIn(a, state) ? 1 : 0;
        const rb = isQuestReadyToTurnIn(b, state) ? 1 : 0;
        if (ra !== rb) return rb - ra;
        const pa = qa.type === 'companion' ? 0 : 1;
        const pb = qb.type === 'companion' ? 0 : 1;
        if (pa !== pb) return pa - pb;
        return qa.title.localeCompare(qb.title, 'pl');
      });

    const visibleIds = filteredIds.length > 0 ? filteredIds : [];
    const trackedId = getTrackedQuestId(state);

    if (visibleIds.length > 0 && (!this.activeQuestId || !visibleIds.includes(this.activeQuestId))) {
      this.activeQuestId = trackedId && visibleIds.includes(trackedId) ? trackedId : visibleIds[0];
    }

    const detailHtml = (() => {
      if (visibleIds.length === 0) {
        return `<div class="parchment-card"><h3>Brak zadań w tej zakładce</h3><p>${this.journalFilter === 'completed' ? 'Jeszcze żadne zadanie nie zostało zakończone.' : 'Wszystkie rozpoczęte zadania są już ukończone!'}</p></div>`;
      }
      const q = QUESTS[this.activeQuestId!];
      const qs = state.quests[this.activeQuestId!];
      const isActive = qs.status === 'active';
      const isPinned = isActive && trackedId === q.id;
      const obj = getQuestCurrentObjective(q.id, state);
      const rewardItem = q.itemReward ? getItem(q.itemReward) : null;

      return `
        <div class="parchment-card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.6rem;flex-wrap:wrap;">
            <div>
              <h3 style="margin:0 0 0.2rem;">${q.title}</h3>
              <p style="font-size:0.84rem;color:#473018;opacity:0.9;margin:0 0 0.5rem;">Zleceniodawca: ${q.giver} · Kraina: ${this.engine.zones[q.zone]?.name ?? q.zone}</p>
            </div>
            ${
              isActive
                ? `<button type="button" class="btn btn-sm ${isPinned ? 'btn-primary' : ''}" id="btn-pin-quest">${isPinned ? '📌 Śledzone na HUD' : '📌 Śledź na HUD'}</button>`
                : ''
            }
          </div>
          ${obj.ready && isActive ? `<div class="quest-ready-banner">✓ Zadanie gotowe do oddania! ${obj.hint}</div>` : ''}
          <p>${q.summary}</p>
          <div class="quest-stage-box">
            <h4>Etapy zadania</h4>
            <ul class="quest-stage-list">
              ${q.stages
                .map((st, idx) => {
                  const done = qs.status === 'completed' || idx < qs.stageIndex;
                  const current = isActive && idx === qs.stageIndex;
                  const stZone = st.targetZone ? this.engine.zones[st.targetZone]?.name : undefined;
                  return `
                    <li class="quest-stage-item ${done ? 'done' : current ? 'current' : 'future'}">
                      <span class="qst-mark">${done ? '✓' : current ? '➤' : '○'}</span>
                      <div>
                        <div>${done ? st.text : current ? (st.objectiveHint ?? st.text) : st.text}</div>
                        ${current && stZone ? `<span class="qst-zone">📍 ${stZone}</span>` : ''}
                      </div>
                    </li>`;
                })
                .join('')}
            </ul>
          </div>
          <div class="quest-rewards-box">
            <strong>Nagrody:</strong>
            <span class="qrw-pill">⭐ ${q.xpReward} PD</span>
            ${q.amberReward > 0 ? `<span class="qrw-pill">🟡 ${q.amberReward} bursztynów</span>` : ''}
            ${q.denarReward ? `<span class="qrw-pill">🪙 ${q.denarReward} denarów</span>` : ''}
            ${rewardItem ? `<span class="qrw-pill qrw-item">🎁 ${rewardItem.name}</span>` : ''}
          </div>
          <hr style="border:none;border-top:1px solid #8a6d43;margin:0.7rem 0;"/>
          <h4 style="margin:0 0 0.4rem;">Wpisy w kronice:</h4>
          <ul style="padding-left:1.2rem;margin:0;font-size:0.88rem;">
            ${qs.journal.map((line) => `<li style="margin-bottom:0.35rem;">${line}</li>`).join('')}
          </ul>
          ${qs.outcome ? `<p style="margin-top:0.8rem;font-weight:700;color:#2c5933;">Rozstrzygnięcie: ${qs.outcome}</p>` : ''}
        </div>`;
    })();

    body.innerHTML = `
      ${factionsHtml}
      ${tabsHtml}
      <div class="journal-layout">
        <div>
          ${visibleIds
            .map((id) => {
              const qd = QUESTS[id];
              const qst = state.quests[id];
              const ready = isQuestReadyToTurnIn(id, state);
              const pinned = qst.status === 'active' && trackedId === id;
              const badgeClass = qst.status === 'completed' ? 'badge-done' : qd.type === 'main' ? 'badge-main' : qd.type === 'companion' ? 'badge-companion' : 'badge-side';
              const badgeText = qst.status === 'completed' ? 'Ukończ.' : qd.type === 'main' ? 'Główne' : qd.type === 'companion' ? 'Drużyna' : 'Poboczne';
              return `
                <button type="button" class="quest-list-item ${id === this.activeQuestId ? 'active' : ''}" data-qid="${id}">
                  <div style="display:flex;align-items:center;gap:0.3rem;margin-bottom:0.15rem;flex-wrap:wrap;">
                    <span class="quest-badge ${badgeClass}">${badgeText}</span>
                    ${ready ? `<span class="quest-ready-pill">✓ Oddaj</span>` : ''}
                    ${pinned ? `<span style="margin-left:auto;font-size:0.75rem;" title="Śledzone na HUD">📌</span>` : ''}
                  </div>
                  <strong>${qd.title}</strong>
                </button>`;
            })
            .join('')}
        </div>
        ${detailHtml}
      </div>
    `;

    body.querySelectorAll('[data-jfilter]').forEach((b) => {
      b.addEventListener('click', () => {
        this.journalFilter = (b as HTMLElement).dataset.jfilter as 'active' | 'completed' | 'all' | 'story';
        this.engine.audio.playUiSfx('tab');
        this.renderPanel();
      });
    });

    body.querySelectorAll('[data-qid]').forEach((b) => {
      b.addEventListener('click', () => {
        this.activeQuestId = (b as HTMLElement).dataset.qid!;
        this.engine.audio.playUiSfx('tab');
        this.renderPanel();
      });
    });

    body.querySelector('#btn-pin-quest')?.addEventListener('click', () => {
      if (!this.activeQuestId) return;
      this.engine.setTrackedQuest(this.activeQuestId);
      this.renderPanel();
    });
  }

  private renderCodex(body: HTMLElement): void {
    const state = this.engine.state!;
    type CodexCat = 'all' | 'bostwa' | 'bestie' | 'swiat' | 'rzemioslo' | 'bestiariusz' | 'dokonania';
    const cats: { id: CodexCat; label: string }[] = [
      { id: 'all', label: 'Wszystkie' },
      { id: 'bostwa', label: 'Bóstwa' },
      { id: 'bestie', label: 'Bestie i Duchy' },
      { id: 'swiat', label: 'Świat I w. n.e.' },
      { id: 'rzemioslo', label: 'Rzemiosło' },
      { id: 'bestiariusz', label: '🐾 Bestiariusz' },
      { id: 'dokonania', label: '🏆 Dokonania' },
    ];
    const bindCats = () => {
      body.querySelectorAll('[data-ccat]').forEach((b) => {
        b.addEventListener('click', () => {
          this.activeCodexCat = (b as HTMLElement).dataset.ccat as CodexCat;
          this.engine.audio.playUiSfx('tab');
          this.renderPanel();
        });
      });
    };

    const isBeastKnown = (kind: string, codexId?: string) =>
      (state.bestiaryKills?.[kind] ?? 0) > 0 || Boolean(codexId && state.unlockedCodex.includes(codexId));
    const knownBeasts = BESTIARY.filter((b) => isBeastKnown(b.kind, b.codexId)).length;

    if (this.activeCodexCat === 'bestiariusz') {
      body.innerHTML = `
        <div style="display:flex;gap:0.35rem;margin-bottom:0.8rem;flex-wrap:wrap;align-items:center;">
          ${cats.map((c) => `<button type="button" class="btn btn-sm ${c.id === this.activeCodexCat ? 'btn-primary' : ''}" data-ccat="${c.id}">${c.label}</button>`).join('')}
          <span style="margin-left:auto;color:var(--amber-glow);font-size:0.84rem;">Poznano: ${knownBeasts}/${BESTIARY.length}</span>
        </div>
        <div class="bestiary-grid">
          ${BESTIARY.map((b) => {
            const kills = state.bestiaryKills?.[b.kind] ?? 0;
            const known = isBeastKnown(b.kind, b.codexId);
            if (!known) {
              return `<div class="bestiary-card unknown">
                <div style="font-size:1.4rem;">❔</div>
                <div><strong>Nieznana istota</strong><div style="font-size:0.74rem;opacity:0.7;">Pokonaj w walce lub poznaj z opowieści, aby odkryć słabości.</div></div>
              </div>`;
            }
            return `<div class="bestiary-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.35rem;margin-bottom:0.3rem;">
                <strong>${b.icon} ${b.name}</strong>
                <span style="font-size:0.7rem;color:var(--amber-glow);">${b.category} · ☠ ${kills}</span>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:0.25rem;margin-bottom:0.35rem;">
                ${b.weaknesses.map((w) => `<span class="weak-pill">▲ ${w}</span>`).join('')}
                ${b.resistances.map((r) => `<span class="resist-pill">▼ ${r}</span>`).join('')}
              </div>
              <p style="font-size:0.78rem;color:var(--parchment-dim);margin:0;line-height:1.3;">${b.tactics}</p>
            </div>`;
          }).join('')}
        </div>`;
      bindCats();
      return;
    }

    const achList = state.unlockedAchievements ?? [];
    if (this.activeCodexCat === 'dokonania') {
      const questsDone = Object.values(state.quests).filter((q) => q.status === 'completed').length;
      const totalQuests = Object.keys(QUESTS).length;
      const totalZones = Object.keys(this.engine.zones).length;
      const zonesVisited = state.unlockedZones.length;
      body.innerHTML = `
        <div style="display:flex;gap:0.35rem;margin-bottom:0.8rem;flex-wrap:wrap;">
          ${cats.map((c) => `<button type="button" class="btn btn-sm ${c.id === this.activeCodexCat ? 'btn-primary' : ''}" data-ccat="${c.id}">${c.label}</button>`).join('')}
          <span style="margin-left:auto;color:var(--amber-glow);font-size:0.84rem;">Chwała Rodu: ${achList.length}/${ACHIEVEMENTS.length}</span>
        </div>
        <div class="world-progress-grid">
          <div class="stat-tile"><div class="stat-tile-val">${questsDone}/${totalQuests}</div><div class="stat-tile-lbl">Zadania</div></div>
          <div class="stat-tile"><div class="stat-tile-val">${zonesVisited}/${totalZones}</div><div class="stat-tile-lbl">Krainy</div></div>
          <div class="stat-tile"><div class="stat-tile-val">${knownBeasts}/${BESTIARY.length}</div><div class="stat-tile-lbl">Bestiariusz</div></div>
          <div class="stat-tile"><div class="stat-tile-val">${state.unlockedCodex.length}/${CODEX_ENTRIES.length}</div><div class="stat-tile-lbl">Księga Wiedzy</div></div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:0.55rem;">
          ${ACHIEVEMENTS.map((a) => {
            const unlocked = achList.includes(a.id);
            return `<div class="save-slot" style="margin:0;${unlocked ? 'border-color:var(--amber-glow);background:#332413;' : 'opacity:0.55;'}">
              <span style="font-size:1.35rem;">${unlocked ? a.icon : '🔒'}</span>
              <div style="flex:1;">
                <div style="font-weight:700;color:${unlocked ? 'var(--text-gold)' : 'var(--text-muted)'};">${a.name}</div>
                <div style="font-size:0.74rem;color:var(--text-muted);">${a.desc}</div>
              </div>
            </div>`;
          }).join('')}
        </div>
      `;
      bindCats();
      return;
    }

    const unlocked = CODEX_ENTRIES.filter(
      (c) => state.unlockedCodex.includes(c.id) && (this.activeCodexCat === 'all' || c.category === this.activeCodexCat),
    );

    body.innerHTML = `
      <div style="display:flex;gap:0.35rem;margin-bottom:0.8rem;flex-wrap:wrap;">
        ${cats.map((c) => `<button type="button" class="btn btn-sm ${c.id === this.activeCodexCat ? 'btn-primary' : ''}" data-ccat="${c.id}">${c.label}</button>`).join('')}
        <span style="margin-left:auto;color:var(--text-muted);font-size:0.82rem;">Odkryto: ${state.unlockedCodex.length}/${CODEX_ENTRIES.length}</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:0.7rem;">
        ${unlocked
          .map(
            (e) => `
              <div class="parchment-card">
                <h3 style="font-size:1.02rem;">${e.title}</h3>
                <p style="font-size:0.78rem;color:#473018;opacity:0.9;margin:0 0 0.4rem;">${e.subtitle}</p>
                <p style="font-size:0.86rem;margin:0;">${e.content}</p>
              </div>`,
          )
          .join('')}
      </div>
    `;

    bindCats();
  }

  private renderWorldMap(body: HTMLElement): void {
    const state = this.engine.state!;
    body.innerHTML = `
      ${
        this.engine.inCombat
          ? `<div style="margin-bottom:0.7rem;padding:0.65rem 0.9rem;border:1px solid #d95d54;border-radius:4px;background:linear-gradient(180deg,#3b1714 0%,#240e0c 100%);color:#ffe6e2;">
              <strong style="color:#ff9e96;">⚔ Walka trwa!</strong> Najpierw pokonaj przeciwników, by opuścić obecną krainę.
            </div>`
          : `<p style="margin:0 0 0.65rem;font-size:0.88rem;color:var(--text-muted);">
              Wybierz krainę w dorzeczu Wisły, aby przenieść drużynę. Podróż zajmuje kilka godzin.
            </p>`
      }
      <div class="worldmap-canvas-wrap">
        <svg viewBox="0 0 100 56" preserveAspectRatio="none" style="width:100%;height:100%;display:block;">
          <defs>
            <radialGradient id="pmap" cx="50%" cy="50%" r="70%">
              <stop offset="0%" stop-color="#e3cfa4"/>
              <stop offset="100%" stop-color="#b59a69"/>
            </radialGradient>
          </defs>
          <rect width="100" height="56" fill="url(#pmap)"/>
          <!-- Słone Morze (Bałtyk) na północy -->
          <path d="M0 0 L100 0 L100 10 Q78 15 58 10 Q32 6 0 11 Z" fill="#3a6f85" opacity="0.82"/>
          <text x="68" y="6" font-size="3.1" fill="#e6f5fa" font-family="Georgia, serif" font-style="italic">Słone Morze (Bałtyk)</text>
          <!-- Rzeka Wisła -->
          <path d="M64 10 Q66 19 68 28 Q70 42 62 56" fill="none" stroke="#4f8291" stroke-width="2.4" opacity="0.72"/>
          <!-- Szlaki -->
          <path d="M46 29 L24 26 M46 29 L68 28 M46 29 L48 43 M46 29 L46 17 M46 17 L46 7 M48 43 L68 28 M68 28 L64 12 M64 12 L80 8" fill="none" stroke="#694c2c" stroke-width="0.7" stroke-dasharray="1.6 1.2"/>
          <text x="72" y="14" font-size="3.2" fill="#2f525c" font-family="Georgia, serif" font-style="italic">Wisła</text>
          <text x="12" y="51" font-size="2.6" fill="#4f371e" font-family="Georgia, serif" font-style="italic">Ziemie Wenedów · I wiek n.e.</text>
        </svg>
        ${(() => {
          const mapQuests = getWorldMapQuestIndicators(state);
          return ZONE_ORDER.map((zid) => {
            const z = this.engine.zones[zid];
            const unlocked = state.unlockedZones.includes(zid) || !!(z.unlockFlag && state.flags[z.unlockFlag]);
            const current = state.currentZone === zid;
            const qi = mapQuests[zid];
            const titleAttr = qi ? `Cele zadań: ${qi.titles.join(', ')}` : z.name;
            return `
              <button type="button" class="worldmap-pin ${current ? 'current' : ''} ${unlocked ? '' : 'locked'}" style="left:${z.worldMapPos.x}%;top:${z.worldMapPos.y}%;" data-travel="${zid}" title="${titleAttr}" ${unlocked && (!this.engine.inCombat || current) ? '' : 'disabled'}>
                <span class="worldmap-dot"></span>
                ${qi ? `<span class="worldmap-quest-badge ${qi.hasReady ? 'ready' : ''}">${qi.hasReady ? '✓' : `📜${qi.count}`}</span>` : ''}
                <span class="worldmap-label">${z.name}${current ? ' (tu jesteś)' : unlocked ? '' : ' 🔒'}</span>
              </button>`;
          }).join('');
        })()}
      </div>
    `;

    body.querySelectorAll('[data-travel]').forEach((b) => {
      b.addEventListener('click', () => {
        const zid = (b as HTMLElement).dataset.travel as ZoneId;
        if (zid === state.currentZone) {
          this.panelModal.close();
          return;
        }
        state.gameMinutes += 180;
        if (Math.random() < 0.55) {
          this.openRoadEncounter(zid);
        } else {
          this.engine.enterZone(zid);
          this.panelModal.close();
        }
      });
    });
  }

  private openRoadEncounter(destZone: ZoneId): void {
    const enc = ROAD_ENCOUNTERS[Math.floor(Math.random() * ROAD_ENCOUNTERS.length)];
    const available = enc.choices.filter((c) => this.engine.checkCondition(c.condition));
    this.panelContent.innerHTML = `
      <div class="dialog-header">
        <h1 id="modal-panel-title">${enc.icon} Zdarzenie na Szlaku: ${enc.title}</h1>
      </div>
      <div class="dialog-body scroller">
        <div class="parchment-card">
          <img src="${getEncounterArtUrl(enc.id)}" alt="${enc.title}" style="width:100%;height:auto;border-radius:3px;margin-bottom:0.75rem;display:block;"/>
          <p style="font-size:1.05rem;">${enc.description}</p>
          <div style="display:flex;flex-direction:column;gap:0.45rem;margin-top:0.9rem;">
            ${available
              .map(
                (c, i) => `
                  <button type="button" class="dlg-choice-btn" data-enc="${i}">
                    <span class="dlg-choice-num">[${i + 1}]</span>
                    <span>${c.tag ? `<span class="dlg-choice-tag">${c.tag}</span>` : ''}${c.text}</span>
                  </button>`,
              )
              .join('')}
          </div>
        </div>
      </div>
    `;
    this.panelContent.querySelectorAll('[data-enc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const choice = available[Number((btn as HTMLElement).dataset.enc)];
        if (choice.effects) {
          const { damageParty, ...rest } = choice.effects;
          this.engine.applyEffects(rest);
          if (damageParty && this.engine.state) {
            for (const m of this.engine.state.party) {
              if (m.alive) m.hp = Math.max(1, m.hp - damageParty);
            }
          }
        }
        this.engine.addLog(`Na szlaku (${enc.title}): ${choice.outcomeText}`, 'lore');
        this.panelContent.innerHTML = `
          <div class="dialog-header">
            <h1 id="modal-panel-title">${enc.icon} ${enc.title}</h1>
          </div>
          <div class="dialog-body scroller">
            <div class="parchment-card"><p style="font-size:1.04rem;">${choice.outcomeText}</p></div>
          </div>
          <div class="dialog-footer">
            <button type="button" class="btn btn-primary" id="enc-continue">Ruszaj dalej do: ${this.engine.zones[destZone].name} →</button>
          </div>
        `;
        this.panelContent.querySelector('#enc-continue')?.addEventListener('click', () => {
          this.panelModal.close();
          this.engine.enterZone(destZone);
        });
      });
    });
  }

  private renderMenu(body: HTMLElement): void {
    const state = this.engine.state;
    const saves = listSaves();
    const s = this.engine.settings;

    body.innerHTML = `
      <div class="inv-layout">
        <div class="inv-box">
          <h3>Kroniki zapisane</h3>
          ${SAVE_SLOTS.map((slot, i) => {
            const meta = saves[i];
            return `
              <div class="save-slot">
                <div style="flex:1;min-width:0;">
                  <div style="font-weight:700;color:var(--text-gold);font-size:0.86rem;">${slot.label}</div>
                  <div style="font-size:0.74rem;color:var(--text-muted);">
                    ${meta ? `${meta.playerName} (poz. ${meta.level}) · ${meta.zoneName} · Dzień ${meta.dayCount}` : '— wolne —'}
                  </div>
                </div>
                <div style="display:flex;gap:0.25rem;">
                  ${state && !slot.isAuto ? `<button type="button" class="btn btn-sm btn-primary" data-save="${slot.key}">Zapisz</button>` : ''}
                  ${meta ? `<button type="button" class="btn btn-sm" data-load="${slot.key}">Wczytaj</button>` : ''}
                  ${meta ? `<button type="button" class="btn btn-sm btn-danger" data-del="${slot.key}" title="Usuń">✕</button>` : ''}
                </div>
              </div>`;
          }).join('')}
          <div style="display:flex;gap:0.4rem;margin-top:0.65rem;flex-wrap:wrap;">
            ${state ? `<button type="button" class="btn btn-sm" id="btn-export-save">Eksport .json</button>` : ''}
            <label class="btn btn-sm" style="cursor:pointer;">Import .json<input id="input-import-save" type="file" accept=".json" style="display:none;"/></label>
          </div>
        </div>
        <div class="inv-box">
          <h3>Ustawienia dźwięku i rozgrywki</h3>
          <div class="setting-row"><span>Głośność ogólna</span><input type="range" min="0" max="1" step="0.05" data-vol="masterVolume" value="${s.masterVolume}"/></div>
          <div class="setting-row"><span>Muzyka słowiańska</span><input type="range" min="0" max="1" step="0.05" data-vol="musicVolume" value="${s.musicVolume}"/></div>
          <div class="setting-row"><span>Efekty dźwiękowe</span><input type="range" min="0" max="1" step="0.05" data-vol="sfxVolume" value="${s.sfxVolume}"/></div>
          <div class="setting-row"><span>Otoczenie (rzeka/las)</span><input type="range" min="0" max="1" step="0.05" data-vol="ambientVolume" value="${s.ambientVolume}"/></div>
          <div class="setting-row"><span>Auto-pauza przy wrogu</span><input type="checkbox" data-chk="autoPauseEnemy" ${s.autoPauseEnemy ? 'checked' : ''}/></div>
          <div class="setting-row"><span>Auto-pauza przy niskim PŻ</span><input type="checkbox" data-chk="autoPauseLowHp" ${s.autoPauseLowHp ? 'checked' : ''}/></div>
          <div class="setting-row"><span>Rozmowy przechodniów w kronice</span><input type="checkbox" data-chk="showAmbientLog" ${s.showAmbientLog ? 'checked' : ''}/></div>
          <div class="setting-row"><span>Głosy i okrzyki drużyny (PL)</span><input type="checkbox" data-chk="voiceEnabled" ${s.voiceEnabled !== false ? 'checked' : ''}/></div>
          <div class="setting-row" style="flex-direction:column;align-items:stretch;gap:0.35rem;">
            <div style="font-size:0.78rem;color:var(--text-muted);">
              Aktualny utwór: <strong style="color:var(--text-gold);">${this.engine.audio.getCurrentTrackMeta().label}</strong>
              (${this.engine.audio.getCurrentTrackMeta().moodLabel})
            </div>
            <button type="button" class="btn btn-sm" id="btn-test-audio">🔊 Przetestuj dźwięk, SFX i głos</button>
          </div>
          <div class="setting-row">
            <span>Poziom trudności</span>
            <select id="sel-difficulty" class="cg-input" style="max-width:150px;">
              <option value="story" ${s.combatDifficulty === 'story' ? 'selected' : ''}>Opowieść (łatwy)</option>
              <option value="normal" ${s.combatDifficulty === 'normal' ? 'selected' : ''}>Równy (normalny)</option>
              <option value="hard" ${s.combatDifficulty === 'hard' ? 'selected' : ''}>Srogi (trudny)</option>
            </select>
          </div>
          <div style="display:flex;gap:0.4rem;flex-wrap:wrap;margin-top:0.45rem;">
            <button type="button" class="btn btn-sm" id="btn-menu-stories">🪶 Opowieści Krain i Wstęp</button>
            <button type="button" class="btn btn-sm" id="btn-menu-keybinds">⌨️ Zmień skróty klawiszowe</button>
          </div>
          ${state ? `<button type="button" class="btn btn-danger" id="btn-back-title" style="margin-top:0.9rem;width:100%;">Wróć do ekranu tytułowego</button>` : ''}
        </div>
      </div>
    `;

    body.querySelectorAll('[data-save]').forEach((b) => {
      b.addEventListener('click', () => {
        if (!state) return;
        this.engine.saveCurrentZoneRuntime();
        const key = (b as HTMLElement).dataset.save!;
        saveGame(key, state);
        this.engine.audio.playUiSfx('save');
        this.renderPanel();
      });
    });
    body.querySelectorAll('[data-load]').forEach((b) => {
      b.addEventListener('click', () => {
        const loaded = loadGame((b as HTMLElement).dataset.load!);
        if (loaded) {
          this.panelModal.close();
          this.engine.loadGameState(loaded);
          // Wymuś pokazanie ekranu gry (jeśli wczytano z ekranu tytułowego)
          document.querySelector('#title-screen')?.classList.add('hidden');
          document.querySelector('#chargen-screen')?.classList.add('hidden');
          document.querySelector('#game-screen')?.classList.remove('hidden');
        }
      });
    });
    body.querySelectorAll('[data-del]').forEach((b) => {
      b.addEventListener('click', () => {
        deleteSave((b as HTMLElement).dataset.del!);
        this.renderPanel();
      });
    });
    body.querySelector('#btn-export-save')?.addEventListener('click', () => {
      if (!state) return;
      this.engine.saveCurrentZoneRuntime();
      const blob = new Blob([exportSaveJson(state)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `wrota-nawii-${state.party[0].name}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
    body.querySelector('#input-import-save')?.addEventListener('change', async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const text = await file.text();
      const loaded = importSaveJson(text);
      if (loaded) {
        this.panelModal.close();
        this.engine.loadGameState(loaded);
        document.querySelector('#title-screen')?.classList.add('hidden');
        document.querySelector('#game-screen')?.classList.remove('hidden');
      }
    });
    body.querySelectorAll('[data-vol]').forEach((el) => {
      el.addEventListener('input', () => {
        const key = (el as HTMLInputElement).dataset.vol as 'masterVolume' | 'musicVolume' | 'sfxVolume' | 'ambientVolume';
        this.engine.audio.unlock();
        this.engine.updateSettings({ [key]: Number((el as HTMLInputElement).value) });
      });
    });
    body.querySelectorAll('[data-chk]').forEach((el) => {
      el.addEventListener('change', () => {
        const key = (el as HTMLInputElement).dataset.chk as 'autoPauseEnemy' | 'autoPauseLowHp' | 'showAmbientLog' | 'voiceEnabled';
        this.engine.updateSettings({ [key]: (el as HTMLInputElement).checked });
      });
    });
    body.querySelector('#sel-difficulty')?.addEventListener('change', (e) => {
      this.engine.updateSettings({
        combatDifficulty: (e.target as HTMLSelectElement).value as 'story' | 'normal' | 'hard',
      });
    });
    body.querySelector('#btn-test-audio')?.addEventListener('click', () => {
      this.engine.audio.playTestSample();
      this.engine.voice.speakText(
        'Ogień Znicza trzaska zdrowo, gęśle nastrojone — można ruszać na trakt!',
        0.96,
        1.0,
        this.engine.settings.voiceEnabled !== false,
        this.engine.settings.muted,
        true,
      );
    });
    body.querySelector('#btn-menu-stories')?.addEventListener('click', () => {
      this.activeTab = 'stories';
      this.renderPanel();
    });
    body.querySelector('#btn-menu-keybinds')?.addEventListener('click', () => {
      this.activeTab = 'keybinds';
      this.renderPanel();
    });
    body.querySelector('#btn-back-title')?.addEventListener('click', () => {
      this.panelModal.close();
      this.onReturnTitle();
    });
  }

  private renderHelp(body: HTMLElement): void {
    body.innerHTML = `
      <div class="parchment-card">
        <h3>Jak grać we „Wrota Nawii”</h3>
        <p><strong>Rozróżnienie postaci i ról:</strong></p>
        <ul>
          <li><strong>Kupcy (złoty podwójny pierścień, odznaka ⚖)</strong> — sprzedają broń, odwary i talizmany (PPM otwiera szybki handel).</li>
          <li><strong>Mieszkańcy i przechodnie (błękitny pierścień)</strong> — plotki, wskazówki, rozmowy nad głowami.</li>
          <li><strong>Towarzysze (turkusowy pierścień, ★)</strong> — możesz ich zrekrutować, a po dołączeniu rozmawiać przyciskiem 💬 na karcie portretu.</li>
          <li><strong>Wrogowie i Bossowie (ząbkowany czerwony pierścień, ☠)</strong> — bossowie używają zdolności specjalnych z okrzykami i mają pasek życia u góry ekranu.</li>
        </ul>
        <p><strong>Sterowanie:</strong></p>
        <ul>
          <li><strong>LPM (klik / przeciągnij)</strong> — zaznaczenie postaci, rozmowa, skrzynie, ołtarze, rozbrajanie pułapek, atak.</li>
          <li><strong>PPM</strong> — ruch w szyku na pustej ziemi; na postaci/obiekcie otwiera <strong>menu kontekstowe</strong> (handel, rozmowa, podarunek, atak, kuźnia).</li>
          <li><strong>WASD / Strzałki / Środkowy przycisk myszy</strong> — kamera; <strong>Scroll</strong> — przybliżenie.</li>
          <li><strong>Spacja</strong> — aktywna pauza taktyczna · <strong>Tab</strong> — podświetlenie wszystkich obiektów i NPC.</li>
          <li><strong>E</strong> — szybka interakcja z najbliższym obiektem/pułapką/NPC · <strong>Q</strong> szybkie leczenie · <strong>X</strong> szybka maść/miód/kadzidło · <strong>A</strong> atak całej drużyny · <strong>H</strong> wstrzymaj drużynę.</li>
          <li><strong>1–4 / 0</strong> — wybór postaci lub całej drużyny · <strong>I</strong> Ekwipunek · <strong>V</strong> Rzemiosło · <strong>C</strong> Postać i Talenty · <strong>J</strong> Kronika · <strong>K</strong> Księga Wiedzy · <strong>M</strong> Mapa Świata · <strong>R</strong> Obozowisko · <strong>F</strong> Centruj kamerę · <strong>F5</strong> Szybki zapis.</li>
        </ul>
        <p><strong>Podziemia, pogoda i głosy:</strong> W Grodzie Wiszno wejdź do Chaty Biesiadnej „Pod Dębem”, na wzgórzu Dymarek do Pieczary Strzygi, a przy Wielkim Kurhanie do Podziemi z zagadką 3 run (<em>Słońce → Grom → Nawia</em>). W menu możesz włączyć lub wyłączyć polskie okrzyki głosowe drużyny.</p>
      </div>
    `;
  }

  // ==========================================================
  // Zakładki: Opowieści Krain i Wstęp oraz Bindowanie Klawiszy
  // ==========================================================
  private clearKeybindCapture(): void {
    this.engine.capturingKeybind = false;
    if (this.activeKeybindListener) {
      window.removeEventListener('keydown', this.activeKeybindListener, true);
      this.activeKeybindListener = null;
    }
  }

  private renderStories(body: HTMLElement): void {
    const seen = new Set<ZoneId>([
      ...loadGlobalSeenZoneIntros(),
      ...(this.engine.state?.seenZoneIntros ?? []),
    ]);
    const allZones = Object.values(ZONE_LORE_INTROS);
    const unlockedCount = allZones.filter((z) => seen.has(z.id as ZoneId)).length;

    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.6rem;margin-bottom:0.75rem;flex-wrap:wrap;">
        <p style="margin:0;font-size:0.86rem;color:var(--parchment-dim);">
          Obejrzyj ponownie podanie wstępne (preloader) oraz opowieści krain odkrytych podczas podróży.
        </p>
        <span style="color:var(--amber-glow);font-size:0.84rem;">Odkryte krainy: ${unlockedCount}/${allZones.length}</span>
      </div>
      <div class="parchment-card" style="margin-bottom:0.8rem;display:flex;align-items:center;justify-content:space-between;gap:0.8rem;flex-wrap:wrap;">
        <div>
          <div class="chapter-kicker">${INTRO_PRELOADER_LORE.kicker}</div>
          <h3 style="margin:0.1rem 0;">${INTRO_PRELOADER_LORE.title}</h3>
          <p style="margin:0;font-size:0.82rem;color:#473018;opacity:0.9;">${INTRO_PRELOADER_LORE.subtitle}</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-open-lore="preloader">🪶 Obejrzyj wstęp</button>
      </div>
      <div class="stories-grid">
        ${allZones
          .map((z) => {
            const isUnlocked = seen.has(z.id as ZoneId);
            return `
              <div class="story-tile ${isUnlocked ? '' : 'locked'}">
                <img src="${getZoneLoreArtUrl(z.id)}" alt="${z.title}" class="story-tile-art" />
                <div class="story-tile-body">
                  <strong>${isUnlocked ? z.title : 'Nieodkryta kraina'}</strong>
                  <div style="font-size:0.74rem;color:var(--text-muted);margin:0.15rem 0 0.45rem;">${isUnlocked ? z.subtitle : 'Odwiedź tę lokalizację, aby odblokować jej opowieść.'}</div>
                  <button type="button" class="btn btn-sm ${isUnlocked ? 'btn-primary' : ''}" data-open-lore="${z.id}" ${isUnlocked ? '' : 'disabled'}>
                    ${isUnlocked ? 'Obejrzyj kartę' : '🔒 Nieodkryta'}
                  </button>
                </div>
              </div>`;
          })
          .join('')}
      </div>
    `;

    body.querySelectorAll('[data-open-lore]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = (b as HTMLElement).dataset.openLore as ZoneId | 'preloader';
        this.openZoneLoreCard(id, false);
      });
    });
  }

  private renderKeybinds(body: HTMLElement): void {
    this.clearKeybindCapture();
    const groups: Array<'Akcje' | 'Panele' | 'Kamera'> = ['Akcje', 'Panele', 'Kamera'];

    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.6rem;margin-bottom:0.75rem;flex-wrap:wrap;">
        <p style="margin:0;font-size:0.86rem;color:var(--parchment-dim);">
          Kliknij przycisk obok akcji, aby przypisać nowy klawisz. <strong>Esc</strong> anuluje przypisanie. Strzałki zawsze działają dodatkowo do kamery.
        </p>
        <button type="button" class="btn btn-sm" id="btn-reset-keybinds">↺ Przywróć domyślne</button>
      </div>
      <div class="keybind-groups">
        ${groups
          .map(
            (g) => `
              <div class="inv-box">
                <h3>${g}</h3>
                <div class="keybind-grid">
                  ${KEYBIND_META.filter((m) => m.group === g)
                    .map(
                      (m) => `
                        <div class="keybind-row">
                          <span>${m.label}</span>
                          <button type="button" class="btn btn-sm keybind-btn" data-bind="${m.action}">
                            ${formatKeyCode(this.engine.keybinds[m.action])}
                          </button>
                        </div>`,
                    )
                    .join('')}
                </div>
              </div>`,
          )
          .join('')}
      </div>
    `;

    body.querySelector('#btn-reset-keybinds')?.addEventListener('click', () => {
      this.engine.resetAllKeybinds();
      this.engine.audio.playUiSfx('click');
      this.renderPanel();
    });

    body.querySelectorAll('[data-bind]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.clearKeybindCapture();
        const action = (btn as HTMLElement).dataset.bind as KeyAction;
        body.querySelectorAll('[data-bind]').forEach((b) => b.classList.remove('listening'));
        btn.classList.add('listening');
        btn.textContent = 'Naciśnij klawisz…';
        this.engine.capturingKeybind = true;

        const handler = (e: KeyboardEvent) => {
          e.preventDefault();
          e.stopPropagation();
          if (e.code === 'Escape') {
            this.clearKeybindCapture();
            this.renderPanel();
            return;
          }
          this.engine.updateKeybind(action, e.code);
          this.engine.audio.playUiSfx('click');
          this.clearKeybindCapture();
          this.renderPanel();
        };
        this.activeKeybindListener = handler;
        window.addEventListener('keydown', handler, true);
      });
    });
  }

  public openZoneLoreCard(zoneId: ZoneId | 'preloader', isTransition = false): void {
    const entry = zoneId === 'preloader' ? INTRO_PRELOADER_LORE : ZONE_LORE_INTROS[zoneId];
    if (!entry) return;
    if (this.epilogueModal.open) {
      if (zoneId !== 'preloader') this.pendingZoneIntro = zoneId;
      return;
    }

    const wasPaused = this.engine.paused;
    if (isTransition && this.engine.state && !wasPaused) {
      this.engine.paused = true;
    }

    this.epilogueContent.innerHTML = `
      <div class="dialog-header">
        <div>
          <div class="chapter-kicker" style="color:var(--amber-glow);">${entry.kicker}</div>
          <h1 id="epilogue-title" style="margin:0;">${entry.title}</h1>
        </div>
      </div>
      <div class="dialog-body scroller">
        <div class="parchment-card chapter-card">
          <img src="${getZoneLoreArtUrl(entry.id)}" alt="${entry.title}" style="width:100%;height:auto;border-radius:3px;margin-bottom:0.8rem;display:block;"/>
          <p style="font-size:0.86rem;color:#473018;opacity:0.92;margin:0 0 0.55rem;text-align:center;"><em>${entry.subtitle}</em></p>
          <blockquote class="chapter-quote">${entry.quote}</blockquote>
          <p style="font-size:1rem;line-height:1.5;white-space:pre-line;margin:0;">${entry.story}</p>
          ${
            isTransition
              ? `<div class="zone-lore-loading-bar"><div class="zone-lore-loading-fill"></div></div>`
              : ''
          }
        </div>
      </div>
      <div class="dialog-footer">
        <button type="button" class="btn btn-primary" id="zlore-close">${isTransition ? 'Wkrocz do krainy' : 'Zamknij'}</button>
      </div>
    `;

    this.epilogueContent.querySelector('#zlore-close')?.addEventListener('click', () => {
      if (isTransition && this.engine.state && !wasPaused) {
        this.engine.paused = false;
      }
      this.engine.audio.playUiSfx('close');
      this.epilogueModal.close();
    });

    if (!this.epilogueModal.open) {
      this.epilogueModal.showModal();
    }
  }

  // ==========================================================
  // Karta rozdziału fabularnego (Prolog / Akty I–IV)
  // ==========================================================
  public openChapterCard(chapterId: string): void {
    const state = this.engine.state;
    const ch = getStoryChapter(chapterId);
    if (!state || !ch) return;
    if (this.dlgModal.open || this.epilogueModal.open) {
      this.pendingChapterId = chapterId;
      return;
    }
    const hero = state.party[0];
    const deityName = DEITIES[hero.deity]?.name ?? 'Swarożyc';

    this.epilogueContent.innerHTML = `
      <div class="dialog-header">
        <div>
          <div class="chapter-kicker" style="color:var(--amber-glow);">${ch.kicker}</div>
          <h1 id="epilogue-title" style="margin:0;">${ch.title}</h1>
        </div>
      </div>
      <div class="dialog-body scroller">
        <div class="parchment-card chapter-card">
          <img src="${getChapterArtUrl(ch.id)}" alt="${ch.title}" style="width:100%;height:auto;border-radius:3px;margin-bottom:0.8rem;display:block;"/>
          <p style="font-size:0.86rem;color:#473018;opacity:0.92;margin:0 0 0.55rem;text-align:center;"><em>${ch.subtitle}</em></p>
          <blockquote class="chapter-quote">${ch.quote}</blockquote>
          <p style="font-size:1.02rem;line-height:1.5;white-space:pre-line;margin:0;">${formatChapterBody(ch, hero.name, deityName)}</p>
        </div>
      </div>
      <div class="dialog-footer">
        <button type="button" class="btn" id="chap-narrate">🔊 Odsłuchaj narrację</button>
        <button type="button" class="btn btn-primary" id="chap-continue">Kontynuuj wyprawę</button>
      </div>
    `;
    const narrBtn = this.epilogueContent.querySelector('#chap-narrate') as HTMLButtonElement | null;
    const tid = ch.id as NarratorTrackId;
    const startNarration = () => {
      const ok = this.engine.voice.playNarration(tid, true, this.engine.settings.muted, () => {
        if (narrBtn) narrBtn.textContent = '🔊 Odsłuchaj narrację';
      });
      if (ok && narrBtn) narrBtn.textContent = '⏹ Zatrzymaj głos';
    };
    narrBtn?.addEventListener('click', () => {
      if (narrBtn.textContent?.startsWith('⏹')) {
        this.engine.voice.stopNarration();
        narrBtn.textContent = '🔊 Odsłuchaj narrację';
      } else {
        startNarration();
      }
    });
    this.epilogueContent.querySelector('#chap-continue')?.addEventListener('click', () => {
      this.engine.voice.stopNarration();
      this.engine.audio.playUiSfx('close');
      this.epilogueModal.close();
    });
    if (!this.epilogueModal.open) {
      this.epilogueModal.showModal();
    }
    if (this.engine.settings.voiceEnabled !== false && !this.engine.settings.muted) {
      startNarration();
    }
  }

  // ==========================================================
  // Epilog gry
  // ==========================================================
  public openEpilogue(endingId: string): void {
    const state = this.engine.state;
    if (!state) return;

    const titles: Record<string, string> = {
      redemption: 'Świt Przebaczenia — Powrót Sławomira',
      harmony: 'Pieśń Pojednania — Zwycięstwo Mądrości',
      valor: 'Ogień Popiołu i Żelaza — Zwycięstwo Miecza',
      shadow: 'Cichy Władca Bramy Nawii',
    };
    const mainDesc: Record<string, string> = {
      redemption:
        'Wypowiedziane na czas dawne imię przełamało dwanaście zim żalu. Sławomir skruszył pieczęć popiołu i wrócił u twego boku do Grodu Wiszno. Pod wysokim, złotym płomieniem Znicza dawny uczeń i mistrz Wszebor milczeli przez długą chwilę — a potem zaczęli pieśń od nowa.',
      harmony:
        'Twój głos uciszył gniew Złowiesława i przywrócił spokój duszom przodków. Gdy powróciłeś do Grodu Wiszno, święty Znicz wybuchnął ciepłym, złocistym światłem widocznym aż znad Wisły.',
      valor:
        'Święte żelazo wykute w Dymarkach rozcięło klątwę Złowiesława. Bitwa w kamiennym kręgu przeszła do pieśni ślepego gęślarza Milorada, a ludność dorzecza Wisły przez wieki będzie wspominać twoją odwagę.',
      shadow:
        'Przyjąłeś pieczęć Nawii i zostałeś cichym strażnikiem granicy między żywymi a zmarłymi. Żaden najeźdźca nie śmie przekroczyć borów Wenedów, lecz mieszkańcy Wiszna szeptem wspominają twoje imię po zmroku.',
    };

    const facts: string[] = [];
    facts.push(
      state.flags.leszy_peace
        ? '• Święty Gaj Peruna: Leszy i drwale żyją w pokoju — las oddaje jedynie suche wiatrołomy.'
        : '• Święty Gaj Peruna: Po śmierci Leszego puszcza ucichła, a palisadę wzmocniono dębowymi balami.',
    );
    facts.push(
      state.flags.rusalka_peace
        ? '• Bród na Wiśle: Marzanna odzyskała spokój, a łodzie rybaków znów płyną bezpiecznie.'
        : '• Bród na Wiśle: Wody rzeki są ciche, choć wieczorne mgły nad wierzbami długo budziły niepokój.',
    );
    facts.push(
      state.flags.lucjusz_reported
        ? '• Szlak Bursztynowy: Przemyt Lucjusza został ukarany, a święte rzeźby wróciły do grodów.'
        : state.flags.lucjusz_bribed
          ? '• Szlak Bursztynowy: Karawana rzymskiego kupca ruszyła na południe z ciężkimi wozami bursztynu.'
          : '• Szlak Bursztynowy: Trakt kupiecki znów tętni życiem i brzękiem denarów.',
    );
    facts.push(
      state.flags.sabotage_solved || state.flags.domowik_appeased
        ? '• Polana Dymarek: Piece Mścisława znów dają najczystsze żelazo w całym dorzeczu.'
        : '• Polana Dymarek: Dymarki powoli wracają do dawnego rytmu.',
    );
    facts.push(
      state.flags.well_blessed
        ? '• Studnia w Wisznie: Po ofierze dla Mokoszy woda tryska czystym źródłem.'
        : '• Gród Wiszno: Ludzie odbudowują zapasy przed zimą.',
    );
    if (state.flags.leze_strzyga_dead) {
      facts.push('• Pieczara Strzygi: Matka Strzyg została zgładzona — hutnicy i węglarze pracują bez lęku.');
    }
    if (state.flags.skarbiec_wenedow_done) {
      facts.push(
        state.flags.skarbiec_silence
          ? '• Podziemia Wielkiego Kurhanu: Uszanowałeś ciszę przodków — duchy Wenedów pobłogosławiły twój oręż.'
          : '• Podziemia Wielkiego Kurhanu: Miecz Księcia Wenedów wrócił do pamięci rodu w pieśni Szymona.',
      );
    } else if (state.flags.vault_unlocked) {
      facts.push('• Podziemia Wielkiego Kurhanu: Trzy kamienie runiczne ustąpiły przed twoją mądrością.');
    }
    if (state.flags.boleslawa_feast_done) {
      facts.push('• Chata „Pod Dębem”: Noc Dziadów zgromadziła wszystkich wędrowców przy jednym palenisku.');
    }
    if (state.flags.jantar_returned || state.flags.morski_car_peace || state.flags.estowie_pact_done) {
      facts.push(
        state.flags.estowie_tripartite
          ? '• Słone Morze (Bałtyk): Wielkie trójprzymierze Wiszna, Estów i kupców ze Szlaku otworzyło złotą erę handlu.'
          : state.flags.morski_car_peace
            ? '• Słone Morze (Bałtyk): Morski Car ukoił sztormy, a łodzie z Jantarem Królewskim bezpiecznie wracają do ujścia Wisły.'
            : '• Słone Morze (Bałtyk): Odważna wyprawa nad Brzeg Jantaru umocniła więź bursztynników z rodem Wiszna.',
      );
    }
    const compFacts: string[] = [];
    if (state.flags.slawomir_redeemed) compFacts.push('Sławomir powrócił jako żywy, by odkupić swe winy');
    else if (state.flags.wszebor_confessed_zlowieslaw) compFacts.push('Tajemnica dawnego ucznia Wszebora została ujawniona');
    if (state.flags.boruta_heard_truth) compFacts.push('Boruta wybrał sprawiedliwość ponad ślepą zemstę');
    if (state.flags.boruta_quest_done) compFacts.push('Boruta pomścił i uczcił swego brata');
    if (state.flags.dobro_master_unlocked) compFacts.push('Dobrosława przebudziła Blask Świętego Znicza');
    if (state.flags.radosz_master_unlocked) compFacts.push('Radosz oczyścił swe imię na Szlaku');
    if (compFacts.length > 0) {
      facts.push(`• Losy towarzyszy: ${compFacts.join('; ')}.`);
    }
    if (state.factions) {
      const topFaction = (Object.keys(FACTION_META) as FactionId[])
        .map((fid) => ({ fid, val: state.factions![fid] ?? 0 }))
        .sort((a, b) => b.val - a.val)[0];
      if (topFaction && topFaction.val >= 15) {
        const fm = FACTION_META[topFaction.fid];
        facts.push(`• Najwierniejszy sojusznik: ${fm.icon} ${fm.name} (reputacja +${topFaction.val}).`);
      }
    }

    const completedCount = Object.values(state.quests).filter((q) => q.status === 'completed').length;

    this.epilogueContent.innerHTML = `
      <div class="dialog-header">
        <h1 id="epilogue-title">${titles[endingId] ?? 'Koniec Wyprawy'}</h1>
      </div>
      <div class="dialog-body scroller">
        <div class="parchment-card">
          <img src="${getEpilogueArtUrl(endingId)}" alt="${titles[endingId] ?? ''}" style="width:100%;height:auto;border-radius:3px;margin-bottom:0.8rem;display:block;"/>
          <div class="epilogue-section">
            <p style="font-size:1.06rem;">${mainDesc[endingId] ?? mainDesc.valor}</p>
          </div>
          <div class="epilogue-section">
            <h4>Losy Krain i Ludzi</h4>
            ${facts.map((f) => `<p style="margin:0.3rem 0;">${f}</p>`).join('')}
          </div>
          <p style="font-size:0.88rem;color:#3d2814;opacity:0.94;">
            Bohater: <strong>${state.party[0].name}</strong> (poz. ${state.party[0].level}) ·
            Ukończone zadania: <strong>${completedCount}</strong> ·
            Cześć: <strong>${state.reputation}</strong> ·
            Odkryte wpisy wiedzy: <strong>${state.unlockedCodex.length}/${CODEX_ENTRIES.length}</strong>
          </p>
        </div>
      </div>
      <div class="dialog-footer">
        <button type="button" class="btn" id="epi-narrate">🔊 Odsłuchaj epilog</button>
        <button type="button" class="btn" id="epi-continue">Graj dalej (swobodna eksploracja)</button>
        <button type="button" class="btn btn-primary" id="epi-title">Ekran tytułowy</button>
      </div>
    `;

    const epiBtn = this.epilogueContent.querySelector('#epi-narrate') as HTMLButtonElement | null;
    const epiTrack = (`epi_${endingId}` in { epi_redemption: 1, epi_harmony: 1, epi_valor: 1, epi_shadow: 1 }
      ? `epi_${endingId}`
      : 'epi_valor') as NarratorTrackId;
    const startEpiNarration = () => {
      const ok = this.engine.voice.playNarration(epiTrack, true, this.engine.settings.muted, () => {
        if (epiBtn) epiBtn.textContent = '🔊 Odsłuchaj epilog';
      });
      if (ok && epiBtn) epiBtn.textContent = '⏹ Zatrzymaj głos';
    };
    epiBtn?.addEventListener('click', () => {
      if (epiBtn.textContent?.startsWith('⏹')) {
        this.engine.voice.stopNarration();
        epiBtn.textContent = '🔊 Odsłuchaj epilog';
      } else {
        startEpiNarration();
      }
    });

    this.epilogueContent.querySelector('#epi-continue')?.addEventListener('click', () => {
      this.engine.voice.stopNarration();
      this.epilogueModal.close();
    });
    this.epilogueContent.querySelector('#epi-title')?.addEventListener('click', () => {
      this.engine.voice.stopNarration();
      this.epilogueModal.close();
      this.onReturnTitle();
    });

    if (!this.epilogueModal.open) {
      this.epilogueModal.showModal();
    }
    if (this.engine.settings.voiceEnabled !== false && !this.engine.settings.muted) {
      startEpiNarration();
    }
  }
}

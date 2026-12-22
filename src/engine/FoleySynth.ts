import type { EnemyKind, NpcRole, PropInteractionKind, WeaponKind } from '../types/game';
import { ENEMY_AUDIO_PROFILE, type AmbientDetailKind, type ItemSoundKind, NPC_AUDIO_PROFILE, type StepSurface } from './AudioCatalog';

export type UiSfxKind =
  | 'hover'
  | 'click'
  | 'tab'
  | 'open_book'
  | 'open_bag'
  | 'open_map'
  | 'open_craft'
  | 'open_shop'
  | 'close'
  | 'dialogue_choice'
  | 'error'
  | 'save'
  | 'pause_on'
  | 'pause_off'
  | 'dice'
  | 'deity_perun'
  | 'deity_weles'
  | 'deity_mokosz'
  | 'deity_swarozyc'
  | 'select_member'
  | 'select_all'
  | 'talent'
  | 'levelup'
  | 'achievement'
  | 'quest_start'
  | 'quest_complete'
  | 'encounter';

export class FoleySynth {
  private ctx: AudioContext;
  private sfxDest: AudioNode;
  private ambientDest: AudioNode;
  private noiseBuffer: AudioBuffer;
  private rngJitter = () => (Math.random() - 0.5) * 2;

  constructor(ctx: AudioContext, sfxDest: AudioNode, ambientDest: AudioNode, noiseBuffer: AudioBuffer) {
    this.ctx = ctx;
    this.sfxDest = sfxDest;
    this.ambientDest = ambientDest;
    this.noiseBuffer = noiseBuffer;
  }

  private panNode(pan = 0, dest: AudioNode = this.sfxDest): AudioNode {
    const clamped = Math.max(-0.92, Math.min(0.92, pan));
    if (typeof this.ctx.createStereoPanner === 'function') {
      const p = this.ctx.createStereoPanner();
      p.pan.value = clamped;
      p.connect(dest);
      return p;
    }
    return dest;
  }

  private tone(
    type: OscillatorType,
    f1: number,
    f2: number,
    dur: number,
    vol: number,
    delay = 0,
    dest: AudioNode = this.sfxDest,
    attack = 0.008,
  ): void {
    const now = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, f1), now);
    if (f1 !== f2) {
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + dur);
    }
    g.gain.setValueAtTime(0.0008, now);
    g.gain.linearRampToValueAtTime(vol, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(attack + 0.015, dur));
    o.connect(g);
    g.connect(dest);
    o.start(now);
    o.stop(now + dur + 0.04);
  }

  private noise(
    freq: number,
    dur: number,
    vol: number,
    q = 1.6,
    filterType: BiquadFilterType = 'bandpass',
    delay = 0,
    dest: AudioNode = this.sfxDest,
    endFreq?: number,
    attack = 0.006,
  ): void {
    const now = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuffer;
    const startOffset = Math.random() * Math.max(0.1, this.noiseBuffer.duration - dur - 0.1);
    const f = this.ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.setValueAtTime(Math.max(40, freq), now);
    if (endFreq && endFreq !== freq) {
      f.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    }
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0008, now);
    g.gain.linearRampToValueAtTime(vol, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(attack + 0.015, dur));
    s.connect(f);
    f.connect(g);
    g.connect(dest);
    s.start(now, startOffset, dur + 0.03);
  }

  private bell(freq: number, vol: number, dur: number, ratio = 2.71, delay = 0, dest: AudioNode = this.sfxDest): void {
    this.tone('sine', freq, freq * 0.996, dur, vol, delay, dest, 0.006);
    this.tone('triangle', freq * ratio, freq * ratio * 0.99, dur * 0.68, vol * 0.45, delay, dest, 0.004);
  }

  // ==========================================================
  // Kroki po 8 typach podłoża
  // ==========================================================
  public playFootstep(surface: StepSurface, pan = 0, vol = 0.08): void {
    const dest = this.panNode(pan);
    const j = 1 + this.rngJitter() * 0.14;
    switch (surface) {
      case 'grass':
        this.noise(1650 * j, 0.085, vol * 0.72, 1.3, 'bandpass', 0, dest, 950 * j);
        break;
      case 'dirt':
        this.noise(480 * j, 0.075, vol * 0.9, 1.1, 'lowpass', 0, dest, 220 * j);
        this.tone('sine', 120 * j, 58, 0.055, vol * 0.5, 0, dest, 0.004);
        break;
      case 'stone':
        this.noise(1400 * j, 0.05, vol * 0.85, 2.5, 'bandpass', 0, dest);
        this.tone('triangle', 340 * j, 130, 0.045, vol * 0.55, 0, dest, 0.002);
        break;
      case 'wood':
        this.tone('triangle', 195 * j, 82, 0.09, vol * 0.95, 0, dest, 0.003);
        this.noise(680 * j, 0.06, vol * 0.48, 2.0, 'bandpass', 0, dest);
        break;
      case 'water':
        this.noise(1250 * j, 0.16, vol * 0.88, 1.4, 'bandpass', 0, dest, 680 * j);
        this.noise(2400 * j, 0.09, vol * 0.35, 1.8, 'highpass', 0.03, dest);
        break;
      case 'mud':
        this.noise(520 * j, 0.13, vol * 0.95, 2.4, 'bandpass', 0, dest, 280 * j);
        this.tone('sine', 180 * j, 95, 0.09, vol * 0.4, 0.015, dest);
        break;
      case 'sand':
        this.noise(2400 * j, 0.11, vol * 0.62, 0.9, 'bandpass', 0, dest, 1200 * j);
        break;
      case 'ash':
        this.noise(980 * j, 0.09, vol * 0.72, 1.2, 'bandpass', 0, dest, 540 * j);
        break;
    }
  }

  // ==========================================================
  // Przedmioty (zakładanie, zdejmowanie, użycie, łup, rzemiosło)
  // ==========================================================
  public playItemSfx(kind: ItemSoundKind, action: 'equip' | 'unequip' | 'use' | 'loot' | 'craft', pan = 0): void {
    const dest = this.panNode(pan);
    const vol = action === 'unequip' ? 0.11 : action === 'craft' ? 0.2 : 0.16;
    if (action === 'craft') {
      this.bell(659, 0.09, 0.6, 2.0, 0.14, dest);
    }
    switch (kind) {
      case 'blade':
        this.noise(2200, 0.18, vol * 0.85, 3.2, 'bandpass', 0, dest, 4400, 0.02);
        this.bell(1480, vol * 0.45, 0.28, 1.82, 0.02, dest);
        break;
      case 'axe':
        this.tone('sawtooth', 240, 88, 0.14, vol * 0.7, 0, dest);
        this.bell(520, vol * 0.55, 0.36, 2.4, 0.01, dest);
        break;
      case 'wood_weapon':
        this.tone('triangle', 220, 120, 0.11, vol * 0.85, 0, dest, 0.004);
        this.noise(780, 0.09, vol * 0.45, 2.2, 'bandpass', 0.01, dest);
        break;
      case 'bow':
        this.tone('triangle', 320, 145, 0.16, vol * 0.8, 0, dest, 0.006);
        this.noise(1600, 0.08, vol * 0.4, 2.8, 'bandpass', 0, dest);
        break;
      case 'shield':
        this.tone('triangle', 165, 72, 0.15, vol * 0.9, 0, dest, 0.004);
        this.bell(390, vol * 0.42, 0.26, 2.1, 0.01, dest);
        break;
      case 'armor':
        this.noise(980, 0.18, vol * 0.72, 1.8, 'bandpass', 0, dest, 540);
        this.bell(860, vol * 0.35, 0.22, 2.3, 0.06, dest);
        break;
      case 'jewelry':
      case 'amber':
        this.bell(kind === 'amber' ? 1174.66 : 1396.9, vol * 0.55, 0.55, 2.02, 0, dest);
        this.bell(kind === 'amber' ? 1760 : 2093, vol * 0.32, 0.42, 2.0, 0.065, dest);
        break;
      case 'drink':
        this.tone('sine', 290, 560, 0.09, vol * 0.65, 0, dest);
        this.tone('sine', 340, 210, 0.11, vol * 0.55, 0.11, dest);
        this.noise(950, 0.18, vol * 0.38, 1.8, 'bandpass', 0.08, dest, 520);
        break;
      case 'eat':
        this.noise(1350, 0.09, vol * 0.68, 2.1, 'bandpass', 0, dest, 680);
        this.noise(1200, 0.08, vol * 0.56, 2.0, 'bandpass', 0.11, dest, 620);
        break;
      case 'oil':
        this.noise(2400, 0.22, vol * 0.55, 2.0, 'highpass', 0, dest, 1100);
        this.tone('sine', 520, 740, 0.18, vol * 0.3, 0.04, dest);
        break;
      case 'incense':
        this.noise(1800, 0.38, vol * 0.45, 1.5, 'bandpass', 0, dest, 680);
        this.bell(784, vol * 0.32, 0.72, 2.6, 0.04, dest);
        break;
      case 'herb':
        this.noise(2100, 0.16, vol * 0.58, 1.6, 'bandpass', 0, dest, 1300);
        break;
      case 'ore':
        this.bell(1120, vol * 0.5, 0.34, 2.18, 0, dest);
        this.bell(1580, vol * 0.3, 0.24, 2.4, 0.05, dest);
        break;
      case 'relic':
        this.bell(440, vol * 0.5, 0.9, 2.0, 0, dest);
        this.bell(659.25, vol * 0.42, 0.8, 2.0, 0.08, dest);
        break;
      case 'scroll':
        this.noise(1750, 0.22, vol * 0.65, 1.2, 'bandpass', 0, dest, 950);
        break;
    }
  }

  // ==========================================================
  // Handel i kontenery
  // ==========================================================
  public playCoin(kind: 'buy' | 'sell'): void {
    const base = kind === 'sell' ? 1180 : 980;
    this.bell(base, 0.12, 0.32, 2.1, 0);
    this.bell(base * 1.26, 0.1, 0.36, 2.04, 0.065);
    if (kind === 'sell') this.bell(base * 1.5, 0.09, 0.42, 2.0, 0.125);
  }

  public playContainer(propType: 'chest' | 'barrel' | 'herb_patch' | 'amphora' | 'skull_pile' | 'locked', pan = 0): void {
    const dest = this.panNode(pan);
    switch (propType) {
      case 'locked':
        this.tone('triangle', 170, 95, 0.08, 0.16, 0, dest);
        this.tone('triangle', 155, 80, 0.09, 0.14, 0.09, dest);
        break;
      case 'chest':
        this.tone('sawtooth', 135, 210, 0.22, 0.11, 0, dest);
        this.tone('triangle', 180, 90, 0.12, 0.16, 0.12, dest);
        this.bell(880, 0.08, 0.34, 2.0, 0.2, dest);
        break;
      case 'barrel':
        this.tone('triangle', 160, 78, 0.15, 0.18, 0, dest);
        this.noise(540, 0.16, 0.12, 1.8, 'bandpass', 0.04, dest);
        break;
      case 'herb_patch':
        this.noise(1900, 0.22, 0.16, 1.5, 'bandpass', 0, dest, 1100);
        this.bell(1318, 0.05, 0.32, 2.0, 0.08, dest);
        break;
      case 'amphora':
        this.bell(740, 0.12, 0.38, 1.58, 0, dest);
        this.noise(1100, 0.1, 0.09, 2.2, 'bandpass', 0.02, dest);
        break;
      case 'skull_pile':
        this.noise(1650, 0.1, 0.16, 3.2, 'bandpass', 0, dest, 820);
        this.tone('triangle', 360, 210, 0.08, 0.1, 0.07, dest);
        break;
    }
  }

  // ==========================================================
  // Walka, broń i kombinacje żywiołów
  // ==========================================================
  public playWeaponAttack(weaponKind: WeaponKind, pan = 0): void {
    const dest = this.panNode(pan);
    const j = 1 + this.rngJitter() * 0.1;
    switch (weaponKind) {
      case 'sword':
      case 'dagger':
        this.noise(1600 * j, 0.13, 0.22, 2.2, 'bandpass', 0, dest, 680 * j);
        this.tone('sawtooth', 320 * j, 110, 0.11, 0.12, 0, dest);
        break;
      case 'axe':
        this.noise(780 * j, 0.18, 0.28, 1.4, 'bandpass', 0, dest, 340 * j);
        this.tone('sawtooth', 210 * j, 72, 0.16, 0.16, 0, dest);
        break;
      case 'spear':
        this.noise(1320 * j, 0.14, 0.22, 2.5, 'bandpass', 0, dest, 540 * j);
        this.tone('triangle', 420 * j, 140, 0.1, 0.12, 0, dest);
        break;
      case 'staff':
        this.noise(680 * j, 0.15, 0.18, 1.5, 'bandpass', 0, dest, 320 * j);
        this.tone('triangle', 200 * j, 96, 0.14, 0.14, 0, dest);
        break;
      case 'bow':
        this.tone('triangle', 480 * j, 165, 0.14, 0.18, 0, dest, 0.004);
        this.noise(2100 * j, 0.12, 0.18, 2.4, 'bandpass', 0.02, dest, 980 * j);
        break;
    }
  }

  public playImpact(isCrit: boolean, isBlocked: boolean, pan = 0): void {
    const dest = this.panNode(pan);
    if (isBlocked) {
      this.noise(1500, 0.09, 0.14, 2.0, 'bandpass', 0, dest, 900);
      this.bell(620, 0.08, 0.18, 2.1, 0, dest);
      return;
    }
    this.noise(isCrit ? 340 : 480, isCrit ? 0.24 : 0.14, isCrit ? 0.36 : 0.26, 1.2, 'lowpass', 0, dest, 120);
    this.tone(isCrit ? 'sawtooth' : 'square', isCrit ? 190 : 155, 42, isCrit ? 0.22 : 0.12, isCrit ? 0.24 : 0.16, 0, dest);
    if (isCrit) {
      this.bell(987, 0.12, 0.48, 2.4, 0.02, dest);
    }
  }

  public playCombo(combo: 'storm' | 'fire' | 'curse', pan = 0): void {
    const dest = this.panNode(pan);
    if (combo === 'storm') {
      this.noise(280, 0.9, 0.42, 0.9, 'lowpass', 0, dest, 90);
      this.tone('sawtooth', 160, 38, 0.72, 0.28, 0, dest);
      this.bell(880, 0.12, 0.7, 2.71, 0.04, dest);
    } else if (combo === 'fire') {
      this.noise(620, 0.7, 0.38, 0.9, 'bandpass', 0, dest, 180);
      this.tone('sawtooth', 130, 52, 0.6, 0.24, 0, dest);
    } else {
      this.tone('sine', 220, 110, 0.85, 0.22, 0, dest);
      this.bell(311.13, 0.14, 1.2, 2.6, 0.06, dest);
    }
  }

  // ==========================================================
  // Odgłosy wrogów (14 typów w 8 rodzinach akustycznych)
  // ==========================================================
  public playEnemySound(kind: EnemyKind, phase: 'aggro' | 'attack' | 'hurt' | 'death' | 'special', pan = 0): void {
    const prof = ENEMY_AUDIO_PROFILE[kind];
    const dest = this.panNode(pan);
    const p = prof.pitch * (1 + this.rngJitter() * 0.08);
    const vol = phase === 'special' ? 0.22 : phase === 'aggro' ? 0.14 : phase === 'death' ? 0.18 : 0.13;

    switch (prof.family) {
      case 'beast': // wilk
        if (phase === 'aggro') {
          this.tone('sawtooth', 260 * p, 420 * p, 0.42, vol * 0.6, 0, dest, 0.08);
          this.noise(620 * p, 0.32, vol * 0.4, 2.5, 'bandpass', 0, dest);
        } else if (phase === 'attack') {
          this.noise(980 * p, 0.14, vol, 2.2, 'bandpass', 0, dest, 420);
        } else {
          this.tone('sawtooth', 380 * p, 140 * p, phase === 'death' ? 0.45 : 0.18, vol * 0.7, 0, dest);
        }
        break;
      case 'boar': // dzik
        this.tone('sawtooth', 125 * p, 72 * p, phase === 'death' ? 0.42 : 0.22, vol * 0.85, 0, dest);
        this.noise(360 * p, 0.2, vol * 0.5, 2.0, 'bandpass', 0, dest);
        break;
      case 'human': // bandyta, łucznik, szaman
        if (phase === 'aggro') {
          this.tone('triangle', 210 * p, 155 * p, 0.22, vol * 0.7, 0, dest);
        } else if (phase === 'hurt') {
          this.tone('sawtooth', 240 * p, 120 * p, 0.14, vol * 0.55, 0, dest);
        } else if (phase === 'death') {
          this.tone('triangle', 190 * p, 85 * p, 0.4, vol * 0.75, 0, dest);
        } else {
          this.noise(880 * p, 0.11, vol * 0.5, 1.8, 'bandpass', 0, dest);
        }
        break;
      case 'water_spirit': // utopiec, rusałka, morski duch
        this.noise(1200 * p, phase === 'special' ? 0.58 : 0.28, vol * 0.65, 2.4, 'bandpass', 0, dest, 520 * p);
        this.tone('sine', 420 * p, phase === 'death' ? 180 * p : 640 * p, phase === 'special' ? 0.65 : 0.3, vol * 0.55, 0, dest);
        break;
      case 'forest_spirit': // leszy
        this.tone('sawtooth', 98 * p, 62 * p, phase === 'special' ? 0.78 : 0.36, vol * 0.75, 0, dest, 0.06);
        this.noise(480 * p, 0.4, vol * 0.55, 2.2, 'bandpass', 0.04, dest, 220 * p);
        break;
      case 'shriek': // południca, strzyga
        this.tone('sawtooth', 760 * p, phase === 'death' ? 280 * p : 1180 * p, phase === 'special' ? 0.65 : 0.34, vol * 0.55, 0, dest, 0.03);
        this.noise(1800 * p, 0.28, vol * 0.45, 3.0, 'bandpass', 0, dest, 980 * p);
        break;
      case 'undead': // draugr
        this.noise(420 * p, 0.28, vol * 0.55, 1.8, 'bandpass', 0, dest, 180 * p);
        this.tone('triangle', 120 * p, 68 * p, 0.35, vol * 0.65, 0, dest);
        break;
      case 'boss_dark': // bies, Złowiesław
        this.tone('sawtooth', 82 * p, 44 * p, phase === 'special' ? 0.95 : 0.48, vol * 0.9, 0, dest, 0.08);
        this.bell(146.83 * p, vol * 0.55, 1.2, 2.71, 0.04, dest);
        break;
    }
  }

  // ==========================================================
  // NPC i interaktywne obiekty świata
  // ==========================================================
  public playNpcGreeting(role: NpcRole, pan = 0): void {
    const dest = this.panNode(pan);
    const prof = NPC_AUDIO_PROFILE[role];
    switch (prof.sfx) {
      case 'horn':
        this.tone('sawtooth', 146.83, 146.83, 0.42, 0.1, 0, dest, 0.06);
        this.tone('triangle', 220, 220, 0.42, 0.07, 0, dest, 0.06);
        break;
      case 'chime':
        this.bell(587.33, 0.08, 0.85, 2.65, 0, dest);
        break;
      case 'anvil':
        this.bell(1120, 0.1, 0.45, 2.15, 0, dest);
        break;
      case 'coin':
        this.playCoin('sell');
        break;
      case 'herb':
        this.noise(1900, 0.18, 0.11, 1.5, 'bandpass', 0, dest, 1100);
        break;
      case 'lyre':
        this.bell(392, 0.08, 0.7, 2.0, 0, dest);
        this.bell(493.88, 0.07, 0.7, 2.0, 0.08, dest);
        this.bell(587.33, 0.07, 0.75, 2.0, 0.16, dest);
        break;
      case 'shield':
        this.tone('triangle', 175, 86, 0.12, 0.12, 0, dest);
        break;
      case 'splash':
        this.noise(1100, 0.18, 0.11, 1.5, 'bandpass', 0, dest, 650);
        break;
      case 'bellows':
        this.noise(460, 0.3, 0.13, 1.4, 'bandpass', 0, dest, 760);
        break;
      case 'wood':
        this.tone('triangle', 230, 120, 0.11, 0.12, 0, dest);
        break;
      case 'spirit':
        this.bell(311.13, 0.08, 1.1, 2.5, 0, dest);
        this.noise(780, 0.45, 0.09, 2.4, 'bandpass', 0.04, dest, 420);
        break;
      default:
        this.noise(1200, 0.12, 0.08, 1.4, 'bandpass', 0, dest, 700);
        break;
    }
  }

  public playPropInteraction(kind: PropInteractionKind, stepIdx = 0, pan = 0): void {
    const dest = this.panNode(pan);
    switch (kind) {
      case 'znicz':
        this.noise(620, 0.45, 0.16, 1.1, 'bandpass', 0, dest, 260);
        this.bell(392, 0.1, 1.1, 2.0, 0.04, dest);
        this.bell(587.33, 0.09, 1.1, 2.0, 0.14, dest);
        break;
      case 'shrine_perun':
        this.noise(280, 0.55, 0.24, 1.0, 'lowpass', 0, dest, 95);
        this.tone('sawtooth', 146.83, 110, 0.55, 0.14, 0, dest);
        break;
      case 'shrine_weles':
        this.bell(220, 0.11, 1.35, 2.68, 0, dest);
        this.noise(620, 0.5, 0.1, 2.4, 'bandpass', 0.05, dest, 310);
        break;
      case 'shrine_mokosz':
        this.noise(1250, 0.36, 0.15, 1.5, 'bandpass', 0, dest, 720);
        this.bell(523.25, 0.09, 0.9, 2.0, 0.06, dest);
        break;
      case 'well':
        this.noise(1080, 0.34, 0.17, 1.6, 'bandpass', 0, dest, 560);
        this.tone('sine', 420, 620, 0.18, 0.08, 0.16, dest);
        break;
      case 'campfire':
        this.noise(780, 0.55, 0.16, 1.1, 'bandpass', 0, dest, 340);
        this.tone('sine', 220, 330, 0.55, 0.1, 0.05, dest);
        break;
      case 'anvil':
      case 'dymarka':
        this.bell(1160, 0.16, 0.55, 2.18, 0, dest);
        this.bell(1210, 0.12, 0.45, 2.12, 0.18, dest);
        break;
      case 'signpost':
        this.tone('triangle', 260, 140, 0.12, 0.14, 0, dest);
        break;
      case 'menhir':
      case 'kurhan':
        this.bell(196, 0.11, 1.5, 2.71, 0, dest);
        this.noise(340, 0.65, 0.1, 1.8, 'bandpass', 0.05, dest, 160);
        break;
      case 'boat':
        this.tone('sawtooth', 145, 92, 0.32, 0.09, 0, dest);
        this.noise(980, 0.28, 0.1, 1.6, 'bandpass', 0.04, dest, 560);
        break;
      case 'shipwreck':
        this.tone('sawtooth', 112, 68, 0.48, 0.12, 0, dest);
        this.bell(261.63, 0.09, 1.2, 2.71, 0.12, dest);
        break;
      case 'rune_puzzle': {
        const notes = [293.66, 369.99, 440.0];
        const f = notes[Math.max(0, Math.min(2, stepIdx))];
        this.bell(f, 0.14, 1.15, 2.0, 0, dest);
        this.bell(f * 1.5, 0.09, 1.0, 2.0, 0.08, dest);
        break;
      }
    }
  }

  public playTrap(phase: 'detect' | 'trigger' | 'disarm', pan = 0): void {
    const dest = this.panNode(pan);
    if (phase === 'detect') {
      this.bell(880, 0.09, 0.35, 2.0, 0, dest);
      this.bell(1174.66, 0.08, 0.4, 2.0, 0.08, dest);
    } else if (phase === 'disarm') {
      this.bell(659.25, 0.09, 0.28, 2.0, 0, dest);
      this.tone('triangle', 420, 210, 0.09, 0.12, 0.05, dest);
    } else {
      this.noise(900, 0.22, 0.34, 1.4, 'bandpass', 0, dest, 260);
      this.tone('sawtooth', 190, 52, 0.24, 0.26, 0, dest);
    }
  }

  // ==========================================================
  // UI & Kliknięcia
  // ==========================================================
  public playUiSfx(kind: UiSfxKind): void {
    switch (kind) {
      case 'hover':
        this.tone('sine', 520, 610, 0.032, 0.035);
        break;
      case 'click':
        this.tone('triangle', 440, 250, 0.055, 0.12, 0, this.sfxDest, 0.003);
        break;
      case 'tab':
        this.noise(1800, 0.06, 0.065, 1.8, 'bandpass', 0, this.sfxDest, 1100);
        this.tone('triangle', 520, 390, 0.045, 0.06);
        break;
      case 'open_book':
        this.noise(1400, 0.16, 0.12, 1.2, 'bandpass', 0, this.sfxDest, 780);
        break;
      case 'open_bag':
        this.noise(980, 0.15, 0.12, 1.3, 'bandpass', 0, this.sfxDest, 520);
        this.bell(920, 0.04, 0.2, 2.0, 0.06);
        break;
      case 'open_map':
        this.noise(1900, 0.2, 0.13, 1.0, 'bandpass', 0, this.sfxDest, 980);
        break;
      case 'open_craft':
        this.bell(1080, 0.08, 0.28, 2.18, 0);
        break;
      case 'open_shop':
        this.playCoin('sell');
        break;
      case 'close':
        this.tone('triangle', 320, 175, 0.065, 0.09);
        break;
      case 'dialogue_choice':
        this.tone('sine', 494, 587, 0.065, 0.09);
        break;
      case 'error':
        this.tone('sawtooth', 165, 128, 0.16, 0.12);
        this.tone('sawtooth', 132, 98, 0.18, 0.12, 0.1);
        break;
      case 'save':
        this.bell(523.25, 0.09, 0.35, 2.0, 0);
        this.bell(659.25, 0.08, 0.42, 2.0, 0.07);
        break;
      case 'pause_on':
        this.tone('sine', 330, 196, 0.18, 0.14);
        break;
      case 'pause_off':
        this.tone('sine', 220, 360, 0.16, 0.14);
        break;
      case 'dice':
        for (let i = 0; i < 4; i++) {
          this.tone('triangle', 480 + Math.random() * 420, 220, 0.04, 0.1, i * 0.055);
        }
        break;
      case 'deity_perun':
        this.noise(340, 0.38, 0.2, 1.0, 'lowpass', 0, this.sfxDest, 110);
        this.bell(293.66, 0.1, 0.7, 2.0, 0.04);
        break;
      case 'deity_weles':
        this.bell(196, 0.1, 1.0, 2.68, 0);
        break;
      case 'deity_mokosz':
        this.noise(1100, 0.26, 0.12, 1.5, 'bandpass', 0, this.sfxDest, 620);
        this.bell(523.25, 0.09, 0.7, 2.0, 0.06);
        break;
      case 'deity_swarozyc':
        this.noise(640, 0.3, 0.16, 1.2, 'bandpass', 0, this.sfxDest, 280);
        this.bell(440, 0.09, 0.7, 2.0, 0.04);
        break;
      case 'select_member':
        this.tone('sine', 440, 523.25, 0.07, 0.09);
        break;
      case 'select_all':
        this.tone('triangle', 392, 523.25, 0.09, 0.11);
        this.tone('triangle', 523.25, 659.25, 0.12, 0.1, 0.05);
        break;
      case 'talent':
        this.bell(587.33, 0.11, 0.45, 2.0, 0);
        this.bell(880, 0.1, 0.55, 2.0, 0.09);
        break;
      case 'levelup':
        [293.66, 369.99, 440, 587.33].forEach((f, i) => this.bell(f, 0.11, 0.75, 2.0, i * 0.11));
        break;
      case 'achievement':
        [392, 493.88, 587.33, 783.99].forEach((f, i) => this.bell(f, 0.12, 0.9, 2.0, i * 0.095));
        break;
      case 'quest_start':
        this.tone('triangle', 293.66, 293.66, 0.25, 0.14, 0);
        this.bell(440, 0.11, 0.75, 2.0, 0.11);
        break;
      case 'quest_complete':
        [293.66, 392, 440, 587.33].forEach((f, i) => this.bell(f, 0.11, 0.85, 2.0, i * 0.1));
        break;
      case 'encounter':
        this.tone('sawtooth', 146.83, 146.83, 0.52, 0.14, 0, this.sfxDest, 0.06);
        this.bell(220, 0.11, 0.9, 2.5, 0.08);
        break;
    }
  }

  // ==========================================================
  // Detale ambientowe wszystkich 11 stref (stereo)
  // ==========================================================
  public playAmbientDetail(kind: AmbientDetailKind): void {
    const pan = (Math.random() - 0.5) * 1.5;
    const dest = this.panNode(pan, this.ambientDest);
    switch (kind) {
      case 'bird': {
        const f = 1900 + Math.random() * 900;
        this.tone('sine', f, f * 1.28, 0.09, 0.045, 0, dest);
        this.tone('sine', f * 1.22, f * 0.95, 0.11, 0.04, 0.11, dest);
        break;
      }
      case 'cuckoo':
        this.tone('sine', 698.46, 698.46, 0.16, 0.055, 0, dest, 0.02);
        this.tone('sine', 554.37, 554.37, 0.22, 0.05, 0.24, dest, 0.02);
        break;
      case 'woodpecker':
        for (let i = 0; i < 4; i++) this.tone('triangle', 980, 320, 0.03, 0.04, i * 0.065, dest, 0.002);
        break;
      case 'rooster':
        this.tone('sawtooth', 520, 880, 0.22, 0.028, 0, dest, 0.04);
        this.tone('sawtooth', 780, 620, 0.32, 0.024, 0.24, dest, 0.04);
        break;
      case 'dog_bark':
        this.tone('sawtooth', 320, 180, 0.1, 0.035, 0, dest);
        this.tone('sawtooth', 340, 175, 0.11, 0.03, 0.22, dest);
        break;
      case 'crickets':
        for (let i = 0; i < 5; i++) this.tone('sine', 3850 + Math.random() * 300, 3780, 0.035, 0.022, i * 0.075, dest, 0.004);
        break;
      case 'owl':
        this.tone('sine', 392, 349, 0.28, 0.06, 0, dest, 0.06);
        this.tone('sine', 349, 293, 0.42, 0.055, 0.44, dest, 0.06);
        break;
      case 'wolf_howl':
        this.tone('sine', 290, 440, 0.7, 0.045, 0, dest, 0.18);
        this.tone('sine', 440, 310, 1.1, 0.038, 0.7, dest, 0.05);
        break;
      case 'frog':
        this.tone('sawtooth', 165, 118, 0.09, 0.042, 0, dest);
        this.tone('sawtooth', 175, 115, 0.1, 0.038, 0.16, dest);
        break;
      case 'splash':
        this.noise(1350, 0.24, 0.075, 1.5, 'bandpass', 0, dest, 620);
        break;
      case 'cart_creak':
        this.tone('sawtooth', 180, 235, 0.4, 0.028, 0, dest, 0.08);
        break;
      case 'horse_snort':
        this.noise(780, 0.26, 0.06, 1.2, 'bandpass', 0, dest, 340);
        break;
      case 'raven':
        this.tone('sawtooth', 520, 360, 0.18, 0.032, 0, dest, 0.02);
        this.tone('sawtooth', 490, 340, 0.2, 0.028, 0.25, dest, 0.02);
        break;
      case 'bellows':
        this.noise(420, 0.62, 0.11, 1.3, 'bandpass', 0, dest, 760, 0.12);
        break;
      case 'anvil':
        this.bell(1120, 0.068, 0.52, 2.2, 0, dest);
        break;
      case 'quench':
        this.noise(2600, 0.55, 0.085, 1.4, 'highpass', 0, dest, 1200, 0.04);
        break;
      case 'whisper':
        this.noise(720, 0.9, 0.065, 3.4, 'bandpass', 0, dest, 380, 0.22);
        this.noise(980, 0.75, 0.045, 4.0, 'bandpass', 0.25, this.panNode(-pan, this.ambientDest), 480, 0.18);
        break;
      case 'bronze_bell':
        this.bell(196 + Math.random() * 24, 0.065, 1.9, 2.71, 0, dest);
        break;
      case 'bones':
        this.noise(1650, 0.08, 0.06, 3.0, 'bandpass', 0, dest, 920);
        this.noise(1420, 0.07, 0.05, 3.0, 'bandpass', 0.09, dest, 820);
        break;
      case 'fireplace':
        this.noise(1800, 0.045, 0.075, 2.2, 'highpass', 0, dest);
        this.noise(820, 0.18, 0.045, 1.4, 'bandpass', 0.03, dest, 460);
        break;
      case 'tavern_murmur':
        this.noise(460, 0.85, 0.055, 1.8, 'bandpass', 0, dest, 620, 0.2);
        break;
      case 'mug_clink':
        this.bell(1620, 0.045, 0.22, 1.9, 0, dest);
        break;
      case 'bench_creak':
        this.tone('sawtooth', 140, 178, 0.26, 0.025, 0, dest, 0.05);
        break;
      case 'lyre_pluck': {
        const notes = [293.66, 392, 440, 587.33];
        const f = notes[Math.floor(Math.random() * notes.length)];
        this.bell(f, 0.045, 0.9, 2.0, 0, dest);
        break;
      }
      case 'water_drip': {
        const f = 980 + Math.random() * 380;
        this.tone('sine', f, f * 1.42, 0.08, 0.075, 0, dest, 0.004);
        this.tone('sine', f, f * 1.38, 0.07, 0.03, 0.34, dest, 0.004);
        break;
      }
      case 'claws':
        this.noise(1750, 0.12, 0.06, 2.5, 'bandpass', 0, dest, 880);
        break;
      case 'distant_growl':
        this.tone('sawtooth', 78, 56, 0.72, 0.055, 0, dest, 0.16);
        break;
      case 'stone_grind':
        this.noise(280, 0.75, 0.085, 1.3, 'lowpass', 0, dest, 140, 0.14);
        break;
      case 'rune_chime':
        this.bell(440 + Math.random() * 140, 0.055, 1.5, 2.4, 0, dest);
        break;
      case 'seagull':
        this.tone('sine', 1650 + Math.random() * 200, 1280, 0.34, 0.042, 0, dest, 0.05);
        this.tone('sine', 1520, 1180, 0.28, 0.032, 0.38, dest, 0.04);
        break;
      case 'boat_creak':
        this.tone('sawtooth', 124, 152, 0.42, 0.03, 0, dest, 0.1);
        break;
      case 'reeds':
        this.noise(1500, 0.65, 0.048, 1.4, 'bandpass', 0, dest, 920, 0.18);
        break;
      case 'twig_snap':
        this.noise(2200, 0.055, 0.075, 2.4, 'bandpass', 0, dest, 980);
        break;
    }
  }
}

// ============================================================
// VoiceSystem 3.0 — Neural Voice Studio (100% Offline)
// - Całkowicie zastępuje komputerowy Web Speech (speechSynthesis)
// - 6 zmasterowanych arkuszy głosowych MP3 wbudowanych w dist/index.html
//   (pl-PL-MarekNeural & pl-PL-ZofiaNeural + mastering postaci ffmpeg)
// - Odtwarzanie przez Web Audio API z miękkim fade-in/fade-out
// - 100% zgodność napisów z nagraniem lektora (filtr po VOICE_CLIPS)
// - Historia anti-repeat, easter egg select_rare, audio ducking
// - Bezpieczne w środowisku bez DOM/WebAudio (np. Vitest)
// ============================================================

import { NARRATOR_CLIPS, NARRATOR_SHEET_URL, type NarratorTrackId } from '../assets/voice/narratorManifest';
import { QUEST_VOICE_CLIPS, QUEST_VOICE_SHEET_URL } from '../assets/voice/questVoiceManifest';
import { VOICE_CLIPS, VOICE_SHEETS, type VoiceClipMeta, type VoiceSheetId } from '../assets/voice/voiceManifest';
import {
  CLASS_LINES,
  COMPANION_LINES,
  DEITY_LINES,
  HERO_LINES,
  type HeroVoiceEvent,
  NPC_ROLE_GREETINGS,
  NPC_VOICE_GREETINGS,
  WEATHER_LINES,
  ZONE_ENTER_LINES,
} from '../data/heroLines';
import type { ArchetypeId, DeityId, NpcData, TimeOfDayPhase, WeatherType, ZoneId } from '../types/game';

export type VoiceEvent = HeroVoiceEvent | 'zone_enter' | 'weather_change';

export interface VoiceContext {
  archetype?: ArchetypeId;
  deity?: DeityId;
  portraitId?: string;
  zoneId?: ZoneId;
  weather?: WeatherType;
  timePhase?: TimeOfDayPhase;
  forceText?: string;
}

const SHEET_SEARCH_ORDER: VoiceSheetId[] = ['hero_m', 'hero_f', 'npcs', 'boruta', 'dobroslawa', 'radosz'];

export class VoiceSystem {
  private lastSpoken = 0;
  private cooldownMs = 2400;
  private volume = 0.85;
  private duckCb: ((duck: boolean) => void) | null = null;
  private history = new Map<string, string[]>();
  private rapidClicks = new Map<string, { count: number; lastTs: number }>();

  private ctx: AudioContext | null = null;
  private buffers = new Map<VoiceSheetId, AudioBuffer>();
  private loading = new Map<VoiceSheetId, Promise<AudioBuffer | null>>();
  private narratorBuffer: AudioBuffer | null = null;
  private narratorLoading: Promise<AudioBuffer | null> | null = null;
  private questDlgBuffer: AudioBuffer | null = null;
  private questDlgLoading: Promise<AudioBuffer | null> | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private activeGain: GainNode | null = null;
  private isPlaying = false;

  public setDuckingCallback(cb: (duck: boolean) => void): void {
    this.duckCb = cb;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0.1, Math.min(1, vol));
    if (this.activeGain && this.ctx) {
      try {
        this.activeGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
      } catch {
        // ignoruj
      }
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public preload(sheet: VoiceSheetId = 'hero_m'): void {
    if (typeof window === 'undefined') return;
    if (this.buffers.has(sheet) || this.loading.has(sheet)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    void this.loadSheet(sheet, ctx);
  }

  private loadSheet(sheet: VoiceSheetId, ctx: AudioContext): Promise<AudioBuffer | null> {
    const cached = this.buffers.get(sheet);
    if (cached) return Promise.resolve(cached);
    const pending = this.loading.get(sheet);
    if (pending) return pending;

    const url = VOICE_SHEETS[sheet];
    if (!url || typeof fetch === 'undefined') return Promise.resolve(null);

    const promise = fetch(url)
      .then((res) => res.arrayBuffer())
      .then((ab) => ctx.decodeAudioData(ab))
      .then((decoded) => {
        this.buffers.set(sheet, decoded);
        this.loading.delete(sheet);
        return decoded;
      })
      .catch(() => {
        this.loading.delete(sheet);
        return null;
      });
    this.loading.set(sheet, promise);
    return promise;
  }

  private resolveSheet(speakerId: string, ctx?: VoiceContext): VoiceSheetId {
    if (speakerId === 'boruta') return 'boruta';
    if (speakerId === 'dobroslawa') return 'dobroslawa';
    if (speakerId === 'radosz') return 'radosz';
    if (ctx?.portraitId && /_f\d|woman|zielarka|wiedzma/i.test(ctx.portraitId)) {
      return 'hero_f';
    }
    return 'hero_m';
  }

  private findClip(text: string, preferred?: VoiceSheetId): VoiceClipMeta | null {
    if (preferred) {
      const hit = VOICE_CLIPS[`${preferred}|${text}`];
      if (hit) return hit;
    }
    for (const s of SHEET_SEARCH_ORDER) {
      const hit = VOICE_CLIPS[`${s}|${text}`];
      if (hit) return hit;
    }
    return null;
  }

  private chooseWithoutRepeat(key: string, pool: string[]): string {
    if (pool.length === 0) return '';
    if (pool.length === 1) return pool[0];
    const recent = this.history.get(key) ?? [];
    const candidates = pool.filter((line) => !recent.includes(line));
    const source = candidates.length > 0 ? candidates : pool;
    const picked = source[Math.floor(Math.random() * source.length)];
    recent.push(picked);
    if (recent.length > Math.min(4, pool.length - 1)) recent.shift();
    this.history.set(key, recent);
    return picked;
  }

  private filterToVoiced(sheet: VoiceSheetId, pool: string[]): string[] {
    const voiced = pool.filter((line) => Boolean(VOICE_CLIPS[`${sheet}|${line}`]));
    return voiced.length > 0 ? voiced : pool;
  }

  public pickLine(speakerId: string, event: VoiceEvent, ctx?: VoiceContext): string {
    if (ctx?.forceText) return ctx.forceText;
    const sheet = this.resolveSheet(speakerId, ctx);

    // Obsługa wielokrotnego klikania (easter egg w stylu Baldur's Gate)
    let resolvedEvent: VoiceEvent = event;
    if (event === 'select') {
      const now = Date.now();
      const prev = this.rapidClicks.get(speakerId) ?? { count: 0, lastTs: 0 };
      const count = now - prev.lastTs < 4200 ? prev.count + 1 : 1;
      this.rapidClicks.set(speakerId, { count, lastTs: now });
      if (count >= 5 && count % 3 === 2) {
        resolvedEvent = 'select_rare';
      }
    }

    if (resolvedEvent === 'zone_enter') {
      const raw = ctx?.zoneId ? ZONE_ENTER_LINES[ctx.zoneId] : ZONE_ENTER_LINES.osada;
      return this.chooseWithoutRepeat(`${speakerId}:zone:${ctx?.zoneId ?? 'osada'}`, this.filterToVoiced(sheet, raw));
    }
    if (resolvedEvent === 'weather_change') {
      const raw = ctx?.weather ? WEATHER_LINES[ctx.weather] : WEATHER_LINES.clear;
      return this.chooseWithoutRepeat(`${speakerId}:weather:${ctx?.weather ?? 'clear'}`, this.filterToVoiced(sheet, raw));
    }

    if (resolvedEvent === 'move' && ctx?.weather && (ctx.weather === 'rain' || ctx.weather === 'storm') && Math.random() < 0.45) {
      resolvedEvent = 'move_rain';
    } else if (resolvedEvent === 'move' && ctx?.timePhase === 'night' && Math.random() < 0.45) {
      resolvedEvent = 'move_night';
    }

    // Towarzysze
    if (speakerId === 'boruta' || speakerId === 'dobroslawa' || speakerId === 'radosz') {
      const compPool = COMPANION_LINES[speakerId][resolvedEvent as HeroVoiceEvent];
      if (compPool && compPool.length > 0) {
        return this.chooseWithoutRepeat(`${speakerId}:${resolvedEvent}`, this.filterToVoiced(sheet, compPool));
      }
    }

    // Bohater: łączymy pulę ogólną + klasową + bóstwa
    const pool: string[] = [...(HERO_LINES[resolvedEvent as HeroVoiceEvent] ?? HERO_LINES.select)];
    if (ctx?.archetype) {
      const cPool = CLASS_LINES[ctx.archetype]?.[resolvedEvent as HeroVoiceEvent];
      if (cPool) pool.push(...cPool);
    }
    if (ctx?.deity) {
      const dPool = DEITY_LINES[ctx.deity]?.[resolvedEvent as HeroVoiceEvent];
      if (dPool) pool.push(...dPool);
    }
    return this.chooseWithoutRepeat(`${speakerId}:${resolvedEvent}`, this.filterToVoiced(sheet, pool));
  }

  private stopActive(): void {
    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        // ignoruj
      }
      this.activeSource = null;
    }
    if (this.activeGain) {
      try {
        this.activeGain.disconnect();
      } catch {
        // ignoruj
      }
      this.activeGain = null;
    }
    if (this.isPlaying) {
      this.isPlaying = false;
      this.duckCb?.(false);
    }
  }

  private playClip(meta: VoiceClipMeta, bypassCooldown: boolean): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    const now = Date.now();
    if (!bypassCooldown && (this.isPlaying || now - this.lastSpoken < this.cooldownMs)) {
      return false;
    }

    this.lastSpoken = now;
    if (bypassCooldown) {
      this.stopActive();
    }

    const startPlayback = (buffer: AudioBuffer) => {
      if (meta.start >= buffer.duration) return;
      const playDur = Math.max(0.05, Math.min(meta.duration, buffer.duration - meta.start));
      try {
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const gain = ctx.createGain();
        const t0 = ctx.currentTime;
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(this.volume, t0 + 0.012);
        const fadeStart = Math.max(t0 + 0.015, t0 + playDur - 0.025);
        gain.gain.setValueAtTime(this.volume, fadeStart);
        gain.gain.linearRampToValueAtTime(0.0001, t0 + playDur);

        src.connect(gain);
        gain.connect(ctx.destination);

        this.activeSource = src;
        this.activeGain = gain;
        this.isPlaying = true;
        this.duckCb?.(true);

        src.onended = () => {
          if (this.activeSource === src) {
            this.activeSource = null;
            this.activeGain = null;
            this.isPlaying = false;
            this.duckCb?.(false);
          }
          try {
            src.disconnect();
            gain.disconnect();
          } catch {
            // ignoruj
          }
        };

        src.start(t0, meta.start, playDur);
      } catch {
        this.isPlaying = false;
        this.duckCb?.(false);
      }
    };

    const cached = this.buffers.get(meta.sheet);
    if (cached) {
      startPlayback(cached);
      return true;
    }

    void this.loadSheet(meta.sheet, ctx).then((buf) => {
      if (!buf) return;
      if (bypassCooldown || !this.isPlaying) {
        startPlayback(buf);
      }
    });
    return true;
  }

  public speakText(
    text: string,
    _pitch: number,
    _rate: number,
    enabled: boolean,
    muted: boolean,
    bypassCooldown = false,
  ): boolean {
    if (!enabled || muted || !text) return false;
    if (typeof window === 'undefined') return false;
    const meta = this.findClip(text);
    if (!meta) return false;
    return this.playClip(meta, bypassCooldown);
  }

  public speak(speakerId: string, event: VoiceEvent, enabled: boolean, muted: boolean, ctx?: VoiceContext): boolean {
    if (!enabled || muted) return false;
    if (typeof window === 'undefined') return false;

    const text = this.pickLine(speakerId, event, ctx);
    if (!text) return false;

    const sheet = this.resolveSheet(speakerId, ctx);
    const meta = this.findClip(text, sheet);
    if (!meta) return false;

    const priority = event === 'victory_boss' || event === 'victory' || event === 'levelup' || event === 'zone_enter';
    return this.playClip(meta, priority);
  }

  public stopNarration(): void {
    this.stopActive();
  }

  private loadNarratorBuffer(ctx: AudioContext): Promise<AudioBuffer | null> {
    if (this.narratorBuffer) return Promise.resolve(this.narratorBuffer);
    if (this.narratorLoading) return this.narratorLoading;
    if (!NARRATOR_SHEET_URL || typeof fetch === 'undefined') return Promise.resolve(null);
    this.narratorLoading = fetch(NARRATOR_SHEET_URL)
      .then((res) => res.arrayBuffer())
      .then((ab) => ctx.decodeAudioData(ab))
      .then((decoded) => {
        this.narratorBuffer = decoded;
        this.narratorLoading = null;
        return decoded;
      })
      .catch(() => {
        this.narratorLoading = null;
        return null;
      });
    return this.narratorLoading;
  }

  public playNarration(trackId: NarratorTrackId, enabled: boolean, muted: boolean, onEnd?: () => void): boolean {
    if (!enabled || muted) return false;
    const meta = NARRATOR_CLIPS[trackId];
    if (!meta) return false;
    const ctx = this.ensureContext();
    if (!ctx) return false;

    this.stopActive();
    this.lastSpoken = Date.now();

    const startPlayback = (buffer: AudioBuffer) => {
      if (meta.start >= buffer.duration) return;
      const playDur = Math.max(0.1, Math.min(meta.duration, buffer.duration - meta.start));
      try {
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const gain = ctx.createGain();
        const t0 = ctx.currentTime;
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(Math.min(1, this.volume * 1.05), t0 + 0.04);
        const fadeStart = Math.max(t0 + 0.06, t0 + playDur - 0.08);
        gain.gain.setValueAtTime(Math.min(1, this.volume * 1.05), fadeStart);
        gain.gain.linearRampToValueAtTime(0.0001, t0 + playDur);

        src.connect(gain);
        gain.connect(ctx.destination);

        this.activeSource = src;
        this.activeGain = gain;
        this.isPlaying = true;
        this.duckCb?.(true);

        src.onended = () => {
          if (this.activeSource === src) {
            this.activeSource = null;
            this.activeGain = null;
            this.isPlaying = false;
            this.duckCb?.(false);
          }
          try {
            src.disconnect();
            gain.disconnect();
          } catch {
            // ignoruj
          }
          onEnd?.();
        };
        src.start(t0, meta.start, playDur);
      } catch {
        this.isPlaying = false;
        this.duckCb?.(false);
        onEnd?.();
      }
    };

    if (this.narratorBuffer) {
      startPlayback(this.narratorBuffer);
      return true;
    }
    void this.loadNarratorBuffer(ctx).then((buf) => {
      if (buf) startPlayback(buf);
    });
    return true;
  }

  private loadQuestDlgBuffer(ctx: AudioContext): Promise<AudioBuffer | null> {
    if (this.questDlgBuffer) return Promise.resolve(this.questDlgBuffer);
    if (this.questDlgLoading) return this.questDlgLoading;
    if (!QUEST_VOICE_SHEET_URL || typeof fetch === 'undefined') return Promise.resolve(null);
    this.questDlgLoading = fetch(QUEST_VOICE_SHEET_URL)
      .then((res) => res.arrayBuffer())
      .then((ab) => ctx.decodeAudioData(ab))
      .then((decoded) => {
        this.questDlgBuffer = decoded;
        this.questDlgLoading = null;
        return decoded;
      })
      .catch(() => {
        this.questDlgLoading = null;
        return null;
      });
    return this.questDlgLoading;
  }

  public playQuestClip(clipId: string, enabled: boolean, muted: boolean, onEnd?: () => void): boolean {
    if (!enabled || muted || !clipId) return false;
    const meta = QUEST_VOICE_CLIPS[clipId];
    if (!meta) return false;
    const ctx = this.ensureContext();
    if (!ctx) return false;

    this.stopActive();
    this.lastSpoken = Date.now();

    const startPlayback = (buffer: AudioBuffer) => {
      if (meta.start >= buffer.duration) return;
      const playDur = Math.max(0.1, Math.min(meta.duration, buffer.duration - meta.start));
      try {
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const gain = ctx.createGain();
        const t0 = ctx.currentTime;
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(Math.min(1, this.volume * 1.05), t0 + 0.02);
        const fadeStart = Math.max(t0 + 0.04, t0 + playDur - 0.04);
        gain.gain.setValueAtTime(Math.min(1, this.volume * 1.05), fadeStart);
        gain.gain.linearRampToValueAtTime(0.0001, t0 + playDur);

        src.connect(gain);
        gain.connect(ctx.destination);

        this.activeSource = src;
        this.activeGain = gain;
        this.isPlaying = true;
        this.duckCb?.(true);

        src.onended = () => {
          if (this.activeSource === src) {
            this.activeSource = null;
            this.activeGain = null;
            this.isPlaying = false;
            this.duckCb?.(false);
          }
          try {
            src.disconnect();
            gain.disconnect();
          } catch {
            // ignoruj
          }
          onEnd?.();
        };
        src.start(t0, meta.start, playDur);
      } catch {
        this.isPlaying = false;
        this.duckCb?.(false);
        onEnd?.();
      }
    };

    if (this.questDlgBuffer) {
      startPlayback(this.questDlgBuffer);
      return true;
    }
    void this.loadQuestDlgBuffer(ctx).then((buf) => {
      if (buf) startPlayback(buf);
    });
    return true;
  }

  public speakNpcGreeting(npc: NpcData, enabled: boolean, muted: boolean): string | null {
    const specific = NPC_VOICE_GREETINGS[npc.id];
    const pool = specific ?? NPC_ROLE_GREETINGS[npc.role] ?? NPC_ROLE_GREETINGS.villager;
    const text = this.chooseWithoutRepeat(`npc:${npc.id}`, this.filterToVoiced('npcs', pool));
    if (!enabled || muted || !text) return text || null;

    const meta = this.findClip(text, 'npcs');
    if (meta) {
      this.playClip(meta, true);
    }
    return text;
  }
}

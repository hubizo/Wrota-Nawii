import type {
  EnemyKind,
  GameSettings,
  Item,
  MusicTheme,
  NpcData,
  PropInteractionKind,
  TileType,
  TimeOfDayPhase,
  WeaponKind,
  WeatherType,
  ZoneId,
} from '../types/game';
import {
  getItemAudioKind,
  MUSIC_META,
  MUSIC_TRACK_ASSETS,
  type MusicMeta,
  TILE_STEP_MAP,
  ZONE_ACOUSTICS,
} from './AudioCatalog';
import { FoleySynth, type UiSfxKind } from './FoleySynth';

// ============================================================
// Hybrydowy Słowiański Silnik Dźwiękowy 3.0 (Web Audio API)
// - 12 wyrenderowanych studyjnie utworów MP3 (GeneralUser GS
//   + konwolucyjny pogłos stereo + bezszwowa pętla)
// - 7 relaksujących / 3 niepokojące (dark ambient) / 2 bojowe
// - Equal-power crossfade między strefami i walką
// - Audio Ducking podczas kwestii mówionych
// - Filtr pauzy taktycznej (delikatne przytłumienie high-cut)
// - Wielowarstwowy ambient dla każdej z 11 stref + pogoda + noc
// - Pełne foley: kroki (8 podłoży), przedmioty, NPC, wrogowie,
//   kontenery, obiekty świata, pułapki, kombinacje żywiołów, UI
// - Proceduralny fallback dla środowisk bez dekodera MP3
// ============================================================

interface ThemeSpec {
  label: string;
  intervalMs: number;
  scale: number[];
  rootFreqs: number[];
  pattern: number[];
  fujaraChance: number;
  chimeChance: number;
  drumSteps: number[];
  hornBar: number;
  anvil?: boolean;
  reverbWet: number;
}

export const THEME_SPECS: Record<MusicTheme, ThemeSpec> = {
  title: {
    label: 'Pieśń Popiołu i Bursztynu',
    intervalMs: 520,
    scale: [146.83, 164.81, 174.61, 196.0, 220.0, 246.94, 261.63, 293.66],
    rootFreqs: [73.42, 98.0, 87.31, 73.42],
    pattern: [0, 4, 5, 4, 2, 4, 1, 0],
    fujaraChance: 0.65,
    chimeChance: 0.25,
    drumSteps: [0],
    hornBar: 4,
    reverbWet: 0.34,
  },
  osada: {
    label: 'Gród Wiszno',
    intervalMs: 490,
    scale: [196.0, 220.0, 233.08, 261.63, 293.66, 329.63, 349.23, 392.0],
    rootFreqs: [98.0, 116.54, 130.81, 98.0],
    pattern: [0, 2, 4, 5, 4, 2, 3, 1],
    fujaraChance: 0.6,
    chimeChance: 0.22,
    drumSteps: [0, 4],
    hornBar: 0,
    reverbWet: 0.22,
  },
  gaj: {
    label: 'Święty Gaj Peruna',
    intervalMs: 600,
    scale: [164.81, 196.0, 220.0, 246.94, 261.63, 293.66, 329.63, 392.0],
    rootFreqs: [110.0, 82.41, 98.0, 110.0],
    pattern: [2, -1, 4, 5, -1, 3, 2, -1],
    fujaraChance: 0.85,
    chimeChance: 0.42,
    drumSteps: [0],
    hornBar: 6,
    reverbWet: 0.42,
  },
  brod: {
    label: 'Bród na Wiśle',
    intervalMs: 440,
    scale: [164.81, 185.0, 196.0, 220.0, 246.94, 277.18, 293.66, 329.63],
    rootFreqs: [82.41, 98.0, 110.0, 82.41],
    pattern: [0, 2, 4, 3, 2, 1, 0, 2],
    fujaraChance: 0.72,
    chimeChance: 0.35,
    drumSteps: [0, 6],
    hornBar: 0,
    reverbWet: 0.38,
  },
  szlak: {
    label: 'Szlak Bursztynowy',
    intervalMs: 390,
    scale: [196.0, 220.0, 246.94, 261.63, 293.66, 329.63, 349.23, 392.0],
    rootFreqs: [130.81, 116.54, 98.0, 130.81],
    pattern: [3, 5, 4, 3, 1, 3, 2, 0],
    fujaraChance: 0.45,
    chimeChance: 0.3,
    drumSteps: [0, 2, 4, 6],
    hornBar: 4,
    reverbWet: 0.2,
  },
  dymarki: {
    label: 'Polana Dymarek',
    intervalMs: 460,
    scale: [123.47, 130.81, 146.83, 164.81, 185.0, 196.0, 220.0, 246.94],
    rootFreqs: [61.74, 65.41, 73.42, 61.74],
    pattern: [0, -1, 1, 0, 4, -1, 3, 1],
    fujaraChance: 0.28,
    chimeChance: 0.12,
    drumSteps: [0, 3, 4, 6],
    hornBar: 4,
    anvil: true,
    reverbWet: 0.28,
  },
  kurhany: {
    label: 'Kurhany Przodków',
    intervalMs: 720,
    scale: [110.0, 116.54, 138.59, 146.83, 164.81, 174.61, 220.0, 233.08],
    rootFreqs: [73.42, 77.78, 55.0, 73.42],
    pattern: [0, -1, 1, -1, 3, -1, 2, -1],
    fujaraChance: 0.78,
    chimeChance: 0.32,
    drumSteps: [0, 5],
    hornBar: 3,
    reverbWet: 0.48,
  },
  karczma: {
    label: 'Chata Biesiadna',
    intervalMs: 360,
    scale: [196.0, 220.0, 246.94, 261.63, 293.66, 329.63, 369.99, 392.0],
    rootFreqs: [146.83, 130.81, 110.0, 146.83],
    pattern: [0, 2, 4, 2, 5, 4, 2, 3],
    fujaraChance: 0.65,
    chimeChance: 0.25,
    drumSteps: [0, 2, 4, 6],
    hornBar: 0,
    reverbWet: 0.24,
  },
  podziemia: {
    label: 'Głębia Kurhanu',
    intervalMs: 820,
    scale: [98.0, 103.83, 130.81, 146.83, 155.56, 196.0, 207.65, 261.63],
    rootFreqs: [65.41, 69.3, 49.0, 65.41],
    pattern: [0, -1, -1, 2, -1, 1, -1, -1],
    fujaraChance: 0.72,
    chimeChance: 0.55,
    drumSteps: [0],
    hornBar: 5,
    reverbWet: 0.58,
  },
  baltyk: {
    label: 'Słone Morze (Bałtyk)',
    intervalMs: 495,
    scale: [164.81, 185.0, 207.65, 246.94, 277.18, 293.66, 329.63, 369.99],
    rootFreqs: [82.41, 110.0, 98.0, 82.41],
    pattern: [0, 3, 4, 6, 4, 3, 2, 1],
    fujaraChance: 0.78,
    chimeChance: 0.48,
    drumSteps: [0, 4],
    hornBar: 4,
    reverbWet: 0.52,
  },
  combat: {
    label: '⚔ Bój Drużyny',
    intervalMs: 215,
    scale: [146.83, 174.61, 196.0, 207.65, 220.0, 261.63, 293.66, 349.23],
    rootFreqs: [73.42, 87.31, 98.0, 110.0],
    pattern: [0, 0, 2, 4, 5, 4, 2, 1],
    fujaraChance: 0.18,
    chimeChance: 0.08,
    drumSteps: [0, 2, 3, 4, 6, 7],
    hornBar: 2,
    reverbWet: 0.2,
  },
  combat_boss: {
    label: '☠ Starcie o Przeznaczenie',
    intervalMs: 192,
    scale: [146.83, 155.56, 174.61, 196.0, 220.0, 233.08, 293.66, 311.13],
    rootFreqs: [73.42, 77.78, 87.31, 110.0],
    pattern: [0, 4, 1, 5, 0, 6, 4, 2],
    fujaraChance: 0.15,
    chimeChance: 0.3,
    drumSteps: [0, 1, 3, 4, 5, 6, 7],
    hornBar: 1,
    anvil: true,
    reverbWet: 0.28,
  },
};

interface ActiveTrack {
  theme: MusicTheme;
  source: AudioBufferSourceNode;
  gain: GainNode;
}

function dataUrlToArrayBuffer(src: string): ArrayBuffer | null {
  if (!src.startsWith('data:')) return null;
  const comma = src.indexOf(',');
  if (comma === -1) return null;
  const b64 = src.slice(comma + 1);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes.buffer;
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicDuckGain: GainNode | null = null;
  private musicMuffleFilter: BiquadFilterNode | null = null;
  private synthMusicGain: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private weatherGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private foley: FoleySynth | null = null;

  private settings: GameSettings;
  private currentTheme: MusicTheme = 'title';
  private currentZoneId: ZoneId = 'osada';
  private currentTimePhase: TimeOfDayPhase = 'morning';
  private currentWeather: WeatherType = 'clear';
  private isInterior = false;
  private isDucked = false;
  private isPausedMuffle = false;

  // Odtwarzacz MP3
  private bufferCache = new Map<MusicTheme, AudioBuffer>();
  private loadingThemes = new Set<MusicTheme>();
  private failedThemes = new Set<MusicTheme>();
  private activeTrack: ActiveTrack | null = null;
  private pendingThemeToken = 0;

  // Fallback proceduralny
  private fallbackTimer: number | null = null;
  private fallbackStep = 0;

  // Ambient wielowarstwowy
  private ambientBedSrc: AudioBufferSourceNode | null = null;
  private ambientBedFilter: BiquadFilterNode | null = null;
  private ambientBedGain: GainNode | null = null;
  private ambientWaveLfo: OscillatorNode | null = null;
  private ambientWaveLfoGain: GainNode | null = null;
  private weatherSrc: AudioBufferSourceNode | null = null;
  private weatherFilter: BiquadFilterNode | null = null;
  private ambientDetailTimer: number | null = null;

  private unlocked = false;

  constructor(settings: GameSettings) {
    this.settings = { ...settings };
  }

  public getCurrentTheme(): MusicTheme {
    return this.currentTheme;
  }

  public getCurrentTrackLabel(): string {
    return MUSIC_META[this.currentTheme]?.label ?? THEME_SPECS[this.currentTheme]?.label ?? 'Cisza boru';
  }

  public getCurrentTrackMeta(): MusicMeta {
    return MUSIC_META[this.currentTheme] ?? {
      label: 'Cisza boru',
      mood: 'relax',
      moodLabel: 'Spokojna',
      description: '',
    };
  }

  public unlock(): void {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    if (typeof window === 'undefined') return;
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 3.5;
      this.compressor.attack.value = 0.008;
      this.compressor.release.value = 0.22;

      this.masterGain = this.ctx.createGain();
      this.musicBus = this.ctx.createGain();
      this.musicDuckGain = this.ctx.createGain();
      this.musicDuckGain.gain.value = 1;
      this.musicMuffleFilter = this.ctx.createBiquadFilter();
      this.musicMuffleFilter.type = 'lowpass';
      this.musicMuffleFilter.frequency.value = 18000;
      this.musicMuffleFilter.Q.value = 0.7;

      this.synthMusicGain = this.ctx.createGain();
      this.synthMusicGain.gain.value = 0.0001;
      this.sfxGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();
      this.weatherGain = this.ctx.createGain();
      this.weatherGain.gain.value = 0.0001;

      // Lekki reverb send dla SFX i fallbacku syntezatora
      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.26;
      const delayL = this.ctx.createDelay(0.8);
      delayL.delayTime.value = 0.27;
      const delayR = this.ctx.createDelay(0.8);
      delayR.delayTime.value = 0.41;
      const fbL = this.ctx.createGain();
      fbL.gain.value = 0.3;
      const fbR = this.ctx.createGain();
      fbR.gain.value = 0.26;
      const wetFilter = this.ctx.createBiquadFilter();
      wetFilter.type = 'lowpass';
      wetFilter.frequency.value = 1850;
      this.reverbSend.connect(delayL);
      this.reverbSend.connect(delayR);
      delayL.connect(fbL);
      fbL.connect(wetFilter);
      delayR.connect(fbR);
      fbR.connect(wetFilter);
      wetFilter.connect(this.masterGain);

      // Łańcuch muzyczny
      this.musicBus.connect(this.musicDuckGain);
      this.synthMusicGain.connect(this.musicDuckGain);
      this.synthMusicGain.connect(this.reverbSend);
      this.musicDuckGain.connect(this.musicMuffleFilter);
      this.musicMuffleFilter.connect(this.masterGain);

      // SFX + Ambient + Pogoda
      this.sfxGain.connect(this.masterGain);
      this.ambientGain.connect(this.masterGain);
      this.weatherGain.connect(this.ambientGain);
      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      // Ciepły różowy szum (3 sekundy)
      const len = this.ctx.sampleRate * 3;
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.08) * 1.15));
      }

      this.foley = new FoleySynth(this.ctx, this.sfxGain, this.ambientGain, this.noiseBuffer);

      this.unlocked = true;
      this.applyVolumes();
      this.startAmbientBed();
      this.startWeatherBed();
      this.scheduleNextAmbientDetail();
      this.applyPausedMuffle();
      this.switchToThemeBuffer(this.currentTheme, true);

      // Wstępne podgrzanie popularnych motywów w tle
      window.setTimeout(() => {
        void this.ensureBufferLoaded('osada');
        void this.ensureBufferLoaded('combat');
      }, 600);
    } catch {
      // środowisko bez Web Audio
    }
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = { ...settings };
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.musicBus || !this.sfxGain || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    const master = this.settings.muted ? 0 : this.settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.05);
    this.musicBus.gain.setTargetAtTime(this.settings.musicVolume * 0.72, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume * 0.85, now, 0.04);
    this.ambientGain.gain.setTargetAtTime(this.settings.ambientVolume * 0.56, now, 0.12);
  }

  public setDucking(active: boolean): void {
    this.isDucked = active;
    if (!this.ctx || !this.musicDuckGain) return;
    const target = active ? 0.62 : 1.0;
    this.musicDuckGain.gain.setTargetAtTime(target, this.ctx.currentTime, active ? 0.1 : 0.35);
  }

  public setPausedMuffle(paused: boolean): void {
    this.isPausedMuffle = paused;
    this.applyPausedMuffle();
  }

  private applyPausedMuffle(): void {
    if (!this.ctx || !this.musicMuffleFilter) return;
    const targetHz = this.isPausedMuffle ? 1400 : 18000;
    this.musicMuffleFilter.frequency.setTargetAtTime(targetHz, this.ctx.currentTime, 0.16);
  }

  // ==========================================================
  // Odtwarzanie i crossfade 12 wyrenderowanych utworów MP3
  // ==========================================================
  public setTheme(theme: MusicTheme, immediate = false): void {
    if (this.currentTheme === theme && (!immediate || this.activeTrack?.theme === theme)) return;
    this.currentTheme = theme;
    this.fallbackStep = 0;

    if (this.reverbSend && this.ctx) {
      this.reverbSend.gain.setTargetAtTime(THEME_SPECS[theme].reverbWet, this.ctx.currentTime, 0.35);
    }

    if (!this.unlocked || !this.ctx || !this.musicBus) return;
    this.switchToThemeBuffer(theme, immediate);
  }

  private async ensureBufferLoaded(theme: MusicTheme): Promise<AudioBuffer | null> {
    if (!this.ctx) return null;
    const cached = this.bufferCache.get(theme);
    if (cached) return cached;
    if (this.failedThemes.has(theme) || this.loadingThemes.has(theme)) return null;

    this.loadingThemes.add(theme);
    try {
      const asset = MUSIC_TRACK_ASSETS[theme];
      let arrayBuf: ArrayBuffer | null = dataUrlToArrayBuffer(asset);
      if (!arrayBuf) {
        const res = await fetch(asset);
        arrayBuf = await res.arrayBuffer();
      }
      const decoded = await this.ctx.decodeAudioData(arrayBuf.slice(0));
      this.bufferCache.set(theme, decoded);
      return decoded;
    } catch {
      this.failedThemes.add(theme);
      return null;
    } finally {
      this.loadingThemes.delete(theme);
    }
  }

  private switchToThemeBuffer(theme: MusicTheme, immediate: boolean): void {
    const token = ++this.pendingThemeToken;
    const cached = this.bufferCache.get(theme);
    if (cached) {
      this.stopFallbackLoop();
      this.crossfadeToBuffer(theme, cached, immediate);
      return;
    }

    // Tymczasowo załaduj plik MP3 (w praktyce zajmuje kilkanaście ms z base64)
    void this.ensureBufferLoaded(theme).then((buf) => {
      if (token !== this.pendingThemeToken) return;
      if (buf) {
        this.stopFallbackLoop();
        this.crossfadeToBuffer(theme, buf, immediate);
      } else {
        this.startFallbackLoop();
      }
    });
  }

  private crossfadeToBuffer(theme: MusicTheme, buffer: AudioBuffer, immediate: boolean): void {
    if (!this.ctx || !this.musicBus) return;
    const now = this.ctx.currentTime;
    const isCombat = theme === 'combat' || theme === 'combat_boss';
    const fadeSec = immediate ? 0.25 : isCombat ? 0.45 : 1.25;

    // Płynnie wygaś poprzedni utwór
    const prev = this.activeTrack;
    if (prev) {
      try {
        prev.gain.gain.cancelScheduledValues(now);
        prev.gain.gain.setValueAtTime(Math.max(0.0001, prev.gain.gain.value), now);
        prev.gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
        prev.source.stop(now + fadeSec + 0.08);
      } catch {
        // już zatrzymane
      }
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(immediate ? 0.001 : 0.0001, now);
    g.gain.linearRampToValueAtTime(1.0, now + fadeSec);

    src.connect(g);
    g.connect(this.musicBus);
    src.start(now);

    this.activeTrack = { theme, source: src, gain: g };
    if (this.isDucked) this.setDucking(true);
  }

  // ==========================================================
  // Ambient strefowy + pogoda + pora dnia
  // ==========================================================
  public setAmbient(kind: 'village' | 'forest' | 'river' | 'road' | 'forge' | 'barrows' | 'sea'): void {
    const map: Record<typeof kind, ZoneId> = {
      village: 'osada',
      forest: 'gaj',
      river: 'brod',
      road: 'szlak',
      forge: 'dymarki',
      barrows: 'kurhany',
      sea: 'baltyk',
    };
    this.setZoneAcoustics(map[kind]);
  }

  public setZoneAcoustics(zoneId: ZoneId): void {
    this.currentZoneId = zoneId;
    const prof = ZONE_ACOUSTICS[zoneId] ?? ZONE_ACOUSTICS.osada;
    if (!this.ctx || !this.ambientBedFilter || !this.ambientBedGain) return;
    const now = this.ctx.currentTime;
    const nightOffset = this.currentTimePhase === 'night' ? 0.8 : 1.0;
    this.ambientBedFilter.frequency.setTargetAtTime(prof.baseFilterHz * nightOffset, now, 0.7);
    this.ambientBedGain.gain.setTargetAtTime(prof.baseGain, now, 0.7);
    if (this.ambientWaveLfo && this.ambientWaveLfoGain) {
      const hz = prof.waveLfoHz ?? 0.05;
      this.ambientWaveLfo.frequency.setTargetAtTime(hz, now, 0.5);
      this.ambientWaveLfoGain.gain.setTargetAtTime(prof.waveLfoHz ? prof.baseGain * 0.45 : 0.02, now, 0.6);
    }
    this.updateWeatherAudio();
  }

  public setWeather(weather: WeatherType, isInterior: boolean): void {
    this.currentWeather = weather;
    this.isInterior = isInterior;
    this.updateWeatherAudio();
  }

  public setTimePhase(phase: TimeOfDayPhase): void {
    this.currentTimePhase = phase;
    this.setZoneAcoustics(this.currentZoneId);
  }

  private updateWeatherAudio(): void {
    if (!this.ctx || !this.weatherGain || !this.weatherFilter) return;
    const now = this.ctx.currentTime;
    if (this.isInterior) {
      this.weatherGain.gain.setTargetAtTime(0.0001, now, 0.5);
      return;
    }
    switch (this.currentWeather) {
      case 'clear':
        this.weatherGain.gain.setTargetAtTime(0.0001, now, 0.8);
        break;
      case 'fog':
        this.weatherFilter.type = 'lowpass';
        this.weatherFilter.frequency.setTargetAtTime(280, now, 0.8);
        this.weatherGain.gain.setTargetAtTime(0.14, now, 0.9);
        break;
      case 'rain':
        this.weatherFilter.type = 'bandpass';
        this.weatherFilter.frequency.setTargetAtTime(1650, now, 0.5);
        this.weatherGain.gain.setTargetAtTime(0.32, now, 0.7);
        break;
      case 'storm':
        this.weatherFilter.type = 'bandpass';
        this.weatherFilter.frequency.setTargetAtTime(1300, now, 0.4);
        this.weatherGain.gain.setTargetAtTime(0.52, now, 0.45);
        break;
    }
  }

  private startAmbientBed(): void {
    if (!this.ctx || !this.noiseBuffer || !this.ambientGain) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 460;
    filter.Q.value = 0.85;

    const g = this.ctx.createGain();
    g.gain.value = 0.24;

    // LFO modulujące fale morskie, rzekę lub miechy kowalskie
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 0.04;
    lfo.connect(lfoGain);
    lfoGain.connect(g.gain);
    lfo.start();

    src.connect(filter);
    filter.connect(g);
    g.connect(this.ambientGain);
    src.start();

    this.ambientBedSrc = src;
    this.ambientBedFilter = filter;
    this.ambientBedGain = g;
    this.ambientWaveLfo = lfo;
    this.ambientWaveLfoGain = lfoGain;
    this.setZoneAcoustics(this.currentZoneId);
  }

  private startWeatherBed(): void {
    if (!this.ctx || !this.noiseBuffer || !this.weatherGain) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1500;
    filter.Q.value = 0.6;

    src.connect(filter);
    filter.connect(this.weatherGain);
    src.start();

    this.weatherSrc = src;
    this.weatherFilter = filter;
    this.updateWeatherAudio();
  }

  private scheduleNextAmbientDetail(): void {
    if (this.ambientDetailTimer !== null) {
      window.clearTimeout(this.ambientDetailTimer);
      this.ambientDetailTimer = null;
    }
    const prof = ZONE_ACOUSTICS[this.currentZoneId] ?? ZONE_ACOUSTICS.osada;
    const [minMs, maxMs] = prof.detailIntervalMs;
    const delay = minMs + Math.random() * (maxMs - minMs);
    this.ambientDetailTimer = window.setTimeout(() => {
      this.triggerAmbientDetail();
      this.scheduleNextAmbientDetail();
    }, delay);
  }

  private triggerAmbientDetail(): void {
    if (!this.ctx || !this.foley || this.ctx.state !== 'running' || this.settings.muted) return;
    if (this.currentTheme === 'combat' || this.currentTheme === 'combat_boss') return;

    const prof = ZONE_ACOUSTICS[this.currentZoneId] ?? ZONE_ACOUSTICS.osada;
    const isNight = this.currentTimePhase === 'night' || this.currentTimePhase === 'dusk';
    const list = isNight ? prof.nightDetails : prof.dayDetails;
    if (!list || list.length === 0) return;

    const total = list.reduce((s, e) => s + e.weight, 0);
    let r = Math.random() * total;
    for (const entry of list) {
      r -= entry.weight;
      if (r <= 0) {
        this.foley.playAmbientDetail(entry.kind);
        break;
      }
    }
  }

  // ==========================================================
  // Stinger przejścia strefy, startu walki i zwycięstwa
  // ==========================================================
  public playZoneTransition(zoneId: ZoneId): void {
    if (!this.ctx || !this.foley || this.settings.muted || this.ctx.state !== 'running') return;
    const themeMap: Partial<Record<ZoneId, MusicTheme>> = {
      leze: 'podziemia',
      piwnica_karczmy: 'podziemia',
      piwnica_kuzni: 'podziemia',
      piwnica_szlaku: 'podziemia',
      chata_ziemowita: 'osada',
      kuznia_wnetrze: 'dymarki',
      chata_jagny: 'gaj',
      karczma_szlak: 'karczma',
      karczma_ujscie: 'karczma',
      ujscie: 'baltyk',
    };
    const themeKey: MusicTheme = themeMap[zoneId] ?? (zoneId as MusicTheme);
    const mood = MUSIC_META[themeKey]?.mood ?? 'relax';
    if (mood === 'eerie') {
      this.foley.playPropInteraction('menhir', 0, 0);
    } else {
      this.foley.playNpcGreeting('bard', 0);
    }
  }

  public playCombatStart(isBoss: boolean): void {
    if (!this.ctx || !this.foley || this.settings.muted || this.ctx.state !== 'running') return;
    this.foley.playUiSfx(isBoss ? 'encounter' : 'quest_start');
    if (isBoss) {
      this.foley.playEnemySound('zlowieslaw', 'aggro', 0);
    }
  }

  public playCombatVictory(): void {
    if (!this.ctx || !this.foley || this.settings.muted || this.ctx.state !== 'running') return;
    this.foley.playUiSfx('quest_complete');
  }

  // ==========================================================
  // Bogate API Foley / SFX
  // ==========================================================
  public playFootstep(tile: TileType, pan = 0): void {
    if (!this.foley || this.settings.muted || this.ctx?.state !== 'running') return;
    this.foley.playFootstep(TILE_STEP_MAP[tile] ?? 'dirt', pan, 0.085);
  }

  public playItemSfx(item: Item, action: 'equip' | 'unequip' | 'use' | 'loot' | 'craft', pan = 0): void {
    if (!this.foley || this.settings.muted || this.ctx?.state !== 'running') return;
    this.foley.playItemSfx(getItemAudioKind(item), action, pan);
  }

  public playCoin(kind: 'buy' | 'sell'): void {
    if (!this.foley || this.settings.muted || this.ctx?.state !== 'running') return;
    this.foley.playCoin(kind);
  }

  public playContainer(propType: 'chest' | 'barrel' | 'herb_patch' | 'amphora' | 'skull_pile' | 'locked', pan = 0): void {
    if (!this.foley || this.settings.muted || this.ctx?.state !== 'running') return;
    this.foley.playContainer(propType, pan);
  }

  public playWeaponAttack(weaponKind: WeaponKind, pan = 0): void {
    if (!this.foley || this.settings.muted || this.ctx?.state !== 'running') return;
    this.foley.playWeaponAttack(weaponKind, pan);
  }

  public playImpact(isCrit: boolean, isBlocked: boolean, pan = 0): void {
    if (!this.foley || this.settings.muted || this.ctx?.state !== 'running') return;
    this.foley.playImpact(isCrit, isBlocked, pan);
  }

  public playCombo(combo: 'storm' | 'fire' | 'curse', pan = 0): void {
    if (!this.foley || this.settings.muted || this.ctx?.state !== 'running') return;
    this.foley.playCombo(combo, pan);
  }

  public playEnemySfx(kind: EnemyKind, phase: 'aggro' | 'attack' | 'hurt' | 'death' | 'special', pan = 0): void {
    if (!this.foley || this.settings.muted || this.ctx?.state !== 'running') return;
    this.foley.playEnemySound(kind, phase, pan);
  }

  public playNpcGreeting(npc: Pick<NpcData, 'role'>, pan = 0): void {
    if (!this.foley || this.settings.muted || this.ctx?.state !== 'running') return;
    this.foley.playNpcGreeting(npc.role, pan);
  }

  public playPropSfx(kind: PropInteractionKind, stepIdx = 0, pan = 0): void {
    if (!this.foley || this.settings.muted || this.ctx?.state !== 'running') return;
    this.foley.playPropInteraction(kind, stepIdx, pan);
  }

  public playTrap(phase: 'detect' | 'trigger' | 'disarm', pan = 0): void {
    if (!this.foley || this.settings.muted || this.ctx?.state !== 'running') return;
    this.foley.playTrap(phase, pan);
  }

  public playUiSfx(kind: UiSfxKind): void {
    if (!this.foley || this.settings.muted || this.ctx?.state !== 'running') return;
    this.foley.playUiSfx(kind);
  }

  public playTestSample(): void {
    this.unlock();
    if (!this.foley) return;
    this.foley.playUiSfx('achievement');
    window.setTimeout(() => this.foley?.playItemSfx('blade', 'equip', -0.4), 240);
    window.setTimeout(() => this.foley?.playItemSfx('amber', 'loot', 0.4), 480);
  }

  // Zachowana wsteczna kompatybilność metody playSfx
  public playSfx(
    kind:
      | 'click'
      | 'slash'
      | 'hit'
      | 'miss'
      | 'arrow'
      | 'thunder'
      | 'spirit'
      | 'water'
      | 'fire'
      | 'heal'
      | 'horn'
      | 'quest'
      | 'amber'
      | 'levelup'
      | 'pause'
      | 'step'
      | 'camp'
      | 'anvil',
  ): void {
    if (!this.ctx || !this.sfxGain || !this.foley || this.settings.muted || this.ctx.state !== 'running') return;
    switch (kind) {
      case 'click':
        this.foley.playUiSfx('click');
        break;
      case 'pause':
        this.foley.playUiSfx(this.isPausedMuffle ? 'pause_on' : 'pause_off');
        break;
      case 'slash':
        this.foley.playWeaponAttack('sword', 0);
        break;
      case 'hit':
        this.foley.playImpact(false, false, 0);
        break;
      case 'miss':
        this.foley.playImpact(false, true, 0);
        break;
      case 'arrow':
        this.foley.playWeaponAttack('bow', 0);
        break;
      case 'thunder':
        this.foley.playCombo('storm', 0);
        break;
      case 'spirit':
        this.foley.playPropInteraction('shrine_weles', 0, 0);
        break;
      case 'water':
        this.foley.playPropInteraction('shrine_mokosz', 0, 0);
        break;
      case 'fire':
        this.foley.playCombo('fire', 0);
        break;
      case 'heal':
        this.foley.playUiSfx('deity_mokosz');
        break;
      case 'horn':
        this.foley.playNpcGreeting('leader', 0);
        break;
      case 'quest':
        this.foley.playUiSfx('quest_start');
        break;
      case 'amber':
        this.foley.playItemSfx('amber', 'loot', 0);
        break;
      case 'levelup':
        this.foley.playUiSfx('levelup');
        break;
      case 'step':
        this.foley.playFootstep('dirt', 0, 0.06);
        break;
      case 'camp':
        this.foley.playPropInteraction('campfire', 0, 0);
        break;
      case 'anvil':
        this.foley.playPropInteraction('anvil', 0, 0);
        break;
    }
  }

  // ==========================================================
  // Minimalny proceduralny fallback (gdy brak dekodera MP3)
  // ==========================================================
  private startFallbackLoop(): void {
    if (!this.ctx || !this.synthMusicGain) return;
    this.stopFallbackLoop();
    this.synthMusicGain.gain.setTargetAtTime(this.settings.musicVolume * 0.25, this.ctx.currentTime, 0.2);
    const spec = THEME_SPECS[this.currentTheme] ?? THEME_SPECS.osada;
    this.fallbackTimer = window.setInterval(() => {
      if (!this.ctx || !this.synthMusicGain || this.ctx.state !== 'running' || this.settings.muted) return;
      const beat = this.fallbackStep++ % 8;
      const p = spec.pattern[beat];
      if (p < 0) return;
      const freq = spec.scale[p % spec.scale.length];
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.12, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
      o.connect(g);
      g.connect(this.synthMusicGain);
      o.start(now);
      o.stop(now + 0.75);
    }, spec.intervalMs);
  }

  private stopFallbackLoop(): void {
    if (this.fallbackTimer !== null) {
      window.clearInterval(this.fallbackTimer);
      this.fallbackTimer = null;
    }
    if (this.ctx && this.synthMusicGain) {
      this.synthMusicGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.2);
    }
  }

  public dispose(): void {
    this.stopFallbackLoop();
    if (this.ambientDetailTimer !== null) {
      window.clearTimeout(this.ambientDetailTimer);
      this.ambientDetailTimer = null;
    }
    try {
      this.activeTrack?.source.stop();
      this.ambientBedSrc?.stop();
      this.weatherSrc?.stop();
      this.ambientWaveLfo?.stop();
    } catch {
      // już zatrzymane
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

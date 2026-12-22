import titleBgUrl from '../assets/gfx/title_bg.webp';
import type { UiSfxKind } from '../engine/FoleySynth';
import { hasAnySave } from '../engine/SaveSystem';

export interface TitleScreenCallbacks {
  onNewGame: () => void;
  onContinue: () => void;
  onOpenLoad: () => void;
  onOpenStories?: () => void;
  onOpenKeybinds?: () => void;
  onOpenHelp: () => void;
  onUnlockAudio: () => void;
  onUiSfx?: (kind: UiSfxKind) => void;
}

export class TitleScreen {
  private container: HTMLElement;
  private cb: TitleScreenCallbacks;
  private rafId: number | null = null;
  private canvas: HTMLCanvasElement | null = null;

  constructor(container: HTMLElement, cb: TitleScreenCallbacks) {
    this.container = container;
    this.cb = cb;
  }

  public show(): void {
    this.container.classList.remove('hidden');
    const canContinue = hasAnySave();
    this.container.innerHTML = `
      <div class="title-backdrop" style="background-image:url('${titleBgUrl}')"></div>
      <div class="title-vignette"></div>
      <canvas id="title-bg-canvas" class="title-canvas"></canvas>
      <div class="title-card">
        <div class="title-ornament">✦ ᛟ ✦</div>
        <h1 class="title-main">WROTA NAWII</h1>
        <p class="title-sub">Pieśń Popiołu i Bursztynu</p>
        <p class="title-era">Dorzecze Wisły i Szlak Bursztynowy · I wiek n.e. (Kultura przeworska)</p>
        <div class="title-actions">
          <button type="button" id="btn-title-new" class="btn btn-primary">Nowa Wyprawa</button>
          <button type="button" id="btn-title-continue" class="btn" ${canContinue ? '' : 'disabled'}>Kontynuuj</button>
          <button type="button" id="btn-title-load" class="btn" ${canContinue ? '' : 'disabled'}>Wczytaj Kronikę</button>
          <button type="button" id="btn-title-stories" class="btn">📜 Opowieści i Wstęp</button>
          <button type="button" id="btn-title-keybinds" class="btn">⌨️ Klawisze</button>
          <button type="button" id="btn-title-help" class="btn">Instrukcja i Sterowanie</button>
        </div>
        <div class="title-footer">
          <span>100% Offline</span>
          <span>11 krain · 18 zadań · 4 zakończenia</span>
          <span>12 utworów · 424 głosy PL · narrator</span>
        </div>
      </div>
    `;

    this.container.querySelectorAll('.btn').forEach((btn) => {
      btn.addEventListener('mouseenter', () => this.cb.onUiSfx?.('hover'));
    });
    this.container.querySelector('#btn-title-new')?.addEventListener('click', () => {
      this.cb.onUnlockAudio();
      this.cb.onUiSfx?.('open_book');
      this.cb.onNewGame();
    });
    this.container.querySelector('#btn-title-continue')?.addEventListener('click', () => {
      this.cb.onUnlockAudio();
      this.cb.onUiSfx?.('quest_start');
      this.cb.onContinue();
    });
    this.container.querySelector('#btn-title-load')?.addEventListener('click', () => {
      this.cb.onUnlockAudio();
      this.cb.onUiSfx?.('open_book');
      this.cb.onOpenLoad();
    });
    this.container.querySelector('#btn-title-stories')?.addEventListener('click', () => {
      this.cb.onUnlockAudio();
      this.cb.onUiSfx?.('open_book');
      this.cb.onOpenStories?.();
    });
    this.container.querySelector('#btn-title-keybinds')?.addEventListener('click', () => {
      this.cb.onUnlockAudio();
      this.cb.onUiSfx?.('click');
      this.cb.onOpenKeybinds?.();
    });
    this.container.querySelector('#btn-title-help')?.addEventListener('click', () => {
      this.cb.onUnlockAudio();
      this.cb.onUiSfx?.('open_book');
      this.cb.onOpenHelp();
    });

    this.canvas = this.container.querySelector('#title-bg-canvas');
    this.startAnimation();
  }

  public hide(): void {
    this.container.classList.add('hidden');
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private startAnimation(): void {
    if (!this.canvas) return;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;

    const embers = Array.from({ length: 72 }, () => ({
      x: Math.random(),
      y: Math.random(),
      speed: 0.03 + Math.random() * 0.09,
      size: 1.4 + Math.random() * 3.2,
      phase: Math.random() * Math.PI * 2,
    }));

    const stars = Array.from({ length: 38 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.42,
      size: 0.8 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
    }));

    let last = performance.now();
    const frame = (ts: number) => {
      if (!this.canvas) return;
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      const w = (this.canvas.width = window.innerWidth);
      const h = (this.canvas.height = window.innerHeight);

      ctx.clearRect(0, 0, w, h);

      // Migoczące gwiazdy na górze nieba
      for (const st of stars) {
        const a = 0.28 + Math.sin(ts * 0.002 + st.phase) * 0.24;
        ctx.fillStyle = `rgba(245, 240, 224, ${Math.max(0.05, a)})`;
        ctx.beginPath();
        ctx.arc(st.x * w, st.y * h, st.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Snujące się pasma mgły nad wodą
      const fogX = ((ts * 0.025) % (w + 400)) - 200;
      const fg = ctx.createRadialGradient(fogX, h * 0.72, 20, fogX, h * 0.72, 290);
      fg.addColorStop(0, 'rgba(205, 222, 230, 0.14)');
      fg.addColorStop(1, 'rgba(205, 222, 230, 0)');
      ctx.fillStyle = fg;
      ctx.fillRect(0, h * 0.5, w, h * 0.4);

      // Pulsująca bursztynowa poświata Znicza
      const glowR = Math.min(w, h) * (0.44 + Math.sin(ts * 0.0026) * 0.04);
      const g = ctx.createRadialGradient(w / 2, h * 0.88, 14, w / 2, h * 0.88, glowR);
      g.addColorStop(0, 'rgba(255, 174, 58, 0.28)');
      g.addColorStop(0.45, 'rgba(175, 76, 20, 0.11)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Unoszące się iskry Znicza
      for (const e of embers) {
        e.y -= e.speed * dt;
        if (e.y < -0.05) {
          e.y = 1.05;
          e.x = Math.random();
        }
        const px = e.x * w + Math.sin(ts * 0.001 + e.phase) * 20;
        const py = e.y * h;
        const alpha = Math.max(0, Math.min(1, 1 - Math.abs(e.y - 0.5) * 1.35));
        ctx.fillStyle = `rgba(255, 200, 98, ${alpha * 0.82})`;
        ctx.beginPath();
        ctx.arc(px, py, e.size, 0, Math.PI * 2);
        ctx.fill();
      }

      this.rafId = requestAnimationFrame(frame);
    };
    this.rafId = requestAnimationFrame(frame);
  }
}

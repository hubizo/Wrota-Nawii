import { BLENDER_CHARS_SRC, BLENDER_ENEMIES_SRC, BLENDER_PROPS_SRC } from '../assets/gfx/blenderAssets';
import paperGrainUrl from '../assets/gfx/paper_grain.webp';
import titleBgUrl from '../assets/gfx/title_bg.webp';
import { INTRO_PRELOADER_LORE, PRELOADER_TIPS } from '../data/zoneLore';
import { getZoneLoreArtUrl } from '../engine/SceneArt';
import { TILE_ATLAS_SRC } from '../engine/TileAtlas';

export class PreloaderScreen {
  private container: HTMLElement;
  private onDone: () => void;
  private ready = false;
  private finished = false;

  constructor(container: HTMLElement, onDone: () => void) {
    this.container = container;
    this.onDone = onDone;
  }

  public start(): void {
    this.container.classList.remove('hidden');
    const tip = PRELOADER_TIPS[Math.floor(Math.random() * PRELOADER_TIPS.length)];

    this.container.innerHTML = `
      <div class="preloader-backdrop" style="background-image:url('${titleBgUrl}')"></div>
      <div class="title-vignette"></div>
      <div class="preloader-card parchment-card">
        <div class="chapter-kicker">${INTRO_PRELOADER_LORE.kicker}</div>
        <h1 class="preloader-title">${INTRO_PRELOADER_LORE.title}</h1>
        <img src="${getZoneLoreArtUrl('preloader')}" alt="${INTRO_PRELOADER_LORE.title}" class="preloader-art" />
        <blockquote class="chapter-quote">${INTRO_PRELOADER_LORE.quote}</blockquote>
        <p class="preloader-story">${INTRO_PRELOADER_LORE.story}</p>
        <div class="preloader-status" id="preloader-status">Rozpalanie świętego Znicza…</div>
        <div class="preloader-progress-track">
          <div class="preloader-progress-fill" id="preloader-progress-fill" style="width:8%"></div>
        </div>
        <p class="preloader-tip">💡 ${tip}</p>
        <button type="button" id="btn-preloader-enter" class="btn btn-primary preloader-enter-btn" disabled>
          Wczytywanie świata Wenedów…
        </button>
      </div>
    `;

    const fill = this.container.querySelector('#preloader-progress-fill') as HTMLElement | null;
    const status = this.container.querySelector('#preloader-status') as HTMLElement | null;
    const btn = this.container.querySelector('#btn-preloader-enter') as HTMLButtonElement | null;

    const finish = () => {
      if (this.finished) return;
      this.finished = true;
      window.removeEventListener('keydown', onKey);
      this.container.classList.add('preloader-exit');
      window.setTimeout(() => {
        this.container.classList.add('hidden');
        this.container.classList.remove('preloader-exit');
        this.onDone();
      }, 280);
    };

    const onKey = (e: KeyboardEvent) => {
      if (this.ready && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        finish();
      }
    };

    btn?.addEventListener('click', () => {
      if (this.ready) finish();
    });
    window.addEventListener('keydown', onKey);

    const setProgress = (pct: number, label: string) => {
      if (fill) fill.style.width = `${Math.min(100, pct)}%`;
      if (status) status.textContent = label;
    };

    const assets: Array<{ src: string; label: string }> = [
      { src: titleBgUrl, label: 'Rozpalanie świętego Znicza…' },
      { src: TILE_ATLAS_SRC, label: 'Kreślenie map dorzecza Wisły…' },
      { src: BLENDER_PROPS_SRC, label: 'Rzeźbienie słowiańskich chat i dębów w 3D…' },
      { src: BLENDER_CHARS_SRC, label: 'Zbrojenie drużyny i kupców…' },
      { src: BLENDER_ENEMIES_SRC, label: 'Budzenie upiorów Nawii…' },
      { src: paperGrainUrl, label: 'Strojenie gęśli i głosów drużyny…' },
    ];

    let loaded = 0;
    const markReady = () => {
      if (this.ready) return;
      this.ready = true;
      setProgress(100, 'Świat Wenedów jest gotowy!');
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Wejdź do krainy Wenedów';
      }
    };

    // Bezpieczny timeout, aby preloader nigdy nie utknął
    const guard = window.setTimeout(markReady, 1800);

    assets.forEach((asset, idx) => {
      const img = new Image();
      const doneOne = () => {
        loaded += 1;
        setProgress(15 + Math.round((loaded / assets.length) * 80), assets[Math.min(idx + 1, assets.length - 1)].label);
        if (loaded >= assets.length) {
          window.clearTimeout(guard);
          window.setTimeout(markReady, 240);
        }
      };
      img.onload = doneOne;
      img.onerror = doneOne;
      img.src = asset.src;
    });
  }
}

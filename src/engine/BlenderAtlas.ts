import {
  type BlenderAnimState,
  BLENDER_CHAR_ANIMS,
  BLENDER_CHARS_SRC,
  BLENDER_ENEMIES_SRC,
  BLENDER_ENEMY_ANIMS,
  type BlenderFrame,
  BLENDER_PROP_FRAMES,
  BLENDER_PROPS_SRC,
} from '../assets/gfx/blenderAssets';

// ============================================================
// BlenderAtlas — Ładowanie i rysowanie izometrycznych sprite'ów 3D
// wyrenderowanych w Blenderze (Cycles + Shadow Catcher).
// - Bezpieczny no-op w środowisku Node/Vitest (gdy brak Image)
// - Płynny fallback do grafiki proceduralnej, dopóki WebP się ładuje
// - Obsługa odbicia kierunkowego, efektu trafienia, ducha, wiatru i deathAnim
// ============================================================

export class BlenderAtlas {
  private propsImg: HTMLImageElement | null = null;
  private charsImg: HTMLImageElement | null = null;
  private enemiesImg: HTMLImageElement | null = null;
  private propsReady = false;
  private charsReady = false;
  private enemiesReady = false;

  constructor() {
    if (typeof Image === 'undefined') return;
    this.load(BLENDER_PROPS_SRC, (img) => {
      this.propsImg = img;
      this.propsReady = true;
    });
    this.load(BLENDER_CHARS_SRC, (img) => {
      this.charsImg = img;
      this.charsReady = true;
    });
    this.load(BLENDER_ENEMIES_SRC, (img) => {
      this.enemiesImg = img;
      this.enemiesReady = true;
    });
  }

  private load(src: string, onLoad: (img: HTMLImageElement) => void): void {
    const img = new Image();
    img.onload = () => onLoad(img);
    img.src = src;
  }

  public isFullyLoaded(): boolean {
    return this.propsReady && this.charsReady && this.enemiesReady;
  }

  public hasProp(key: string): boolean {
    return this.propsReady && this.propsImg !== null && key in BLENDER_PROP_FRAMES;
  }

  public hasChar(rigKey: string): boolean {
    return this.charsReady && this.charsImg !== null && rigKey in BLENDER_CHAR_ANIMS;
  }

  public hasEnemy(kind: string): boolean {
    return this.enemiesReady && this.enemiesImg !== null && kind in BLENDER_ENEMY_ANIMS;
  }

  public drawProp(
    ctx: CanvasRenderingContext2D,
    key: string,
    x: number,
    y: number,
    zoom: number,
    opts: { windSway?: number; scale?: number } = {},
  ): boolean {
    if (!this.hasProp(key) || !this.propsImg) return false;
    const f = BLENDER_PROP_FRAMES[key];
    const s = zoom * (opts.scale ?? 1);
    const dw = f.displayW * s;
    const dh = f.displayH * s;

    ctx.save();
    if (opts.windSway && Math.abs(opts.windSway) > 0.001) {
      // Subtelne kołysanie korony wokół punktu zakotwiczenia na ziemi
      ctx.translate(x, y);
      ctx.transform(1, 0, opts.windSway, 1, 0, 0);
      ctx.drawImage(this.propsImg, f.x, f.y, f.w, f.h, -f.anchorX * dw, -f.anchorY * dh, dw, dh);
    } else {
      ctx.drawImage(this.propsImg, f.x, f.y, f.w, f.h, x - f.anchorX * dw, y - f.anchorY * dh, dw, dh);
    }
    ctx.restore();
    return true;
  }

  public drawChar(
    ctx: CanvasRenderingContext2D,
    rigKey: string,
    state: BlenderAnimState,
    frameIdx: number,
    x: number,
    y: number,
    zoom: number,
    opts: { faceLeft?: boolean; hurtFlash?: boolean; spirit?: boolean; bob?: number } = {},
  ): boolean {
    if (!this.hasChar(rigKey) || !this.charsImg) return false;
    const anims = BLENDER_CHAR_ANIMS[rigKey];
    const frames = anims[state] ?? anims.idle;
    if (!frames || frames.length === 0) return false;
    const f = frames[Math.abs(frameIdx) % frames.length];
    this.drawAnimatedFrame(ctx, this.charsImg, f, x, y - (opts.bob ?? 0) * zoom, zoom, opts);
    return true;
  }

  public drawEnemy(
    ctx: CanvasRenderingContext2D,
    kind: string,
    state: BlenderAnimState,
    frameIdx: number,
    x: number,
    y: number,
    zoom: number,
    opts: { faceLeft?: boolean; hurtFlash?: boolean; spirit?: boolean; deathAnim?: number; hover?: number } = {},
  ): boolean {
    if (!this.hasEnemy(kind) || !this.enemiesImg) return false;
    const anims = BLENDER_ENEMY_ANIMS[kind];
    const frames = anims[state] ?? anims.idle;
    if (!frames || frames.length === 0) return false;
    const f = frames[Math.abs(frameIdx) % frames.length];
    this.drawAnimatedFrame(ctx, this.enemiesImg, f, x, y - (opts.hover ?? 0) * zoom, zoom, opts);
    return true;
  }

  private drawAnimatedFrame(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    f: BlenderFrame,
    x: number,
    y: number,
    zoom: number,
    opts: { faceLeft?: boolean; hurtFlash?: boolean; spirit?: boolean; deathAnim?: number },
  ): void {
    const dw = f.displayW * zoom;
    const dh = f.displayH * zoom;
    const death = opts.deathAnim ?? 0;

    ctx.save();
    if (death > 0) {
      ctx.globalAlpha = Math.max(0, 1 - death);
      if (opts.spirit) {
        ctx.translate(x, y - death * 24 * zoom);
        ctx.scale(1 + death * 0.25, Math.max(0.35, 1 - death * 0.18));
        ctx.translate(-x, -y);
      } else {
        ctx.translate(x, y);
        ctx.rotate(death * Math.PI * 0.48);
        ctx.translate(-x, -y);
      }
    } else if (opts.spirit) {
      ctx.globalAlpha = Math.min(ctx.globalAlpha, 0.88);
    }

    if (opts.hurtFlash) {
      ctx.filter = 'brightness(2.15) contrast(1.18)';
    }

    if (opts.faceLeft) {
      ctx.translate(x, 0);
      ctx.scale(-1, 1);
      ctx.translate(-x, 0);
    }

    ctx.drawImage(img, f.x, f.y, f.w, f.h, x - f.anchorX * dw, y - f.anchorY * dh, dw, dh);
    ctx.restore();
  }
}

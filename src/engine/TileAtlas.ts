import tileAtlasUrl from '../assets/gfx/tile_atlas.webp';
import type { TileType } from '../types/game';
import { TILE_H, TILE_W } from './IsoMath';

// ============================================================
// TileAtlas 2.0 — HD WebP Atlas (544×960 px, 12 typów × 4 warianty)
// - Ładowanie 2× HD tekstur z narzędziowego generatora NumPy/PIL
// - Natychmiastowy proceduralny fallback na 1. klatkę i testy Node
// - Piórkowane maski krawędziowe do miękkiego łączenia terenów
// ============================================================

export const TILE_ATLAS_ORDER: readonly TileType[] = [
  'grass',
  'dirt',
  'mud',
  'water_shallow',
  'water_deep',
  'stone_road',
  'moss',
  'village_floor',
  'bridge',
  'wheat',
  'ash',
  'sand',
];

export const TILE_ATLAS_SRC: string = tileAtlasUrl;

const SCALE = 2;
const CW = (TILE_W + 4) * SCALE; // 136
const CH = (TILE_H + 8) * SCALE; // 80

function seeded(n: number): () => number {
  let s = n % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export class TileAtlas {
  private cache = new Map<string, HTMLCanvasElement>();
  private webpCache = new Map<string, HTMLCanvasElement>();
  private edgeCache = new Map<string, HTMLCanvasElement>();
  private available: boolean;
  private webpReady = false;
  private atlasImg: HTMLImageElement | null = null;

  constructor() {
    this.available = typeof document !== 'undefined' && typeof document.createElement === 'function';
    if (this.available && typeof Image !== 'undefined') {
      const img = new Image();
      img.onload = () => {
        this.atlasImg = img;
        this.webpReady = true;
        this.webpCache.clear();
      };
      img.src = tileAtlasUrl;
    }
  }

  public isHdLoaded(): boolean {
    return this.webpReady;
  }

  public getTile(type: TileType, variant: number): HTMLCanvasElement | null {
    if (!this.available) return null;
    const v = Math.abs(variant) % 4;
    const key = `${type}_${v}`;

    // Jeśli HD WebP atlas już się załadował, tniemy komórkę w 2× HD
    if (this.webpReady && this.atlasImg) {
      let cell = this.webpCache.get(key);
      if (!cell) {
        const row = TILE_ATLAS_ORDER.indexOf(type);
        if (row >= 0) {
          cell = document.createElement('canvas');
          cell.width = CW;
          cell.height = CH;
          const ctx = cell.getContext('2d');
          if (ctx) {
            ctx.drawImage(this.atlasImg, v * CW, row * CH, CW, CH, 0, 0, CW, CH);
            this.webpCache.set(key, cell);
          }
        }
      }
      if (cell) return cell;
    }

    // Fallback proceduralny (1. klatka lub gdy WebP niedostępny)
    let canvas = this.cache.get(key);
    if (!canvas) {
      canvas = this.bakeFallbackTile(type, v);
      this.cache.set(key, canvas);
    }
    return canvas;
  }

  public getEdgeBlend(type: TileType): HTMLCanvasElement | null {
    if (!this.available) return null;
    let c = this.edgeCache.get(type);
    if (c) return c;

    const colors: Partial<Record<TileType, string>> = {
      grass: 'rgba(92, 128, 56, 0.28)',
      moss: 'rgba(68, 102, 54, 0.28)',
      sand: 'rgba(226, 200, 140, 0.3)',
      dirt: 'rgba(134, 104, 68, 0.24)',
      ash: 'rgba(72, 68, 62, 0.26)',
    };
    const col = colors[type];
    if (!col) return null;

    c = document.createElement('canvas');
    c.width = CW;
    c.height = CH;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.scale(SCALE, SCALE);
      const cx = (TILE_W + 4) / 2;
      const cy = (TILE_H + 8) / 2;
      const g = ctx.createRadialGradient(cx, cy, TILE_W * 0.12, cx, cy, TILE_W * 0.56);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy, TILE_W * 0.56, TILE_H * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    this.edgeCache.set(type, c);
    return c;
  }

  private bakeFallbackTile(type: TileType, variant: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = CW;
    c.height = CH;
    const ctx = c.getContext('2d');
    if (!ctx) return c;

    ctx.scale(SCALE, SCALE);
    const cx = (TILE_W + 4) / 2;
    const cy = (TILE_H + 8) / 2;
    const hw = TILE_W / 2 + 0.6;
    const hh = TILE_H / 2 + 0.5;
    const rng = seeded(type.charCodeAt(0) * 97 + variant * 733 + 11);

    const traceDiamond = () => {
      ctx.beginPath();
      ctx.moveTo(cx, cy - hh);
      ctx.lineTo(cx + hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx - hw, cy);
      ctx.closePath();
    };

    const gradients: Record<TileType, [string, string, string]> = {
      grass: ['#5b783c', '#486130', '#384e24'],
      dirt: ['#8a6d49', '#73583b', '#5d462e'],
      mud: ['#574937', '#453a2c', '#352c21'],
      water_shallow: ['#468291', '#356a78', '#27525e'],
      water_deep: ['#234f61', '#1a3c4a', '#122b36'],
      stone_road: ['#8b8578', '#736d61', '#5a544a'],
      moss: ['#435f39', '#32492c', '#253821'],
      village_floor: ['#755e41', '#604d36', '#4c3c29'],
      bridge: ['#875d39', '#6e492c', '#50341e'],
      wheat: ['#b39d45', '#968335', '#756426'],
      ash: ['#57524d', '#44403c', '#34302d'],
      sand: ['#e3ca8f', '#cfb374', '#b09457'],
    };

    const [cTop, cMid, cBot] = gradients[type];
    const grad = ctx.createLinearGradient(cx - hw * 0.5, cy - hh, cx + hw * 0.6, cy + hh);
    grad.addColorStop(0, cTop);
    grad.addColorStop(0.55, cMid);
    grad.addColorStop(1, cBot);

    ctx.save();
    traceDiamond();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.clip();

    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255, 245, 210, 0.06)' : 'rgba(12, 8, 4, 0.08)';
      ctx.beginPath();
      ctx.ellipse(
        cx + (rng() - 0.5) * TILE_W * 0.85,
        cy + (rng() - 0.5) * TILE_H * 0.85,
        3 + rng() * 7,
        1.5 + rng() * 3.5,
        rng() * Math.PI,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.restore();
    return c;
  }
}

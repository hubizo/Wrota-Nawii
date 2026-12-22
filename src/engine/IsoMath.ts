import type { GridPoint } from '../types/game';

export const TILE_W = 64;
export const TILE_H = 32;

export interface Camera {
  x: number; // przesunięcie w świecie izometrycznym (px)
  y: number;
  zoom: number;
  width: number;
  height: number;
}

export function tileToWorld(tx: number, ty: number): { x: number; y: number } {
  return {
    x: (tx - ty) * (TILE_W / 2),
    y: (tx + ty) * (TILE_H / 2),
  };
}

export function worldToScreen(wx: number, wy: number, cam: Camera): { x: number; y: number } {
  return {
    x: (wx - cam.x) * cam.zoom + cam.width / 2,
    y: (wy - cam.y) * cam.zoom + cam.height / 2,
  };
}

export function tileToScreen(tx: number, ty: number, cam: Camera): { x: number; y: number } {
  const w = tileToWorld(tx, ty);
  return worldToScreen(w.x, w.y, cam);
}

export function screenToTile(sx: number, sy: number, cam: Camera): GridPoint {
  const wx = (sx - cam.width / 2) / cam.zoom + cam.x;
  const wy = (sy - cam.height / 2) / cam.zoom + cam.y;
  const tx = (wx / (TILE_W / 2) + wy / (TILE_H / 2)) / 2;
  const ty = (wy / (TILE_H / 2) - wx / (TILE_W / 2)) / 2;
  return { x: tx, y: ty };
}

export function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

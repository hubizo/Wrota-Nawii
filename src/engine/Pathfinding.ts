import type { FormationId, GridPoint, TileType, ZoneData } from '../types/game';

const IMPASSABLE_TILES = new Set<TileType>(['water_deep']);

export function isTileWalkable(zone: ZoneData, tx: number, ty: number, blockedProps?: Set<string>): boolean {
  const x = Math.round(tx);
  const y = Math.round(ty);
  if (x < 0 || y < 0 || x >= zone.width || y >= zone.height) return false;
  if (IMPASSABLE_TILES.has(zone.tiles[y][x])) return false;
  if (blockedProps && blockedProps.has(`${x},${y}`)) return false;
  return true;
}

export function buildBlockedSet(zone: ZoneData): Set<string> {
  const blocked = new Set<string>();
  for (const p of zone.props) {
    if (p.blocks) {
      blocked.add(`${Math.round(p.x)},${Math.round(p.y)}`);
    }
  }
  return blocked;
}

export function findNearestWalkable(
  zone: ZoneData,
  tx: number,
  ty: number,
  blocked: Set<string>,
  maxRadius = 5,
): GridPoint {
  const sx = Math.max(0, Math.min(zone.width - 1, Math.round(tx)));
  const sy = Math.max(0, Math.min(zone.height - 1, Math.round(ty)));
  if (isTileWalkable(zone, sx, sy, blocked)) return { x: sx, y: sy };

  for (let r = 1; r <= maxRadius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const nx = sx + dx;
        const ny = sy + dy;
        if (isTileWalkable(zone, nx, ny, blocked)) {
          return { x: nx, y: ny };
        }
      }
    }
  }
  return { x: sx, y: sy };
}

interface AStarNode {
  x: number;
  y: number;
  g: number;
  f: number;
  parent: AStarNode | null;
}

const DIRS: [number, number, number][] = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, 1.414],
  [1, -1, 1.414],
  [-1, 1, 1.414],
  [-1, -1, 1.414],
];

export function findPath(
  zone: ZoneData,
  startX: number,
  startY: number,
  goalX: number,
  goalY: number,
  blocked: Set<string>,
  maxNodes = 420,
): GridPoint[] {
  const sx = Math.max(0, Math.min(zone.width - 1, Math.round(startX)));
  const sy = Math.max(0, Math.min(zone.height - 1, Math.round(startY)));
  const goal = findNearestWalkable(zone, goalX, goalY, blocked);
  const gx = goal.x;
  const gy = goal.y;

  if (sx === gx && sy === gy) return [];

  const open: AStarNode[] = [{ x: sx, y: sy, g: 0, f: Math.hypot(gx - sx, gy - sy), parent: null }];
  const closed = new Set<string>();
  const gScores = new Map<string, number>();
  gScores.set(`${sx},${sy}`, 0);

  let bestNode = open[0];
  let bestH = Math.hypot(gx - sx, gy - sy);
  let visited = 0;

  while (open.length > 0 && visited < maxNodes) {
    // Wybierz węzeł o najmniejszym f
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const cur = open.splice(bestIdx, 1)[0];
    const key = `${cur.x},${cur.y}`;
    if (closed.has(key)) continue;
    closed.add(key);
    visited++;

    const curH = Math.hypot(gx - cur.x, gy - cur.y);
    if (curH < bestH) {
      bestH = curH;
      bestNode = cur;
    }

    if (cur.x === gx && cur.y === gy) {
      bestNode = cur;
      break;
    }

    for (const [dx, dy, cost] of DIRS) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const nkey = `${nx},${ny}`;
      if (closed.has(nkey)) continue;
      if (!isTileWalkable(zone, nx, ny, blocked)) continue;

      // Zakaz ścinania rogów przeszkód po przekątnej
      if (dx !== 0 && dy !== 0) {
        if (!isTileWalkable(zone, cur.x + dx, cur.y, blocked) || !isTileWalkable(zone, cur.x, cur.y + dy, blocked)) {
          continue;
        }
      }

      const terrainPenalty = zone.tiles[ny][nx] === 'mud' || zone.tiles[ny][nx] === 'water_shallow' ? 0.35 : 0;
      const ng = cur.g + cost + terrainPenalty;
      const prevG = gScores.get(nkey);
      if (prevG === undefined || ng < prevG) {
        gScores.set(nkey, ng);
        const h = Math.hypot(gx - nx, gy - ny);
        open.push({ x: nx, y: ny, g: ng, f: ng + h, parent: cur });
      }
    }
  }

  const path: GridPoint[] = [];
  let node: AStarNode | null = bestNode;
  while (node && node.parent) {
    path.push({ x: node.x, y: node.y });
    node = node.parent;
  }
  path.reverse();
  return path;
}

export function getFormationOffsets(formation: FormationId, count: number): GridPoint[] {
  const presets: Record<FormationId, GridPoint[]> = {
    wedge: [
      { x: 0, y: 0 },
      { x: -1.1, y: 0.9 },
      { x: 1.1, y: 0.9 },
      { x: 0, y: 1.8 },
    ],
    line: [
      { x: -1.5, y: 0 },
      { x: -0.5, y: 0 },
      { x: 0.5, y: 0 },
      { x: 1.5, y: 0 },
    ],
    circle: [
      { x: 0, y: -1.0 },
      { x: 1.0, y: 0 },
      { x: -1.0, y: 0 },
      { x: 0, y: 1.0 },
    ],
    flank: [
      { x: 0, y: 0 },
      { x: -1.6, y: -0.4 },
      { x: 1.6, y: -0.4 },
      { x: 0, y: 1.4 },
    ],
  };
  return (presets[formation] ?? presets.wedge).slice(0, count);
}

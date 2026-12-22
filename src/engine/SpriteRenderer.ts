import { getItem } from '../data/items';
import type {
  ContainerData,
  Decal,
  EnemyData,
  FloatingText,
  HoverTarget,
  LightningBolt,
  NpcData,
  Particle,
  PartyMember,
  PortalData,
  Projectile,
  PropData,
  QuestMarkerType,
  SlashArc,
  SpeechBubble,
  TileType,
  TimeOfDayPhase,
  TrapData,
  WeatherType,
  WildlifeEntity,
  ZoneData,
} from '../types/game';
import { BlenderAtlas } from './BlenderAtlas';
import { drawEnemySprite, drawHumanoid, drawStatusEffects } from './CharacterRenderer';
import { type Camera, TILE_H, TILE_W, tileToScreen } from './IsoMath';
import { TileAtlas } from './TileAtlas';

export interface RenderContextState {
  zone: ZoneData;
  party: PartyMember[];
  selectedMemberIds: string[];
  npcs: NpcData[];
  enemies: EnemyData[];
  containers: ContainerData[];
  explored: Set<string>;
  visible: Set<string>;
  floatingTexts: FloatingText[];
  speechBubbles: SpeechBubble[];
  particles: Particle[];
  projectiles: Projectile[];
  decals: Decal[];
  slashArcs?: SlashArc[];
  traps: TrapData[];
  wildlife: WildlifeEntity[];
  lightningBolts: LightningBolt[];
  weather: WeatherType;
  lightningFlash: number;
  armedPreview?: { x: number; y: number; range: number; aoeRadius: number; color: string } | null;
  highlightAll: boolean;
  hoveredTile: { x: number; y: number } | null;
  hoveredTarget: HoverTarget | null;
  dragBox: { x1: number; y1: number; x2: number; y2: number } | null;
  time: number;
  timePhase: TimeOfDayPhase;
  questMarkerNpcIds: Map<string, QuestMarkerType>;
  moveRipple: { x: number; y: number; age: number } | null;
  screenShake: number;
  flags: Record<string, boolean>;
}

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function isMerchantNpc(npc: NpcData): boolean {
  return npc.role === 'merchant' || !!(npc.merchantItems && npc.merchantItems.length > 0);
}

export class SpriteRenderer {
  private atlas = new TileAtlas();
  private blender = new BlenderAtlas();
  private lightCanvas: HTMLCanvasElement | null = null;
  private lightCtx: CanvasRenderingContext2D | null = null;

  public render(ctx: CanvasRenderingContext2D, cam: Camera, state: RenderContextState): void {
    const { zone, explored, visible, time } = state;
    const windPower = state.weather === 'storm' ? 2.5 : state.weather === 'rain' ? 1.65 : 1.0;

    ctx.save();
    // Subtelne drżenie kamery przy trafieniach krytycznych / gromach Peruna
    if (state.screenShake > 0.1) {
      const sx = (Math.random() - 0.5) * state.screenShake * 10;
      const sy = (Math.random() - 0.5) * state.screenShake * 10;
      ctx.translate(sx, sy);
    }

    // Tło nieba / obrzeża mapy z subtelnym gradientem
    const bgGrad = ctx.createRadialGradient(cam.width / 2, cam.height / 2, 100, cam.width / 2, cam.height / 2, Math.max(cam.width, cam.height));
    bgGrad.addColorStop(0, '#16100b');
    bgGrad.addColorStop(1, '#080604');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cam.width, cam.height);

    // 1. Organiczne kafelki terenu z TileAtlas + miękkie fale i piana brzegowa
    for (let y = 0; y < zone.height; y++) {
      for (let x = 0; x < zone.width; x++) {
        const key = `${x},${y}`;
        const isVis = visible.has(key);
        const isExp = explored.has(key);
        if (!isVis && !isExp) continue;

        const p = tileToScreen(x, y, cam);
        if (p.x < -TILE_W * cam.zoom * 1.4 || p.x > cam.width + TILE_W * cam.zoom * 1.4) continue;
        if (p.y < -TILE_H * cam.zoom * 1.8 || p.y > cam.height + TILE_H * cam.zoom * 1.8) continue;

        const tile = zone.tiles[y][x];
        this.drawTile(ctx, p.x, p.y, cam.zoom, tile, x, y, time, isVis, zone, state.timePhase);
      }
    }

    // 2. Kalkomanie na ziemi (ślady walki, runy, osmalenie)
    for (const d of state.decals) {
      const k = `${Math.round(d.x)},${Math.round(d.y)}`;
      if (!explored.has(k) && !visible.has(k)) continue;
      this.drawDecal(ctx, d, cam);
    }

    // 2b. Wykryte pułapki
    for (const trap of state.traps) {
      if (!trap.detected || trap.disarmed || trap.triggered) continue;
      const k = `${Math.round(trap.x)},${Math.round(trap.y)}`;
      if (!visible.has(k) && !explored.has(k)) continue;
      const isHover = state.hoveredTarget?.kind === 'trap' && state.hoveredTarget.id === trap.id;
      this.drawTrap(ctx, trap, cam, time, state.highlightAll || isHover);
    }

    // 3. Pulsujący znacznik ruchu
    if (state.moveRipple && state.moveRipple.age < 0.72) {
      const rp = tileToScreen(state.moveRipple.x, state.moveRipple.y, cam);
      const t = state.moveRipple.age / 0.72;
      ctx.save();
      ctx.strokeStyle = `rgba(126, 224, 129, ${(1 - t) * 0.9})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, (8 + t * 24) * cam.zoom, (4 + t * 12) * cam.zoom, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 228, 150, ${(1 - t) * 0.5})`;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, (3 + t * 11) * cam.zoom, (1.5 + t * 5.5) * cam.zoom, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Portale (przejścia między strefami)
    for (const portal of zone.portals) {
      const pKey = `${Math.round(portal.x)},${Math.round(portal.y)}`;
      if (!explored.has(pKey) && !visible.has(pKey)) continue;
      const isHover = state.hoveredTarget?.kind === 'portal' && state.hoveredTarget.id === portal.id;
      this.drawPortal(ctx, portal, cam, time, state.highlightAll || isHover);
    }

    // 5. Subtelne podświetlenie kafelka pod kursorem oraz podgląd zasięgu/AoE zdolności
    if (state.armedPreview) {
      const cp = tileToScreen(state.armedPreview.x, state.armedPreview.y, cam);
      if (state.armedPreview.range > 0) {
        ctx.save();
        ctx.strokeStyle = state.armedPreview.color;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.ellipse(cp.x, cp.y, state.armedPreview.range * (TILE_W / 2) * cam.zoom, state.armedPreview.range * (TILE_H / 2) * cam.zoom, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      if (state.hoveredTile && state.armedPreview.aoeRadius > 0) {
        const hp = tileToScreen(state.hoveredTile.x, state.hoveredTile.y, cam);
        ctx.save();
        ctx.fillStyle = state.armedPreview.color;
        ctx.globalAlpha = 0.16;
        ctx.beginPath();
        ctx.ellipse(hp.x, hp.y, state.armedPreview.aoeRadius * (TILE_W / 2) * cam.zoom, state.armedPreview.aoeRadius * (TILE_H / 2) * cam.zoom, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = state.armedPreview.color;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
    }
    if (state.hoveredTile && !state.hoveredTarget) {
      const hp = tileToScreen(Math.round(state.hoveredTile.x), Math.round(state.hoveredTile.y), cam);
      const hw = (TILE_W / 2) * cam.zoom;
      const hh = (TILE_H / 2) * cam.zoom;
      ctx.beginPath();
      ctx.moveTo(hp.x, hp.y - hh);
      ctx.lineTo(hp.x + hw, hp.y);
      ctx.lineTo(hp.x, hp.y + hh);
      ctx.lineTo(hp.x - hw, hp.y);
      ctx.closePath();
      ctx.strokeStyle = 'rgba(240, 201, 117, 0.32)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // 6. Kolejka sortowania głębokości 2.5D
    type DrawItem = { depth: number; draw: () => void };
    const items: DrawItem[] = [];

    for (const prop of zone.props) {
      const k = `${Math.round(prop.x)},${Math.round(prop.y)}`;
      if (!explored.has(k) && !visible.has(k)) continue;
      const isVis = visible.has(k);
      const isHover = state.hoveredTarget?.kind === 'prop' && state.hoveredTarget.id === prop.id;
      const isTall =
        prop.type === 'oak' ||
        prop.type === 'birch' ||
        prop.type === 'pine' ||
        prop.type === 'willow' ||
        prop.type === 'hut' ||
        prop.type === 'watchtower' ||
        prop.type === 'kurhan' ||
        prop.type === 'merchant_tent' ||
        prop.type === 'shipwreck';
      const occludesParty =
        isTall &&
        state.party.some(
          (m) => m.alive && m.x + m.y < prop.x + prop.y && Math.abs(m.x - prop.x) < 1.9 && Math.abs(m.y - prop.y) < 1.9,
        );
      items.push({
        depth: prop.x + prop.y,
        draw: () => this.drawProp(ctx, prop, cam, time, isVis, state.highlightAll, isHover, state.timePhase, windPower, occludesParty),
      });
    }

    for (const c of state.containers) {
      const k = `${Math.round(c.x)},${Math.round(c.y)}`;
      if (!explored.has(k) && !visible.has(k)) continue;
      const isHover = state.hoveredTarget?.kind === 'container' && state.hoveredTarget.id === c.id;
      items.push({
        depth: c.x + c.y,
        draw: () => this.drawContainer(ctx, c, cam, time, state.highlightAll, isHover),
      });
    }

    for (const npc of state.npcs) {
      const k = `${Math.round(npc.x)},${Math.round(npc.y)}`;
      if (!visible.has(k) && !state.highlightAll) continue;
      const marker = state.questMarkerNpcIds.get(npc.id);
      const isHover =
        (state.hoveredTarget?.kind === 'merchant' ||
          state.hoveredTarget?.kind === 'npc' ||
          state.hoveredTarget?.kind === 'companion') &&
        state.hoveredTarget.id === npc.id;
      items.push({
        depth: npc.x + npc.y,
        draw: () => this.drawNpc(ctx, npc, cam, time, marker, state.highlightAll, isHover, windPower),
      });
    }

    for (const enemy of state.enemies) {
      if (!enemy.alive && !(enemy.deathAnim !== undefined && enemy.deathAnim < 1)) continue;
      if (enemy.hiddenIfFlag && state.flags[enemy.hiddenIfFlag]) continue;
      const k = `${Math.round(enemy.x)},${Math.round(enemy.y)}`;
      if (!visible.has(k)) continue;
      const isNeutral = !!(enemy.neutralIfFlag && state.flags[enemy.neutralIfFlag]) || enemy.aggroRange <= 0;
      const isHover =
        (state.hoveredTarget?.kind === 'enemy' || state.hoveredTarget?.kind === 'boss') &&
        state.hoveredTarget.id === enemy.id;
      items.push({
        depth: enemy.x + enemy.y,
        draw: () => this.drawEnemy(ctx, enemy, cam, time, state.highlightAll, isHover, isNeutral),
      });
    }

    for (const member of state.party) {
      const isSel = state.selectedMemberIds.includes(member.id);
      items.push({
        depth: member.x + member.y + 0.01,
        draw: () => this.drawPartyMember(ctx, member, cam, time, isSel, windPower),
      });
    }

    // Żywa fauna (kury, psy, jelenie, kruki, ważki)
    for (const w of state.wildlife) {
      const k = `${Math.round(w.x)},${Math.round(w.y)}`;
      if (!visible.has(k) && !explored.has(k)) continue;
      items.push({
        depth: w.x + w.y + (w.kind === 'crow' ? 2 : 0),
        draw: () => this.drawWildlife(ctx, w, cam, time),
      });
    }

    items.sort((a, b) => a.depth - b.depth);
    for (const it of items) {
      it.draw();
    }

    // 7. Pociski, łuki cięć (SlashArc) i błyskawice
    for (const proj of state.projectiles) {
      this.drawProjectile(ctx, proj, cam);
    }
    if (state.slashArcs) {
      for (const arc of state.slashArcs) {
        this.drawSlashArc(ctx, arc, cam);
      }
    }

    // 8. Cząsteczki (iskry, dym, świetliki, liście, uderzenia, pierścienie)
    for (const pt of state.particles) {
      this.drawParticle(ctx, pt, cam);
    }

    // 8b. Wielosegmentowe błyskawice Peruna z nieba
    for (const bolt of state.lightningBolts) {
      this.drawLightningBolt(ctx, bolt, cam);
    }

    // 9. Dynamiczna lightmapa 2.5D, atmosfera pory dnia, pogoda, promienie słońca
    this.drawAtmosphere(ctx, cam, zone, state.timePhase, time, visible, state.party, state.projectiles);
    this.drawWeather(ctx, cam, state.weather, time, state.lightningFlash);

    // 10. Pływające teksty obrażeń / leczenia
    for (const ft of state.floatingTexts) {
      const fp = tileToScreen(ft.x, ft.y, cam);
      const t = ft.age / ft.maxAge;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t * t);
      ctx.font = `800 ${Math.round((ft.size ?? 14) * Math.max(0.85, cam.zoom))}px "Trebuchet MS", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(0,0,0,0.9)';
      ctx.strokeText(ft.text, fp.x, fp.y - (ft.z + t * 32) * cam.zoom);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, fp.x, fp.y - (ft.z + t * 32) * cam.zoom);
      ctx.restore();
    }

    // 11. Dymki dialogowe nad głowami (NPC, towarzysze i bossowie)
    for (const bubble of state.speechBubbles) {
      const target =
        state.npcs.find((n) => n.id === bubble.entityId) ??
        state.party.find((m) => m.id === bubble.entityId) ??
        state.enemies.find((en) => en.id === bubble.entityId && en.alive);
      if (!target) continue;
      this.drawSpeechBubble(ctx, target.x, target.y, bubble, cam);
    }

    // 12. Ramka zaznaczenia drużyny (drag box)
    if (state.dragBox) {
      const x = Math.min(state.dragBox.x1, state.dragBox.x2);
      const y = Math.min(state.dragBox.y1, state.dragBox.y2);
      const w = Math.abs(state.dragBox.x2 - state.dragBox.x1);
      const h = Math.abs(state.dragBox.y2 - state.dragBox.y1);
      ctx.save();
      ctx.fillStyle = 'rgba(126, 224, 129, 0.14)';
      ctx.strokeStyle = 'rgba(126, 224, 129, 0.9)';
      ctx.lineWidth = 1.6;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawTile(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    zoom: number,
    tile: TileType,
    tx: number,
    ty: number,
    time: number,
    isVisible: boolean,
    zone: ZoneData,
    timePhase: TimeOfDayPhase,
  ): void {
    const hw = (TILE_W / 2) * zoom;
    const hh = (TILE_H / 2) * zoom;
    const variant = Math.floor(hash2d(tx, ty) * 4);
    const sprite = this.atlas.getTile(tile, variant);

    if (sprite) {
      const dw = (TILE_W + 4) * zoom;
      const dh = (TILE_H + 8) * zoom;
      ctx.drawImage(sprite, cx - dw / 2, cy - dh / 2, dw, dh);
      // Miękkie łączenie krawędzi między sąsiednimi różnymi typami terenu
      if (tile === 'dirt' || tile === 'stone_road' || tile === 'village_floor') {
        const nTop = ty > 0 ? zone.tiles[ty - 1][tx] : tile;
        if (nTop === 'grass' || nTop === 'moss') {
          const blend = this.atlas.getEdgeBlend(nTop);
          if (blend) ctx.drawImage(blend, cx - dw / 2, cy - dh / 2 - 4 * zoom, dw, dh);
        }
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(cx, cy - hh);
      ctx.lineTo(cx + hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx - hw, cy);
      ctx.closePath();
      ctx.fillStyle = '#4a6131';
      ctx.fill();
    }

    // Żywa woda: podwójne fale sinusoidalne + refleksy światła pory dnia + kierunkowa piana brzegowa
    if (tile === 'water_shallow' || tile === 'water_deep') {
      const wave1 = Math.sin(time * 2.1 + tx * 0.72 + ty * 0.44) * 0.5 + 0.5;
      const wave2 = Math.cos(time * 1.6 - tx * 0.5 + ty * 0.65) * 0.5 + 0.5;
      const glintCol =
        timePhase === 'morning' || timePhase === 'dusk'
          ? `rgba(255, 224, 165, ${0.14 + wave1 * 0.2})`
          : timePhase === 'night'
            ? `rgba(175, 210, 245, ${0.1 + wave1 * 0.16})`
            : `rgba(210, 246, 255, ${0.14 + wave1 * 0.22})`;
      ctx.strokeStyle = glintCol;
      ctx.lineWidth = Math.max(1, 1.3 * zoom);
      ctx.beginPath();
      ctx.moveTo(cx - hw * 0.48, cy + (wave1 - 0.5) * 6 * zoom);
      ctx.quadraticCurveTo(cx, cy + (wave1 - 0.5) * 6 * zoom - 2.5 * zoom, cx + hw * 0.42, cy + (wave1 - 0.5) * 6 * zoom);
      ctx.stroke();

      // Drugi drobny refleks
      if (wave2 > 0.72) {
        ctx.fillStyle = glintCol;
        ctx.beginPath();
        ctx.ellipse(cx + (wave1 - 0.5) * 14 * zoom, cy + (wave2 - 0.5) * 7 * zoom, 3.2 * zoom, 1.1 * zoom, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Kierunkowa piana brzegowa wzdłuż krawędzi dotykających lądu
      const isLand = (nx: number, ny: number) =>
        nx >= 0 && ny >= 0 && nx < zone.width && ny < zone.height && !zone.tiles[ny][nx].startsWith('water');
      ctx.strokeStyle = `rgba(228, 248, 252, ${0.24 + wave1 * 0.22})`;
      ctx.lineWidth = 2.1 * zoom;
      if (isLand(tx, ty - 1)) {
        ctx.beginPath();
        ctx.moveTo(cx, cy - hh + wave1 * 2 * zoom);
        ctx.lineTo(cx + hw * 0.85, cy - hh * 0.15 + wave1 * 2 * zoom);
        ctx.stroke();
      }
      if (isLand(tx - 1, ty)) {
        ctx.beginPath();
        ctx.moveTo(cx - hw * 0.85, cy - hh * 0.15 + wave1 * 2 * zoom);
        ctx.lineTo(cx, cy - hh + wave1 * 2 * zoom);
        ctx.stroke();
      }
      if (isLand(tx + 1, ty)) {
        ctx.beginPath();
        ctx.moveTo(cx + hw * 0.85, cy + hh * 0.15 - wave1 * 2 * zoom);
        ctx.lineTo(cx, cy + hh - wave1 * 2 * zoom);
        ctx.stroke();
      }
      if (isLand(tx, ty + 1)) {
        ctx.beginPath();
        ctx.moveTo(cx - hw * 0.85, cy + hh * 0.15 - wave1 * 2 * zoom);
        ctx.lineTo(cx, cy + hh - wave1 * 2 * zoom);
        ctx.stroke();
      }
    }

    // Pamięć mgły wojny
    if (!isVisible) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - hh);
      ctx.lineTo(cx + hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx - hw, cy);
      ctx.closePath();
      ctx.fillStyle = 'rgba(10, 8, 6, 0.56)';
      ctx.fill();
    }
  }

  private drawDecal(ctx: CanvasRenderingContext2D, d: Decal, cam: Camera): void {
    const p = tileToScreen(d.x, d.y, cam);
    const z = cam.zoom;
    const alpha = Math.max(0, 1 - d.age / d.maxAge);
    ctx.save();
    ctx.globalAlpha = alpha * 0.65;
    if (d.kind === 'blood') {
      ctx.fillStyle = '#6e1915';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, d.size * z, d.size * 0.48 * z, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x + d.size * 0.7 * z, p.y + 2 * z, d.size * 0.3 * z, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'scorch') {
      ctx.fillStyle = '#1c1816';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, d.size * z, d.size * 0.52 * z, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'footprint') {
      ctx.fillStyle = d.color ?? 'rgba(38, 28, 18, 0.42)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 3.2 * z, 1.8 * z, d.angle ?? 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'water_ripple') {
      const t = d.age / d.maxAge;
      ctx.strokeStyle = `rgba(218, 248, 255, ${(1 - t) * 0.65})`;
      ctx.lineWidth = 1.4 * z;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, (4 + t * 18) * z, (2 + t * 9) * z, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = d.color ?? '#7ce6dd';
      ctx.lineWidth = 1.5 * z;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, d.size * z, d.size * 0.5 * z, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawProp(
    ctx: CanvasRenderingContext2D,
    prop: PropData,
    cam: Camera,
    time: number,
    isVisible: boolean,
    highlightAll: boolean,
    isHover: boolean,
    phase: TimeOfDayPhase,
    windPower = 1,
    occludesParty = false,
  ): void {
    const p = tileToScreen(prop.x, prop.y, cam);
    const z = cam.zoom * (prop.scale ?? 1);
    const isNight = phase === 'night' || phase === 'dusk';

    ctx.save();
    if (!isVisible) ctx.globalAlpha = 0.48;
    else if (occludesParty) ctx.globalAlpha = 0.48;

    // Złoty pierścień interakcji pod obiektem interaktywnym
    if (prop.interactable && isVisible && (isHover || highlightAll)) {
      ctx.strokeStyle = isHover ? '#ffe07d' : 'rgba(240, 198, 96, 0.62)';
      ctx.lineWidth = (isHover ? 2.6 : 1.7) * z;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 1 * z, 26 * z, 12.5 * z, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3D Blender pre-renderowany sprite z prawdziwym shadow catcherem Cycles
    const bKey =
      prop.type === 'merchant_tent' && prop.label?.includes('Lucjusz') ? 'merchant_tent_roman' : prop.type;
    if (this.blender.hasProp(bKey)) {
      const isTree = prop.type === 'oak' || prop.type === 'birch' || prop.type === 'pine' || prop.type === 'willow';
      const windSway = isTree
        ? Math.sin(time * (1.25 + windPower * 0.25) + prop.x * 0.5 + prop.y * 0.3) * 0.028 * windPower
        : 0;
      this.blender.drawProp(ctx, bKey, p.x, p.y, cam.zoom, { scale: prop.scale ?? 1, windSway });

      // Dynamiczne efekty (dym, poświata okien, żywy ogień, aura run) nakładane na sprite 3D
      if (prop.type === 'hut') {
        if (isNight) {
          ctx.fillStyle = 'rgba(255, 180, 58, 0.26)';
          ctx.beginPath();
          ctx.arc(p.x + 15 * z, p.y - 20 * z, 18 * z, 0, Math.PI * 2);
          ctx.fill();
        }
        for (let i = 0; i < 3; i++) {
          const st = ((time * 0.45 + i * 0.33 + prop.x * 0.1) % 1);
          ctx.fillStyle = `rgba(218, 210, 198, ${(1 - st) * 0.24})`;
          ctx.beginPath();
          ctx.arc(p.x - 4 * z + st * 14 * z + Math.sin(time + i) * 3 * z, p.y - (68 + st * 32) * z, (4 + st * 8.5) * z, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (prop.type === 'znicz') {
        const flick = Math.sin(time * 9) * 3.5 * z;
        const glowColor = prop.glow ?? '#ffaa33';
        const grad = ctx.createRadialGradient(p.x, p.y - 22 * z, 2 * z, p.x, p.y - 18 * z, 54 * z);
        grad.addColorStop(0, glowColor);
        grad.addColorStop(0.5, 'rgba(255, 130, 20, 0.24)');
        grad.addColorStop(1, 'rgba(255, 130, 20, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 18 * z, 54 * z, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e05819';
        ctx.beginPath();
        ctx.moveTo(p.x - 13 * z, p.y - 13 * z);
        ctx.quadraticCurveTo(p.x - 7 * z, p.y - 36 * z + flick, p.x, p.y - 47 * z - flick);
        ctx.quadraticCurveTo(p.x + 7 * z, p.y - 34 * z, p.x + 13 * z, p.y - 13 * z);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = glowColor;
        ctx.beginPath();
        ctx.moveTo(p.x - 8 * z, p.y - 13 * z);
        ctx.quadraticCurveTo(p.x - 3 * z, p.y - 31 * z, p.x, p.y - 38 * z + flick * 0.6);
        ctx.quadraticCurveTo(p.x + 3 * z, p.y - 29 * z, p.x + 8 * z, p.y - 13 * z);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff9d6';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 18 * z, 4 * z, 8.5 * z, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (prop.type === 'dymarka') {
        for (let i = 0; i < 3; i++) {
          const st = ((time * 0.55 + i * 0.33 + prop.x * 0.2) % 1);
          ctx.fillStyle = `rgba(92, 82, 74, ${(1 - st) * 0.34})`;
          ctx.beginPath();
          ctx.arc(p.x + st * 15 * z, p.y - (46 + st * 36) * z, (4.5 + st * 10) * z, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (prop.type === 'campfire') {
        const fl = Math.sin(time * 9 + prop.x) * 2.8 * z;
        ctx.fillStyle = 'rgba(255, 155, 45, 0.24)';
        ctx.beginPath();
        ctx.arc(p.x, p.y - 8 * z, 22 * z, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff942e';
        ctx.beginPath();
        ctx.moveTo(p.x - 7 * z, p.y - 3 * z);
        ctx.lineTo(p.x, p.y - 22 * z - fl);
        ctx.lineTo(p.x + 7 * z, p.y - 3 * z);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff3b8';
        ctx.beginPath();
        ctx.arc(p.x, p.y - 8 * z, 3.6 * z, 0, Math.PI * 2);
        ctx.fill();
      } else if (prop.type === 'torch') {
        const f = Math.sin(time * 11 + prop.y) * 2 * z;
        ctx.fillStyle = 'rgba(255, 168, 45, 0.34)';
        ctx.beginPath();
        ctx.arc(p.x, p.y - 30 * z, 14 * z, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffaa33';
        ctx.beginPath();
        ctx.arc(p.x, p.y - 30 * z - f * 0.4, 5 * z, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff6c2';
        ctx.beginPath();
        ctx.arc(p.x, p.y - 30 * z, 2.2 * z, 0, Math.PI * 2);
        ctx.fill();
      } else if ((prop.type === 'kurhan' || prop.type === 'menhir') && prop.glow) {
        ctx.fillStyle = prop.glow;
        ctx.globalAlpha = 0.22 + Math.sin(time * 2.5) * 0.1;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 18 * z, (prop.type === 'kurhan' ? 34 : 20) * z, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = isVisible && !occludesParty ? 1 : 0.48;
      }

      if ((highlightAll || isHover) && prop.label && isVisible) {
        this.drawLabel(ctx, p.x, p.y - (prop.type === 'hut' ? 76 : 56) * z, prop.label, isHover ? '#ffe59c' : '#e6c57a');
      }
      ctx.restore();
      return;
    }

    // Miękki dynamiczny cień kierunkowy zależny od pory dnia (fallback proceduralny)
    const shadowOffX = phase === 'morning' ? -14 : phase === 'dusk' ? 15 : 5;
    const shadowScaleX = phase === 'morning' || phase === 'dusk' ? 1.38 : phase === 'night' ? 0.9 : 1.0;
    const shadowRx = (prop.type === 'hut' || prop.type === 'kurhan' || prop.type === 'shipwreck' ? 44 : prop.type === 'oak' ? 28 : 16) * shadowScaleX;
    const sGrad = ctx.createRadialGradient(p.x + shadowOffX * z, p.y + 4 * z, 2, p.x + shadowOffX * z, p.y + 4 * z, shadowRx * z);
    sGrad.addColorStop(0, phase === 'night' ? 'rgba(0,0,0,0.32)' : 'rgba(0,0,0,0.44)');
    sGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.ellipse(p.x + shadowOffX * z, p.y + 4 * z, shadowRx * z, shadowRx * 0.42 * z, 0, 0, Math.PI * 2);
    ctx.fill();

    switch (prop.type) {
      case 'hut':
        this.drawIsoHut(ctx, p.x, p.y, z, false, isNight);
        // Delikatny dym unoszący się z otworu paleniska
        for (let i = 0; i < 3; i++) {
          const st = ((time * 0.45 + i * 0.33 + prop.x * 0.1) % 1);
          ctx.fillStyle = `rgba(215, 208, 198, ${(1 - st) * 0.24})`;
          ctx.beginPath();
          ctx.arc(p.x + st * 14 * z + Math.sin(time + i) * 3 * z, p.y - (58 + st * 32) * z, (4 + st * 9) * z, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case 'dugout':
        this.drawIsoHut(ctx, p.x, p.y, z, true, isNight);
        break;
      case 'merchant_tent':
        this.drawMerchantTent(ctx, p.x, p.y, z, prop.label?.includes('Lucjusz') ?? false);
        break;
      case 'palisade':
        for (let i = -2; i <= 2; i++) {
          const lx = p.x + i * 7.2 * z;
          const lh = (32 + (((i * 7 + Math.round(prop.x)) % 5) + 5) % 5) * z;
          const lGrad = ctx.createLinearGradient(lx - 3.5 * z, 0, lx + 3.5 * z, 0);
          lGrad.addColorStop(0, '#6e4d2e');
          lGrad.addColorStop(0.6, '#523820');
          lGrad.addColorStop(1, '#362312');
          ctx.fillStyle = lGrad;
          ctx.beginPath();
          ctx.moveTo(lx - 3.6 * z, p.y + 5 * z);
          ctx.lineTo(lx - 3.6 * z, p.y - lh + 7 * z);
          ctx.lineTo(lx, p.y - lh);
          ctx.lineTo(lx + 3.6 * z, p.y - lh + 7 * z);
          ctx.lineTo(lx + 3.6 * z, p.y + 5 * z);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#24170c';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
        // Poprzeczna belka wiążąca palisadę
        ctx.fillStyle = '#3d2817';
        ctx.fillRect(p.x - 19 * z, p.y - 16 * z, 38 * z, 4 * z);
        break;
      case 'gate':
        ctx.fillStyle = '#4f351e';
        ctx.fillRect(p.x - 30 * z, p.y - 48 * z, 9 * z, 52 * z);
        ctx.fillRect(p.x + 21 * z, p.y - 48 * z, 9 * z, 52 * z);
        ctx.fillStyle = '#6e4c2c';
        ctx.fillRect(p.x - 34 * z, p.y - 52 * z, 68 * z, 11 * z);
        // Słowiańska tarcza słoneczna nad bramą
        ctx.fillStyle = '#8c2e24';
        ctx.beginPath();
        ctx.arc(p.x, p.y - 46 * z, 7.5 * z, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#e8b94d';
        ctx.lineWidth = 1.6 * z;
        ctx.stroke();
        break;
      case 'watchtower':
        ctx.fillStyle = '#472f1a';
        ctx.fillRect(p.x - 16 * z, p.y - 56 * z, 32 * z, 60 * z);
        ctx.fillStyle = '#5e3f24';
        ctx.fillRect(p.x - 16 * z, p.y - 56 * z, 15 * z, 60 * z);
        ctx.fillStyle = '#735030';
        ctx.fillRect(p.x - 21 * z, p.y - 63 * z, 42 * z, 14 * z);
        // Stożkowa strzecha
        ctx.fillStyle = '#ab8d54';
        ctx.beginPath();
        ctx.moveTo(p.x - 27 * z, p.y - 62 * z);
        ctx.lineTo(p.x, p.y - 88 * z);
        ctx.lineTo(p.x + 27 * z, p.y - 62 * z);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#7a6235';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - 88 * z);
        ctx.lineTo(p.x + 27 * z, p.y - 62 * z);
        ctx.lineTo(p.x, p.y - 62 * z);
        ctx.closePath();
        ctx.fill();
        break;
      case 'totem_perun':
      case 'totem_weles':
      case 'totem_mokosz': {
        const tint = prop.type === 'totem_perun' ? '#f2c14e' : prop.type === 'totem_weles' ? '#66e0d4' : '#73c2e6';
        // Kamienna podstawa z mchem
        ctx.fillStyle = '#5c584e';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 1 * z, 15 * z, 7.5 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        // Rzeźbiony słup dębowy
        ctx.fillStyle = '#63462c';
        ctx.fillRect(p.x - 8 * z, p.y - 54 * z, 16 * z, 55 * z);
        ctx.fillStyle = '#47301d';
        ctx.fillRect(p.x + 1 * z, p.y - 54 * z, 7 * z, 55 * z);
        // Twarze bóstwa
        ctx.fillStyle = '#7d5a3b';
        ctx.beginPath();
        ctx.arc(p.x, p.y - 47 * z, 9.5 * z, 0, Math.PI * 2);
        ctx.fill();
        // Runiczny znak
        ctx.fillStyle = tint;
        ctx.shadowColor = tint;
        ctx.shadowBlur = isHover ? 10 : 4;
        ctx.fillRect(p.x - 2.5 * z, p.y - 34 * z, 5 * z, 18 * z);
        ctx.fillRect(p.x - 6 * z, p.y - 28 * z, 12 * z, 3 * z);
        ctx.shadowBlur = 0;
        // Czapa rzeźbiona
        ctx.fillStyle = '#362314';
        ctx.beginPath();
        ctx.moveTo(p.x - 13 * z, p.y - 53 * z);
        ctx.lineTo(p.x, p.y - 66 * z);
        ctx.lineTo(p.x + 13 * z, p.y - 53 * z);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'znicz': {
        // Monumentalny kamienny ołtarz ze świętym Zniczem
        ctx.fillStyle = '#666158';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 28 * z, 14 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#47433c';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 3 * z, 21 * z, 10 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        // Poświata ognia
        const flick = Math.sin(time * 9) * 3.5 * z;
        const glowColor = prop.glow ?? '#ffaa33';
        const grad = ctx.createRadialGradient(p.x, p.y - 18 * z, 2 * z, p.x, p.y - 14 * z, 52 * z);
        grad.addColorStop(0, glowColor);
        grad.addColorStop(0.5, 'rgba(255, 130, 20, 0.25)');
        grad.addColorStop(1, 'rgba(255, 130, 20, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 14 * z, 52 * z, 0, Math.PI * 2);
        ctx.fill();
        // Płomienie wielowarstwowe
        ctx.fillStyle = '#e05819';
        ctx.beginPath();
        ctx.moveTo(p.x - 14 * z, p.y - 4 * z);
        ctx.quadraticCurveTo(p.x - 8 * z, p.y - 32 * z + flick, p.x, p.y - 42 * z - flick);
        ctx.quadraticCurveTo(p.x + 8 * z, p.y - 30 * z, p.x + 14 * z, p.y - 4 * z);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = glowColor;
        ctx.beginPath();
        ctx.moveTo(p.x - 9 * z, p.y - 4 * z);
        ctx.quadraticCurveTo(p.x - 3 * z, p.y - 26 * z, p.x, p.y - 32 * z + flick * 0.6);
        ctx.quadraticCurveTo(p.x + 4 * z, p.y - 24 * z, p.x + 9 * z, p.y - 4 * z);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff9d6';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 11 * z, 4.5 * z, 10 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'dymarka': {
        const dGrad = ctx.createLinearGradient(p.x - 16 * z, 0, p.x + 16 * z, 0);
        dGrad.addColorStop(0, '#8c6148');
        dGrad.addColorStop(0.55, '#6e4934');
        dGrad.addColorStop(1, '#472d1f');
        ctx.fillStyle = dGrad;
        ctx.beginPath();
        ctx.moveTo(p.x - 18 * z, p.y + 4 * z);
        ctx.lineTo(p.x - 11 * z, p.y - 38 * z);
        ctx.lineTo(p.x + 11 * z, p.y - 38 * z);
        ctx.lineTo(p.x + 18 * z, p.y + 4 * z);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#2e1d14';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        const ember = 0.72 + Math.sin(time * 7 + prop.x) * 0.25;
        ctx.fillStyle = `rgba(255, 115, 35, ${ember})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 38 * z, 10 * z, 4.5 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 225, 130, ${ember})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 38 * z, 5.5 * z, 2.5 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        // Otwór dyszy
        ctx.fillStyle = `rgba(255, 130, 30, ${ember})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 3 * z, 5.5 * z, 3.2 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        // Gęsty dym hutniczy
        for (let i = 0; i < 3; i++) {
          const st = ((time * 0.55 + i * 0.33 + prop.x * 0.2) % 1);
          ctx.fillStyle = `rgba(92, 82, 74, ${(1 - st) * 0.34})`;
          ctx.beginPath();
          ctx.arc(p.x + st * 16 * z, p.y - (44 + st * 38) * z, (5 + st * 11) * z, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'mielerz': {
        const mGrad = ctx.createRadialGradient(p.x - 6 * z, p.y - 10 * z, 2, p.x, p.y + 2 * z, 24 * z);
        mGrad.addColorStop(0, '#594b40');
        mGrad.addColorStop(1, '#2b241f');
        ctx.fillStyle = mGrad;
        ctx.beginPath();
        ctx.arc(p.x, p.y + 2 * z, 23 * z, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'oak':
        this.drawOakTree(ctx, p.x, p.y, z, (time + prop.x * 0.5) * (0.85 + windPower * 0.15), windPower);
        break;
      case 'birch':
        this.drawBirchTree(ctx, p.x, p.y, z, (time + prop.y * 0.4) * (0.85 + windPower * 0.15), windPower);
        break;
      case 'pine':
        this.drawPineTree(ctx, p.x, p.y, z, (time + prop.x * 0.3) * (0.85 + windPower * 0.15), windPower);
        break;
      case 'willow':
        this.drawWillowTree(ctx, p.x, p.y, z, (time + prop.x * 0.6) * (0.85 + windPower * 0.15), windPower);
        break;
      case 'dead_tree':
        ctx.strokeStyle = '#3d332c';
        ctx.lineWidth = 6 * z;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y + 2 * z);
        ctx.quadraticCurveTo(p.x - 3 * z, p.y - 20 * z, p.x - 2 * z, p.y - 38 * z);
        ctx.lineTo(p.x - 16 * z, p.y - 54 * z);
        ctx.moveTo(p.x - 2 * z, p.y - 30 * z);
        ctx.lineTo(p.x + 17 * z, p.y - 47 * z);
        ctx.stroke();
        break;
      case 'kurhan': {
        const kGrad = ctx.createRadialGradient(p.x - 10 * z, p.y - 16 * z, 4, p.x, p.y, 48 * z);
        kGrad.addColorStop(0, '#5e6b46');
        kGrad.addColorStop(0.7, '#3f4730');
        kGrad.addColorStop(1, '#2b3021');
        ctx.fillStyle = kGrad;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 46 * z, 26 * z, 0, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        // Kamienne wejście do kurhanu
        ctx.fillStyle = '#14171a';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 11 * z, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = '#7a756b';
        ctx.lineWidth = 3 * z;
        ctx.stroke();
        if (prop.glow) {
          ctx.fillStyle = prop.glow;
          ctx.globalAlpha = 0.25 + Math.sin(time * 2.5) * 0.12;
          ctx.beginPath();
          ctx.arc(p.x, p.y - 10 * z, 30 * z, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        break;
      }
      case 'menhir':
        ctx.fillStyle = '#706c64';
        ctx.beginPath();
        ctx.moveTo(p.x - 10 * z, p.y + 3 * z);
        ctx.lineTo(p.x - 7 * z, p.y - 38 * z);
        ctx.lineTo(p.x + 1 * z, p.y - 45 * z);
        ctx.lineTo(p.x + 10 * z, p.y - 32 * z);
        ctx.lineTo(p.x + 9 * z, p.y + 3 * z);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#524f49';
        ctx.beginPath();
        ctx.moveTo(p.x + 1 * z, p.y - 45 * z);
        ctx.lineTo(p.x + 10 * z, p.y - 32 * z);
        ctx.lineTo(p.x + 9 * z, p.y + 3 * z);
        ctx.lineTo(p.x + 1 * z, p.y + 3 * z);
        ctx.closePath();
        ctx.fill();
        if (prop.glow) {
          ctx.strokeStyle = prop.glow;
          ctx.lineWidth = 1.8 * z;
          ctx.shadowColor = prop.glow;
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.moveTo(p.x - 1 * z, p.y - 30 * z);
          ctx.lineTo(p.x - 1 * z, p.y - 10 * z);
          ctx.moveTo(p.x - 5 * z, p.y - 22 * z);
          ctx.lineTo(p.x + 3 * z, p.y - 22 * z);
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
        break;
      case 'well':
        ctx.fillStyle = '#736d62';
        ctx.fillRect(p.x - 14 * z, p.y - 14 * z, 28 * z, 16 * z);
        ctx.fillStyle = '#2d5c70';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 14 * z, 12 * z, 5.5 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4f351e';
        ctx.fillRect(p.x - 13 * z, p.y - 36 * z, 3.5 * z, 24 * z);
        ctx.fillRect(p.x + 9.5 * z, p.y - 36 * z, 3.5 * z, 24 * z);
        ctx.fillStyle = '#b08f54';
        ctx.beginPath();
        ctx.moveTo(p.x - 20 * z, p.y - 33 * z);
        ctx.lineTo(p.x, p.y - 46 * z);
        ctx.lineTo(p.x + 20 * z, p.y - 33 * z);
        ctx.closePath();
        ctx.fill();
        break;
      case 'anvil':
        ctx.fillStyle = '#4f3a25';
        ctx.fillRect(p.x - 7 * z, p.y - 5 * z, 14 * z, 8 * z);
        ctx.fillStyle = '#5c5a57';
        ctx.beginPath();
        ctx.moveTo(p.x - 11 * z, p.y - 11 * z);
        ctx.lineTo(p.x + 12 * z, p.y - 11 * z);
        ctx.lineTo(p.x + 7 * z, p.y - 5 * z);
        ctx.lineTo(p.x - 6 * z, p.y - 5 * z);
        ctx.closePath();
        ctx.fill();
        break;
      case 'campfire': {
        const fl = Math.sin(time * 9 + prop.x) * 2.8 * z;
        ctx.fillStyle = '#5c574f';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 13 * z, 6.5 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4a2e16';
        ctx.fillRect(p.x - 8 * z, p.y - 2 * z, 16 * z, 3.5 * z);
        ctx.fillStyle = '#ff942e';
        ctx.beginPath();
        ctx.moveTo(p.x - 8 * z, p.y - 1 * z);
        ctx.lineTo(p.x, p.y - 20 * z - fl);
        ctx.lineTo(p.x + 8 * z, p.y - 1 * z);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff3b8';
        ctx.beginPath();
        ctx.arc(p.x, p.y - 7 * z, 3.8 * z, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'torch': {
        ctx.fillStyle = '#4d351e';
        ctx.fillRect(p.x - 2 * z, p.y - 27 * z, 4 * z, 29 * z);
        const f = Math.sin(time * 11 + prop.y) * 2 * z;
        ctx.fillStyle = 'rgba(255, 168, 45, 0.35)';
        ctx.beginPath();
        ctx.arc(p.x, p.y - 29 * z, 11 * z, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffaa33';
        ctx.beginPath();
        ctx.arc(p.x, p.y - 29 * z - f * 0.4, 4.8 * z, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff6c2';
        ctx.beginPath();
        ctx.arc(p.x, p.y - 29 * z, 2.2 * z, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'banner': {
        const wave = Math.sin(time * 3.5 + prop.x) * 2.5 * z;
        ctx.fillStyle = '#4d351e';
        ctx.fillRect(p.x - 2 * z, p.y - 46 * z, 4 * z, 48 * z);
        ctx.fillStyle = '#9e3226';
        ctx.beginPath();
        ctx.moveTo(p.x + 2 * z, p.y - 44 * z);
        ctx.lineTo(p.x + 17 * z + wave, p.y - 40 * z);
        ctx.lineTo(p.x + 16 * z + wave * 1.2, p.y - 19 * z);
        ctx.lineTo(p.x + 2 * z, p.y - 22 * z);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f0c975';
        ctx.beginPath();
        ctx.arc(p.x + 9.5 * z + wave * 0.5, p.y - 31 * z, 3.6 * z, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'boat':
        ctx.fillStyle = '#6e4726';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 24 * z, 9 * z, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3d2513';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 2 * z, 18 * z, 5 * z, 0.25, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'barricade':
        ctx.strokeStyle = '#5c3e24';
        ctx.lineWidth = 4.5 * z;
        ctx.beginPath();
        ctx.moveTo(p.x - 16 * z, p.y + 2 * z);
        ctx.lineTo(p.x + 13 * z, p.y - 19 * z);
        ctx.moveTo(p.x + 16 * z, p.y + 2 * z);
        ctx.lineTo(p.x - 13 * z, p.y - 19 * z);
        ctx.stroke();
        break;
      case 'amphora':
        ctx.fillStyle = '#b56a41';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 9 * z, 6.5 * z, 9.5 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(p.x - 3 * z, p.y - 22 * z, 6 * z, 6 * z);
        ctx.fillStyle = '#e0a278';
        ctx.beginPath();
        ctx.ellipse(p.x - 2 * z, p.y - 11 * z, 2 * z, 4.5 * z, 0.2, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'barrel':
        ctx.fillStyle = '#734a28';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 9 * z, 8.5 * z, 10.5 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#291a0d';
        ctx.lineWidth = 1.6 * z;
        ctx.stroke();
        ctx.strokeStyle = '#59534c';
        ctx.beginPath();
        ctx.moveTo(p.x - 8 * z, p.y - 12 * z);
        ctx.lineTo(p.x + 8 * z, p.y - 12 * z);
        ctx.moveTo(p.x - 8 * z, p.y - 5 * z);
        ctx.lineTo(p.x + 8 * z, p.y - 5 * z);
        ctx.stroke();
        break;
      case 'reeds':
        ctx.strokeStyle = '#628546';
        ctx.lineWidth = 1.8 * z;
        for (let i = -2; i <= 2; i++) {
          const sway = Math.sin(time * 2.1 + i + prop.x) * 2.5 * z;
          ctx.beginPath();
          ctx.moveTo(p.x + i * 4 * z, p.y + 2 * z);
          ctx.quadraticCurveTo(p.x + i * 4 * z + sway * 0.5, p.y - 9 * z, p.x + i * 4 * z + sway, p.y - 17 * z);
          ctx.stroke();
        }
        break;
      case 'bush':
        this.drawCanopy(ctx, p.x, p.y - 7 * z, z, '#2d4d25', '#4b783b', '#69994e', 0.65);
        break;
      case 'flowers':
        ctx.fillStyle = '#f2da77';
        ctx.beginPath();
        ctx.arc(p.x - 5 * z, p.y - 2 * z, 2.6 * z, 0, Math.PI * 2);
        ctx.arc(p.x + 4 * z, p.y + 1 * z, 2.2 * z, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e07b6c';
        ctx.beginPath();
        ctx.arc(p.x + 1 * z, p.y - 4 * z, 2.4 * z, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'rock':
        ctx.fillStyle = '#737069';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 5 * z, 15 * z, 9.5 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8f8b82';
        ctx.beginPath();
        ctx.ellipse(p.x - 3 * z, p.y - 8 * z, 8 * z, 4.5 * z, -0.2, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'log_pile':
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#634123' : '#52341b';
          ctx.fillRect(p.x - 14 * z, p.y - (5 + i * 5) * z, 28 * z, 5 * z);
          ctx.fillStyle = '#b38b59';
          ctx.beginPath();
          ctx.ellipse(p.x + 14 * z, p.y - (2.5 + i * 5) * z, 2.5 * z, 2.5 * z, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case 'signpost':
        ctx.fillStyle = '#4f351e';
        ctx.fillRect(p.x - 2 * z, p.y - 30 * z, 4 * z, 32 * z);
        ctx.fillStyle = '#825c36';
        ctx.beginPath();
        ctx.moveTo(p.x - 15 * z, p.y - 26 * z);
        ctx.lineTo(p.x + 12 * z, p.y - 26 * z);
        ctx.lineTo(p.x + 17 * z, p.y - 22.5 * z);
        ctx.lineTo(p.x + 12 * z, p.y - 19 * z);
        ctx.lineTo(p.x - 15 * z, p.y - 19 * z);
        ctx.closePath();
        ctx.fill();
        break;
      case 'skull_pile':
        ctx.fillStyle = '#d6cebc';
        ctx.beginPath();
        ctx.arc(p.x - 4 * z, p.y - 3 * z, 4 * z, 0, Math.PI * 2);
        ctx.arc(p.x + 4 * z, p.y - 2 * z, 4 * z, 0, Math.PI * 2);
        ctx.arc(p.x, p.y - 8 * z, 4 * z, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'shipwreck':
        // Wrak rzymskiej galery z połamanym masztem i żaglem
        ctx.fillStyle = '#5c3c22';
        ctx.beginPath();
        ctx.moveTo(p.x - 46 * z, p.y - 4 * z);
        ctx.quadraticCurveTo(p.x, p.y + 18 * z, p.x + 48 * z, p.y - 8 * z);
        ctx.lineTo(p.x + 36 * z, p.y - 22 * z);
        ctx.lineTo(p.x - 34 * z, p.y - 16 * z);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#2e1d10';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Połamany maszt i podarty karmazynowy żagiel
        ctx.strokeStyle = '#472f1a';
        ctx.lineWidth = 4 * z;
        ctx.beginPath();
        ctx.moveTo(p.x - 4 * z, p.y - 12 * z);
        ctx.lineTo(p.x + 8 * z, p.y - 58 * z);
        ctx.stroke();
        ctx.fillStyle = '#9e382b';
        ctx.beginPath();
        ctx.moveTo(p.x + 4 * z, p.y - 52 * z);
        ctx.lineTo(p.x + 28 * z, p.y - 36 * z);
        ctx.lineTo(p.x + 12 * z, p.y - 28 * z);
        ctx.closePath();
        ctx.fill();
        break;
      default:
        break;
    }

    if ((highlightAll || isHover) && prop.label && isVisible) {
      this.drawLabel(ctx, p.x, p.y - 54 * z, prop.label, isHover ? '#ffe59c' : '#e6c57a');
    }

    ctx.restore();
  }

  private drawIsoHut(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    z: number,
    dugout: boolean,
    isNight: boolean,
  ): void {
    const h = dugout ? 17 : 28;
    // Ściana lewa (oświetlona)
    ctx.fillStyle = dugout ? '#5c432b' : '#735130';
    ctx.beginPath();
    ctx.moveTo(x - 30 * z, y - 4 * z);
    ctx.lineTo(x - 30 * z, y - h * z - 4 * z);
    ctx.lineTo(x + 2 * z, y - h * z + 7 * z);
    ctx.lineTo(x + 2 * z, y + 7 * z);
    ctx.closePath();
    ctx.fill();
    // Ściana prawa (zacieniona)
    ctx.fillStyle = dugout ? '#3d2c1c' : '#4a331d';
    ctx.beginPath();
    ctx.moveTo(x + 2 * z, y + 7 * z);
    ctx.lineTo(x + 2 * z, y - h * z + 7 * z);
    ctx.lineTo(x + 30 * z, y - h * z - 4 * z);
    ctx.lineTo(x + 30 * z, y - 4 * z);
    ctx.closePath();
    ctx.fill();

    // Linie bali
    ctx.strokeStyle = 'rgba(26, 15, 8, 0.55)';
    ctx.lineWidth = 1.1;
    for (let i = 1; i <= 4; i++) {
      const yy = (i / 5) * h * z;
      ctx.beginPath();
      ctx.moveTo(x - 30 * z, y - yy - 4 * z);
      ctx.lineTo(x + 2 * z, y - yy + 7 * z);
      ctx.lineTo(x + 30 * z, y - yy - 4 * z);
      ctx.stroke();
    }

    // Ciepłe drzwi / okno z blaskiem po zmierzchu
    ctx.fillStyle = isNight ? '#ffb84d' : '#1a1008';
    ctx.fillRect(x - 16 * z, y - 13 * z, 9 * z, 15 * z);
    if (isNight) {
      ctx.fillStyle = 'rgba(255, 175, 55, 0.28)';
      ctx.beginPath();
      ctx.arc(x - 11.5 * z, y - 6 * z, 16 * z, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = isNight ? '#ffc766' : '#261b12';
    ctx.fillRect(x + 12 * z, y - 15 * z, 6 * z, 6 * z);

    // Strzecha słomiana z dwuspadowym cieniem
    ctx.fillStyle = '#b5975a';
    ctx.beginPath();
    ctx.moveTo(x - 38 * z, y - h * z + 1 * z);
    ctx.lineTo(x, y - (h + 33) * z);
    ctx.lineTo(x + 2 * z, y - h * z + 11 * z);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#876f3f';
    ctx.beginPath();
    ctx.moveTo(x + 2 * z, y - h * z + 11 * z);
    ctx.lineTo(x, y - (h + 33) * z);
    ctx.lineTo(x + 38 * z, y - h * z + 1 * z);
    ctx.closePath();
    ctx.fill();

    // Ozdobne drewniane rogi na kalenicy (śparogi)
    ctx.strokeStyle = '#5c3f21';
    ctx.lineWidth = 2.2 * z;
    ctx.beginPath();
    ctx.moveTo(x - 5 * z, y - (h + 37) * z);
    ctx.lineTo(x + 4 * z, y - (h + 31) * z);
    ctx.moveTo(x + 5 * z, y - (h + 37) * z);
    ctx.lineTo(x - 4 * z, y - (h + 31) * z);
    ctx.stroke();
  }

  private drawMerchantTent(ctx: CanvasRenderingContext2D, x: number, y: number, z: number, roman: boolean): void {
    // Karmazynowo-złoty namiot rzymski lub bursztynowy kram słowiański
    const main = roman ? '#a32f24' : '#7a5229';
    const shade = roman ? '#701d16' : '#52361a';
    const trim = roman ? '#f2c86b' : '#f5b938';

    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.moveTo(x - 34 * z, y + 4 * z);
    ctx.lineTo(x, y - 44 * z);
    ctx.lineTo(x + 2 * z, y + 8 * z);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(x + 2 * z, y + 8 * z);
    ctx.lineTo(x, y - 44 * z);
    ctx.lineTo(x + 34 * z, y + 4 * z);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = trim;
    ctx.lineWidth = 2.2 * z;
    ctx.beginPath();
    ctx.moveTo(x - 34 * z, y + 4 * z);
    ctx.lineTo(x, y - 44 * z);
    ctx.lineTo(x + 34 * z, y + 4 * z);
    ctx.stroke();

    // Lada kupiecka z bursztynami
    ctx.fillStyle = '#4a2e16';
    ctx.fillRect(x - 16 * z, y - 4 * z, 32 * z, 10 * z);
    ctx.fillStyle = '#ffbf47';
    ctx.beginPath();
    ctx.arc(x - 6 * z, y - 6 * z, 3 * z, 0, Math.PI * 2);
    ctx.arc(x + 1 * z, y - 7 * z, 2.5 * z, 0, Math.PI * 2);
    ctx.arc(x + 7 * z, y - 6 * z, 2.8 * z, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawOakTree(ctx: CanvasRenderingContext2D, x: number, y: number, z: number, t: number, wind = 1): void {
    const sway = Math.sin(t * 1.4) * 2.2 * wind * z;
    ctx.fillStyle = '#472f1a';
    ctx.beginPath();
    ctx.moveTo(x - 10 * z, y + 4 * z);
    ctx.quadraticCurveTo(x - 4 * z, y - 16 * z, x - 5 * z, y - 32 * z);
    ctx.lineTo(x + 5 * z, y - 32 * z);
    ctx.quadraticCurveTo(x + 4 * z, y - 16 * z, x + 10 * z, y + 4 * z);
    ctx.closePath();
    ctx.fill();
    this.drawCanopy(ctx, x + sway, y - 40 * z, z, '#244720', '#38692c', '#5c913d', 1.24);
  }

  private drawBirchTree(ctx: CanvasRenderingContext2D, x: number, y: number, z: number, t: number, wind = 1): void {
    const sway = Math.sin(t * 1.7) * 2.6 * wind * z;
    ctx.fillStyle = '#e3dfd5';
    ctx.fillRect(x - 3 * z, y - 36 * z, 6 * z, 38 * z);
    ctx.fillStyle = '#24211e';
    ctx.fillRect(x - 3 * z, y - 26 * z, 4 * z, 2.2 * z);
    ctx.fillRect(x - 1 * z, y - 14 * z, 4 * z, 2.2 * z);
    this.drawCanopy(ctx, x + sway, y - 41 * z, z, '#4c752d', '#73a341', '#9dc95d', 0.96);
  }

  private drawPineTree(ctx: CanvasRenderingContext2D, x: number, y: number, z: number, t: number, wind = 1): void {
    const sway = Math.sin(t * 1.2) * 1.8 * wind * z;
    ctx.fillStyle = '#4a311b';
    ctx.fillRect(x - 3.8 * z, y - 22 * z, 7.6 * z, 24 * z);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#1b3b26' : '#265435';
      ctx.beginPath();
      ctx.moveTo(x - (22 - i * 4.5) * z + sway * i * 0.25, y - (14 + i * 12) * z);
      ctx.lineTo(x + sway * (i + 1) * 0.3, y - (36 + i * 12) * z);
      ctx.lineTo(x + (22 - i * 4.5) * z + sway * i * 0.25, y - (14 + i * 12) * z);
      ctx.closePath();
      ctx.fill();
    }
  }

  private drawWillowTree(ctx: CanvasRenderingContext2D, x: number, y: number, z: number, t: number, wind = 1): void {
    ctx.fillStyle = '#4f3a26';
    ctx.fillRect(x - 4.5 * z, y - 32 * z, 9 * z, 34 * z);
    this.drawCanopy(ctx, x, y - 34 * z, z, '#375c3c', '#538252', '#75ab6f', 1.15);
    ctx.strokeStyle = '#5c8a56';
    ctx.lineWidth = 2 * z;
    for (let i = -3; i <= 3; i++) {
      const sway = Math.sin(t * 1.8 + i) * 3.5 * wind * z;
      ctx.beginPath();
      ctx.moveTo(x + i * 6 * z, y - 28 * z);
      ctx.quadraticCurveTo(x + i * 7 * z + sway, pY(y, 12, z), x + i * 7.5 * z + sway * 1.2, y + 3 * z);
      ctx.stroke();
    }
  }

  private drawCanopy(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    z: number,
    cDark: string,
    cMid: string,
    cLight: string,
    scale: number,
  ): void {
    const r = 20 * z * scale;
    ctx.fillStyle = cDark;
    ctx.beginPath();
    ctx.arc(x - r * 0.45, y + r * 0.2, r * 0.72, 0, Math.PI * 2);
    ctx.arc(x + r * 0.45, y + r * 0.16, r * 0.74, 0, Math.PI * 2);
    ctx.arc(x, y + r * 0.15, r * 0.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = cMid;
    ctx.beginPath();
    ctx.arc(x - r * 0.35, y - r * 0.15, r * 0.68, 0, Math.PI * 2);
    ctx.arc(x + r * 0.3, y - r * 0.12, r * 0.65, 0, Math.PI * 2);
    ctx.arc(x, y - r * 0.32, r * 0.76, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = cLight;
    ctx.beginPath();
    ctx.arc(x - r * 0.22, y - r * 0.42, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawPortal(ctx: CanvasRenderingContext2D, portal: PortalData, cam: Camera, time: number, showLabel: boolean): void {
    const p = tileToScreen(portal.x, portal.y, cam);
    const z = cam.zoom;
    const pulse = 0.65 + Math.sin(time * 3.8) * 0.25;
    const low = portal.label.toLowerCase();
    const isCellar = low.includes('piwnic') || low.includes('zejście') || low.includes('podziemi') || low.includes('pieczar');
    const isBuilding = low.includes('wejście') || low.includes('gospoda') || low.includes('chata') || low.includes('kuźnia');
    const strokeCol = isCellar
      ? `rgba(235, 132, 68, ${Math.min(1, pulse + 0.15)})`
      : isBuilding
        ? `rgba(255, 214, 92, ${Math.min(1, pulse + 0.15)})`
        : `rgba(255, 214, 120, ${pulse})`;
    const fillCol = isCellar
      ? `rgba(145, 58, 22, ${0.24 * pulse})`
      : isBuilding
        ? `rgba(240, 178, 52, ${0.24 * pulse})`
        : `rgba(232, 155, 45, ${0.18 * pulse})`;
    const icon = isCellar ? '⬇' : isBuilding ? '🚪' : '⬩';

    ctx.save();
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = (isBuilding || isCellar ? 2.8 : 2.5) * z;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 22 * z, 11 * z, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = fillCol;
    ctx.fill();
    // Strzałka / ikona wejścia lub klapy piwnicy
    ctx.font = `700 ${Math.round((isBuilding || isCellar ? 15 : 14) * z)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe59c';
    ctx.fillText(icon, p.x, p.y - 6 * z + Math.sin(time * 4) * 2.5 * z);
    if (showLabel || ((isBuilding || isCellar) && z >= 0.95)) {
      this.drawLabel(ctx, p.x, p.y - 26 * z, `${isCellar ? '⬇ ' : isBuilding ? '🚪 ' : '➤ '}${portal.label}`, isCellar ? '#ffc08c' : '#ffe59c');
    }
    ctx.restore();
  }

  private drawContainer(
    ctx: CanvasRenderingContext2D,
    c: ContainerData,
    cam: Camera,
    time: number,
    highlight: boolean,
    isHover: boolean,
  ): void {
    const p = tileToScreen(c.x, c.y, cam);
    const z = cam.zoom;
    ctx.save();
    if (!c.opened) {
      ctx.strokeStyle = isHover ? '#fff09c' : `rgba(255, 208, 105, ${0.52 + Math.sin(time * 4) * 0.28})`;
      ctx.lineWidth = (isHover ? 2.6 : 1.7) * z;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 17 * z, 8.5 * z, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (c.propType === 'chest' && this.blender.hasProp(c.opened ? 'chest_open' : 'chest')) {
      this.blender.drawProp(ctx, c.opened ? 'chest_open' : 'chest', p.x, p.y, z);
    } else if (c.propType === 'amphora' && this.blender.hasProp('amphora')) {
      this.blender.drawProp(ctx, 'amphora', p.x, p.y, z);
    } else if ((c.propType === 'barrel' || !c.propType) && this.blender.hasProp('barrel')) {
      this.blender.drawProp(ctx, 'barrel', p.x, p.y, z);
    } else if (c.propType === 'chest') {
      ctx.fillStyle = c.opened ? '#3b2b1d' : '#7a4d24';
      ctx.fillRect(p.x - 11 * z, p.y - 13 * z, 22 * z, 14 * z);
      ctx.strokeStyle = '#e0b15e';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(p.x - 11 * z, p.y - 13 * z, 22 * z, 14 * z);
      if (!c.opened) {
        ctx.fillStyle = '#ffd26b';
        ctx.fillRect(p.x - 2 * z, p.y - 7 * z, 4 * z, 4 * z);
      }
    } else if (c.propType === 'herb_patch') {
      ctx.fillStyle = c.opened ? '#3a4a2d' : '#4fa36b';
      ctx.beginPath();
      ctx.arc(p.x - 4 * z, p.y - 4 * z, 5.5 * z, 0, Math.PI * 2);
      ctx.arc(p.x + 5 * z, p.y - 3 * z, 5.5 * z, 0, Math.PI * 2);
      ctx.fill();
      if (!c.opened) {
        ctx.fillStyle = '#a8f8ff';
        ctx.shadowColor = '#66e6ff';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 9 * z, 3.2 * z, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    } else if (c.propType === 'amphora') {
      ctx.fillStyle = '#b86c44';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 9 * z, 6.5 * z, 9.5 * z, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#754c29';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 9 * z, 8.5 * z, 10.5 * z, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if ((highlight || isHover) && !c.opened) {
      this.drawLabel(ctx, p.x, p.y - 26 * z, c.name, '#ffe59c');
    }
    ctx.restore();
  }

  private drawPartyMember(
    ctx: CanvasRenderingContext2D,
    m: PartyMember,
    cam: Camera,
    time: number,
    selected: boolean,
    windPower = 1,
  ): void {
    const p = tileToScreen(m.x, m.y, cam);
    const z = cam.zoom;

    ctx.save();
    if (selected && m.alive) {
      ctx.strokeStyle = 'rgba(126, 240, 132, 0.35)';
      ctx.lineWidth = 5 * z;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 17 * z, 8.5 * z, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = !m.alive ? '#8c2d26' : selected ? '#7ef084' : '#3ea348';
    ctx.lineWidth = (selected ? 2.6 : 1.8) * z;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 16 * z, 8 * z, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (m.alive) {
      const rigKey =
        m.id === 'boruta' || m.id === 'dobroslawa' || m.id === 'radosz'
          ? `comp_${m.id}`
          : `hero_${m.archetype}`;
      const faceLeft = Math.cos(m.facing) < -0.2;
      if (this.blender.hasChar(rigKey)) {
        // Krąg runiczny przy rzucaniu obrzędu
        if (m.castAnim > 0.02) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, m.castAnim * 1.3) * 0.72;
          ctx.strokeStyle = m.isPlayer ? '#f5cb6e' : '#96e3dc';
          ctx.lineWidth = 2 * z;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, (18 + (1 - m.castAnim) * 14) * z, (9 + (1 - m.castAnim) * 7) * z, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        const faceNorth = Math.sin(m.facing) < -0.52;
        const animState =
          m.attackAnim > 0
            ? 'attack'
            : faceNorth
              ? m.isMoving ? 'walk_back' : 'idle_back'
              : m.isMoving ? 'walk' : 'idle';
        const frameIdx =
          animState === 'attack'
            ? m.attackAnim > 0.62 ? 0 : 1
            : animState === 'walk'
              ? Math.floor(m.animTime * 8) % 4
              : animState === 'walk_back'
                ? Math.floor(m.animTime * 6) % 2
                : Math.floor(time * 1.8 + m.x * 0.4) % 2;
        this.blender.drawChar(ctx, rigKey, animState, frameIdx, p.x, p.y, z, {
          faceLeft,
          hurtFlash: m.hurtFlash > 0,
          bob: m.isMoving ? Math.abs(Math.sin(m.animTime * 11)) * 1.5 : 0,
        });
        if (m.statuses.length > 0) {
          drawStatusEffects(ctx, p.x, p.y, z, time, m.statuses);
        }
      } else {
        const bob = m.isMoving ? Math.abs(Math.sin(m.animTime * 11)) * 3.8 : 0;
        const bodyColor =
          m.archetype === 'druzynnik' ? '#703a2a' : m.archetype === 'zerca' ? '#2c5463' : m.archetype === 'tropiciel' ? '#36522a' : '#523450';
        const accent = m.isPlayer ? '#f5cb6e' : '#96e3dc';
        const weaponKind = getItem(m.equipment.weapon)?.weaponKind ?? 'sword';
        const hasShield = !!m.equipment.offhand;
        drawHumanoid(ctx, p.x, p.y - bob * z, z, bodyColor, accent, {
          attackAnim: m.attackAnim,
          castAnim: m.castAnim,
          hurtFlash: m.hurtFlash > 0,
          weaponKind,
          hasShield,
          helmet: m.archetype === 'druzynnik' && m.id !== 'dobroslawa',
          hood: m.archetype === 'tropiciel' || m.archetype === 'zerca',
          wreath: m.id === 'dobroslawa' || m.archetype === 'wiedzma',
          braids: m.id === 'dobroslawa' || /_f\d/.test(m.portraitId),
          furCollar: m.archetype === 'druzynnik' || m.id === 'boruta',
          beard: m.id === 'boruta' || (m.isPlayer && !/_f\d/.test(m.portraitId)),
          moving: m.isMoving,
          animPhase: m.animTime,
          facing: m.facing,
          time,
          wind: windPower,
          statuses: m.statuses,
        });
      }

      if (m.hp < m.maxHp) {
        this.drawMiniHp(ctx, p.x, p.y - 49 * z, z, m.hp / m.maxHp, '#5cd66e');
      }
    } else {
      ctx.fillStyle = '#5c2622';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 3 * z, 14 * z, 6 * z, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawNpc(
    ctx: CanvasRenderingContext2D,
    npc: NpcData,
    cam: Camera,
    time: number,
    marker: QuestMarkerType | undefined,
    highlight: boolean,
    isHover: boolean,
    windPower = 1,
  ): void {
    const p = tileToScreen(npc.x, npc.y, cam);
    const z = cam.zoom;
    const merchant = isMerchantNpc(npc);
    const companion = npc.role === 'companion';

    ctx.save();
    if (merchant) {
      ctx.strokeStyle = isHover ? '#fff09c' : '#f5b938';
      ctx.lineWidth = (isHover ? 3 : 2.2) * z;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 18 * z, 9 * z, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 224, 130, 0.55)';
      ctx.lineWidth = 1.2 * z;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 13 * z, 6.5 * z, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (companion) {
      ctx.strokeStyle = isHover ? '#c7fff9' : '#4ad6c8';
      ctx.lineWidth = (isHover ? 2.8 : 2.2) * z;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 16.5 * z, 8.2 * z, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = isHover ? '#b3ebff' : '#56b1de';
      ctx.lineWidth = (isHover ? 2.6 : 1.7) * z;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 15 * z, 7.5 * z, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const isFemale = /jagna|radomila|boleslawa|gniewka|zoja|mila|rusalka|dobroslawa/i.test(npc.id + npc.portraitId);
    let npcRig = 'npc_villager_m';
    if (merchant) npcRig = 'npc_merchant';
    else if (npc.role === 'spirit') npcRig = 'npc_spirit';
    else if (companion) {
      if (npc.id.includes('boruta')) npcRig = 'comp_boruta';
      else if (npc.id.includes('dobroslawa')) npcRig = 'comp_dobroslawa';
      else if (npc.id.includes('radosz')) npcRig = 'comp_radosz';
      else npcRig = 'hero_druzynnik';
    } else if (npc.role === 'guard') npcRig = 'npc_guard';
    else if (npc.role === 'priest') npcRig = 'npc_priest';
    else if (npc.role === 'smith' || npc.role === 'smelter') npcRig = 'npc_smith';
    else if (npc.role === 'healer') npcRig = 'npc_healer';
    else if (npc.role === 'leader') npcRig = 'npc_elder';
    else if (isFemale) npcRig = 'npc_villager_f';

    if (this.blender.hasChar(npcRig)) {
      const animState = npc.isMoving ? 'walk' : 'idle';
      const frameIdx = animState === 'walk' ? Math.floor((npc.animTime ?? 0) * 6) % 2 : Math.floor(time * 1.5 + npc.x * 0.5) % 2;
      this.blender.drawChar(ctx, npcRig, animState, frameIdx, p.x, p.y, z, {
        faceLeft: npc.facing !== undefined && Math.cos(npc.facing) < -0.2,
        spirit: npc.role === 'spirit',
        bob: npc.isMoving ? Math.abs(Math.sin((npc.animTime ?? 0) * 9)) * 1.4 : 0,
      });
    } else {
      const bob = npc.isMoving ? Math.abs(Math.sin((npc.animTime ?? 0) * 9)) * 3 : 0;
      drawHumanoid(ctx, p.x, p.y - bob * z, z, npc.spriteColor, npc.accentColor, {
        spirit: npc.role === 'spirit',
        helmet: npc.role === 'guard',
        hood: npc.role === 'priest' || npc.role === 'traveler',
        furCollar: npc.role === 'leader' || npc.role === 'merchant',
        braids: isFemale,
        wreath: npc.role === 'healer' || npc.id === 'rusalka_npc',
        beard: !isFemale && (npc.role === 'leader' || npc.role === 'priest' || npc.role === 'smith' || npc.role === 'bard'),
        weaponKind: npc.role === 'guard' ? 'spear' : npc.role === 'priest' ? 'staff' : npc.role === 'woodcutter' ? 'axe' : undefined,
        hasShield: npc.role === 'guard',
        hasPack: merchant,
        hasLyre: npc.role === 'bard',
        hasBasket: npc.role === 'healer',
        isSmith: npc.role === 'smith' || npc.role === 'smelter',
        moving: npc.isMoving,
        animPhase: npc.animTime ?? 0,
        facing: npc.facing,
        time,
        wind: windPower,
      });
    }

    const badgeY = p.y - 49 * z + Math.sin(time * 4.5 + npc.x) * 2 * z;
    if (marker === 'turnin') {
      const pulse = 1 + Math.sin(time * 6 + npc.x) * 0.14;
      ctx.save();
      ctx.font = `900 ${Math.round(20 * z * pulse)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.shadowColor = '#ffbe33';
      ctx.shadowBlur = 10 * z;
      ctx.lineWidth = 3.6;
      ctx.strokeStyle = '#181004';
      ctx.strokeText('?', p.x, badgeY);
      ctx.fillStyle = '#ffe878';
      ctx.fillText('?', p.x, badgeY);
      ctx.shadowBlur = 0;
      ctx.font = `900 ${Math.round(11 * z)}px "Trebuchet MS", sans-serif`;
      ctx.strokeText('✓', p.x + 8 * z, badgeY - 8 * z);
      ctx.fillStyle = '#7ef79c';
      ctx.fillText('✓', p.x + 8 * z, badgeY - 8 * z);
      ctx.restore();
    } else if (marker === '!') {
      ctx.font = `900 ${Math.round(19 * z)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.4;
      ctx.strokeStyle = '#120a04';
      ctx.strokeText('!', p.x, badgeY);
      ctx.fillStyle = '#ffd85c';
      ctx.fillText('!', p.x, badgeY);
    } else if (marker === '?') {
      ctx.font = `800 ${Math.round(15 * z)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = '#120a04';
      ctx.strokeText('?', p.x, badgeY);
      ctx.fillStyle = '#9db5bd';
      ctx.fillText('?', p.x, badgeY);
    } else if (merchant) {
      ctx.font = `700 ${Math.round(14 * z)}px "Trebuchet MS", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1c1004';
      ctx.strokeText('⚖', p.x, badgeY);
      ctx.fillStyle = '#ffd15c';
      ctx.fillText('⚖', p.x, badgeY);
    } else if (companion) {
      ctx.font = `700 ${Math.round(14 * z)}px "Trebuchet MS", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#081f1c';
      ctx.strokeText('★', p.x, badgeY);
      ctx.fillStyle = '#73f5e8';
      ctx.fillText('★', p.x, badgeY);
    }

    if (highlight || isHover || (merchant && z >= 0.9)) {
      const labelColor = merchant ? '#ffd975' : companion ? '#9ef7ee' : '#b5e5fa';
      const prefix = merchant ? '⚖ ' : companion ? '★ ' : '';
      this.drawLabel(ctx, p.x, p.y - (marker || merchant || companion ? 64 : 48) * z, `${prefix}${npc.name}`, labelColor);
    }
    ctx.restore();
  }

  private drawEnemy(
    ctx: CanvasRenderingContext2D,
    e: EnemyData,
    cam: Camera,
    time: number,
    highlight: boolean,
    isHover: boolean,
    isNeutral: boolean,
  ): void {
    const p = tileToScreen(e.x, e.y, cam);
    const z = cam.zoom * (e.isBoss ? 1.32 : 1);
    ctx.save();

    if (e.alive) {
      if (isNeutral) {
        ctx.strokeStyle = isHover ? '#ffd99e' : '#c98ae0';
        ctx.lineWidth = 2 * cam.zoom;
        ctx.setLineDash([4 * z, 3 * z]);
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 17 * z, 8.5 * z, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        const pulse = 0.72 + Math.sin(time * (e.isBoss ? 7 : 5)) * 0.25;
        ctx.strokeStyle = e.isBoss ? `rgba(255, 102, 56, ${pulse})` : `rgba(232, 59, 53, ${pulse})`;
        ctx.lineWidth = (e.isBoss ? 2.8 : isHover ? 2.6 : 1.9) * cam.zoom;
        ctx.setLineDash([5 * z, 2.5 * z]);
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 17 * z, 8.5 * z, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        if (e.isBoss) {
          ctx.strokeStyle = 'rgba(255, 190, 92, 0.55)';
          ctx.lineWidth = 1.4 * cam.zoom;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, 22 * z, 11 * z, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    const isSpiritEnemy =
      e.kind === 'rusalka' ||
      e.kind === 'poludnica' ||
      e.kind === 'leszy' ||
      e.kind === 'zlowieslaw' ||
      e.kind === 'morski_duch' ||
      e.kind === 'draugr' ||
      e.kind === 'bies' ||
      e.kind === 'strzyga';
    if (this.blender.hasEnemy(e.kind)) {
      const animState = e.attackAnim > 0 ? 'attack' : e.isMoving ? 'walk' : 'idle';
      const frameIdx =
        animState === 'attack'
          ? e.attackAnim > 0.62 ? 0 : 1
          : animState === 'walk'
            ? Math.floor(e.animTime * 7) % 2
            : Math.floor(time * 1.7 + e.x * 0.4) % 2;
      const hover =
        e.kind === 'rusalka' || e.kind === 'poludnica' || e.kind === 'zlowieslaw' || e.kind === 'morski_duch'
          ? 2 + Math.sin(time * 3 + e.x) * 2.5
          : 0;
      this.blender.drawEnemy(ctx, e.kind, animState, frameIdx, p.x, p.y, cam.zoom, {
        faceLeft: e.facing !== undefined && Math.cos(e.facing) < -0.2,
        hurtFlash: e.hurtFlash > 0,
        spirit: isSpiritEnemy,
        deathAnim: e.deathAnim,
        hover,
      });
      if (e.alive && e.statuses && e.statuses.length > 0) {
        drawStatusEffects(ctx, p.x, p.y, z, time, e.statuses);
      }
    } else {
      drawEnemySprite(ctx, e.kind, p.x, p.y, z, time, {
        facing: e.facing,
        animTime: e.animTime,
        attackAnim: e.attackAnim,
        hurtFlash: e.hurtFlash > 0,
        moving: e.isMoving,
        deathAnim: e.deathAnim,
        statuses: e.statuses,
      });
    }

    if (e.alive) {
      if (e.hp < e.maxHp || e.isBoss) {
        this.drawMiniHp(ctx, p.x, p.y - 49 * z, z, e.hp / e.maxHp, '#e84338');
      }
      if (highlight || isHover || e.isBoss) {
        const prefix = e.isBoss ? '☠ ' : isNeutral ? '◈ ' : '⚔ ';
        const col = e.isBoss ? '#ffb48a' : isNeutral ? '#e3c7f2' : '#ff9991';
        this.drawLabel(ctx, p.x, p.y - 59 * z, `${prefix}${e.name}`, col);
      }
    }
    ctx.restore();
  }

  private drawSlashArc(ctx: CanvasRenderingContext2D, arc: SlashArc, cam: Camera): void {
    const p = tileToScreen(arc.x, arc.y, cam);
    const t = arc.age / arc.maxAge;
    const r = arc.radius * cam.zoom * (0.85 + t * 0.35);
    ctx.save();
    ctx.globalAlpha = Math.max(0, (1 - t) * 0.9);
    ctx.strokeStyle = arc.color;
    ctx.shadowColor = arc.color;
    ctx.shadowBlur = 10;
    ctx.lineWidth = Math.max(1.2, (1 - t) * 6.5 * cam.zoom);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 16 * cam.zoom, r, arc.angle - 1.05, arc.angle + 1.05 * Math.min(1, t * 2.2));
    ctx.stroke();
    ctx.restore();
  }

  private drawCharacter(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    z: number,
    bodyColor: string,
    accent: string,
    opts: {
      attackAnim?: number;
      hurtFlash?: boolean;
      spirit?: boolean;
      helmet?: boolean;
      weaponKind?: 'sword' | 'axe' | 'spear' | 'staff' | 'bow' | 'dagger';
      hasShield?: boolean;
      hasPack?: boolean;
      moving?: boolean;
      animPhase?: number;
      facing?: number;
    } = {},
  ): void {
    const lean = opts.attackAnim && opts.attackAnim > 0 ? Math.sin(opts.attackAnim * Math.PI) * 6 * z : 0;
    const step = opts.moving ? Math.sin((opts.animPhase ?? 0) * 11) * 3.5 * z : 0;
    const faceLeft = opts.facing !== undefined && Math.cos(opts.facing) < -0.2;
    const faceNorth = opts.facing !== undefined && Math.sin(opts.facing) < -0.5;
    if (opts.spirit) ctx.globalAlpha = 0.86;
    ctx.save();
    if (faceLeft) {
      ctx.translate(x, 0);
      ctx.scale(-1, 1);
      ctx.translate(-x, 0);
    }

    // Nogi w ruchu
    ctx.fillStyle = '#291c12';
    ctx.fillRect(x - 5 * z + step * 0.6, y - 5 * z, 3.5 * z, 6 * z);
    ctx.fillRect(x + 1.5 * z - step * 0.6, y - 5 * z, 3.5 * z, 6 * z);

    // Tobołek kupiecki na plecach
    if (opts.hasPack) {
      ctx.fillStyle = '#8c6239';
      ctx.beginPath();
      ctx.roundRect(x - 13 * z, y - 24 * z, 8 * z, 13 * z, 2 * z);
      ctx.fill();
      ctx.strokeStyle = '#f5b938';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Tułów / płaszcz
    ctx.fillStyle = opts.hurtFlash ? '#ffffff' : bodyColor;
    ctx.beginPath();
    ctx.moveTo(x - 9.5 * z, y - 2 * z);
    ctx.lineTo(x - 7.5 * z + lean * 0.4, y - 23 * z);
    ctx.lineTo(x + 7.5 * z + lean * 0.4, y - 23 * z);
    ctx.lineTo(x + 9.5 * z, y - 2 * z);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#140c06';
    ctx.lineWidth = 1.2 * z;
    ctx.stroke();

    // Pas / ozdobna krajka
    ctx.fillStyle = accent;
    ctx.fillRect(x - 7.5 * z + lean * 0.2, y - 13 * z, 15 * z, 3.2 * z);

    // Głowa
    ctx.fillStyle = opts.hurtFlash ? '#fff' : opts.spirit ? '#c2e8e4' : faceNorth ? '#4a3524' : '#e0b892';
    ctx.beginPath();
    ctx.arc(x + lean * 0.5, y - 29 * z, 6.4 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1c120a';
    ctx.stroke();

    if (opts.helmet) {
      ctx.fillStyle = '#75716a';
      ctx.beginPath();
      ctx.arc(x + lean * 0.5, y - 31 * z, 6.6 * z, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
    }

    // Okrągła tarcza lipowa z umbem
    if (opts.hasShield) {
      ctx.fillStyle = '#7a4d24';
      ctx.beginPath();
      ctx.arc(x - 9 * z, y - 13 * z, 7 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d4a65a';
      ctx.lineWidth = 1.2 * z;
      ctx.stroke();
      ctx.fillStyle = '#b5b0a6';
      ctx.beginPath();
      ctx.arc(x - 9 * z, y - 13 * z, 2.2 * z, 0, Math.PI * 2);
      ctx.fill();
    }

    // Broń zgodna z ekwipunkiem
    const wx = x + 7 * z + lean * 0.5;
    const wy = y - 15 * z;
    if (opts.weaponKind === 'bow') {
      ctx.strokeStyle = '#8c6032';
      ctx.lineWidth = 2.2 * z;
      ctx.beginPath();
      ctx.arc(wx + 2 * z, wy - 4 * z, 10 * z, -1.1, 1.1);
      ctx.stroke();
    } else if (opts.weaponKind === 'spear') {
      ctx.strokeStyle = '#6e4e2d';
      ctx.lineWidth = 2 * z;
      ctx.beginPath();
      ctx.moveTo(wx - 2 * z, wy + 10 * z);
      ctx.lineTo(wx + 8 * z + lean, wy - 22 * z);
      ctx.stroke();
      ctx.fillStyle = '#d9d6cf';
      ctx.beginPath();
      ctx.arc(wx + 8.5 * z + lean, wy - 23 * z, 2.5 * z, 0, Math.PI * 2);
      ctx.fill();
    } else if (opts.weaponKind === 'staff') {
      ctx.strokeStyle = '#634326';
      ctx.lineWidth = 2.4 * z;
      ctx.beginPath();
      ctx.moveTo(wx, wy + 11 * z);
      ctx.lineTo(wx + 6 * z + lean, wy - 20 * z);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(wx + 6 * z + lean, wy - 21 * z, 3.2 * z, 0, Math.PI * 2);
      ctx.fill();
    } else if (opts.weaponKind === 'axe') {
      ctx.strokeStyle = '#634326';
      ctx.lineWidth = 2.2 * z;
      ctx.beginPath();
      ctx.moveTo(wx, wy + 2 * z);
      ctx.lineTo(wx + 9 * z + lean, wy - 14 * z);
      ctx.stroke();
      ctx.fillStyle = '#d4d1c9';
      ctx.beginPath();
      ctx.arc(wx + 10 * z + lean, wy - 12 * z, 4.2 * z, -0.6, 1.4);
      ctx.fill();
    } else if (opts.weaponKind === 'sword' || opts.weaponKind === 'dagger') {
      ctx.strokeStyle = '#dedad0';
      ctx.lineWidth = (opts.weaponKind === 'sword' ? 2.5 : 1.8) * z;
      ctx.beginPath();
      ctx.moveTo(wx, wy + 1 * z);
      ctx.lineTo(wx + (opts.weaponKind === 'sword' ? 11 : 7) * z + lean, wy - (opts.weaponKind === 'sword' ? 15 : 9) * z);
      ctx.stroke();
    }

    ctx.restore();
    ctx.globalAlpha = 1;
  }

  private drawMiniHp(ctx: CanvasRenderingContext2D, x: number, y: number, z: number, ratio: number, color: string): void {
    const w = 32 * z;
    const h = 4.5 * z;
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = color;
    ctx.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, ratio)), h);
  }

  private drawProjectile(ctx: CanvasRenderingContext2D, proj: Projectile, cam: Camera): void {
    const p = tileToScreen(proj.x, proj.y, cam);
    const sp = tileToScreen(proj.startX, proj.startY, cam);
    const tp = tileToScreen(proj.targetX, proj.targetY, cam);
    const ang = Math.atan2(tp.y - sp.y, tp.x - sp.x);
    const z = cam.zoom;
    ctx.save();
    if (proj.kind === 'arrow') {
      ctx.translate(p.x, p.y - 16 * z);
      ctx.rotate(ang);
      ctx.strokeStyle = 'rgba(255, 240, 200, 0.35)';
      ctx.lineWidth = 1.6 * z;
      ctx.beginPath();
      ctx.moveTo(-22 * z, 0);
      ctx.lineTo(-4 * z, 0);
      ctx.stroke();
      ctx.strokeStyle = '#8c6239';
      ctx.lineWidth = 2 * z;
      ctx.beginPath();
      ctx.moveTo(-9 * z, 0);
      ctx.lineTo(8 * z, 0);
      ctx.stroke();
      ctx.fillStyle = '#e0dcd2';
      ctx.beginPath();
      ctx.moveTo(10 * z, 0);
      ctx.lineTo(5 * z, -2.5 * z);
      ctx.lineTo(5 * z, 2.5 * z);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.translate(p.x, p.y - 16 * z);
      ctx.fillStyle = proj.color;
      ctx.shadowColor = proj.color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(0, 0, 5.5 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 2.4 * z, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawParticle(ctx: CanvasRenderingContext2D, pt: Particle, cam: Camera): void {
    const p = tileToScreen(pt.x, pt.y, cam);
    const t = pt.age / pt.maxAge;
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.alpha * (1 - t));
    ctx.fillStyle = pt.color;
    if (pt.kind === 'ring') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - pt.z * cam.zoom, (6 + t * pt.size) * cam.zoom, (3 + t * pt.size * 0.5) * cam.zoom, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.kind === 'hit') {
      // Łuk uderzenia / rozbłysk
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 2.6 * cam.zoom;
      ctx.beginPath();
      ctx.arc(p.x, p.y - pt.z * cam.zoom, (8 + t * 14) * cam.zoom, -0.9, 1.3);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y - pt.z * cam.zoom, pt.size * cam.zoom, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawAtmosphere(
    ctx: CanvasRenderingContext2D,
    cam: Camera,
    zone: ZoneData,
    phase: TimeOfDayPhase,
    time: number,
    visible: Set<string>,
    party: PartyMember[],
    projectiles: Projectile[],
  ): void {
    ctx.fillStyle = zone.ambientTint;
    ctx.fillRect(0, 0, cam.width, cam.height);

    // Offscreen dynamiczna lightmapa 2.5D (1/4 rozdzielczości dla 60 FPS)
    const isDarkZone = zone.id === 'podziemia' || zone.id === 'leze';
    const isNight = phase === 'night';
    const isDusk = phase === 'dusk';
    if (isDarkZone || isNight || isDusk) {
      const lw = Math.max(64, Math.ceil(cam.width / 4));
      const lh = Math.max(64, Math.ceil(cam.height / 4));
      if (!this.lightCanvas || this.lightCanvas.width !== lw || this.lightCanvas.height !== lh) {
        this.lightCanvas = document.createElement('canvas');
        this.lightCanvas.width = lw;
        this.lightCanvas.height = lh;
        this.lightCtx = this.lightCanvas.getContext('2d');
      }
      const lctx = this.lightCtx;
      if (lctx && this.lightCanvas) {
        lctx.save();
        lctx.globalCompositeOperation = 'source-over';
        lctx.clearRect(0, 0, lw, lh);
        lctx.fillStyle = isDarkZone
          ? 'rgba(8, 10, 18, 0.62)'
          : isNight
            ? 'rgba(12, 20, 38, 0.44)'
            : 'rgba(62, 34, 24, 0.18)';
        lctx.fillRect(0, 0, lw, lh);

        lctx.globalCompositeOperation = 'destination-out';
        const punchLight = (wx: number, wy: number, radiusPx: number) => {
          const sx = wx / 4;
          const sy = wy / 4;
          const sr = radiusPx / 4;
          const g = lctx.createRadialGradient(sx, sy, sr * 0.08, sx, sy, sr);
          g.addColorStop(0, 'rgba(0,0,0,0.95)');
          g.addColorStop(0.55, 'rgba(0,0,0,0.52)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          lctx.fillStyle = g;
          lctx.beginPath();
          lctx.arc(sx, sy, sr, 0, Math.PI * 2);
          lctx.fill();
        };

        // Pochodnia podążająca za żywą drużyną
        for (const m of party) {
          if (!m.alive) continue;
          const mp = tileToScreen(m.x, m.y, cam);
          punchLight(mp.x, mp.y - 12 * cam.zoom, (m.isPlayer ? 205 : 135) * cam.zoom * (0.96 + Math.sin(time * 5 + m.x) * 0.04));
        }
        // Światła obiektów (Znicz, ogniska, pochodnie, dymarki, okna chat, runy)
        for (const prop of zone.props) {
          const isFire = prop.type === 'znicz' || prop.type === 'campfire' || prop.type === 'torch' || prop.type === 'dymarka' || prop.type === 'hut' || prop.type === 'dugout';
          if (!prop.glow && !isFire) continue;
          if (!visible.has(`${Math.round(prop.x)},${Math.round(prop.y)}`)) continue;
          const pp = tileToScreen(prop.x, prop.y, cam);
          const rad = (prop.type === 'znicz' ? 240 : prop.type === 'dymarka' ? 180 : prop.type === 'hut' || prop.type === 'dugout' ? 120 : 145) * cam.zoom;
          punchLight(pp.x, pp.y - 10 * cam.zoom, rad * (0.92 + Math.sin(time * 6 + prop.x) * 0.08));
        }
        // Pociski magiczne
        for (const pr of projectiles) {
          if (pr.kind === 'arrow') continue;
          const pp = tileToScreen(pr.x, pr.y, cam);
          punchLight(pp.x, pp.y - 16 * cam.zoom, 90 * cam.zoom);
        }
        lctx.restore();
        ctx.drawImage(this.lightCanvas, 0, 0, cam.width, cam.height);
      }
    } else if (phase === 'morning') {
      ctx.fillStyle = 'rgba(255, 224, 175, 0.06)';
      ctx.fillRect(0, 0, cam.width, cam.height);
    }

    // Ukośne promienie światła (god rays) o poranku i w południe w Gaju, Wisznie i nad Brodem
    if ((phase === 'morning' || phase === 'noon') && (zone.id === 'gaj' || zone.id === 'osada' || zone.id === 'brod')) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const rayGrad = ctx.createLinearGradient(0, 0, cam.width * 0.65, cam.height * 0.8);
      rayGrad.addColorStop(0, 'rgba(255, 232, 168, 0.08)');
      rayGrad.addColorStop(0.5, 'rgba(255, 220, 140, 0.03)');
      rayGrad.addColorStop(1, 'rgba(255, 220, 140, 0)');
      ctx.fillStyle = rayGrad;
      for (let i = 0; i < 3; i++) {
        const rx = ((i * 340 + Math.sin(time * 0.25 + i) * 35) % cam.width);
        ctx.beginPath();
        ctx.moveTo(rx, 0);
        ctx.lineTo(rx + 120, 0);
        ctx.lineTo(rx + 360, cam.height);
        ctx.lineTo(rx + 190, cam.height);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Ciepły screen-bloom przy ogniskach, Zniczu, dymarkach i runach
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const prop of zone.props) {
      if (!prop.glow) continue;
      if (!visible.has(`${Math.round(prop.x)},${Math.round(prop.y)}`)) continue;
      const p = tileToScreen(prop.x, prop.y, cam);
      const r = (prop.type === 'znicz' ? 168 : prop.type === 'dymarka' ? 130 : 96) * cam.zoom;
      const pulse = 0.92 + Math.sin(time * 5 + prop.x) * 0.08;
      const grad = ctx.createRadialGradient(p.x, p.y - 10 * cam.zoom, 5, p.x, p.y - 10 * cam.zoom, r * pulse);
      grad.addColorStop(0, prop.type === 'kurhan' || zone.id === 'kurhany' || zone.id === 'podziemia' ? 'rgba(92, 228, 218, 0.24)' : 'rgba(255, 168, 66, 0.26)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 10 * cam.zoom, r * pulse, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Subtelna winieta
    const vig = ctx.createRadialGradient(
      cam.width / 2,
      cam.height / 2,
      Math.min(cam.width, cam.height) * 0.34,
      cam.width / 2,
      cam.height / 2,
      Math.max(cam.width, cam.height) * 0.78,
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(8,5,3,0.44)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, cam.width, cam.height);
  }

  private drawSpeechBubble(
    ctx: CanvasRenderingContext2D,
    tx: number,
    ty: number,
    bubble: SpeechBubble,
    cam: Camera,
  ): void {
    const p = tileToScreen(tx, ty, cam);
    const maxW = 225;
    ctx.save();
    ctx.font = 'italic 12.5px Georgia, serif';
    const words = bubble.text.split(' ');
    const lines: string[] = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width > maxW - 18) {
        if (cur) lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);

    const lineH = 15;
    const boxW = Math.min(maxW, Math.max(100, ...lines.map((l) => ctx.measureText(l).width + 20)));
    const boxH = lines.length * lineH + 22;
    const bx = Math.max(12, Math.min(cam.width - boxW - 12, p.x - boxW / 2));
    const by = Math.max(52, p.y - 64 * cam.zoom - boxH);

    const alpha = Math.min(1, bubble.remaining / 0.8);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = bubble.isCompanion ? 'rgba(20, 42, 44, 0.94)' : 'rgba(24, 17, 11, 0.93)';
    ctx.strokeStyle = bubble.isCompanion ? '#7fd6cc' : '#d4a65a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 10.5px "Trebuchet MS", sans-serif';
    ctx.fillStyle = bubble.isCompanion ? '#9ef0e8' : '#f0c975';
    ctx.textAlign = 'left';
    ctx.fillText(bubble.speakerName, bx + 9, by + 13);

    ctx.font = 'italic 12px Georgia, serif';
    ctx.fillStyle = '#f2e8d0';
    lines.forEach((line, i) => {
      ctx.fillText(line, bx + 9, by + 27 + i * lineH);
    });
    ctx.restore();
  }

  private drawLabel(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, color: string): void {
    ctx.save();
    ctx.font = '700 11.5px "Trebuchet MS", sans-serif';
    const w = ctx.measureText(text).width + 14;
    ctx.fillStyle = 'rgba(16, 11, 7, 0.92)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - 14, w, 19, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(text, x, y - 0.5);
    ctx.restore();
  }
  private drawTrap(ctx: CanvasRenderingContext2D, trap: TrapData, cam: Camera, time: number, showLabel: boolean): void {
    const p = tileToScreen(trap.x, trap.y, cam);
    const z = cam.zoom;
    const pulse = 0.65 + Math.sin(time * 6) * 0.3;
    ctx.save();
    ctx.strokeStyle = trap.kind === 'nawia_rune' ? `rgba(110, 240, 228, ${pulse})` : `rgba(255, 118, 56, ${pulse})`;
    ctx.lineWidth = 2.2 * z;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 17 * z, 8.5 * z, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = trap.kind === 'nawia_rune' ? 'rgba(80, 220, 210, 0.25)' : 'rgba(220, 68, 42, 0.28)';
    ctx.fill();

    ctx.font = `700 ${Math.round(13 * z)}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = trap.kind === 'nawia_rune' ? '#9efcf3' : '#ffbf80';
    ctx.fillText(trap.kind === 'nawia_rune' ? 'ᛟ' : trap.kind === 'spikes' ? '▲' : '⊗', p.x, p.y + 4 * z);

    if (showLabel) {
      this.drawLabel(ctx, p.x, p.y - 22 * z, `⚠ ${trap.name} (kliknij, by rozbroić)`, '#ffb870');
    }
    ctx.restore();
  }

  private drawWildlife(ctx: CanvasRenderingContext2D, w: WildlifeEntity, cam: Camera, time: number): void {
    const p = tileToScreen(w.x, w.y, cam);
    const z = cam.zoom;
    ctx.save();
    if (w.kind === 'chicken') {
      const bob = Math.abs(Math.sin(time * 8 + w.phase)) * 2 * z;
      ctx.fillStyle = '#e8dfc5';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 4 * z - bob, 4.5 * z, 3.5 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c94132';
      ctx.fillRect(p.x + 2 * z, p.y - 8 * z - bob, 2 * z, 2 * z);
    } else if (w.kind === 'dog') {
      const bob = Math.abs(Math.sin(time * 7 + w.phase)) * 1.8 * z;
      ctx.fillStyle = '#875c36';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 6 * z - bob, 8 * z, 4.5 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x + 7 * z, p.y - 9 * z - bob, 3.5 * z, 0, Math.PI * 2);
      ctx.fill();
    } else if (w.kind === 'deer') {
      const bob = Math.abs(Math.sin(time * 4 + w.phase)) * 2.5 * z;
      ctx.fillStyle = '#9e7044';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 12 * z - bob, 11 * z, 6 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x + 9 * z, p.y - 20 * z - bob, 4.2 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5c4128';
      ctx.lineWidth = 1.6 * z;
      ctx.beginPath();
      ctx.moveTo(p.x + 9 * z, p.y - 24 * z - bob);
      ctx.lineTo(p.x + 5 * z, p.y - 31 * z - bob);
      ctx.moveTo(p.x + 10 * z, p.y - 24 * z - bob);
      ctx.lineTo(p.x + 14 * z, p.y - 30 * z - bob);
      ctx.stroke();
    } else if (w.kind === 'crow') {
      const flap = Math.sin(time * 11 + w.phase) * 6 * z;
      const alt = 58 * z;
      // Cień lecącego kruka na ziemi
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(p.x + 8 * z, p.y + 4 * z, 9 * z, 4 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#141312';
      ctx.lineWidth = 2.4 * z;
      ctx.beginPath();
      ctx.moveTo(p.x - 10 * z, p.y - alt - flap);
      ctx.quadraticCurveTo(p.x - 4 * z, p.y - alt - 5 * z, p.x, p.y - alt);
      ctx.quadraticCurveTo(p.x + 4 * z, p.y - alt - 5 * z, p.x + 10 * z, p.y - alt - flap);
      ctx.stroke();
    } else if (w.kind === 'dragonfly') {
      const hover = Math.sin(time * 14 + w.phase) * 4 * z;
      ctx.fillStyle = '#73f5e8';
      ctx.beginPath();
      ctx.arc(p.x, p.y - 18 * z + hover, 2 * z, 0, Math.PI * 2);
      ctx.fill();
    } else if (w.kind === 'seagull') {
      const flap = Math.sin(time * 8 + w.phase) * 6 * z;
      const alt = 70 * z;
      // Cień lecącej mewy na piasku/wodzie
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.beginPath();
      ctx.ellipse(p.x + 10 * z, p.y + 4 * z, 10 * z, 4.5 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f2f0e8';
      ctx.lineWidth = 2.4 * z;
      ctx.beginPath();
      ctx.moveTo(p.x - 11 * z, p.y - alt - flap);
      ctx.quadraticCurveTo(p.x - 5 * z, p.y - alt - 5 * z, p.x, p.y - alt);
      ctx.quadraticCurveTo(p.x + 5 * z, p.y - alt - 5 * z, p.x + 11 * z, p.y - alt - flap);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawLightningBolt(ctx: CanvasRenderingContext2D, bolt: LightningBolt, cam: Camera): void {
    const p = tileToScreen(bolt.x, bolt.y, cam);
    const alpha = Math.max(0, 1 - bolt.age / bolt.maxAge);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = bolt.color;
    ctx.shadowColor = bolt.color;
    ctx.shadowBlur = 18;
    ctx.lineWidth = 4 * alpha + 1.5;
    ctx.beginPath();
    let cx = p.x + (Math.random() - 0.5) * 20;
    let cy = Math.max(0, p.y - 340);
    ctx.moveTo(cx, cy);
    const segs = 8;
    const branchPts: { x: number; y: number }[] = [];
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      cx = p.x + (Math.random() - 0.5) * 34 * (1 - t);
      cy = p.y - 340 * (1 - t);
      ctx.lineTo(cx, cy);
      if (i === 3 || i === 5) branchPts.push({ x: cx, y: cy });
    }
    ctx.lineTo(p.x, p.y - 8);
    ctx.stroke();

    // Boczne gałęzie błyskawicy
    ctx.lineWidth = 2 * alpha + 0.8;
    for (const bp of branchPts) {
      ctx.beginPath();
      ctx.moveTo(bp.x, bp.y);
      const dir = Math.random() > 0.5 ? 1 : -1;
      ctx.lineTo(bp.x + dir * (18 + Math.random() * 14), bp.y + 24 + Math.random() * 16);
      ctx.lineTo(bp.x + dir * (28 + Math.random() * 20), bp.y + 52 + Math.random() * 18);
      ctx.stroke();
    }

    // Pierścień wyładowania na ziemi
    ctx.strokeStyle = bolt.color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, (14 + (1 - alpha) * 36) * cam.zoom, (7 + (1 - alpha) * 18) * cam.zoom, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  private drawWeather(
    ctx: CanvasRenderingContext2D,
    cam: Camera,
    weather: WeatherType,
    time: number,
    flash: number,
  ): void {
    if (weather === 'fog') {
      ctx.save();
      ctx.fillStyle = 'rgba(186, 206, 212, 0.14)';
      ctx.fillRect(0, 0, cam.width, cam.height);
      const drift = (time * 18) % cam.width;
      ctx.fillStyle = 'rgba(210, 228, 232, 0.09)';
      ctx.beginPath();
      ctx.ellipse(drift, cam.height * 0.35, 340, 110, 0, 0, Math.PI * 2);
      ctx.ellipse(cam.width - drift, cam.height * 0.68, 380, 120, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (weather === 'rain' || weather === 'storm') {
      const count = weather === 'storm' ? 120 : 72;
      ctx.save();
      ctx.strokeStyle = weather === 'storm' ? 'rgba(195, 222, 240, 0.34)' : 'rgba(195, 222, 240, 0.24)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const sx = ((i * 137 + time * 420) % (cam.width + 120)) - 60;
        const sy = ((i * 97 + time * 720) % (cam.height + 60)) - 30;
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - 12, sy + 24);
      }
      ctx.stroke();
      // Drobne rozpryski kropel deszczu na ziemi
      ctx.strokeStyle = 'rgba(210, 236, 250, 0.28)';
      for (let i = 0; i < (weather === 'storm' ? 22 : 12); i++) {
        const rt = (time * 2.2 + i * 0.37) % 1;
        const rx = ((i * 211 + 80) % Math.max(200, cam.width - 80)) + 40;
        const ry = ((i * 149 + 90) % Math.max(200, cam.height - 120)) + 60;
        ctx.beginPath();
        ctx.ellipse(rx, ry, 2 + rt * 7, 1 + rt * 3.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (weather === 'storm') {
        ctx.fillStyle = 'rgba(18, 26, 40, 0.22)';
        ctx.fillRect(0, 0, cam.width, cam.height);
      }
      ctx.restore();
    }

    if (flash > 0.02) {
      ctx.save();
      ctx.fillStyle = `rgba(235, 245, 255, ${flash * 0.55})`;
      ctx.fillRect(0, 0, cam.width, cam.height);
      ctx.restore();
    }
  }
}

function pY(y: number, off: number, z: number): number {
  return y - off * z;
}

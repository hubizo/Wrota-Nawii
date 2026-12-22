import type { ActiveStatus, EnemyKind, WeaponKind } from '../types/game';

// ============================================================
// CharacterRenderer 2.0 — Wieloczęściowy szkielet animacyjny 2.5D
// - Płynny oddech w bezruchu, 2-fazowy cykl chodu z wykrokiem
// - Falująca peleryna / płaszcz reagujący na wiatr i ruch
// - 8-kierunkowa orientacja (przód, bok, tył)
// - 3-fazowa animacja ataku (wind-up -> cięcie -> powrót)
// - Bogate sylwetki klas, 6 broni, tarcza, akcesoria ról NPC
// - Wizualizacja wszystkich statusów (ogień, jad, tarcza, ogłuszenie...)
// - 14 unikalnych, bogato animowanych bestii i bossów + animacja śmierci
// ============================================================

export interface HumanoidOpts {
  attackAnim?: number;
  castAnim?: number;
  hurtFlash?: boolean;
  spirit?: boolean;
  helmet?: boolean;
  hood?: boolean;
  wreath?: boolean;
  furCollar?: boolean;
  braids?: boolean;
  beard?: boolean;
  weaponKind?: WeaponKind;
  hasShield?: boolean;
  hasPack?: boolean;
  hasLyre?: boolean;
  hasBasket?: boolean;
  isSmith?: boolean;
  moving?: boolean;
  animPhase?: number;
  facing?: number;
  time?: number;
  wind?: number;
  statuses?: ActiveStatus[];
}

export function drawHumanoid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  z: number,
  bodyColor: string,
  accent: string,
  opts: HumanoidOpts = {},
): void {
  const time = opts.time ?? 0;
  const wind = opts.wind ?? 1;
  const phase = opts.animPhase ?? 0;
  const atk = opts.attackAnim ?? 0;
  const cast = opts.castAnim ?? 0;
  const faceLeft = opts.facing !== undefined && Math.cos(opts.facing) < -0.2;
  const faceNorth = opts.facing !== undefined && Math.sin(opts.facing) < -0.52;

  // Oddech w bezruchu i cykl chodu
  const breath = opts.moving ? 0 : Math.sin(time * 2.7 + x * 0.04) * 1.1 * z;
  const stride = opts.moving ? Math.sin(phase * 11.5) : 0;
  const legA = stride * 4.5 * z;
  const legB = -stride * 4.5 * z;
  const liftA = opts.moving ? Math.max(0, Math.cos(phase * 11.5)) * 2.4 * z : 0;
  const liftB = opts.moving ? Math.max(0, -Math.cos(phase * 11.5)) * 2.4 * z : 0;
  const shoulderSway = opts.moving ? stride * 1.3 * z : 0;

  // 3-fazowy zamach ataku: 1..0.72 wind-up (do tyłu), 0.72..0.38 szybkie cięcie, 0.38..0 powrót
  let swingAngle = 0;
  let lunge = 0;
  if (atk > 0) {
    if (atk > 0.7) {
      const t = (1 - atk) / 0.3;
      swingAngle = -0.85 * t;
      lunge = -2 * t * z;
    } else if (atk > 0.35) {
      const t = (0.7 - atk) / 0.35;
      swingAngle = -0.85 + 2.35 * t;
      lunge = (-2 + 8.5 * t) * z;
    } else {
      const t = atk / 0.35;
      swingAngle = 1.5 * t;
      lunge = 6.5 * t * z;
    }
  }

  // Obracający się krąg runiczny podczas rzucania obrzędu
  if (cast > 0.02) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, cast * 1.3) * 0.75;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2 * z;
    ctx.beginPath();
    ctx.ellipse(x, y, (18 + (1 - cast) * 14) * z, (9 + (1 - cast) * 7) * z, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = time * 4 + (i * Math.PI) / 2;
      ctx.moveTo(x + Math.cos(a) * 14 * z, y + Math.sin(a) * 7 * z);
      ctx.lineTo(x + Math.cos(a + 0.5) * 19 * z, y + Math.sin(a + 0.5) * 9.5 * z);
    }
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  // Cień kontaktowy pod stopami
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(x, y + 1.5 * z, 11 * z, 4.8 * z, 0, 0, Math.PI * 2);
  ctx.fill();

  if (opts.spirit) ctx.globalAlpha = 0.85 + Math.sin(time * 3.5) * 0.08;
  if (faceLeft) {
    ctx.translate(x, 0);
    ctx.scale(-1, 1);
    ctx.translate(-x, 0);
  }

  const by = y - breath * 0.4;

  // 1. Falująca peleryna za plecami (gdy nie patrzymy od przodu z góry)
  const cloakWave = Math.sin(time * 3.2 + x * 0.05) * (2.2 + wind * 1.8) * z + (opts.moving ? 4.5 * z : 0);
  ctx.fillStyle = opts.hurtFlash ? '#ffffff' : shadeHex(bodyColor, -28);
  ctx.beginPath();
  ctx.moveTo(x - 6 * z + lunge * 0.3, by - 23 * z);
  ctx.quadraticCurveTo(x - 13 * z - cloakWave * 0.5, by - 12 * z, x - 11 * z - cloakWave, by - 2 * z);
  ctx.lineTo(x + 6 * z - cloakWave * 0.3, by - 2 * z);
  ctx.lineTo(x + 6 * z + lunge * 0.3, by - 22 * z);
  ctx.closePath();
  ctx.fill();

  // 2. Nogi i skórzane owijki / buty
  ctx.fillStyle = '#2d1e13';
  ctx.beginPath();
  ctx.roundRect(x - 5.2 * z + legA * 0.7, by - 7 * z - liftA, 3.8 * z, 7.5 * z, 1.5 * z);
  ctx.roundRect(x + 1.4 * z + legB * 0.7, by - 7 * z - liftB, 3.8 * z, 7.5 * z, 1.5 * z);
  ctx.fill();
  // Owijki jasnobeżowe
  ctx.fillStyle = '#73583b';
  ctx.fillRect(x - 5.2 * z + legA * 0.7, by - 4.2 * z - liftA, 3.8 * z, 1.8 * z);
  ctx.fillRect(x + 1.4 * z + legB * 0.7, by - 4.2 * z - liftB, 3.8 * z, 1.8 * z);

  // 3. Tobołek kupiecki na plecach
  if (opts.hasPack) {
    ctx.fillStyle = '#78502b';
    ctx.beginPath();
    ctx.roundRect(x - 14.5 * z, by - 25 * z, 9.5 * z, 14.5 * z, 2.5 * z);
    ctx.fill();
    ctx.strokeStyle = '#f5b938';
    ctx.lineWidth = 1.2 * z;
    ctx.stroke();
    // Sakwa z bursztynem
    ctx.fillStyle = '#d49428';
    ctx.beginPath();
    ctx.arc(x - 9.5 * z, by - 13 * z, 2.4 * z, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Tułów / tunika z gradientem i haftowaną krajką
  const torsoGrad = ctx.createLinearGradient(x - 9 * z, by - 24 * z, x + 9 * z, by - 2 * z);
  torsoGrad.addColorStop(0, opts.hurtFlash ? '#ffffff' : shadeHex(bodyColor, 18));
  torsoGrad.addColorStop(0.6, opts.hurtFlash ? '#ffffff' : bodyColor);
  torsoGrad.addColorStop(1, opts.hurtFlash ? '#ffffff' : shadeHex(bodyColor, -22));
  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.moveTo(x - 10 * z, by - 4.5 * z);
  ctx.lineTo(x - 8 * z + lunge * 0.35 + shoulderSway * 0.3, by - 24 * z - breath);
  ctx.lineTo(x + 8 * z + lunge * 0.35 + shoulderSway * 0.3, by - 24 * z - breath);
  ctx.lineTo(x + 10 * z, by - 4.5 * z);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#170f08';
  ctx.lineWidth = 1.1 * z;
  ctx.stroke();

  // Fartuch kowalski
  if (opts.isSmith) {
    ctx.fillStyle = '#3d281a';
    ctx.fillRect(x - 5.5 * z + lunge * 0.25, by - 20 * z - breath, 11 * z, 15.5 * z);
  }

  // Dolny haft słowiański
  ctx.fillStyle = accent;
  ctx.fillRect(x - 9.5 * z, by - 6.8 * z, 19 * z, 1.8 * z);

  // Pas skórzany z brązową klamrą
  ctx.fillStyle = '#291a0d';
  ctx.fillRect(x - 8.2 * z + lunge * 0.25, by - 14.5 * z - breath * 0.5, 16.4 * z, 3.0 * z);
  ctx.fillStyle = '#e0b15e';
  ctx.fillRect(x - 2.2 * z + lunge * 0.25, by - 14.7 * z - breath * 0.5, 4.4 * z, 3.4 * z);

  // Futrzany kołnierz na barkach
  if (opts.furCollar) {
    ctx.fillStyle = '#6e5c4a';
    ctx.beginPath();
    ctx.ellipse(x + lunge * 0.35, by - 23.5 * z - breath, 10.5 * z, 3.8 * z, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3d3024';
    ctx.lineWidth = 0.9 * z;
    ctx.stroke();
  }

  // 5. Głowa, włosy, warkocze, hełm/kaptur/wianek
  const hx = x + lunge * 0.45 + shoulderSway * 0.25;
  const hy = by - 30.5 * z - breath;

  if (opts.hood) {
    ctx.fillStyle = shadeHex(bodyColor, -12);
    ctx.beginPath();
    ctx.arc(hx, hy - 1 * z, 8.2 * z, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warkocze
  if (opts.braids) {
    ctx.strokeStyle = '#4a311f';
    ctx.lineWidth = 2.6 * z;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx - 5 * z, hy + 1 * z);
    ctx.quadraticCurveTo(hx - 7.5 * z, hy + 9 * z, hx - 6.5 * z - cloakWave * 0.2, hy + 14 * z);
    ctx.moveTo(hx + 5 * z, hy + 1 * z);
    ctx.quadraticCurveTo(hx + 7.5 * z, hy + 9 * z, hx + 6.5 * z - cloakWave * 0.2, hy + 14 * z);
    ctx.stroke();
  }

  ctx.fillStyle = opts.hurtFlash ? '#fff' : opts.spirit ? '#c4ede9' : faceNorth ? '#4a3320' : '#e3ba94';
  ctx.beginPath();
  ctx.arc(hx, hy, 6.5 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c120a';
  ctx.lineWidth = 1.0 * z;
  ctx.stroke();

  if (!faceNorth && !opts.hurtFlash) {
    // Oczy i lekki rumieniec
    ctx.fillStyle = opts.spirit ? '#66ffe0' : '#241810';
    ctx.fillRect(hx - 2.6 * z, hy - 1.2 * z, 1.4 * z, 1.6 * z);
    ctx.fillRect(hx + 1.4 * z, hy - 1.2 * z, 1.4 * z, 1.6 * z);
    if (opts.beard) {
      ctx.fillStyle = '#4f3722';
      ctx.beginPath();
      ctx.arc(hx, hy + 2.5 * z, 5.2 * z, 0, Math.PI);
      ctx.fill();
    }
  }

  if (opts.helmet) {
    const hGrad = ctx.createLinearGradient(hx - 6 * z, hy - 8 * z, hx + 6 * z, hy);
    hGrad.addColorStop(0, '#9c968d');
    hGrad.addColorStop(1, '#545049');
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.arc(hx, hy - 1.8 * z, 6.9 * z, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    if (!faceNorth) {
      // Nosal
      ctx.fillStyle = '#878279';
      ctx.fillRect(hx - 0.8 * z, hy - 2 * z, 1.6 * z, 4.2 * z);
    }
  } else if (opts.wreath) {
    ctx.strokeStyle = '#4d8c4a';
    ctx.lineWidth = 2.0 * z;
    ctx.beginPath();
    ctx.arc(hx, hy - 1.5 * z, 6.6 * z, Math.PI * 1.1, -Math.PI * 0.1);
    ctx.stroke();
    ctx.fillStyle = '#f5d96e';
    ctx.beginPath();
    ctx.arc(hx - 3 * z, hy - 6.8 * z, 1.4 * z, 0, Math.PI * 2);
    ctx.arc(hx + 3 * z, hy - 6.8 * z, 1.4 * z, 0, Math.PI * 2);
    ctx.fill();
  } else if (!opts.hood) {
    ctx.fillStyle = '#4d321d';
    ctx.beginPath();
    ctx.arc(hx, hy - 1.8 * z, 6.4 * z, Math.PI, 0);
    ctx.fill();
  }

  // 6. Tarcza okrągła lipowa z okuciem i umbem
  if (opts.hasShield) {
    const sx = x - 9.5 * z + lunge * 0.25;
    const sy = by - 14.5 * z - breath * 0.6;
    ctx.fillStyle = '#784a22';
    ctx.beginPath();
    ctx.arc(sx, sy, 7.6 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c99b4a';
    ctx.lineWidth = 1.6 * z;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(40, 24, 12, 0.5)';
    ctx.lineWidth = 0.8 * z;
    ctx.beginPath();
    ctx.moveTo(sx - 6.5 * z, sy - 2 * z);
    ctx.lineTo(sx + 6.5 * z, sy - 2 * z);
    ctx.moveTo(sx - 6.5 * z, sy + 2 * z);
    ctx.lineTo(sx + 6.5 * z, sy + 2 * z);
    ctx.stroke();
    ctx.fillStyle = '#d4cfc5';
    ctx.beginPath();
    ctx.arc(sx, sy, 2.3 * z, 0, Math.PI * 2);
    ctx.fill();
  }

  // Akcesoria ról NPC (gęśle barda, koszyk zielarki)
  if (opts.hasLyre) {
    ctx.fillStyle = '#a36b32';
    ctx.beginPath();
    ctx.ellipse(x + 6 * z, by - 14 * z, 4.5 * z, 6.8 * z, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f5d98a';
    ctx.lineWidth = 0.8 * z;
    ctx.beginPath();
    ctx.moveTo(x + 4 * z, by - 18 * z);
    ctx.lineTo(x + 7 * z, by - 9 * z);
    ctx.stroke();
  }
  if (opts.hasBasket) {
    ctx.fillStyle = '#9e7540';
    ctx.beginPath();
    ctx.ellipse(x - 8 * z, by - 11 * z, 5 * z, 3.8 * z, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5fa85c';
    ctx.beginPath();
    ctx.arc(x - 8 * z, by - 14 * z, 3.2 * z, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Broń z 3-fazową animacją zamachu
  if (opts.weaponKind) {
    const wx = x + 7.5 * z + lunge * 0.65;
    const wy = by - 16 * z - breath - cast * 5 * z;
    const isSharpened = opts.statuses?.some((s) => s.type === 'sharpened');
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(swingAngle - cast * 0.5);

    switch (opts.weaponKind) {
      case 'sword':
      case 'dagger': {
        const len = opts.weaponKind === 'sword' ? 19 : 11;
        ctx.fillStyle = '#634123';
        ctx.fillRect(-1.5 * z, 0, 3 * z, 5 * z);
        ctx.fillStyle = '#d4a65a';
        ctx.fillRect(-4.5 * z, -1.5 * z, 9 * z, 2.2 * z);
        ctx.fillStyle = isSharpened ? '#fff6cf' : '#e0dcd2';
        ctx.beginPath();
        ctx.moveTo(-1.8 * z, -1.5 * z);
        ctx.lineTo(0, -len * z);
        ctx.lineTo(1.8 * z, -1.5 * z);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'axe': {
        ctx.strokeStyle = '#614021';
        ctx.lineWidth = 2.4 * z;
        ctx.beginPath();
        ctx.moveTo(0, 6 * z);
        ctx.lineTo(0, -17 * z);
        ctx.stroke();
        ctx.fillStyle = isSharpened ? '#fff2cc' : '#cfcbc2';
        ctx.beginPath();
        ctx.moveTo(0, -16 * z);
        ctx.quadraticCurveTo(9 * z, -14 * z, 8 * z, -7 * z);
        ctx.lineTo(0, -10 * z);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'spear': {
        ctx.strokeStyle = '#6e4e2d';
        ctx.lineWidth = 2.1 * z;
        ctx.beginPath();
        ctx.moveTo(0, 12 * z);
        ctx.lineTo(0, -25 * z);
        ctx.stroke();
        ctx.fillStyle = '#e0dcd2';
        ctx.beginPath();
        ctx.moveTo(-2.5 * z, -23 * z);
        ctx.lineTo(0, -31 * z);
        ctx.lineTo(2.5 * z, -23 * z);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'staff': {
        ctx.strokeStyle = '#5e3f23';
        ctx.lineWidth = 2.4 * z;
        ctx.beginPath();
        ctx.moveTo(0, 12 * z);
        ctx.lineTo(0, -22 * z);
        ctx.stroke();
        // Pulsujący kryształ / bursztynowy krąg
        ctx.fillStyle = accent;
        ctx.shadowColor = accent;
        ctx.shadowBlur = 7 + Math.sin(time * 5) * 3;
        ctx.beginPath();
        ctx.arc(0, -24 * z, 3.6 * z, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        break;
      }
      case 'bow': {
        const pull = atk > 0 ? Math.sin(atk * Math.PI) * 4 * z : 0;
        ctx.strokeStyle = '#8c6032';
        ctx.lineWidth = 2.3 * z;
        ctx.beginPath();
        ctx.arc(-1 * z, -4 * z, 11 * z, -1.15, 1.15);
        ctx.stroke();
        ctx.strokeStyle = '#e0d6be';
        ctx.lineWidth = 0.9 * z;
        ctx.beginPath();
        ctx.moveTo(3.5 * z, -14 * z);
        ctx.lineTo(3.5 * z - pull, -4 * z);
        ctx.lineTo(3.5 * z, 6 * z);
        ctx.stroke();
        break;
      }
    }
    ctx.restore();
  }

  ctx.restore();

  // 8. Wizualizacja aktywnych statusów (poza odbiciem lustrzanym!)
  if (opts.statuses && opts.statuses.length > 0) {
    drawStatusEffects(ctx, x, y, z, time, opts.statuses);
  }
}

export function drawStatusEffects(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  z: number,
  time: number,
  statuses: ActiveStatus[],
): void {
  ctx.save();
  for (const s of statuses) {
    if (s.type === 'mokosz_shield') {
      ctx.strokeStyle = `rgba(120, 212, 232, ${0.45 + Math.sin(time * 4) * 0.15})`;
      ctx.lineWidth = 1.8 * z;
      ctx.beginPath();
      ctx.ellipse(x, y - 16 * z, 14 * z, 21 * z, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (s.type === 'perun_blessing') {
      ctx.fillStyle = '#ffe570';
      const a = time * 4;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 14 * z, y - 20 * z + Math.sin(a * 2) * 5 * z, 2.2 * z, 0, Math.PI * 2);
      ctx.arc(x - Math.cos(a) * 14 * z, y - 24 * z - Math.sin(a * 2) * 5 * z, 1.8 * z, 0, Math.PI * 2);
      ctx.fill();
    } else if (s.type === 'swarozyc_fire') {
      for (let i = 0; i < 3; i++) {
        const ft = (time * 3 + i * 0.33) % 1;
        ctx.fillStyle = `rgba(255, ${130 + Math.round(ft * 90)}, 35, ${(1 - ft) * 0.85})`;
        ctx.beginPath();
        ctx.arc(x + Math.sin(time * 9 + i * 2) * 8 * z, y - (6 + ft * 26) * z, (4 - ft * 2) * z, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (s.type === 'poison') {
      for (let i = 0; i < 2; i++) {
        const pt = (time * 1.8 + i * 0.5) % 1;
        ctx.fillStyle = `rgba(126, 224, 90, ${(1 - pt) * 0.8})`;
        ctx.beginPath();
        ctx.arc(x + Math.cos(time * 5 + i * 3) * 9 * z, y - (10 + pt * 26) * z, 2.5 * z, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (s.type === 'bleed') {
      const bt = (time * 2.4) % 1;
      ctx.fillStyle = `rgba(220, 48, 42, ${1 - bt})`;
      ctx.beginPath();
      ctx.arc(x + 4 * z, y - (16 - bt * 15) * z, 2.1 * z, 0, Math.PI * 2);
      ctx.fill();
    } else if (s.type === 'regen') {
      const rt = (time * 1.9) % 1;
      ctx.fillStyle = `rgba(104, 240, 168, ${1 - rt})`;
      ctx.beginPath();
      ctx.arc(x - 6 * z, y - (6 + rt * 28) * z, 2.3 * z, 0, Math.PI * 2);
      ctx.fill();
    } else if (s.type === 'stun') {
      ctx.fillStyle = '#ffe066';
      for (let i = 0; i < 3; i++) {
        const a = time * 6 + (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 9 * z, y - 41 * z + Math.sin(a) * 3 * z, 2.1 * z, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (s.type === 'fear') {
      ctx.strokeStyle = `rgba(168, 92, 232, ${0.45 + Math.sin(time * 9) * 0.2})`;
      ctx.lineWidth = 1.6 * z;
      ctx.beginPath();
      ctx.arc(x, y - 28 * z, 11 * z, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ============================================================
// 14 Unikalnych, bogato animowanych sylwetek wrogów + deathAnim
// ============================================================
export function drawEnemySprite(
  ctx: CanvasRenderingContext2D,
  kind: EnemyKind,
  x: number,
  y: number,
  z: number,
  time: number,
  opts: {
    facing?: number;
    animTime: number;
    attackAnim: number;
    hurtFlash: boolean;
    moving: boolean;
    deathAnim?: number;
    statuses?: ActiveStatus[];
  },
): void {
  const death = opts.deathAnim ?? 0;
  const isSpirit =
    kind === 'rusalka' || kind === 'poludnica' || kind === 'leszy' || kind === 'zlowieslaw' || kind === 'morski_duch' || kind === 'draugr' || kind === 'bies';

  ctx.save();
  // Animacja śmierci: fizyczni padają na ziemię, duchy unoszą się i rozpadają w mgłę
  if (death > 0) {
    ctx.globalAlpha = Math.max(0, 1 - death);
    if (isSpirit) {
      ctx.translate(x, y - death * 24 * z);
      ctx.scale(1 + death * 0.28, Math.max(0.3, 1 - death * 0.2));
      ctx.translate(-x, -y);
    } else {
      ctx.translate(x, y);
      ctx.rotate(death * Math.PI * 0.48);
      ctx.translate(-x, -y);
    }
  }

  const bob = opts.moving ? Math.abs(Math.sin(opts.animTime * 10.5)) * 3.5 * z : Math.sin(time * 2.8 + x * 0.05) * 1.2 * z;
  const flash = opts.hurtFlash;
  const faceLeft = opts.facing !== undefined && Math.cos(opts.facing) < -0.2;

  if (kind === 'wolf' || kind === 'boar') {
    ctx.save();
    if (faceLeft) {
      ctx.translate(x, 0);
      ctx.scale(-1, 1);
      ctx.translate(-x, 0);
    }
    const gallop = opts.moving ? Math.sin(opts.animTime * 15) * 4.5 * z : 0;
    // Cień
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(x, y + 1 * z, 16 * z, 5.5 * z, 0, 0, Math.PI * 2);
    ctx.fill();
    // 4 łapy w galopie
    ctx.strokeStyle = kind === 'wolf' ? '#403d3a' : '#2e221b';
    ctx.lineWidth = 2.8 * z;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 9 * z, y - 8 * z - bob);
    ctx.lineTo(x - 10 * z - gallop, y + 1 * z);
    ctx.moveTo(x - 5 * z, y - 8 * z - bob);
    ctx.lineTo(x - 4 * z + gallop, y + 1 * z);
    ctx.moveTo(x + 6 * z, y - 8 * z - bob);
    ctx.lineTo(x + 6 * z + gallop, y + 1 * z);
    ctx.moveTo(x + 10 * z, y - 8 * z - bob);
    ctx.lineTo(x + 11 * z - gallop, y + 1 * z);
    ctx.stroke();

    // Ogon
    if (kind === 'wolf') {
      const wag = Math.sin(time * 7) * 3 * z;
      ctx.strokeStyle = '#4a4744';
      ctx.lineWidth = 3.2 * z;
      ctx.beginPath();
      ctx.moveTo(x - 13 * z, y - 12 * z - bob);
      ctx.quadraticCurveTo(x - 20 * z, y - 16 * z + wag - bob, x - 23 * z, y - 10 * z + wag - bob);
      ctx.stroke();
    }

    // Tułów
    ctx.fillStyle = flash ? '#fff' : kind === 'wolf' ? '#63605b' : '#523b2e';
    ctx.beginPath();
    ctx.ellipse(x, y - 12 * z - bob, (kind === 'boar' ? 16 : 15) * z, (kind === 'boar' ? 9.5 : 7.5) * z, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1f1a17';
    ctx.lineWidth = 1.1 * z;
    ctx.stroke();

    // Głowa i detale
    ctx.beginPath();
    ctx.ellipse(x + 13 * z, y - 15 * z - bob, 7.2 * z, 5.5 * z, 0.15, 0, Math.PI * 2);
    ctx.fill();
    if (kind === 'wolf') {
      // Wydłużony pysk + uszy + bursztynowe ślepia
      ctx.beginPath();
      ctx.moveTo(x + 17 * z, y - 16 * z - bob);
      ctx.lineTo(x + 24 * z, y - 13.5 * z - bob);
      ctx.lineTo(x + 17 * z, y - 11.5 * z - bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3d3a36';
      ctx.beginPath();
      ctx.moveTo(x + 10 * z, y - 19 * z - bob);
      ctx.lineTo(x + 11.5 * z, y - 25 * z - bob);
      ctx.lineTo(x + 14 * z, y - 19 * z - bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffbe47';
      ctx.fillRect(x + 14 * z, y - 17 * z - bob, 2.4 * z, 2 * z);
    } else {
      // Białe szable dzika i szczecina
      ctx.fillStyle = '#e8dfc5';
      ctx.beginPath();
      ctx.moveTo(x + 18 * z, y - 13 * z - bob);
      ctx.quadraticCurveTo(x + 24 * z, y - 14 * z - bob, x + 23 * z, y - 19 * z - bob);
      ctx.stroke();
      ctx.fillStyle = '#ff6b4a';
      ctx.fillRect(x + 14.5 * z, y - 17 * z - bob, 2.2 * z, 2.2 * z);
    }
    ctx.restore();
  } else if (kind === 'leszy') {
    drawHumanoid(ctx, x, y - bob, z * 1.06, '#2b4726', '#9be0a8', {
      ...opts,
      spirit: true,
      furCollar: true,
      beard: true,
      weaponKind: 'staff',
      time,
    });
    // Monumentalne rozłożyste poroże z liśćmi
    ctx.strokeStyle = '#6e4e2d';
    ctx.lineWidth = 3 * z;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 4 * z, y - 36 * z - bob);
    ctx.quadraticCurveTo(x - 14 * z, y - 46 * z - bob, x - 20 * z, y - 56 * z - bob);
    ctx.moveTo(x - 13 * z, y - 47 * z - bob);
    ctx.lineTo(x - 10 * z, y - 55 * z - bob);
    ctx.moveTo(x + 4 * z, y - 36 * z - bob);
    ctx.quadraticCurveTo(x + 14 * z, y - 46 * z - bob, x + 20 * z, y - 56 * z - bob);
    ctx.moveTo(x + 13 * z, y - 47 * z - bob);
    ctx.lineTo(x + 10 * z, y - 55 * z - bob);
    ctx.stroke();
    ctx.fillStyle = '#73b856';
    ctx.beginPath();
    ctx.arc(x - 19 * z, y - 55 * z - bob, 3.2 * z, 0, Math.PI * 2);
    ctx.arc(x + 19 * z, y - 55 * z - bob, 3.2 * z, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'strzyga') {
    // Rozłożyste poszarpane skrzydła
    const flap = Math.sin(time * 9 + opts.animTime * 4) * 7 * z;
    ctx.fillStyle = '#2e1017';
    ctx.beginPath();
    ctx.moveTo(x, y - 22 * z - bob);
    ctx.lineTo(x - 24 * z, y - 32 * z - flap - bob);
    ctx.lineTo(x - 17 * z, y - 14 * z - bob);
    ctx.closePath();
    ctx.moveTo(x, y - 22 * z - bob);
    ctx.lineTo(x + 24 * z, y - 32 * z - flap - bob);
    ctx.lineTo(x + 17 * z, y - 14 * z - bob);
    ctx.closePath();
    ctx.fill();
    drawHumanoid(ctx, x, y - bob, z, '#591c26', '#ff705c', { ...opts, spirit: true, braids: true, time });
    // Płonące czerwone oczy
    ctx.fillStyle = '#ff5247';
    ctx.fillRect(x - 2.6 * z, y - 32 * z - bob, 1.8 * z, 1.8 * z);
    ctx.fillRect(x + 1.2 * z, y - 32 * z - bob, 1.8 * z, 1.8 * z);
  } else if (kind === 'bies') {
    // Demon cienia z rogami i żarem
    drawHumanoid(ctx, x, y - bob, z * 1.08, '#3d151c', '#ff7d38', { ...opts, spirit: true, furCollar: true, weaponKind: 'axe', time });
    ctx.strokeStyle = '#1f1614';
    ctx.lineWidth = 3.6 * z;
    ctx.beginPath();
    ctx.moveTo(x - 4 * z, y - 36 * z - bob);
    ctx.quadraticCurveTo(x - 14 * z, y - 42 * z - bob, x - 11 * z, y - 50 * z - bob);
    ctx.moveTo(x + 4 * z, y - 36 * z - bob);
    ctx.quadraticCurveTo(x + 14 * z, y - 42 * z - bob, x + 11 * z, y - 50 * z - bob);
    ctx.stroke();
  } else if (kind === 'zlowieslaw') {
    // Król-żerca Nawii + wirujące ogniki i korona
    const hover = Math.sin(time * 2.5) * 4 * z;
    for (let i = 0; i < 3; i++) {
      const a = time * 2.8 + (i * Math.PI * 2) / 3;
      ctx.fillStyle = '#66ffe0';
      ctx.shadowColor = '#66ffe0';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 19 * z, y - 20 * z + Math.sin(a) * 7 * z + hover, 2.8 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    drawHumanoid(ctx, x, y - 3 * z + hover, z * 1.06, '#261730', '#66ffe0', {
      ...opts,
      spirit: true,
      hood: true,
      weaponKind: 'staff',
      time,
    });
    // Korona z kości
    ctx.fillStyle = '#e0d6be';
    ctx.beginPath();
    ctx.moveTo(x - 6 * z, y - 39 * z + hover);
    ctx.lineTo(x - 4 * z, y - 47 * z + hover);
    ctx.lineTo(x, y - 41 * z + hover);
    ctx.lineTo(x + 4 * z, y - 47 * z + hover);
    ctx.lineTo(x + 6 * z, y - 39 * z + hover);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'morski_duch') {
    // Morski Car: wir fal pod stopami, bursztynowa korona, trójząb
    const hover = Math.sin(time * 2.8) * 3 * z;
    ctx.strokeStyle = 'rgba(130, 232, 248, 0.7)';
    ctx.lineWidth = 2.2 * z;
    ctx.beginPath();
    ctx.ellipse(x, y, 18 * z + Math.sin(time * 4) * 3 * z, 8 * z, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawHumanoid(ctx, x, y - 2 * z + hover, z * 1.05, '#195069', '#ffbe47', {
      ...opts,
      spirit: true,
      furCollar: true,
      beard: true,
      weaponKind: 'spear',
      time,
    });
    ctx.fillStyle = '#ffbe47';
    ctx.shadowColor = '#ffbe47';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(x - 6 * z, y - 37 * z + hover);
    ctx.lineTo(x - 3 * z, y - 46 * z + hover);
    ctx.lineTo(x, y - 40 * z + hover);
    ctx.lineTo(x + 3 * z, y - 47 * z + hover);
    ctx.lineTo(x + 6 * z, y - 37 * z + hover);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  } else if (kind === 'rusalka' || kind === 'poludnica') {
    const hover = Math.sin(time * 3.1 + x * 0.1) * 4 * z;
    const isRus = kind === 'rusalka';
    drawHumanoid(ctx, x, y - 4 * z + hover, z, isRus ? '#49b2c2' : '#e6dcc0', isRus ? '#b8faff' : '#ffd875', {
      ...opts,
      spirit: true,
      braids: true,
      wreath: true,
      weaponKind: isRus ? undefined : 'dagger',
      time,
    });
  } else if (kind === 'draugr') {
    drawHumanoid(ctx, x, y - bob, z, '#363f3f', '#7de8e0', {
      ...opts,
      spirit: true,
      helmet: true,
      hasShield: true,
      weaponKind: 'sword',
      time,
    });
  } else if (kind === 'utopiec') {
    drawHumanoid(ctx, x, y - bob, z, '#2c5448', '#8ad1b8', { ...opts, time });
  } else {
    drawHumanoid(ctx, x, y - bob, z, kind === 'shaman' ? '#3d2a42' : '#572f24', '#e04f43', {
      ...opts,
      hood: kind === 'bandit_archer' || kind === 'shaman',
      furCollar: kind === 'bandit',
      weaponKind: kind === 'bandit_archer' ? 'bow' : kind === 'shaman' ? 'staff' : 'axe',
      time,
    });
  }

  ctx.restore();
}

function shadeHex(hex: string, delta: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, parseInt(clean.slice(0, 2), 16) + delta));
  const g = Math.max(0, Math.min(255, parseInt(clean.slice(2, 4), 16) + delta));
  const b = Math.max(0, Math.min(255, parseInt(clean.slice(4, 6), 16) + delta));
  return `rgb(${r},${g},${b})`;
}

// Esqueletos procedurais dos 10 novos chefes e anatomia extra dos níveis de evolução.
// Coordenadas locais: origem nos pés, x positivo = frente do chefe.

import type { TitanBrain } from './brain';
import type { Rig } from './defs';

export interface PoseState {
  bob: number;
  lean: number;
  crouch: number;
  /** braço de ataque: -1 recolhido atrás/acima, 1 golpe estendido */
  swing: number;
  raise: number;
  mouth: number;
  walk: number;
  moving: number;
  spread: number;
  fall: number;
  shake: number;
  time: number;
}

const ease = (t: number) => t * t * (3 - 2 * t);

/** Traduz o estado da IA em parâmetros de animação (preparação, golpe, recuperação, reações). */
export function poseFor(b: TitanBrain): PoseState {
  const t = b.time;
  const k = b.progress;
  const moving = b.state === 'walk' ? 0.7 : b.state === 'run' ? 1 : b.state === 'chase' ? 1.35 : 0;
  const p: PoseState = {
    bob: moving ? -Math.abs(Math.sin(b.walkPhase)) * 6 * moving : Math.sin(t * 2.2) * 3,
    lean: moving > 0.8 ? 0.14 * moving : moving ? 0.05 : 0,
    crouch: 0, swing: 0, raise: moving ? Math.sin(b.walkPhase) * 0.25 : Math.sin(t * 1.7) * 0.08,
    mouth: 0.15 + Math.max(0, Math.sin(t * 1.3)) * 0.15, walk: b.walkPhase, moving, spread: 0.4 + Math.sin(t * 2) * 0.12, fall: 0, shake: 0, time: t,
  };
  if (b.state === 'observe') {
    p.lean = Math.sin(t * 2.4) * 0.09;
    p.bob = Math.sin(t * 1.4) * 4;
  }
  const a = b.attack;
  if (a && (b.state === 'windup' || b.state === 'active' || b.state === 'recover')) {
    const wind = b.state === 'windup' ? ease(k) : b.state === 'active' ? 1 : 1 - ease(k);
    const hit = b.state === 'active' ? Math.min(1, k * 4) : b.state === 'recover' ? 1 - ease(k) : 0;
    const charge = wind * (1 - hit);
    p.shake = b.state === 'windup' ? Math.sin(t * 60) * 2 * k : 0;
    switch (a.pose) {
      case 'punch': p.swing = -charge + hit * 1.2; p.lean = -0.18 * charge + 0.26 * hit; break;
      case 'claw': p.swing = -charge * 0.8 + hit; p.raise = charge * 0.7 - hit * 0.4; p.lean = 0.18 * hit; break;
      case 'slam': p.raise = charge * 1.25 - hit; p.lean = -0.16 * charge + 0.3 * hit; p.crouch = hit * 0.18; p.swing = hit * 0.7; break;
      case 'bite': p.mouth = charge + hit * 0.1; p.lean = -0.2 * charge + 0.34 * hit; break;
      case 'kick': p.lean = -0.22 * hit; p.swing = -0.4 * charge; p.crouch = 0.08 * charge; break;
      case 'tail': case 'spin': p.lean = -0.2 * charge + 0.3 * hit; p.spread = 0.4 + charge * 0.8 - hit * 0.3; p.swing = hit; break;
      case 'charge': p.crouch = 0.22 * charge; p.lean = -0.1 * charge + 0.42 * hit; p.moving = hit * 1.4; p.walk = t * 22; break;
      case 'grab': p.raise = charge * 0.6; p.swing = -charge * 0.3 + hit; p.spread = charge; break;
      case 'leap': p.crouch = b.state === 'windup' ? 0.3 * k : 0; p.raise = b.state === 'active' ? 1 - k : 0; p.spread = 1; break;
      case 'throw': p.raise = charge * 1.3 + hit * 0.2; p.swing = hit; p.lean = -0.2 * charge + 0.22 * hit; break;
      case 'shoot': p.mouth = wind; p.lean = -0.16 * charge + 0.12 * hit; p.raise = wind * 0.5; break;
      case 'beam': p.mouth = wind; p.lean = 0.1 * wind; p.raise = wind * 0.35; p.spread = 0.4 + wind * 0.6; break;
      case 'roar': p.mouth = wind; p.raise = wind * 1.1; p.lean = -0.14 * wind; p.spread = 0.4 + wind * 0.6; break;
      case 'cast': p.raise = wind; p.spread = 0.4 + wind * 0.5; p.bob -= wind * 6; break;
      case 'burrow': p.crouch = wind * 0.5; break;
      case 'blink': p.crouch = charge * 0.2; p.swing = hit; break;
    }
  }
  if (b.state === 'transform') {
    p.mouth = 1;
    p.raise = Math.sin(Math.PI * k) * 1.2;
    p.spread = 1;
    p.shake = Math.sin(t * 70) * 5 * (1 - k);
    p.lean = -0.2 * Math.sin(Math.PI * k);
  } else if (b.state === 'stagger') {
    p.lean = -0.24 + Math.sin(t * 9) * 0.1;
    p.raise = -0.3;
    p.mouth = 0.7;
  } else if (b.state === 'down') {
    p.fall = Math.min(1, k * 4);
  } else if (b.state === 'getup') {
    p.fall = 1 - ease(k);
    p.crouch = (1 - k) * 0.2;
  }
  if (b.hurtT > 0) {
    p.lean -= b.hurtT * 0.45;
    p.shake += Math.sin(t * 90) * 3;
  }
  return p;
}

// ---------------- primitivas com volume ----------------

type Ctx = CanvasRenderingContext2D;
const INK = 'rgba(8,4,8,0.85)';

/** ruído estável por índice: a textura não "ferve" entre quadros */
const hash = (i: number) => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** massa de carne/osso com contorno irregular, poros, dobras e luz de recorte */
function blob(c: Ctx, x: number, y: number, rx: number, ry: number, base: string, light: string, rot = 0) {
  rx = Math.max(1, rx);
  ry = Math.max(1, ry);
  const g = c.createRadialGradient(x - rx * 0.35, y - ry * 0.45, Math.min(rx, ry) * 0.1, x, y, Math.max(rx, ry) * 1.15);
  g.addColorStop(0, light);
  g.addColorStop(0.5, base);
  g.addColorStop(1, '#0c070a');
  const seed = Math.round(rx * 7 + ry * 3);
  const n = rx > 14 ? 22 : 12;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const m = 0.9 + hash(seed + i) * 0.2;
    c.lineTo(Math.cos(a) * rx * m, Math.sin(a) * ry * m);
  }
  c.closePath();
  c.restore();
  c.fillStyle = g;
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.lineJoin = 'round';
  c.fill();
  c.stroke();
  if (rx < 10) return;
  c.save();
  c.clip();
  for (let i = 0; i < 16; i++) {
    const px = x + (hash(seed + i * 3) - 0.5) * rx * 1.7;
    const py = y + (hash(seed + i * 5) - 0.5) * ry * 1.7;
    const s = 1.5 + hash(seed + i * 7) * rx * 0.09;
    c.fillStyle = 'rgba(0,0,0,0.28)';
    c.beginPath();
    c.ellipse(px, py, s, s * 0.7, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(255,235,210,0.13)';
    c.fillRect(px - s * 0.6, py + s * 0.6, s * 1.2, 1.2);
  }
  c.strokeStyle = 'rgba(0,0,0,0.38)';
  c.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    const py = y - ry * 0.5 + i * ry * 0.34;
    c.beginPath();
    c.moveTo(x - rx, py + hash(seed + i) * 8);
    c.quadraticCurveTo(x, py + ry * 0.24, x + rx, py - hash(seed + i * 9) * 8);
    c.stroke();
  }
  c.strokeStyle = 'rgba(255,210,180,0.3)';
  c.lineWidth = 3;
  c.beginPath();
  c.ellipse(x, y, rx * 0.9, ry * 0.9, rot, Math.PI * 1.05, Math.PI * 1.6);
  c.stroke();
  c.restore();
}

/** membro em dois segmentos: músculo afilado, tendões e articulação saliente */
function limb(c: Ctx, x1: number, y1: number, x2: number, y2: number, bend: number, w: number, base: string, light: string) {
  const mx = (x1 + x2) / 2 - (y2 - y1) * bend;
  const my = (y1 + y2) / 2 + (x2 - x1) * bend;
  const seg = (ax: number, ay: number, bx: number, by: number, w0: number, belly: number, w1: number) => {
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    const px = ax + (bx - ax) * 0.38;
    const py = ay + (by - ay) * 0.38;
    c.beginPath();
    c.moveTo(ax + nx * w0, ay + ny * w0);
    c.quadraticCurveTo(px + nx * belly, py + ny * belly, bx + nx * w1, by + ny * w1);
    c.arc(bx, by, w1, Math.atan2(ny, nx), Math.atan2(-ny, -nx), true);
    c.quadraticCurveTo(px - nx * belly, py - ny * belly, ax - nx * w0, ay - ny * w0);
    c.arc(ax, ay, w0, Math.atan2(-ny, -nx), Math.atan2(ny, nx), true);
    c.closePath();
    const g = c.createLinearGradient(px - nx * belly, py - ny * belly, px + nx * belly, py + ny * belly);
    const lit = nx + ny < 0;
    g.addColorStop(0, lit ? '#0c070a' : light);
    g.addColorStop(0.35, base);
    g.addColorStop(0.65, base);
    g.addColorStop(1, lit ? light : '#0c070a');
    c.fillStyle = g;
    c.strokeStyle = INK;
    c.lineWidth = 2.5;
    c.fill();
    c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.34)';
    c.lineWidth = 1.5;
    for (const o of [-0.35, 0.25]) {
      c.beginPath();
      c.moveTo(ax + nx * w0 * o, ay + ny * w0 * o);
      c.quadraticCurveTo(px + nx * belly * o * 1.6, py + ny * belly * o * 1.6, bx + nx * w1 * o, by + ny * w1 * o);
      c.stroke();
    }
  };
  seg(x1, y1, mx, my, w * 0.46, w * 0.72, w * 0.27);
  seg(mx, my, x2, y2, w * 0.3, w * 0.62, w * 0.24);
  c.fillStyle = base;
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(mx, my, w * 0.3, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = light;
  c.beginPath();
  c.arc(mx - w * 0.08, my - w * 0.09, w * 0.11, 0, Math.PI * 2);
  c.fill();
}

function spike(c: Ctx, x: number, y: number, ang: number, len: number, w: number, color: string) {
  const ux = Math.cos(ang);
  const uy = Math.sin(ang);
  c.fillStyle = color;
  c.strokeStyle = INK;
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(x - uy * w, y + ux * w);
  c.quadraticCurveTo(x + ux * len * 0.6 - uy * w * 0.5, y + uy * len * 0.6 + ux * w * 0.5, x + ux * len, y + uy * len);
  c.lineTo(x + uy * w, y - ux * w);
  c.closePath();
  c.fill();
  c.stroke();
  if (len > 14) {
    c.strokeStyle = 'rgba(0,0,0,0.3)';
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + ux * len * 0.82, y + uy * len * 0.82);
    c.stroke();
  }
}

function claws(c: Ctx, x: number, y: number, ang: number, size: number, color: string) {
  for (const o of [-0.45, 0, 0.45]) spike(c, x, y, ang + o, size, size * 0.18, color);
}

function glow(c: Ctx, x: number, y: number, r: number, color: string, alpha = 1) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = alpha;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}

function maw(c: Ctx, x: number, y: number, w: number, open: number, tooth: string) {
  const h = 3 + open * w * 0.75;
  c.fillStyle = '#1a0306';
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  c.fill();
  const n = 6;
  for (let i = 0; i < n; i++) {
    const tx = x - w * 0.8 + (i / (n - 1)) * w * 1.6;
    const e = Math.sqrt(Math.max(0, 1 - ((tx - x) / w) ** 2)) * h;
    spike(c, tx, y - e, Math.PI / 2, h * 0.55 + 3, w * 0.08, tooth);
    spike(c, tx + 3, y + e, -Math.PI / 2, h * 0.45 + 2, w * 0.07, tooth);
  }
}

interface Pal {
  skin: string;
  light: string;
  dark: string;
  bone: string;
  eye: string;
}

const PALS: Record<Exclude<Rig, 'sprite'>, Pal> = {
  costelas: { skin: '#5b4638', light: '#a58a70', dark: '#2a1d18', bone: '#e7d8b8', eye: '#ffb347' },
  aranha: { skin: '#2c2040', light: '#6d5494', dark: '#140d20', bone: '#cbb8e6', eye: '#ff4d6d' },
  carrasco: { skin: '#3b3844', light: '#8d879b', dark: '#17151d', bone: '#d8d4e0', eye: '#c4a1ff' },
  devorador: { skin: '#77423f', light: '#c27c6c', dark: '#331518', bone: '#f0e2bd', eye: '#b6f23a' },
  anjo: { skin: '#a79c94', light: '#efe6da', dark: '#4a4149', bone: '#fff3d0', eye: '#ffd54a' },
  espinhos: { skin: '#2f4228', light: '#6f8c4e', dark: '#152013', bone: '#c9b37c', eye: '#8dff6a' },
  sempele: { skin: '#8d2528', light: '#dd6a5c', dark: '#3d0b0f', bone: '#eadbc4', eye: '#ffe066' },
  parasita: { skin: '#7a3560', light: '#d37aa9', dark: '#2e0f24', bone: '#f4d9e6', eye: '#a8ff60' },
  observador: { skin: '#1f3440', light: '#4f7f8d', dark: '#0a151b', bone: '#cfeff2', eye: '#4ff3ff' },
  ruina: { skin: '#3a2a33', light: '#8a6670', dark: '#160c12', bone: '#e9c9a0', eye: '#ff5470' },
};

const RED: Pal = { skin: '#6d0f18', light: '#d8343c', dark: '#1d0206', bone: '#ffb8a0', eye: '#fff1a8' };

export interface RigDraw {
  rig: Rig;
  r: number;
  tier: number;
  pose: PoseState;
  color: string;
}

export function drawRig(c: Ctx, o: RigDraw) {
  if (o.rig === 'sprite') return;
  const { r, tier, pose: p } = o;
  const P = o.tier === 4 ? { ...RED, bone: o.rig === 'anjo' ? '#ff8a7a' : RED.bone } : PALS[o.rig];
  const t = p.time;
  const leg = (i: number) => Math.sin(p.walk + i * Math.PI) * p.moving;
  const lift = (i: number) => Math.max(0, Math.cos(p.walk + i * Math.PI)) * p.moving * r * 0.18;
  const eye = (x: number, y: number, s: number) => {
    glow(c, x, y, s * 3.2, P.eye, 0.75);
    c.fillStyle = P.eye;
    c.beginPath();
    c.ellipse(x, y, s, s * 0.75, 0, 0, Math.PI * 2);
    c.fill();
  };
  const hand = (x: number, y: number, size: number, ang = 0.6) => {
    blob(c, x, y, size, size * 0.85, P.skin, P.light);
    claws(c, x + size * 0.6, y + size * 0.3, ang, size * 0.9, P.bone);
  };

  switch (o.rig) {
    case 'costelas': {
      const hip = -r * 1.05 * (1 - p.crouch);
      for (const i of [0, 1]) limb(c, (i ? 0.3 : -0.3) * r, hip, (i ? 0.45 : -0.45) * r + leg(i) * r * 0.4, -lift(i), i ? -0.18 : 0.18, r * 0.3, P.skin, P.light);
      const sy = hip - r * 1.15;
      // braço de trás
      limb(c, -r * 0.55, sy, -r * 1.25 + p.swing * r * 0.5, -r * 0.35 - p.raise * r * 2.1, 0.22, r * 0.36, P.dark, P.skin);
      hand(-r * 1.25 + p.swing * r * 0.5, -r * 0.35 - p.raise * r * 2.1, r * 0.3);
      blob(c, 0, hip - r * 0.6, r * 0.78, r * 0.85, P.dark, P.skin);
      glow(c, r * 0.08, hip - r * 0.62, r * 0.55, '#ff6a2a', 0.75 + Math.sin(t * 5) * 0.2);
      c.strokeStyle = P.bone;
      c.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const y = hip - r * 1.18 + i * r * 0.26;
        c.lineWidth = r * 0.085;
        for (const d of [-1, 1]) {
          c.beginPath();
          c.moveTo(0, y);
          c.quadraticCurveTo(d * r * (0.95 - i * 0.07), y - r * 0.12, d * r * 0.24, y + r * 0.2);
          c.stroke();
        }
      }
      // cabeça deformada
      const hx = r * 0.32 + p.lean * r;
      const hy = sy - r * 0.55;
      blob(c, hx, hy, r * 0.46, r * 0.4, P.bone, '#fff6e0', 0.3);
      blob(c, hx - r * 0.25, hy - r * 0.18, r * 0.22, r * 0.2, P.bone, '#fff6e0');
      eye(hx + r * 0.18, hy - r * 0.04, r * 0.07);
      eye(hx - r * 0.08, hy - r * 0.1, r * 0.045);
      maw(c, hx + r * 0.1, hy + r * 0.24, r * 0.26, p.mouth * 0.6, P.bone);
      // braço desproporcional da frente
      const ax = r * 1.15 + p.swing * r * 1.0;
      const ay = -r * 0.3 - p.raise * r * 2.3 + Math.max(0, p.swing) * r * 0.1;
      limb(c, r * 0.6, sy, ax, ay, -0.2, r * 0.52, P.skin, P.light);
      hand(ax, ay, r * 0.5);
      break;
    }
    case 'aranha': {
      const by = -r * 0.95 * (1 - p.crouch * 0.6) + Math.sin(t * 3) * 2;
      const drawLeg = (i: number, front: boolean) => {
        const d = i < 2 ? 1 : -1;
        const spreadX = d * r * (1.25 + (i % 2) * 0.55);
        const ph = p.walk * 1.7 + i * 1.6 + (front ? 0 : Math.PI);
        const fx = spreadX + Math.sin(ph) * r * 0.3 * p.moving;
        let fy = (front ? r * 0.22 : -r * 0.3) - Math.max(0, Math.cos(ph)) * r * 0.45 * p.moving;
        if (i === 0 && front) fy -= Math.max(0, p.raise) * r * 1.4;
        limb(c, d * r * 0.3, by, fx + (i === 0 ? p.swing * r * 0.5 : 0), fy, -d * 0.42, r * 0.16, front ? P.skin : P.dark, front ? P.light : P.skin);
        spike(c, fx, fy, Math.PI / 2 - d * 0.3, r * 0.22, r * 0.05, P.bone);
      };
      for (let i = 0; i < 4; i++) drawLeg(i, false);
      blob(c, -r * 0.7, by - r * 0.22, r * 0.82, r * 0.66, P.skin, P.light, -0.25);
      glow(c, -r * 0.75, by - r * 0.35, r * 0.5, '#b026ff', 0.55);
      blob(c, r * 0.22, by, r * 0.55, r * 0.46, P.skin, P.light);
      for (let i = 0; i < 4; i++) drawLeg(i, true);
      const hx = r * 0.78 + p.lean * r * 0.8;
      blob(c, hx, by + r * 0.05, r * 0.36, r * 0.32, P.dark, P.light);
      for (let i = 0; i < 6; i++) eye(hx + (i % 3) * r * 0.11 - r * 0.02, by - r * 0.12 + Math.floor(i / 3) * r * 0.12, r * 0.04);
      for (const d of [-1, 1]) spike(c, hx + r * 0.18, by + r * 0.22 + d * r * 0.05, 1.1 - d * (0.25 + p.mouth * 0.5), r * 0.42, r * 0.07, P.bone);
      break;
    }
    case 'carrasco': {
      const hip = -r * 2.0 * (1 - p.crouch);
      for (const i of [0, 1]) limb(c, (i ? 0.18 : -0.18) * r, hip, (i ? 0.45 : -0.45) * r + leg(i) * r * 0.7, -lift(i), i ? -0.12 : 0.15, r * 0.24, P.dark, P.skin);
      const sy = hip - r * 1.35;
      limb(c, -r * 0.4, sy, -r * 0.95 + p.swing * r * 0.9, -r * 0.9 - p.raise * r * 2.6, 0.26, r * 0.22, P.dark, P.skin);
      // manto em farrapos
      c.fillStyle = P.dark;
      c.beginPath();
      c.moveTo(-r * 0.55, sy - r * 0.1);
      for (let i = 0; i <= 6; i++) c.lineTo(-r * 0.8 + i * r * 0.24, hip + r * (i % 2 ? 0.95 : 0.45) + Math.sin(t * 3 + i) * 4);
      c.lineTo(r * 0.5, sy - r * 0.1);
      c.fill();
      blob(c, 0, sy + r * 0.6, r * 0.52, r * 0.82, P.skin, P.light, p.lean * 0.5);
      const hx = r * 0.18 + p.lean * r * 1.4;
      blob(c, hx, sy - r * 0.58, r * 0.3, r * 0.45, P.bone, '#ffffff', 0.15);
      c.strokeStyle = '#2a1830';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(hx + r * 0.08, sy - r * 0.95);
      c.lineTo(hx - r * 0.03, sy - r * 0.62);
      c.lineTo(hx + r * 0.1, sy - r * 0.25);
      c.stroke();
      if (p.mouth > 0.6) glow(c, hx + r * 0.05, sy - r * 0.6, r * 0.6, P.eye, p.mouth - 0.3);
      const ax = r * 1.15 + p.swing * r * 1.5;
      const ay = -r * 0.55 - p.raise * r * 2.8;
      limb(c, r * 0.42, sy, ax, ay, -0.24, r * 0.27, P.skin, P.light);
      blob(c, ax, ay, r * 0.2, r * 0.2, P.skin, P.light);
      for (const [a, l] of [[0.2, 1.15], [0.7, 0.95], [1.15, 0.8]]) spike(c, ax, ay, a - p.raise, r * l, r * 0.08, P.bone);
      break;
    }
    case 'devorador': {
      const by = -r * 0.95 * (1 - p.crouch);
      for (const i of [0, 1]) limb(c, (i ? 0.45 : -0.5) * r, by + r * 0.4, (i ? 0.6 : -0.65) * r + leg(i) * r * 0.35, -lift(i), 0.1, r * 0.36, P.dark, P.skin);
      limb(c, -r * 0.7, by - r * 0.2, -r * 1.25, -r * 0.25 - p.raise * r * 1.4, 0.3, r * 0.3, P.dark, P.skin);
      blob(c, -r * 0.15, by, r * 1.02 + Math.sin(t * 3) * 3, r * 0.9, P.skin, P.light);
      for (let i = 0; i < 6; i++) blob(c, -r * 0.8 + ((i * 37) % 17) * r * 0.07, by - r * 0.45 + ((i * 23) % 11) * r * 0.08, r * 0.11, r * 0.1, P.dark, P.light);
      // mandíbula gigantesca
      const hx = r * 0.55 + p.lean * r;
      const hy = by - r * 0.15;
      const open = 0.18 + p.mouth * 0.82;
      blob(c, hx, hy - r * 0.32 - open * r * 0.3, r * 0.62, r * 0.34, P.skin, P.light, -open * 0.3);
      glow(c, hx + r * 0.1, hy + r * 0.05, r * 0.7, '#8ee000', 0.3 + p.mouth * 0.5);
      maw(c, hx + r * 0.08, hy + r * 0.05, r * 0.56, open * 0.85, P.bone);
      blob(c, hx, hy + r * 0.42 + open * r * 0.22, r * 0.58, r * 0.24, P.skin, P.light, open * 0.25);
      for (const [ex, s] of [[0.15, 0.08], [0.42, 0.06], [-0.18, 0.05]]) eye(hx + ex * r, hy - r * 0.45 - open * r * 0.32, r * s);
      const ax = r * 1.15 + p.swing * r * 0.8;
      const ay = -r * 0.2 - p.raise * r * 1.5;
      limb(c, r * 0.25, by + r * 0.3, ax, ay, -0.3, r * 0.34, P.skin, P.light);
      hand(ax, ay, r * 0.27);
      break;
    }
    case 'anjo': {
      const by = -r * 2.0 + Math.sin(t * 2.6) * 6;
      const flap = Math.sin(t * (p.moving ? 8 : 4)) * 0.22 + p.spread * 0.6;
      for (const d of [-1, 1]) {
        for (let f = 0; f < 7; f++) {
          if (d > 0 && f === 3) continue; // asa danificada
          const a = -Math.PI / 2 + d * (0.55 + f * 0.24 - flap * 0.6) + (d > 0 ? p.swing * 0.5 : 0);
          spike(c, d * r * 0.35, by - r * 0.3, a, r * (2.3 - f * 0.2) * (d > 0 ? 0.85 : 1), r * 0.17, f % 2 ? P.dark : P.skin);
        }
        limb(c, d * r * 0.3, by - r * 0.35, d * r * 1.6, by - r * 1.3 + flap * r, d * -0.15, r * 0.12, P.dark, P.skin);
      }
      for (const i of [0, 1]) limb(c, (i ? 0.15 : -0.15) * r, by + r * 0.55, (i ? 0.3 : -0.4) * r, by + r * 1.65 + Math.sin(t * 2 + i) * 5, i ? -0.2 : 0.2, r * 0.18, P.dark, P.skin);
      for (const [d, dy, l] of [[-1, 0.1, 1], [1, 0.45, 0.9]]) {
        limb(c, d * r * 0.3, by + r * dy - r * 0.2, d * r * (1.0 + l * 0.2) + p.swing * r * 0.6, by + r * (dy + 0.5) - p.raise * r * 1.3, d * 0.3, r * 0.13, P.skin, P.light);
      }
      blob(c, 0, by + r * 0.1, r * 0.46, r * 0.75, P.skin, P.light, p.lean);
      glow(c, 0, by, r * 0.6, '#ffd54a', 0.45 + p.mouth * 0.4);
      const hx = r * 0.12 + p.lean * r;
      blob(c, hx, by - r * 0.85, r * 0.3, r * 0.36, P.skin, P.light, 0.25);
      eye(hx + r * 0.1, by - r * 0.9, r * 0.07);
      maw(c, hx + r * 0.06, by - r * 0.68, r * 0.13, p.mouth, P.bone);
      c.strokeStyle = P.eye;
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(hx, by - r * 1.42, r * 0.55, r * 0.15, -0.2, 0.5, Math.PI * 2);
      c.stroke();
      const ax = r * 1.2 + p.swing * r * 0.9;
      const ay = by + r * 0.1 - p.raise * r * 1.4;
      limb(c, r * 0.36, by - r * 0.35, ax, ay, -0.22, r * 0.17, P.skin, P.light);
      hand(ax, ay, r * 0.17);
      break;
    }
    case 'espinhos': {
      const hip = -r * 1.0 * (1 - p.crouch);
      for (const i of [0, 1]) {
        const fx = (i ? 0.55 : -0.55) * r + leg(i) * r * 0.35;
        limb(c, (i ? 0.3 : -0.3) * r, hip, fx, -lift(i), i ? -0.2 : 0.2, r * 0.34, P.skin, P.light);
        for (const d of [-1, 0, 1]) limb(c, fx, -lift(i), fx + d * r * 0.3, r * 0.1 - lift(i), 0.25 * d, r * 0.08, P.dark, P.skin);
      }
      for (let i = 0; i < 9; i++) spike(c, -r * 0.45, hip - r * 0.75, Math.PI + 0.1 + i * 0.27, r * (0.95 + (i % 3) * 0.3 + p.spread * 0.3), r * 0.13, i % 2 ? P.bone : P.dark);
      limb(c, -r * 0.5, hip - r * 0.9, -r * 1.2, -r * 0.3 - p.raise * r * 1.7, 0.3, r * 0.26, P.dark, P.skin);
      blob(c, 0, hip - r * 0.62, r * 0.75, r * 0.85, P.skin, P.light, p.lean * 0.4);
      for (let i = 0; i < 4; i++) limb(c, -r * 0.6, hip - r * (1.1 - i * 0.28), r * 0.6, hip - r * (0.8 - i * 0.26), i % 2 ? 0.2 : -0.2, r * 0.07, P.dark, P.bone);
      const hx = r * 0.28 + p.lean * r;
      const hy = hip - r * 1.6;
      blob(c, hx, hy, r * 0.38, r * 0.36, P.dark, P.light);
      for (let i = 0; i < 7; i++) spike(c, hx - r * 0.3 + i * r * 0.1, hy - r * 0.24, -Math.PI / 2 + (i - 3) * 0.24, r * (i % 2 ? 0.45 : 0.75), r * 0.07, P.bone);
      eye(hx + r * 0.16, hy - r * 0.02, r * 0.07);
      eye(hx - r * 0.06, hy - r * 0.02, r * 0.06);
      maw(c, hx + r * 0.08, hy + r * 0.2, r * 0.18, p.mouth * 0.7, P.bone);
      const ax = r * 1.2 + p.swing * r * 0.9;
      const ay = -r * 0.35 - p.raise * r * 1.9;
      limb(c, r * 0.55, hip - r * 0.95, ax, ay, -0.25, r * 0.36, P.skin, P.light);
      hand(ax, ay, r * 0.3, 0.9);
      for (let i = 0; i < 3; i++) spike(c, ax - r * 0.15 * i, ay - r * 0.2, -1.2 - i * 0.4, r * 0.45, r * 0.07, P.bone);
      break;
    }
    case 'sempele':
    case 'ruina': {
      const god = o.rig === 'ruina';
      const hip = -r * 1.15 * (1 - p.crouch);
      if (god) {
        for (let i = 0; i < 7; i++) {
          const a = t * 0.5 + (i * Math.PI * 2) / 7;
          const x = Math.cos(a) * r * 1.9;
          const y = -r * 2.2 + Math.sin(a) * r * 0.55;
          spike(c, x, y, a + 1.6, r * 0.35, r * 0.13, i % 2 ? P.dark : P.skin);
        }
        c.strokeStyle = P.eye;
        c.lineWidth = 5;
        c.beginPath();
        c.arc(0, -r * 2.75, r * 0.8, 0, Math.PI * 2);
        c.stroke();
        glow(c, 0, -r * 2.75, r * 1.3, o.color, 0.25);
      }
      for (const i of [0, 1]) {
        const fx = (i ? 0.5 : -0.5) * r + leg(i) * r * 0.4;
        limb(c, (i ? 0.28 : -0.28) * r, hip, fx, -lift(i), i ? -0.16 : 0.16, r * 0.42, P.skin, P.light);
        blob(c, fx + r * 0.1, -lift(i), r * 0.28, r * 0.13, P.dark, P.skin);
      }
      const sy = hip - r * 1.2;
      const armY = (base: number) => -r * base - p.raise * r * 2.2;
      limb(c, -r * 0.7, sy, -r * 1.25 + p.swing * r * 0.6, armY(0.5), 0.2, r * 0.4, P.dark, P.skin);
      hand(-r * 1.25 + p.swing * r * 0.6, armY(0.5), r * 0.3);
      blob(c, 0, hip - r * 0.2, r * 0.48, r * 0.45, P.dark, P.skin);
      blob(c, 0, hip - r * 0.85, r * 0.85, r * 0.7, P.skin, P.light, p.lean * 0.4);
      // fibras musculares / rachaduras divinas
      c.strokeStyle = god ? P.eye : 'rgba(255,190,170,0.45)';
      c.lineWidth = god ? 2.5 : 1.5;
      for (let i = 0; i < 9; i++) {
        const x = -r * 0.6 + i * r * 0.15;
        c.beginPath();
        c.moveTo(x, hip - r * 1.35);
        c.quadraticCurveTo(x * 0.4 + (god ? ((i % 3) - 1) * r * 0.2 : 0), hip - r * 0.85, x * 0.55, hip - r * 0.3);
        c.stroke();
      }
      glow(c, 0, hip - r * 0.85, r * 0.45, god ? o.color : '#ff2030', 0.55 + Math.sin(t * 6) * 0.25);
      const hx = r * 0.25 + p.lean * r;
      const hy = sy - r * 0.5;
      blob(c, hx, hy, r * 0.34, r * 0.38, god ? P.dark : P.skin, P.light);
      eye(hx + r * 0.15, hy - r * 0.06, r * 0.07);
      eye(hx - r * 0.07, hy - r * 0.08, r * 0.055);
      maw(c, hx + r * 0.06, hy + r * 0.18, r * 0.2, p.mouth * 0.8, P.bone);
      if (god) {
        for (const d of [-1, 1]) spike(c, hx + d * r * 0.24, hy - r * 0.22, -Math.PI / 2 + d * 0.65, r * 0.85, r * 0.13, P.bone);
        for (const d of [-1, 1]) {
          blob(c, d * r * 0.82, sy, r * 0.38, r * 0.3, P.dark, P.light);
          spike(c, d * r * 0.95, sy - r * 0.18, -Math.PI / 2 + d * 0.5, r * 0.6, r * 0.12, P.bone);
        }
      }
      const ax = r * 1.3 + p.swing * r * 1.0;
      const ay = armY(0.45);
      limb(c, r * 0.75, sy, ax, ay, -0.22, r * 0.5, P.skin, P.light);
      hand(ax, ay, r * 0.45);
      break;
    }
    case 'parasita': {
      const by = -r * 0.9 * (1 - p.crouch * 0.5);
      for (let i = 0; i < 6; i++) {
        const d = i % 2 ? 1 : -1;
        const sway = Math.sin(t * 4 + i * 1.3) * r * 0.25;
        const reach = d > 0 ? p.swing * r : 0;
        limb(c, d * r * 0.3, by + r * 0.2, d * r * (0.9 + (i % 3) * 0.35) + sway + reach, i < 2 ? -r * 0.05 : by - r * (0.3 + i * 0.16) - p.raise * r * 0.7, d * (0.3 + Math.sin(t * 3 + i) * 0.2), r * 0.15, P.dark, P.light);
      }
      // o corpo muda de forma continuamente
      const morph = tier >= 3 ? 1.6 : 1;
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26 + t * 0.6 * morph;
        blob(c, Math.cos(a) * r * 0.36, by + Math.sin(a) * r * 0.26, r * (0.52 + Math.sin(t * 2.3 + i) * 0.12), r * (0.46 + Math.cos(t * 1.9 + i) * 0.1), P.skin, P.light);
      }
      const hx = r * 0.55 + p.lean * r + p.swing * r * 0.25;
      const hy = by - r * 0.35 - Math.sin(t * 2) * r * 0.1;
      limb(c, 0, by, hx, hy, -0.2, r * 0.32, P.skin, P.light);
      blob(c, hx, hy, r * 0.36, r * 0.32, P.skin, P.light);
      maw(c, hx + r * 0.1, hy + r * 0.06, r * 0.27, p.mouth, P.bone);
      for (let i = 0; i < 4; i++) eye(hx - r * 0.7 + i * r * 0.27, by - r * 0.15 - ((i * 7) % 3) * r * 0.14, r * 0.055);
      break;
    }
    case 'observador': {
      const hip = -r * 2.6 * (1 - p.crouch);
      for (const i of [0, 1]) limb(c, (i ? 0.12 : -0.12) * r, hip, (i ? 0.6 : -0.6) * r + leg(i) * r * 0.9, -lift(i) * 2, i ? -0.16 : 0.2, r * 0.14, P.dark, P.skin);
      const sy = hip - r * 1.7;
      for (const d of [-1, 1]) {
        const ax = d * r * 1.25 + (d > 0 ? p.swing * r * 1.2 : 0);
        const ay = -r * 1.3 - p.raise * r * 3.2 + Math.sin(t * 7 + d) * 3;
        limb(c, d * r * 0.25, sy + r * 0.2, ax, ay, d * 0.32, r * 0.12, d > 0 ? P.skin : P.dark, P.light);
        for (const a of [0.9, 1.35, 1.8, 2.2]) spike(c, ax, ay, a, r * 0.6, r * 0.04, P.bone);
      }
      blob(c, 0, sy + r * 0.85, r * 0.34, r * 1.05, P.skin, P.light, p.lean * 0.5);
      const hx = r * 0.1 + p.lean * r * 2 + Math.sin(t * 13) * (Math.sin(t * 0.9) > 0.8 ? 4 : 0);
      blob(c, hx, sy - r * 0.55, r * 0.46, r * 0.55, P.dark, P.light, 0.2);
      // olhos espalhados que piscam
      for (let i = 0; i < 12 + tier * 3; i++) {
        const x = Math.sin(i * 12.9) * r * 0.3 + p.lean * r;
        const y = sy - r * 0.1 + ((i * 0.618) % 1) * (hip - sy + r * 0.2);
        if (Math.sin(t * 1.7 + i * 2.1) > -0.85) eye(x, y, r * (0.05 + (i % 3) * 0.015));
      }
      eye(hx + r * 0.05, sy - r * 0.58, r * (0.2 + p.mouth * 0.07));
      c.fillStyle = '#04090c';
      c.beginPath();
      c.ellipse(hx + r * 0.1, sy - r * 0.58, r * 0.05, r * 0.13, 0, 0, Math.PI * 2);
      c.fill();
      break;
    }
  }
}

/** Anatomia e energia acrescentadas pelos níveis 2–4 (atrás e à frente do corpo). */
export function drawEvolution(c: Ctx, o: RigDraw, height: number, front: boolean) {
  const { r, tier, pose: p, color } = o;
  if (tier < 2) return;
  const t = p.time;
  const mid = -height * 0.55;
  const bone = tier === 4 ? '#ffb8a0' : '#d9cbb0';
  if (!front) {
    if (tier === 4) {
      glow(c, 0, mid, height * 0.85, '#ff1020', 0.28 + Math.sin(t * 5) * 0.08);
      for (let i = 0; i < 6; i++) {
        const x = Math.sin(i * 7.7) * r;
        const h = r * (1.1 + Math.sin(t * 7 + i * 2) * 0.5);
        spike(c, x, -r * 0.2, -Math.PI / 2 + Math.sin(t * 4 + i) * 0.2, h, r * 0.16, 'rgba(255,30,45,0.38)');
      }
    }
    // nível 2: cristas nas costas
    for (let i = 0; i < 5; i++) spike(c, -r * 0.55, mid - r * 0.5 + i * r * 0.28, Math.PI + 0.45 - i * 0.18, r * (0.65 - i * 0.05), r * 0.11, bone);
    // nível 3: novos membros que se contorcem
    if (tier >= 3) {
      for (const d of [-1, 1]) {
        const x = d * r * (1.35 + Math.sin(t * 3 + d) * 0.2) + (d > 0 ? p.swing * r * 0.5 : 0);
        const y = mid - r * 0.55 - p.raise * r + Math.cos(t * 4 + d) * r * 0.25;
        limb(c, d * r * 0.4, mid - r * 0.1, x, y, -d * 0.35, r * 0.16, tier === 4 ? '#4a0810' : '#3a2730', tier === 4 ? '#c0242e' : '#7a5a66');
        claws(c, x, y, d > 0 ? 0.3 : Math.PI - 0.3, r * 0.32, bone);
      }
    }
  } else {
    if (tier >= 3) {
      for (let i = 0; i < 3; i++) glow(c, Math.sin(i * 4.1) * r * 0.55, mid + Math.cos(i * 2.7) * r * 0.5, r * 0.16, color, 0.9);
    }
    if (tier === 4) {
      // fendas de energia rubra e coroa de chifres
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = `rgba(255,60,40,${0.65 + Math.sin(t * 9) * 0.3})`;
      c.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        let x = Math.sin(i * 5.3) * r * 0.5;
        let y = mid - r * 0.4 + i * r * 0.22;
        c.beginPath();
        c.moveTo(x, y);
        for (let k = 0; k < 4; k++) {
          x += Math.sin(i * 9 + k * 4) * r * 0.2;
          y += r * 0.14;
          c.lineTo(x, y);
        }
        c.stroke();
      }
      c.restore();
      for (let i = 0; i < 5; i++) spike(c, r * 0.2 + (i - 2) * r * 0.17, -height - r * 0.05, -Math.PI / 2 + (i - 2) * 0.3, r * (0.55 - Math.abs(i - 2) * 0.1), r * 0.07, '#ff4650');
      for (let i = 0; i < 9; i++) {
        const k = (t * 0.6 + i * 0.111) % 1;
        glow(c, Math.sin(i * 3.3 + t) * r * 1.2, -k * height * 1.2, 7 * (1 - k) + 2, '#ff2a1a', 1 - k);
      }
    }
  }
}

// Desenho dos avisos, poderes em grande escala, projéteis e entradas cinematográficas.

import { craterSprite } from '../fx/craterArt';
import { PERSPECTIVE, Shot, TitanBrain, Zone } from './brain';
import type { Entrance } from './defs';

type Ctx = CanvasRenderingContext2D;

const glowCache = new Map<string, HTMLCanvasElement>();
export function glowSprite(color: string): HTMLCanvasElement {
  let c = glowCache.get(color);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.18, color);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    glowCache.set(color, c);
  }
  return c;
}

export function drawGlow(ctx: Ctx, x: number, y: number, r: number, color: string, alpha = 1, squash = 1) {
  if (alpha <= 0 || r <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.drawImage(glowSprite(color), x - r, y - r * squash, r * 2, r * 2 * squash);
  ctx.restore();
}

function zonePath(ctx: Ctx, z: Zone, k = 1) {
  ctx.beginPath();
  if (z.shape === 'circle') {
    ctx.ellipse(z.x, z.y, z.r * k, z.r * k * PERSPECTIVE, 0, 0, Math.PI * 2);
    return;
  }
  ctx.save();
  ctx.translate(z.x, z.y);
  ctx.scale(1, PERSPECTIVE);
  if (z.shape === 'cone') {
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, z.r * k, z.ang - z.arc / 2, z.ang + z.arc / 2);
    ctx.closePath();
  } else if (z.shape === 'line') {
    ctx.rotate(z.ang);
    ctx.rect(0, (-z.width / 2) * k, z.len, z.width * k);
  } else {
    ctx.arc(0, 0, z.r, 0, Math.PI * 2);
  }
  ctx.restore();
}

/** Camada do chão: avisos e efeitos rasteiros. */
export function drawZonesGround(ctx: Ctx, brain: TitanBrain) {
  for (const z of brain.zones) {
    if (z.t < z.delay) {
      // aviso: contorno fixo + preenchimento que cresce até o instante do golpe
      const k = Math.max(0, Math.min(1, z.t / Math.max(0.01, z.delay)));
      if (z.shape === 'ring') continue;
      ctx.save();
      ctx.fillStyle = 'rgba(220,30,30,0.13)';
      ctx.strokeStyle = z.style === 'mark' ? 'rgba(255,160,60,0.75)' : `rgba(255,60,50,${0.45 + k * 0.5})`;
      ctx.lineWidth = 2.5;
      zonePath(ctx, z);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = `rgba(255,50,40,${0.12 + k * 0.2})`;
      zonePath(ctx, z, k);
      ctx.fill();
      ctx.restore();
    } else if (z.style === 'pool' || z.style === 'fire') {
      if (z.shape === 'ring') continue;
      const pool = z.style === 'pool';
      const fade = Math.min(1, (z.delay + z.dur - z.t) / 0.7);
      ctx.save();
      ctx.globalAlpha = 0.65 * fade;
      ctx.fillStyle = pool ? '#3f6212' : '#5c1206';
      ctx.beginPath();
      for (let i = 0; i <= 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        const m = 0.82 + Math.sin(i * 4.7 + z.seed) * 0.18;
        ctx.lineTo(z.x + Math.cos(a) * z.r * m, z.y + Math.sin(a) * z.r * m * PERSPECTIVE);
      }
      ctx.fill();
      ctx.restore();
      for (let i = 0; i < 4; i++) {
        const t = (z.t * 1.3 + i * 0.27) % 1;
        const x = z.x + Math.sin(i * 7 + z.seed) * z.r * 0.6;
        const y = z.y + Math.cos(i * 5 + z.seed) * z.r * 0.4;
        drawGlow(ctx, x, y - t * (pool ? 14 : 34), (pool ? 10 : 18) * (1 - t * 0.5), pool ? '#a3e635' : '#ff6a1a', fade * (1 - t));
      }
    }
  }
}

function shard(ctx: Ctx, x: number, y: number, h: number, w: number, color: string, tilt: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = '#140a0c';
  ctx.beginPath();
  ctx.moveTo(-w, 2);
  ctx.lineTo(-w * 0.2, -h);
  ctx.lineTo(w, 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-w * 0.6, 0);
  ctx.lineTo(-w * 0.2, -h * 0.92);
  ctx.lineTo(-w * 0.02, 0);
  ctx.fill();
  ctx.restore();
}

/** Camada acima dos personagens: os poderes em si. */
export function drawZonesAir(ctx: Ctx, brain: TitanBrain) {
  for (const z of brain.zones) {
    const age = z.t - z.delay;
    if (age < 0) {
      if (z.style === 'rain' && z.delay - z.t < 0.55) {
        // fragmento caindo do céu
        const h = ((z.delay - z.t) / 0.55) * 520;
        shard(ctx, z.x + h * 0.18, z.y - h, 46, 14, z.color, Math.PI - 0.2);
        drawGlow(ctx, z.x + h * 0.18, z.y - h, 34, z.color, 0.7);
      } else if (z.style === 'eye') {
        drawGlow(ctx, z.x, z.y - 40, 14 + (z.t / z.delay) * 14, z.color, 0.8);
      } else if (z.style === 'beam') {
        const k = z.t / z.delay;
        drawGlow(ctx, z.x + Math.cos(z.ang) * 40, z.y - 40 + Math.sin(z.ang) * 26, 20 + k * 60, z.color, k);
      }
      continue;
    }
    const k = z.dur > 0 ? Math.min(1, age / z.dur) : 1;
    const out = 1 - k * k;
    ctx.save();
    switch (z.style) {
      case 'beam': {
        ctx.translate(z.x, z.y - 22);
        ctx.scale(1, PERSPECTIVE);
        ctx.rotate(z.ang);
        const pulse = 1 + Math.sin(z.t * 60) * 0.08;
        const fade = Math.min(1, (1 - k) * 5, age * 12);
        ctx.globalCompositeOperation = 'lighter';
        for (const [w, color, a] of [[1.5, z.color, 0.22], [1, z.color, 0.6], [0.55, '#ffd9d0', 0.8], [0.25, '#ffffff', 1]] as const) {
          ctx.globalAlpha = a * fade;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.moveTo(0, -z.width * 0.3 * w * pulse);
          ctx.lineTo(z.len * 0.12, (-z.width / 2) * w * pulse);
          ctx.lineTo(z.len, (-z.width / 2) * w);
          ctx.arc(z.len, 0, (z.width / 2) * w, -Math.PI / 2, Math.PI / 2);
          ctx.lineTo(z.len * 0.12, (z.width / 2) * w * pulse);
          ctx.lineTo(0, z.width * 0.3 * w * pulse);
          ctx.fill();
        }
        // filamentos que distorcem o ar
        ctx.globalAlpha = 0.7 * fade;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        for (const d of [-1, 1]) {
          ctx.beginPath();
          for (let x = 0; x <= z.len; x += 36) ctx.lineTo(x, d * (z.width * 0.56 + Math.sin(x * 0.07 - z.t * 40 * d) * 9));
          ctx.stroke();
        }
        break;
      }
      case 'ring':
      case 'fire': {
        if (z.shape !== 'ring') break;
        const fade = Math.min(1, (1 - k) * 2.2);
        const fire = z.style === 'fire';
        ctx.translate(z.x, z.y);
        ctx.scale(1, PERSPECTIVE);
        ctx.globalAlpha = 0.55 * fade;
        ctx.strokeStyle = '#1b120f';
        ctx.lineWidth = z.width * 1.7;
        ctx.beginPath();
        ctx.arc(0, 0, z.r - 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.75 * fade;
        ctx.strokeStyle = fire ? '#ff3b16' : z.color;
        ctx.lineWidth = z.width * 0.7;
        ctx.beginPath();
        ctx.arc(0, 0, z.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = fade;
        ctx.strokeStyle = '#fff4dd';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, z.r + z.width * 0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 26; i++) {
          const a = (i / 26) * Math.PI * 2 + z.seed;
          shard(ctx, Math.cos(a) * z.r, Math.sin(a) * z.r, (26 + (i % 4) * 11) * fade, 9, fire ? '#ff7a30' : '#8a7060', Math.sin(i) * 0.4);
        }
        break;
      }
      case 'spike':
      case 'root': {
        const up = Math.min(1, age / 0.07) * out;
        for (let i = 0; i < 7; i++) {
          const a = i * 2.4 + z.seed;
          const d = i === 0 ? 0 : z.r * (0.25 + (i % 3) * 0.24);
          shard(ctx, z.x + Math.cos(a) * d, z.y + Math.sin(a) * d * PERSPECTIVE, z.r * (i === 0 ? 2.1 : 1.3) * up, z.r * 0.2, z.style === 'root' ? '#5d7a3a' : z.color, Math.cos(a) * 0.35);
        }
        drawGlow(ctx, z.x, z.y - 8, z.r * 1.3, z.color, out * 0.6, 0.6);
        break;
      }
      case 'tentacle': {
        const up = Math.sin(Math.PI * Math.min(1, age / Math.max(0.1, z.dur) * 0.85 + 0.15));
        ctx.lineCap = 'round';
        for (const d of [-0.4, 0.45]) {
          let x = z.x + d * z.r;
          let y = z.y;
          for (let s = 0; s < 5; s++) {
            const nx = x + Math.sin(z.t * 14 + s + z.seed) * 9 + d * 8;
            const ny = y - z.r * 0.6 * up;
            ctx.strokeStyle = s < 4 ? '#3c1030' : z.color;
            ctx.lineWidth = (13 - s * 2.2) * (z.r / 36);
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(nx, ny);
            ctx.stroke();
            x = nx;
            y = ny;
          }
        }
        break;
      }
      case 'eye': {
        const fade = Math.min(1, (1 - k) * 4);
        ctx.globalCompositeOperation = 'lighter';
        for (const [w, a] of [[1, 0.22], [0.5, 0.45], [0.18, 0.9]] as const) {
          const g = ctx.createLinearGradient(0, z.y - 420, 0, z.y);
          g.addColorStop(0, 'rgba(0,0,0,0)');
          g.addColorStop(1, z.color);
          ctx.globalAlpha = a * fade;
          ctx.fillStyle = g;
          ctx.fillRect(z.x - z.r * w * 0.8, z.y - 420, z.r * w * 1.6, 420);
        }
        ctx.globalAlpha = 1;
        drawGlow(ctx, z.x, z.y, z.r * 1.3, z.color, fade * 0.7, PERSPECTIVE);
        break;
      }
      case 'claw': {
        ctx.translate(z.x, z.y - 26);
        ctx.scale(1, PERSPECTIVE);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = out;
        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = i === 1 ? '#fff6ea' : z.color;
          ctx.lineWidth = (i === 1 ? 7 : 12) * out;
          ctx.beginPath();
          ctx.arc(0, 0, z.r * (0.62 + i * 0.17), z.ang - z.arc / 2, z.ang - z.arc / 2 + z.arc * Math.min(1, 0.3 + k * 1.2));
          ctx.stroke();
        }
        break;
      }
      case 'slam':
      case 'rain':
      case 'rock': {
        drawGlow(ctx, z.x, z.y - 6, z.r * 1.45 * (0.7 + k * 0.5), z.color, out, 0.65);
        ctx.strokeStyle = 'rgba(255,240,215,0.9)';
        ctx.globalAlpha = out;
        ctx.lineWidth = 5 * out + 1;
        ctx.beginPath();
        ctx.ellipse(z.x, z.y, z.r * (0.5 + k * 0.75), z.r * (0.5 + k * 0.75) * PERSPECTIVE, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
    }
    ctx.restore();
  }
}

export function drawShot(ctx: Ctx, s: Shot, time: number) {
  if (s.lob && s.t < 0) return;
  const ang = Math.atan2(s.vy, s.vx);
  if (s.lob) {
    const k = Math.min(1, s.t / s.lob.flight);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(s.lob.sx + (s.lob.tx - s.lob.sx) * k, s.lob.sy + (s.lob.ty - s.lob.sy) * k + 60 * (1 - k), s.r * (1 + k), s.r * 0.6 * (1 + k), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(s.x, s.y);
  switch (s.kind) {
    case 'rock':
    case 'pillar': {
      ctx.rotate(time * 4);
      const r = s.kind === 'pillar' ? s.r * 2.4 : s.r * 1.9;
      const tall = s.kind === 'pillar' ? 1.8 : 1;
      ctx.fillStyle = '#2b201c';
      ctx.strokeStyle = '#090505';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const m = r * (0.78 + Math.sin(i * 12.3) * 0.22);
        ctx.lineTo(Math.cos(a) * m * (2 - tall > 0.5 ? 1 : 0.6), Math.sin(a) * m * tall);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#6f5a4c';
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, -r * 0.2);
      ctx.lineTo(-r * 0.05, -r * 0.6 * tall);
      ctx.lineTo(r * 0.35, -r * 0.15);
      ctx.lineTo(-r * 0.1, r * 0.1);
      ctx.fill();
      break;
    }
    case 'spike':
    case 'bone':
    case 'feather':
    case 'shard':
      ctx.rotate(ang);
      drawGlow(ctx, 0, 0, s.r * 2.2, s.color, 0.6);
      ctx.fillStyle = s.kind === 'feather' ? '#efe6da' : '#e8d9bd';
      ctx.strokeStyle = '#180c08';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.r * 2.6, 0);
      ctx.lineTo(-s.r, -s.r * 0.6);
      ctx.lineTo(-s.r * 2.2, 0);
      ctx.lineTo(-s.r, s.r * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'blade':
      ctx.rotate(time * 16);
      drawGlow(ctx, 0, 0, s.r * 2.4, s.color, 0.75);
      ctx.strokeStyle = '#f4efff';
      ctx.lineWidth = s.r * 0.5;
      for (const a of [0, Math.PI]) {
        ctx.beginPath();
        ctx.arc(0, 0, s.r * 1.4, a, a + 1.9);
        ctx.stroke();
      }
      break;
    case 'web':
      ctx.strokeStyle = 'rgba(235,230,255,0.9)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + time * 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * s.r * 1.8, Math.sin(a) * s.r * 1.8);
        ctx.stroke();
      }
      for (const m of [0.7, 1.3]) {
        ctx.beginPath();
        ctx.arc(0, 0, s.r * m, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    default: {
      const bio = s.kind === 'bile' || s.kind === 'flesh';
      ctx.rotate(ang);
      drawGlow(ctx, -s.r, 0, s.r * 2.6, bio ? '#84cc16' : s.color, 0.65, 0.6);
      drawGlow(ctx, 0, 0, s.r * 2.1, bio ? '#a3e635' : s.color, 1);
      ctx.fillStyle = bio ? '#3f5a10' : '#fff';
      ctx.beginPath();
      ctx.ellipse(0, 0, s.r * 0.75 * (1 + Math.sin(time * 30) * 0.12), s.r * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export interface EntranceXf {
  dy: number;
  alpha: number;
  sx: number;
  sy: number;
  /** recorta o que ainda está debaixo da terra */
  clip: boolean;
}

/** Deslocamento do corpo durante a apresentação (k = 0..1). Chega por volta de k = 0.55. */
export function entranceTransform(e: Entrance, k: number, h: number): EntranceXf {
  const a = Math.min(1, k / 0.58);
  const out = 1 - (1 - a) ** 3;
  const xf: EntranceXf = { dy: 0, alpha: 1, sx: 1, sy: 1, clip: false };
  if (e === 'terra' || e === 'ossos') { xf.dy = (1 - out) * h * 1.15; xf.clip = true; }
  else if (e === 'ceu' || e === 'ruina') { xf.dy = -(1 - a * a) * (e === 'ruina' ? 900 : 620); }
  else if (e === 'teia') { xf.dy = -(1 - out) * 520; }
  else if (e === 'planar') { xf.dy = -(1 - out) * 340; xf.alpha = Math.min(1, a * 2.5); }
  else if (e === 'sombra') { xf.alpha = out * out; xf.sy = 0.85 + out * 0.15; }
  else if (e === 'fenda') { xf.sx = Math.max(0.02, out); xf.sy = 1 + (1 - out) * 0.5; xf.alpha = Math.min(1, a * 3); }
  else if (e === 'carne') { xf.sx = 0.2 + out * 0.8 + Math.sin(a * 22) * (1 - a) * 0.25; xf.sy = 0.1 + out * 0.9; }
  else if (e === 'estrutura') { xf.alpha = a > 0.7 ? 1 : 0; }
  return xf;
}

/** Cenário da apresentação: fenda, teia, monólito, portal... */
export function drawEntranceFx(ctx: Ctx, e: Entrance, k: number, x: number, y: number, r: number, h: number, color: string, front: boolean) {
  const a = Math.min(1, k / 0.58);
  const t = k * 4;
  if (!front) {
    if (e === 'terra' || e === 'ossos' || e === 'carne') {
      const s = r * 3.6 * Math.min(1, k * 3);
      ctx.drawImage(craterSprite(2), x - s, y - s * 0.62, s * 2, s * 1.24);
      if (e === 'carne') for (let i = 0; i < 9; i++) {
        const g = i * 0.7 + 0.3;
        const d = r * (2.4 - a * 1.8);
        drawGlow(ctx, x + Math.cos(g + t) * d, y + Math.sin(g + t) * d * 0.6, 24 * (1 - a) + 8, '#b91c4a', 0.8);
      }
    }
    if (e === 'sombra') {
      ctx.fillStyle = `rgba(0,0,0,${0.85 * Math.min(1, k * 4) * (1 - Math.max(0, k - 0.75) * 4)})`;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 3 * Math.min(1, k * 2.5), r * 1.4 * Math.min(1, k * 2.5), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (e === 'fenda' || e === 'ruina') {
      const open = Math.sin(Math.PI * Math.min(1, k * 1.1));
      drawGlow(ctx, x, y - h * 0.55, h * 0.9 * open, color, 0.8);
      ctx.fillStyle = `rgba(5,0,10,${open})`;
      ctx.beginPath();
      ctx.ellipse(x, y - h * 0.55, r * 0.9 * open, h * 0.72 * open, 0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    return;
  }
  if (e === 'teia' && a < 1) {
    ctx.strokeStyle = 'rgba(230,225,255,0.75)';
    ctx.lineWidth = 2;
    for (const d of [-0.5, 0, 0.5]) {
      ctx.beginPath();
      ctx.moveTo(x + d * r * 2.4, y - 700);
      ctx.lineTo(x + d * r * 0.5, y - h * 0.7 - (1 - (1 - (1 - a) ** 3)) * 520);
      ctx.stroke();
    }
  }
  if (e === 'estrutura') {
    // monólito que racha e se despedaça, revelando o chefe
    if (a < 0.7) {
      const sh = Math.sin(t * 30) * 4 * a;
      ctx.fillStyle = '#2d241f';
      ctx.strokeStyle = '#090605';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - r * 1.1 + sh, y + 8);
      ctx.lineTo(x - r * 0.8 + sh, y - h);
      ctx.lineTo(x + r * 0.2 + sh, y - h * 1.18);
      ctx.lineTo(x + r * 0.95 + sh, y - h * 0.9);
      ctx.lineTo(x + r * 1.15 + sh, y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1 + a * 5;
      ctx.beginPath();
      ctx.moveTo(x + sh, y - h * 1.1);
      for (let i = 1; i <= 6; i++) ctx.lineTo(x + Math.sin(i * 3.7) * r * 0.6 * a + sh, y - h * 1.1 + (i / 6) * h * 1.1 * Math.min(1, a * 1.6));
      ctx.stroke();
    }
  }
  if (e === 'terra' || e === 'ossos') {
    for (let i = 0; i < 14; i++) {
      const g = (i / 14) * Math.PI * 2;
      const rise = Math.sin(Math.PI * Math.min(1, a * 1.1 + (i % 3) * 0.08));
      shard(ctx, x + Math.cos(g) * r * 1.5, y + Math.sin(g) * r * 0.8, 20 + rise * r * (e === 'ossos' ? 1.3 : 0.7), 11, e === 'ossos' ? '#e7d8b8' : '#6b5343', Math.cos(g) * 0.6);
    }
  }
}

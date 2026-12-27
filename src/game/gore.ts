// Sistema de gore: desmembramento com física, cadáveres, névoa de sangue e manchas permanentes no chão.
import { getArt } from './spriteAtlas';

export type StampFn = (x: number, y: number, radius: number, draw: (ctx: CanvasRenderingContext2D) => void) => void;

export interface KillInfo {
  x: number;
  y: number;
  altitude: number;
  dirX: number;
  dirY: number;
  sprite: HTMLCanvasElement;
  w: number;
  h: number;
  facingRight: boolean;
  toxic: boolean;
  large: boolean;
  boss: boolean;
  overkill: boolean;
}

interface Gib {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rot: number;
  vr: number;
  size: number;
  sprite: number;
  toxic: boolean;
  trail: number;
  bounces: number;
}

interface Corpse {
  info: KillInfo;
  t: number;
  dur: number;
  fall: number;
}

interface Mist {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  max: number;
  toxic: boolean;
}

const MAX_GIBS = 200;
const tintCache = new Map<string, HTMLCanvasElement>();

function tinted(src: HTMLCanvasElement, key: string, color: string, alpha: number): HTMLCanvasElement {
  let c = tintCache.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const x = c.getContext('2d')!;
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-atop';
  x.globalAlpha = alpha;
  x.fillStyle = color;
  x.fillRect(0, 0, c.width, c.height);
  if (tintCache.size > 400) tintCache.clear();
  tintCache.set(key, c);
  return c;
}

function goreSprite(i: number, toxic: boolean): HTMLCanvasElement | null {
  const src = getArt(`gore_${i}`);
  if (!src) return null;
  return toxic ? tinted(src, `tox:${i}`, '#4d7c0f', 0.72) : src;
}

let mistRed: HTMLCanvasElement | null = null;
let mistGreen: HTMLCanvasElement | null = null;
function mistSprite(toxic: boolean): HTMLCanvasElement {
  const make = (rgb: string) => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d')!;
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.pow(Math.random(), 0.7) * 26;
      x.fillStyle = `rgba(${rgb},${0.25 + Math.random() * 0.5})`;
      x.beginPath();
      x.arc(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, 1 + Math.random() * 4.5, 0, Math.PI * 2);
      x.fill();
    }
    return c;
  };
  if (toxic) return (mistGreen ??= make('101,140,20'));
  return (mistRed ??= make('140,8,14'));
}

export class GoreSystem {
  private gibs: Gib[] = [];
  private corpses: Corpse[] = [];
  private mists: Mist[] = [];
  private stampFn: StampFn;

  constructor(stamp: StampFn) {
    this.stampFn = stamp;
  }

  reset(stamp: StampFn) {
    this.stampFn = stamp;
    this.gibs = [];
    this.corpses = [];
    this.mists = [];
  }

  /** Mancha permanente no chão (achatada para a perspectiva 2.5D). */
  /** 0 sem gore · 1 reduzido · 2 completo */
  level = 2;

  splat(x: number, y: number, size: number, toxic: boolean, angle = Math.random() * 6.28, alpha = 0.66) {
    if (this.level === 0) return;
    size *= this.level === 1 ? 0.65 : 1;
    const spr = goreSprite(12 + Math.floor(Math.random() * 4), toxic);
    if (!spr) return;
    this.stampFn(x, y, size, (ctx) => {
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.scale(1, 0.62);
      ctx.rotate(angle);
      const h = (size * spr.height) / spr.width;
      ctx.drawImage(spr, -size / 2, -h / 2, size, h);
    });
  }

  private mist(x: number, y: number, dirX: number, dirY: number, r: number, count: number, toxic: boolean) {
    if (this.level === 0) return;
    for (let i = 0; i < count; i++) {
      if (this.mists.length > 90) this.mists.shift();
      const life = 0.25 + Math.random() * 0.35;
      this.mists.push({
        x: x + (Math.random() - 0.5) * r,
        y: y + (Math.random() - 0.5) * r * 0.6,
        vx: dirX * (40 + Math.random() * 110) + (Math.random() - 0.5) * 60,
        vy: dirY * (30 + Math.random() * 80) + (Math.random() - 0.5) * 40,
        r: r * (0.6 + Math.random() * 0.8),
        life,
        max: life,
        toxic,
      });
    }
  }

  hit(x: number, y: number, altitude: number, dirX: number, dirY: number, toxic: boolean, crit: boolean) {
    if (this.level === 0) return;
    this.mist(x, y - 16 - altitude, dirX, dirY, crit ? 22 : 13, crit ? 3 : 1, toxic);
    if (Math.random() < (crit ? 0.6 : 0.16)) {
      this.splat(x + dirX * (18 + Math.random() * 26), y + dirY * (14 + Math.random() * 18), crit ? 34 : 20, toxic);
    }
  }

  private gib(x: number, y: number, z: number, dirX: number, dirY: number, sprite: number, size: number, toxic: boolean) {
    if (this.gibs.length >= MAX_GIBS) this.gibs.shift();
    const a = Math.atan2(dirY, dirX) + (Math.random() - 0.5) * 2.4;
    const s = 50 + Math.random() * 230;
    this.gibs.push({
      x,
      y,
      z,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s * 0.7,
      vz: 110 + Math.random() * 220,
      rot: Math.random() * 6.28,
      vr: (Math.random() - 0.5) * 18,
      size,
      sprite,
      toxic,
      trail: 0,
      bounces: 0,
    });
  }

  kill(info: KillInfo) {
    const { x, y, dirX, dirY, toxic, boss, large } = info;
    const scale = boss ? 2.4 : large ? 1.45 : 1;
    const z = info.altitude + info.h * 0.4;
    this.splat(x, y + 2, 54 * scale, toxic, Math.random() * 6.28, 0.8);
    this.splat(x + dirX * 42 * scale, y + dirY * 28 * scale, 44 * scale, toxic);
    this.mist(x, y - info.h * 0.45 - info.altitude, dirX, dirY, 24 * scale, boss ? 22 : large ? 9 : 5, toxic);

    const dismember = this.level === 2 && (boss || info.overkill || Math.random() < 0.3);
    if (dismember) {
      const parts = boss ? 26 : large ? 10 : 5;
      for (let i = 0; i < parts; i++) {
        // membros (0-3) e vísceras (4-7)
        const sprite = i === 0 ? 0 : Math.floor(Math.random() * 8);
        const size = (11 + Math.random() * 9) * (boss ? 1.9 : large ? 1.3 : 1);
        this.gib(x, y, z, dirX, dirY, sprite, size, toxic);
      }
    } else {
      this.gib(x, y, z, dirX, dirY, 6, 11, toxic);
    }
    if (!dismember || boss) {
      this.corpses.push({
        info,
        t: 0,
        dur: boss ? 1.5 : 0.38,
        fall: (dirX >= 0 ? 1 : -1) * (1.35 + Math.random() * 0.2),
      });
    }
  }

  update(dt: number) {
    for (let i = this.gibs.length - 1; i >= 0; i--) {
      const g = this.gibs[i];
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.vz -= 620 * dt;
      g.z += g.vz * dt;
      g.rot += g.vr * dt;
      g.trail -= dt;
      if (g.trail <= 0 && g.z > 4) {
        g.trail = 0.09;
        this.splat(g.x, g.y, 7 + Math.random() * 7, g.toxic);
      }
      if (g.z <= 0) {
        g.z = 0;
        g.bounces++;
        this.splat(g.x, g.y, g.size * 1.7, g.toxic);
        if (g.bounces > 2 || Math.abs(g.vz) < 70) {
          this.stampGib(g);
          this.gibs.splice(i, 1);
          continue;
        }
        g.vz *= -0.36;
        g.vx *= 0.55;
        g.vy *= 0.55;
        g.vr *= 0.5;
      }
    }

    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const c = this.corpses[i];
      c.t += dt;
      if (c.info.boss && Math.random() < dt * 22) {
        const { x, y, h, toxic } = c.info;
        this.mist(x + (Math.random() - 0.5) * 80, y - Math.random() * h * 0.7, 0, -0.5, 30, 3, toxic);
      }
      if (c.t >= c.dur) {
        this.stampCorpse(c);
        this.corpses.splice(i, 1);
      }
    }

    for (let i = this.mists.length - 1; i >= 0; i--) {
      const m = this.mists[i];
      m.life -= dt;
      if (m.life <= 0) {
        this.mists.splice(i, 1);
        continue;
      }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.vx *= 1 - dt * 4;
      m.vy = m.vy * (1 - dt * 4) + 90 * dt;
    }
  }

  private stampGib(g: Gib) {
    const spr = goreSprite(g.sprite, g.toxic);
    if (!spr) return;
    this.stampFn(g.x, g.y, g.size * 2, (ctx) => {
      ctx.globalAlpha = 0.92;
      ctx.translate(g.x, g.y);
      ctx.rotate(g.rot);
      const k = (g.size * 1.6) / Math.max(spr.width, spr.height);
      ctx.drawImage(spr, (-spr.width * k) / 2, (-spr.height * k) / 2, spr.width * k, spr.height * k);
    });
  }

  private drawCorpse(ctx: CanvasRenderingContext2D, c: Corpse, settled: boolean) {
    const { info } = c;
    const p = settled ? 1 : Math.min(1, c.t / c.dur);
    const ease = p * p;
    const squash = 1 - ease * 0.45;
    const shudder = info.boss && !settled ? Math.sin(c.t * 60) * 5 * (1 - p) : 0;
    ctx.translate(info.x + shudder, info.y - info.altitude * (1 - ease));
    ctx.rotate(c.fall * ease);
    ctx.scale(info.facingRight ? 1 : -1, squash);
    // escurece progressivamente até virar um cadáver ensanguentado
    ctx.drawImage(info.sprite, -info.w / 2, -info.h + 8, info.w, info.h);
    ctx.globalAlpha *= ease * 0.62;
    const dark = tinted(info.sprite, `corpse:${info.sprite.width}x${info.sprite.height}:${info.w}:${info.toxic}`, info.toxic ? '#14220a' : '#2b0306', 0.92);
    ctx.drawImage(dark, -info.w / 2, -info.h + 8, info.w, info.h);
  }

  private stampCorpse(c: Corpse) {
    const { info } = c;
    this.splat(info.x, info.y, info.w * 1.15, info.toxic);
    this.stampFn(info.x, info.y, info.h * 1.3, (ctx) => {
      ctx.globalAlpha = 0.88;
      this.drawCorpse(ctx, c, true);
    });
  }

  renderCorpses(ctx: CanvasRenderingContext2D) {
    for (const c of this.corpses) {
      ctx.save();
      this.drawCorpse(ctx, c, false);
      ctx.restore();
    }
  }

  renderAirborne(ctx: CanvasRenderingContext2D) {
    for (const g of this.gibs) {
      const spr = goreSprite(g.sprite, g.toxic);
      if (!spr) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(g.x, g.y + 2, g.size * 0.4, g.size * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(g.x, g.y - g.z);
      ctx.rotate(g.rot);
      const k = (g.size * 1.6) / Math.max(spr.width, spr.height);
      ctx.drawImage(spr, (-spr.width * k) / 2, (-spr.height * k) / 2, spr.width * k, spr.height * k);
      ctx.restore();
    }
    for (const m of this.mists) {
      const p = 1 - m.life / m.max;
      const r = m.r * (0.6 + p * 1.1);
      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.drawImage(mistSprite(m.toxic), m.x - r, m.y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  }
}

// Camada cinematográfica: iluminação dinâmica, névoa, brasas, grão de filme, sangue na lente, letreiros e letterbox.
import { getArt } from './spriteAtlas';

export interface Light {
  x: number; // tela
  y: number;
  r: number;
  color: string;
  power: number; // 0..1 quanto "abre" a escuridão
  glow: number; // 0..1 brilho aditivo colorido
}

interface Flash {
  x: number; // mundo
  y: number;
  r: number;
  color: string;
  life: number;
  max: number;
}

const glowCache = new Map<string, HTMLCanvasElement>();
function radial(color: string): HTMLCanvasElement {
  let c = glowCache.get(color);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, color);
  g.addColorStop(0.45, color + '88');
  g.addColorStop(1, color + '00');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  glowCache.set(color, c);
  return c;
}

function noiseCanvas(size: number, paint: (x: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  paint(c.getContext('2d')!);
  return c;
}

export class CinematicFX {
  /** modo leve: sem névoa, grão e brilhos aditivos */
  low = false;
  private dark = document.createElement('canvas');
  private grain: HTMLCanvasElement | null = null;
  private fog: HTMLCanvasElement | null = null;
  private embers = Array.from({ length: 70 }, () => ({
    x: Math.random(),
    y: Math.random(),
    s: 0.6 + Math.random() * 2.2,
    v: 0.02 + Math.random() * 0.07,
    p: Math.random() * 6.28,
  }));
  private flashes: Flash[] = [];
  private lens: { x: number; y: number; s: number; rot: number; sprite: number; life: number }[] = [];
  private banner: { title: string; sub: string; t: number; color: string } | null = null;
  private bars = 0;
  private time = 0;

  reset() {
    this.flashes = [];
    this.lens = [];
    this.banner = null;
    this.bars = 0;
  }

  flash(x: number, y: number, r: number, color: string, life = 0.35) {
    if (this.flashes.length > 24) this.flashes.shift();
    this.flashes.push({ x, y, r, color, life, max: life });
  }

  lensBlood(count: number) {
    for (let i = 0; i < count; i++) {
      if (this.lens.length > 7) this.lens.shift();
      // apenas nas bordas, para não atrapalhar a visão
      const side = Math.random() < 0.5;
      this.lens.push({
        x: side ? (Math.random() < 0.5 ? 0.04 : 0.96) + (Math.random() - 0.5) * 0.08 : Math.random(),
        y: side ? Math.random() : (Math.random() < 0.5 ? 0.04 : 0.96) + (Math.random() - 0.5) * 0.06,
        s: 90 + Math.random() * 150,
        rot: Math.random() * 6.28,
        sprite: 12 + Math.floor(Math.random() * 4),
        life: 2.4,
      });
    }
  }

  clearAnnounce() {
    this.banner = null;
  }

  announce(title: string, sub = '', color = '#ef4444') {
    this.banner = { title, sub, t: 0, color };
  }

  update(dt: number, cinematicBars: boolean) {
    this.time += dt;
    this.bars += ((cinematicBars ? 1 : 0) - this.bars) * Math.min(1, dt * 5);
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      this.flashes[i].life -= dt;
      if (this.flashes[i].life <= 0) this.flashes.splice(i, 1);
    }
    for (let i = this.lens.length - 1; i >= 0; i--) {
      this.lens[i].life -= dt;
      if (this.lens[i].life <= 0) this.lens.splice(i, 1);
    }
    if (this.banner) {
      this.banner.t += dt;
      if (this.banner.t > 2.2) this.banner = null;
    }
  }

  worldFlashes(toScreen: (x: number, y: number) => [number, number], zoom: number): Light[] {
    return this.flashes.map((f) => {
      const k = f.life / f.max;
      const [x, y] = toScreen(f.x, f.y);
      return { x, y, r: f.r * zoom * (1.2 - k * 0.2), color: f.color, power: k * 0.85, glow: k * 0.26 };
    });
  }

  renderLighting(ctx: CanvasRenderingContext2D, w: number, h: number, lights: Light[], darkness: number) {
    const S = 0.25;
    const dw = Math.max(1, Math.round(w * S));
    const dh = Math.max(1, Math.round(h * S));
    if (this.dark.width !== dw || this.dark.height !== dh) {
      this.dark.width = dw;
      this.dark.height = dh;
    }
    const d = this.dark.getContext('2d')!;
    d.globalCompositeOperation = 'source-over';
    d.globalAlpha = 1;
    d.clearRect(0, 0, dw, dh);
    d.fillStyle = `rgba(6,2,12,${darkness})`;
    d.fillRect(0, 0, dw, dh);
    d.globalCompositeOperation = 'destination-out';
    for (const l of lights) {
      d.globalAlpha = Math.min(1, l.power);
      d.drawImage(radial('#ffffff'), (l.x - l.r) * S, (l.y - l.r) * S, l.r * 2 * S, l.r * 2 * S);
    }
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.dark, 0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (const l of lights) {
      if (l.glow <= 0 || (this.low && l.glow < 0.25)) continue;
      ctx.globalAlpha = Math.min(0.5, l.glow);
      const r = l.r * 0.75;
      ctx.drawImage(radial(l.color), l.x - r, l.y - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  renderAtmosphere(ctx: CanvasRenderingContext2D, w: number, h: number, camX: number, camY: number, ember: string) {
    this.fog ??= noiseCanvas(512, (x) => {
      for (let i = 0; i < 90; i++) {
        const px = Math.random() * 512;
        const py = Math.random() * 512;
        const r = 30 + Math.random() * 80;
        for (const ox of [-512, 0, 512]) {
          for (const oy of [-512, 0, 512]) {
            const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r);
            g.addColorStop(0, 'rgba(150,120,130,0.10)');
            g.addColorStop(1, 'rgba(150,120,130,0)');
            x.fillStyle = g;
            x.fillRect(px + ox - r, py + oy - r, r * 2, r * 2);
          }
        }
      }
    });
    ctx.save();
    ctx.globalAlpha = 0.55;
    const ox = -(((camX * 1.15 + this.time * 18) % 512) + 512) % 512;
    const oy = -(((camY * 1.15 + this.time * 5) % 512) + 512) % 512;
    if (!this.low) {
      for (let x = ox; x < w; x += 512) for (let y = oy; y < h; y += 512) ctx.drawImage(this.fog, x, y);
    }

    ctx.globalCompositeOperation = 'lighter';
    for (const e of this.low ? this.embers.slice(0, 24) : this.embers) {
      const y = (((e.y - this.time * e.v) % 1) + 1) % 1;
      const x = e.x + Math.sin(this.time * 0.8 + e.p) * 0.015;
      ctx.globalAlpha = Math.sin(y * Math.PI) * 0.75;
      ctx.drawImage(radial(ember), x * w - e.s * 3, y * h - e.s * 3, e.s * 6, e.s * 6);
    }
    ctx.restore();
  }

  renderOverlay(ctx: CanvasRenderingContext2D, w: number, h: number) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    for (const b of this.lens) {
      const spr = getArt(`gore_${b.sprite}`);
      if (!spr) continue;
      ctx.save();
      ctx.globalAlpha = Math.min(0.62, b.life * 0.4);
      ctx.translate(b.x * w, b.y * h + (2.4 - b.life) * 9);
      ctx.rotate(b.rot);
      ctx.drawImage(spr, -b.s / 2, -b.s / 2, b.s, (b.s * spr.height) / spr.width);
      ctx.restore();
    }

    this.grain ??= noiseCanvas(256, (x) => {
      const img = x.createImageData(256, 256);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      x.putImageData(img, 0, 0);
    });
    ctx.globalAlpha = 0.04;
    if (!this.low) {
      const gx = -Math.random() * 256;
      const gy = -Math.random() * 256;
      for (let x = gx; x < w; x += 256) for (let y = gy; y < h; y += 256) ctx.drawImage(this.grain, x, y);
    }
    ctx.globalAlpha = 1;

    if (this.bars > 0.01) {
      const bh = h * 0.11 * this.bars;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, bh);
      ctx.fillRect(0, h - bh, w, bh);
    }

    if (this.banner) {
      const { t, title, sub, color } = this.banner;
      const alpha = Math.min(1, t * 6, (2.2 - t) * 2);
      const slam = 1 + Math.max(0, 0.18 - t) * 3.5;
      const size = Math.min(56, w * 0.085);
      const y = h * 0.31;
      ctx.globalAlpha = Math.max(0, alpha);
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, 'rgba(0,0,0,0.72)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, y - size * 0.95, w, size * 2);
      ctx.translate(w / 2, y);
      ctx.scale(slam, slam);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${size}px Cinzel, Georgia, serif`;
      ctx.shadowColor = color;
      ctx.shadowBlur = 24;
      ctx.fillStyle = '#f5e9dc';
      ctx.fillText(title, 0, 0);
      ctx.shadowBlur = 0;
      ctx.font = `700 ${Math.max(11, size * 0.26)}px Cinzel, Georgia, serif`;
      ctx.fillStyle = color;
      ctx.fillText(sub, 0, size * 0.72);
    }
    ctx.restore();
  }
}
